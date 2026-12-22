import { db } from "../../../../src/prisma/db";
import { submitForApproval } from "../../../.server/approval-engine/approval-engine.server";
import type { ApprovalDocumentAdapter } from "../../../.server/approval-engine/approval-engine.types";
import { BigNumber } from "bignumber.js";

const p = db.orm.public;
const DOCUMENT_TYPE = "PURCHASE_REQUEST" as const;

export type PurchaseRequestLineInput = {
  inventoryItemId: string | null;
  description: string;
  quantity: string;
  uomId: string;
  requiredDate: string | null;
  estimatedUnitCost: string;
};
type NormalizedLine = {
  inventoryItemId: string | null;
  description: string;
  quantity: string;
  uomId: string;
  requiredDate: string | null;
  estimatedUnitCost: string;
  estimatedAmount: string;
};
export type PurchaseRequestInput = {
  requestDate: string;
  requiredDate: string;
  branchId: string | null;
  costCenterId: string | null;
  description: string;
  lines: PurchaseRequestLineInput[];
};

export class PurchaseRequestError extends Error {
  constructor(
    message: string,
    readonly code = "INVALID",
  ) {
    super(message);
  }
}

function toDbLine(line: NormalizedLine) {
  return {
    ...line,
    quantity: new BigNumber(line.quantity),
    estimatedUnitCost: new BigNumber(line.estimatedUnitCost),
    estimatedAmount: new BigNumber(line.estimatedAmount),
    status: "OPEN" as const,
  };
}

function decimal(value: string, field: string, allowZero = true): string {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,6})?$/.test(normalized)) {
    throw new PurchaseRequestError(
      `${field} harus berupa angka desimal yang valid.`,
    );
  }
  const [whole, fraction = ""] = normalized.split(".");
  const scaled =
    BigInt(whole!) * 1_000_000n + BigInt((fraction + "000000").slice(0, 6));
  if (!allowZero && scaled <= 0n)
    throw new PurchaseRequestError(`${field} harus lebih besar dari nol.`);
  return `${whole}.${(fraction + "000000").slice(0, 6)}`;
}

/** Exact fixed-point multiplication (6 decimal places), avoiding binary floating point. */
function multiplyDecimal(left: string, right: string): string {
  const scaled = (value: string) => {
    const [whole, fraction = ""] = value.split(".");
    return (
      BigInt(whole!) * 1_000_000n + BigInt((fraction + "000000").slice(0, 6))
    );
  };
  const product = (scaled(left) * scaled(right)) / 1_000_000n;
  return `${product / 1_000_000n}.${String(product % 1_000_000n).padStart(6, "0")}`;
}

function toScaled(value: string): bigint {
  const [whole, fraction = ""] = value.split(".");
  return (
    BigInt(whole || "0") * 1_000_000n +
    BigInt((fraction + "000000").slice(0, 6))
  );
}
function fromScaled(value: bigint): string {
  const negative = value < 0n;
  const absolute = negative ? -value : value;
  return `${negative ? "-" : ""}${absolute / 1_000_000n}.${String(absolute % 1_000_000n).padStart(6, "0")}`;
}

function addDecimals(values: string[]): string {
  const total = values.reduce((sum, value) => {
    const [whole, fraction = ""] = value.split(".");
    return (
      sum +
      BigInt(whole || "0") * 1_000_000n +
      BigInt((fraction + "000000").slice(0, 6))
    );
  }, 0n);
  return `${total / 1_000_000n}.${String(total % 1_000_000n).padStart(6, "0")}`;
}

function dateOnly(value: string, field: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new PurchaseRequestError(`${field} wajib diisi.`);
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()))
    throw new PurchaseRequestError(`${field} tidak valid.`);
  if (date.toISOString().slice(0, 10) !== value)
    throw new PurchaseRequestError(`${field} tidak valid.`);
  return value;
}
const dateText = (value: Date | string | null | undefined) =>
  value
    ? (value instanceof Date ? value : new Date(value))
        .toISOString()
        .slice(0, 10)
    : null;

function validateInput(input: PurchaseRequestInput) {
  const requestDate = dateOnly(input.requestDate, "Request Date");
  const requiredDate = dateOnly(input.requiredDate, "Required Date");
  if (requiredDate < requestDate)
    throw new PurchaseRequestError(
      "Required Date tidak boleh lebih awal dari Request Date.",
    );
  if (!input.lines.length)
    throw new PurchaseRequestError("Minimal satu item harus ditambahkan.");
  const lines = input.lines.map((line, index) => {
    const description = line.description.trim();
    if (!description)
      throw new PurchaseRequestError(
        `Deskripsi item baris ${index + 1} wajib diisi.`,
      );
    if (!line.uomId)
      throw new PurchaseRequestError(
        `UOM item baris ${index + 1} wajib dipilih.`,
      );
    const quantity = decimal(
      line.quantity,
      `Quantity baris ${index + 1}`,
      false,
    );
    const estimatedUnitCost = decimal(
      line.estimatedUnitCost || "0",
      `Estimated Unit Cost baris ${index + 1}`,
    );
    const itemRequiredDate = line.requiredDate
      ? dateOnly(line.requiredDate, `Required Date baris ${index + 1}`)
      : null;
    return {
      inventoryItemId: line.inventoryItemId || null,
      description,
      quantity,
      uomId: line.uomId,
      requiredDate: itemRequiredDate,
      estimatedUnitCost,
      estimatedAmount: multiplyDecimal(quantity, estimatedUnitCost),
    };
  });
  return { requestDate, requiredDate, lines };
}

async function validateRelations(
  companyId: string,
  input: PurchaseRequestInput,
) {
  if (input.branchId) {
    const branch = await p.Branch.where({
      id: input.branchId,
      companyId,
      isActive: true,
    }).first();
    if (!branch)
      throw new PurchaseRequestError(
        "Branch tidak ditemukan atau bukan milik company aktif.",
      );
  }
  if (input.costCenterId) {
    const center = await p.CostCenter.where({
      id: input.costCenterId,
      companyId,
      isActive: true,
    }).first();
    if (!center)
      throw new PurchaseRequestError(
        "Cost Center tidak ditemukan atau bukan milik company aktif.",
      );
  }
  for (const line of input.lines) {
    const uom = await p.UnitOfMeasure.where({
      id: line.uomId,
      isActive: true,
    }).first();
    if (!uom)
      throw new PurchaseRequestError("UOM tidak ditemukan atau tidak aktif.");
    if (line.inventoryItemId) {
      const item = await p.InventoryItem.where({
        id: line.inventoryItemId,
        isActive: true,
      }).first();
      if (!item)
        throw new PurchaseRequestError(
          "Inventory Item tidak ditemukan atau tidak aktif.",
        );
    }
  }
}

export async function loadPurchaseRequestOptions(companyId: string) {
  const [branches, costCenters, items, uoms] = await Promise.all([
    p.Branch.where({ companyId, isActive: true }).all(),
    p.CostCenter.where({ companyId, isActive: true }).all(),
    p.InventoryItem.where({ isActive: true }).all(),
    p.UnitOfMeasure.where({ isActive: true }).all(),
  ]);
  return {
    branches: branches.map((x) => ({
      id: x.id,
      label: `${x.branchCode} - ${x.branchName}`,
    })),
    costCenters: costCenters.map((x) => ({
      id: x.id,
      label: `${x.costCenterCode} - ${x.costCenterName}`,
    })),
    items: items.map((x) => ({
      id: x.id,
      label: `${x.itemCode} - ${x.itemName}`,
      description: x.description ?? x.itemName,
      uomId: x.baseUomId,
    })),
    uoms: uoms.map((x) => ({ id: x.id, label: `${x.uomCode} - ${x.uomName}` })),
  };
}

export async function listPurchaseRequests(companyId: string) {
  const [requests, branches, centers, users] = await Promise.all([
    p.PurchaseRequest.where({ companyId }).all(),
    p.Branch.where({ companyId }).all(),
    p.CostCenter.where({ companyId }).all(),
    p.AppUser.where({}).all(),
  ]);
  const [lines, cycles] = await Promise.all([
    p.PurchaseRequestLine.where({}).all(),
    p.ApprovalCycle.where({ companyId, documentType: DOCUMENT_TYPE }).all(),
  ]);
  const branchMap = new Map(branches.map((x) => [x.id, x]));
  const centerMap = new Map(centers.map((x) => [x.id, x]));
  const userMap = new Map(users.map((x) => [x.id, x]));
  return requests
    .map((row) => {
      const requestLines = lines.filter(
        (line) => line.purchaseRequestId === row.id,
      );
      const total = addDecimals(
        requestLines.map((line) => String(line.estimatedAmount)),
      );
      const latestCycle = cycles
        .filter((cycle) => cycle.documentId === row.id)
        .sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
      return {
        id: row.id,
        requestNumber: row.requestNumber,
        requestDate: dateText(row.requestDate),
        requiredDate: dateText(row.requiredDate),
        requester: row.requestedById
          ? (userMap.get(row.requestedById)?.fullName ?? "—")
          : "—",
        branch: row.branchId
          ? (branchMap.get(row.branchId)?.branchName ?? "—")
          : "—",
        costCenter: row.costCenterId
          ? (centerMap.get(row.costCenterId)?.costCenterName ?? "—")
          : "—",
        description: row.description ?? "",
        totalItems: requestLines.length,
        estimatedAmount: total,
        status: row.status,
        approvalStatus: latestCycle?.status ?? null,
      };
    })
    .sort((a, b) => (b.requestDate ?? "").localeCompare(a.requestDate ?? ""));
}

export async function getPurchaseRequest(companyId: string, id: string) {
  const row = await p.PurchaseRequest.where({ id, companyId }).first();
  if (!row) return null;
  const [lines, branches, centers, users, cycles, allLinks] = await Promise.all(
    [
      p.PurchaseRequestLine.where({ purchaseRequestId: id }).all(),
      p.Branch.where({ companyId }).all(),
      p.CostCenter.where({ companyId }).all(),
      p.AppUser.where({}).all(),
      p.ApprovalCycle.where({
        companyId,
        documentType: DOCUMENT_TYPE,
        documentId: id,
      }).all(),
      p.PurchaseRequisitionRequestLine.where({}).all(),
    ],
  );
  const items = await p.InventoryItem.where({}).all();
  const uoms = await p.UnitOfMeasure.where({}).all();
  const allocated = new Map<string, bigint>();
  for (const link of allLinks)
    allocated.set(
      link.requestLineId,
      (allocated.get(link.requestLineId) ?? 0n) +
        toScaled(String(link.quantity)),
    );
  return {
    id: row.id,
    requestNumber: row.requestNumber,
    requestDate: dateText(row.requestDate),
    requiredDate: dateText(row.requiredDate),
    requestedById: row.requestedById,
    requester: row.requestedById
      ? (users.find((x) => x.id === row.requestedById)?.fullName ?? "—")
      : "—",
    branchId: row.branchId,
    branch: branches.find((x) => x.id === row.branchId)?.branchName ?? "—",
    costCenterId: row.costCenterId,
    costCenter:
      centers.find((x) => x.id === row.costCenterId)?.costCenterName ?? "—",
    description: row.description ?? "",
    status: row.status,
    submittedAt: row.submittedAt?.toISOString() ?? null,
    approvedAt: row.approvedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    lines: lines
      .sort((a, b) => a.lineNumber - b.lineNumber)
      .map((line) => {
        const item = items.find((x) => x.id === line.inventoryItemId);
        const uom = uoms.find((x) => x.id === line.uomId);
        const allocatedQty = allocated.get(line.id) ?? 0n;
        const requestedQty = toScaled(String(line.quantity));
        return {
          id: line.id,
          lineNumber: line.lineNumber,
          inventoryItem: item ? `${item.itemCode} - ${item.itemName}` : "—",
          description: line.description,
          quantity: String(line.quantity),
          uom: uom?.uomCode ?? "—",
          requiredDate: dateText(line.requiredDate),
          estimatedUnitCost: String(line.estimatedUnitCost),
          estimatedAmount: String(line.estimatedAmount),
          allocatedQuantity: fromScaled(allocatedQty),
          remainingQuantity: fromScaled(requestedQty - allocatedQty),
        };
      }),
    approvalCycles: cycles
      .sort((a, b) => a.cycleNumber - b.cycleNumber)
      .map((x) => ({
        cycleNumber: x.cycleNumber,
        status: x.status,
        submittedAt: x.submittedAt.toISOString(),
        completedAt: x.completedAt?.toISOString() ?? null,
      })),
  };
}
export async function createPurchaseRequest(
  companyId: string,
  userId: string,
  input: PurchaseRequestInput,
) {
  const normalized = validateInput(input);
  await validateRelations(companyId, input);

  return db.transaction(async (tx) => {
    const company = await tx.orm.public.Company.where({ id: companyId })
      .forUpdate()
      .first();
    if (!company)
      throw new PurchaseRequestError("Company tidak ditemukan.", "NOT_FOUND");

    const rows = await tx.orm.public.PurchaseRequest.where({ companyId }).all();
    const prefix = `PR-${new Date().getUTCFullYear()}-`;
    const max = rows.reduce((value, row) => {
      if (!row.requestNumber.startsWith(prefix)) return value;
      const parsed = Number(row.requestNumber.slice(prefix.length));
      return Number.isSafeInteger(parsed) ? Math.max(value, parsed) : value;
    }, 0);

    const row = await tx.orm.public.PurchaseRequest.create({
      companyId,
      requestNumber: `${prefix}${String(max + 1).padStart(5, "0")}`,
      requestDate: normalized.requestDate,
      requiredDate: normalized.requiredDate,
      requestedById: userId,
      branchId: input.branchId,
      costCenterId: input.costCenterId,
      description: input.description.trim() || null,
      status: "DRAFT",
    });

    let lineNumber = 1;
    for (const line of normalized.lines) {
      await tx.orm.public.PurchaseRequestLine.create({
        purchaseRequestId: row.id,
        lineNumber: lineNumber++,
        inventoryItemId: line.inventoryItemId,
        description: line.description,
        uomId: line.uomId,
        requiredDate: line.requiredDate,
        quantity: new BigNumber(line.quantity),
        estimatedUnitCost: new BigNumber(line.estimatedUnitCost),
        estimatedAmount: new BigNumber(line.estimatedAmount),
        status: "OPEN",
      });
    }

    return row.id;
  });
}
export async function updatePurchaseRequest(
  companyId: string,
  id: string,
  input: PurchaseRequestInput,
) {
  const normalized = validateInput(input);
  await validateRelations(companyId, input);

  return db.transaction(async (tx) => {
    const row = await tx.orm.public.PurchaseRequest.where({ id, companyId })
      .forUpdate()
      .first();
    if (!row)
      throw new PurchaseRequestError(
        "Purchase Request tidak ditemukan.",
        "NOT_FOUND",
      );
    if (row.status !== "DRAFT" && row.status !== "REJECTED") {
      throw new PurchaseRequestError(
        "Hanya Draft atau Rejected yang dapat diedit.",
      );
    }

    await tx.orm.public.PurchaseRequest.where({ id, companyId }).updateFirst({
      requestDate: normalized.requestDate,
      requiredDate: normalized.requiredDate,
      branchId: input.branchId,
      costCenterId: input.costCenterId,
      description: input.description.trim() || null,
    });

    const oldLines = await tx.orm.public.PurchaseRequestLine.where({
      purchaseRequestId: id,
    }).all();
    for (const line of oldLines) {
      await tx.orm.public.PurchaseRequestLine.where({
        id: line.id,
      }).deleteFirst();
    }

    let lineNumber = 1;
    for (const line of normalized.lines) {
      await tx.orm.public.PurchaseRequestLine.create({
        purchaseRequestId: id,
        lineNumber: lineNumber++,
        inventoryItemId: line.inventoryItemId,
        description: line.description,
        uomId: line.uomId,
        requiredDate: line.requiredDate,
        quantity: new BigNumber(line.quantity),
        estimatedUnitCost: new BigNumber(line.estimatedUnitCost),
        estimatedAmount: new BigNumber(line.estimatedAmount),
        status: "OPEN",
      });
    }

    return id;
  });
}

export async function deletePurchaseRequest(companyId: string, id: string) {
  await db.transaction(async (tx) => {
    const row = await tx.orm.public.PurchaseRequest.where({ id, companyId })
      .forUpdate()
      .first();
    if (!row)
      throw new PurchaseRequestError(
        "Purchase Request tidak ditemukan.",
        "NOT_FOUND",
      );
    if (row.status !== "DRAFT")
      throw new PurchaseRequestError("Hanya Draft yang dapat dihapus.");
    const lines = await tx.orm.public.PurchaseRequestLine.where({
      purchaseRequestId: id,
    }).all();
    for (const line of lines)
      await tx.orm.public.PurchaseRequestLine.where({
        id: line.id,
      }).deleteFirst();
    await tx.orm.public.PurchaseRequest.where({ id, companyId }).deleteFirst();
  });
}

const approvalAdapter: ApprovalDocumentAdapter = {
  async load(tx, input) {
    const client = tx as { orm: typeof db.orm };
    const row = await client.orm.public.PurchaseRequest.where({
      id: input.documentId,
      companyId: input.companyId,
    }).first();
    if (!row) return null;
    const lines = await client.orm.public.PurchaseRequestLine.where({
      purchaseRequestId: row.id,
    }).all();
    return {
      companyId: row.companyId,
      fields: {
        ...row,
        requestNumber: row.requestNumber,
        requestDate: row.requestDate,
        requiredDate: row.requiredDate,
        description: row.description,
        estimatedAmount: lines.reduce(
          (sum, line) => sum + Number(line.estimatedAmount),
          0,
        ),
        lineCount: lines.length,
      },
    };
  },
};

export async function submitPurchaseRequest(
  companyId: string,
  userId: string,
  id: string,
) {
  const row = await p.PurchaseRequest.where({ id, companyId }).first();
  if (!row)
    throw new PurchaseRequestError(
      "Purchase Request tidak ditemukan.",
      "NOT_FOUND",
    );
  if (row.status !== "DRAFT" && row.status !== "REJECTED")
    throw new PurchaseRequestError("Status dokumen tidak dapat disubmit.");
  const lines = await p.PurchaseRequestLine.where({
    purchaseRequestId: id,
  }).all();
  if (!lines.length)
    throw new PurchaseRequestError("Purchase Request harus memiliki item.");
  const result = await submitForApproval({
    companyId,
    actorUserId: userId,
    documentType: DOCUMENT_TYPE,
    documentId: id,
    adapter: approvalAdapter,
  });
  if (!result.success)
    throw new PurchaseRequestError(result.message, result.status);
  const nextStatus =
    result.status === "NOT_REQUIRED" || result.status === "APPROVED"
      ? "APPROVED"
      : "SUBMITTED";
  await db.transaction(async (tx) => {
    const current = await tx.orm.public.PurchaseRequest.where({ id, companyId })
      .forUpdate()
      .first();
    if (
      !current ||
      (current.status !== "DRAFT" && current.status !== "REJECTED")
    ) {
      throw new PurchaseRequestError(
        "Dokumen telah berubah atau sudah disubmit oleh proses lain.",
        "CONFLICT",
      );
    }
    await tx.orm.public.PurchaseRequest.where({ id, companyId }).updateFirst({
      status: nextStatus,
      submittedAt: new Date(),
      approvedAt: nextStatus === "APPROVED" ? new Date() : null,
      approvedById: null,
    });
  });
  return {
    status: nextStatus,
    message:
      nextStatus === "APPROVED"
        ? "Purchase Request disetujui tanpa approval wajib."
        : "Purchase Request berhasil disubmit untuk approval.",
  };
}

export async function cancelPurchaseRequest(companyId: string, id: string) {
  await db.transaction(async (tx) => {
    const row = await tx.orm.public.PurchaseRequest.where({ id, companyId })
      .forUpdate()
      .first();
    if (!row)
      throw new PurchaseRequestError(
        "Purchase Request tidak ditemukan.",
        "NOT_FOUND",
      );
    if (row.status !== "DRAFT")
      throw new PurchaseRequestError(
        "Pembatalan hanya tersedia untuk Draft. Approval cycle aktif tidak dapat dibatalkan oleh modul ini.",
      );
    await tx.orm.public.PurchaseRequest.where({ id, companyId }).updateFirst({
      status: "CANCELLED",
    });
  });
}

/**
 * Reconcile terminal ApprovalCycle outcomes into the operational document.
 * Called by Purchase Request reads; Approval Engine itself intentionally remains generic.
 * For RETURNED, the current schema has no RETURNED document status, so the document becomes DRAFT.
 */
export async function syncPurchaseRequestApprovalOutcome(
  companyId: string,
  id: string,
) {
  const row = await p.PurchaseRequest.where({ id, companyId }).first();
  if (!row || row.status !== "SUBMITTED") return;
  const cycles = await p.ApprovalCycle.where({
    companyId,
    documentType: DOCUMENT_TYPE,
    documentId: id,
  }).all();
  const latest = cycles.sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
  if (!latest || latest.status === "PENDING") return;
  if (latest.status === "APPROVED") {
    const tasks = await p.ApprovalTask.where({
      approvalCycleId: latest.id,
    }).all();
    const decisions = (
      await Promise.all(
        tasks.map((task) =>
          p.ApprovalDecision.where({
            approvalTaskId: task.id,
            decision: "APPROVE",
          }).all(),
        ),
      )
    ).flat();
    const lastApprover = decisions.sort(
      (a, b) => b.decidedAt.getTime() - a.decidedAt.getTime(),
    )[0];
    await p.PurchaseRequest.where({
      id,
      companyId,
      status: "SUBMITTED",
    }).updateFirst({
      status: "APPROVED",
      approvedAt: latest.completedAt ?? new Date(),
      approvedById: lastApprover?.actorUserId ?? null,
    });
  } else if (latest.status === "REJECTED") {
    await p.PurchaseRequest.where({
      id,
      companyId,
      status: "SUBMITTED",
    }).updateFirst({ status: "REJECTED" });
  } else if (latest.status === "RETURNED") {
    await p.PurchaseRequest.where({
      id,
      companyId,
      status: "SUBMITTED",
    }).updateFirst({ status: "DRAFT" });
  }
}
