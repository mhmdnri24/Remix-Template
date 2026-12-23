import { db } from "../../../../src/prisma/db";
import { BigNumber } from "bignumber.js";
import { assertLocation } from "../../../.server/procurement/location.server";
import { submitForApproval } from "../../../.server/approval-engine/approval-engine.server";
import type { ApprovalDocumentAdapter } from "../../../.server/approval-engine/approval-engine.types";
import { PurchaseRequestError } from "../../../.server/procurement/errors";
export { PurchaseRequestError };
import { cancelRequisition, syncLineFulfillment } from "../../../.server/procurement/allocation.server";

const p = db.orm.public;
const DOCUMENT_TYPE = "PURCHASE_REQUISITION" as const;

const dateText = (value: Date | string | null | undefined) =>
  value
    ? (value instanceof Date ? value : new Date(value))
        .toISOString()
        .slice(0, 10)
    : null;

function sum(values: unknown[]) {
  const total = values.reduce<bigint>((acc, value) => {
    const [whole, fraction = ""] = String(value).split(".");
    return (
      acc +
      BigInt(whole || "0") * 1_000_000n +
      BigInt((fraction + "000000").slice(0, 6))
    );
  }, 0n);
  return `${total / 1_000_000n}.${String(total % 1_000_000n).padStart(6, "0")}`;
}

export async function listPurchaseRequisitions(companyId: string) {
  const [documents, branches, centers, users, cycles] = await Promise.all([
    p.PurchaseRequisition.where({ companyId }).all(),
    p.Branch.where({ companyId }).all(),
    p.CostCenter.where({ companyId }).all(),
    p.AppUser.where({}).all(),
    p.ApprovalCycle.where({ companyId, documentType: DOCUMENT_TYPE }).all(),
  ]);
  const ids = documents.map((x) => x.id);
  const lines = ids.length
    ? await p.PurchaseRequisitionLine.where((line) =>
        line.requisitionId.in(ids),
      ).all()
    : [];
  const branchMap = new Map(branches.map((x) => [x.id, x]));
  const centerMap = new Map(centers.map((x) => [x.id, x]));
  const userMap = new Map(users.map((x) => [x.id, x]));
  return documents
    .map((row) => {
      const ownLines = lines.filter(
        (line) => line.requisitionId === row.id,
      );
      const common = ownLines.every((l) => l.branchId === ownLines[0]?.branchId) ? ownLines[0]?.branchId : undefined;
      const latest = cycles
        .filter((cycle) => cycle.documentId === row.id)
        .sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
      return {
        id: row.id,
        requisitionNumber: row.requisitionNumber,
        requisitionDate: dateText(row.requisitionDate),
        requiredDate: dateText(row.requiredDate),
        branch: common
          ? (branchMap.get(common)?.branchName ?? "—")
          : "Multiple / —",
        costCenter: row.costCenterId
          ? (centerMap.get(row.costCenterId)?.costCenterName ?? "—")
          : "Multiple / —",
        description: row.description ?? "",
        totalLines: ownLines.length,
        estimatedAmount: sum(ownLines.map((line) => line.estimatedAmount)),
        status: row.status,
        createdAt: row.createdAt.toISOString().slice(0, 10),
        approvalStatus: latest?.status ?? null,
        approvedBy: row.approvedById
          ? (userMap.get(row.approvedById)?.fullName ?? "—")
          : "—",
      };
    })
    .sort((a, b) =>
      (b.requisitionDate ?? "").localeCompare(a.requisitionDate ?? ""),
    );
}
 
export async function getPurchaseRequisition(companyId: string, id: string) {
  const row = await p.PurchaseRequisition.where({ id, companyId }).first();

  if (!row) return null;

  const [
    lines,
    branches,
    centers,
    users,
    cycles,
    currencies,
  ] = await Promise.all([
    p.PurchaseRequisitionLine.where({ requisitionId: id }).all(),
    p.Branch.where({ companyId }).all(),
    p.CostCenter.where({ companyId }).all(),
    p.AppUser.where({}).all(),
    p.ApprovalCycle.where({
      companyId,
      documentType: DOCUMENT_TYPE,
      documentId: id,
    }).all(),
    p.Currency.where({}).all(),
  ]);

  const [items, uoms, warehouses] = await Promise.all([
    p.InventoryItem.where({}).all(),
    p.UnitOfMeasure.where({}).all(),
    p.Warehouse.where({}).all(),
  ]);

  const links = lines.length
    ? await p.PurchaseRequisitionRequestLine.where((link) =>
        link.requisitionLineId.in(lines.map((line) => line.id)),
      ).all()
    : [];

  const requestLineIds = [
    ...new Set(links.map((link) => link.requestLineId)),
  ];

  const requestLines = requestLineIds.length
    ? await p.PurchaseRequestLine.where((line) =>
        line.id.in(requestLineIds),
      ).all()
    : [];

  const requestIds = [
    ...new Set(requestLines.map((line) => line.purchaseRequestId)),
  ];

  const requests = requestIds.length
    ? await p.PurchaseRequest.where((request) =>
        request.id.in(requestIds),
      ).all()
    : [];

  const rfqLines = lines.length
    ? await p.RequestForQuotationLine.where((line) =>
        line.requisitionLineId.in(lines.map((x) => x.id)),
      ).all()
    : [];

  const rfqIds = [...new Set(rfqLines.map((line) => line.rfqId))];

  const rfqs = rfqIds.length
    ? await p.RequestForQuotation.where((rfq) =>
        rfq.id.in(rfqIds),
      ).all()
    : [];

  const poLines = lines.length
    ? await p.PurchaseOrderLine.where((line) =>
        line.requisitionLineId.in(lines.map((x) => x.id)),
      ).all()
    : [];

  const active = lines.filter((l) => l.status !== "CANCELLED");

  const headerBranchId = active.every(
    (l) => l.branchId === active[0]?.branchId,
  )
    ? (active[0]?.branchId ?? null)
    : null;

  const approvalCycles = cycles.sort(
    (a, b) => a.cycleNumber - b.cycleNumber,
  );

  const currency = currencies.find((x) => x.id === row.currencyId);

  return {
    id: row.id,
    requisitionNumber: row.requisitionNumber,
    requisitionDate: dateText(row.requisitionDate),
    requiredDate: dateText(row.requiredDate),
sourcingMethod: row.sourcingMethod,
    // Currency
    currencyId: row.currencyId,
    
    currencyCode: currency?.currencyCode ?? "—",
    currencyName: currency?.currencyName ?? "—",

    branchId: headerBranchId,
    branch: headerBranchId
      ? (branches.find((x) => x.id === headerBranchId)?.branchName ?? "—")
      : "Multiple / —",

    costCenterId: row.costCenterId,
    costCenter: row.costCenterId
      ? (centers.find((x) => x.id === row.costCenterId)?.costCenterName ?? "—")
      : "Multiple / —",

    description: row.description ?? "",
    status: row.status,
    submittedAt: row.submittedAt?.toISOString() ?? null,
    approvedAt: row.approvedAt?.toISOString() ?? null,

    approvedBy: row.approvedById
      ? (users.find((x) => x.id === row.approvedById)?.fullName ?? "—")
      : null,

    createdAt: row.createdAt.toISOString(),
    estimatedAmount: sum(active.map((line) => line.estimatedAmount)),

    lines: lines
      .sort((a, b) => a.lineNumber - b.lineNumber)
      .map((line) => {
        const sourceLinks = links.filter(
          (link) => link.requisitionLineId === line.id,
        );

        const sourceRows = sourceLinks.map((link) => {
          const sourceLine = requestLines.find(
            (x) => x.id === link.requestLineId,
          );

          const sourceHeader =
            sourceLine &&
            requests.find((x) => x.id === sourceLine.purchaseRequestId);

          return {
            id: link.id,
            requestNumber: sourceHeader?.requestNumber ?? "—",
            lineNumber: sourceLine?.lineNumber ?? 0,
            quantity: String(link.quantity),
            cancelled: Boolean(link.cancelledAt),
            cancelReason: link.cancelReason,
          };
        });

        const item = items.find((x) => x.id === line.inventoryItemId);
        const branch = branches.find((x) => x.id === line.branchId);
        const warehouse = warehouses.find((x) => x.id === line.warehouseId);

        const lineRfq = rfqLines.filter(
          (x) =>
            x.requisitionLineId === line.id &&
            rfqs.some(
              (rfq) =>
                rfq.id === x.rfqId && rfq.status !== "CANCELLED",
            ),
        );

        const linePo = poLines.filter(
          (x) =>
            x.requisitionLineId === line.id &&
            x.status !== "CANCELLED",
        );

        const rfqQuantity = sum(lineRfq.map((x) => x.quantity));
        const poQuantity = sum(linePo.map((x) => x.quantity));

        return {
          id: line.id,
          sourceRequestLineId:
            links.find(
              (link) =>
                link.requisitionLineId === line.id &&
                !link.cancelledAt,
            )?.requestLineId ?? "",

          lineNumber: line.lineNumber,
          inventoryItem: item
            ? `${item.itemCode} - ${item.itemName}`
            : "—",

          inventoryItemId: line.inventoryItemId ?? "",
          uomId: line.uomId,
          description: line.description,
          quantity: String(line.quantity),
          uom: uoms.find((x) => x.id === line.uomId)?.uomCode ?? "—",
          requiredDate: dateText(line.requiredDate),
          estimatedUnitCost: String(line.estimatedUnitCost),
          estimatedAmount: String(line.estimatedAmount),
          branch: branch?.branchName ?? "—",
          warehouse: warehouse?.warehouseName ?? "—",
          branchId: line.branchId,
          warehouseId: line.warehouseId,
          status: line.status,
          sources: sourceRows,
          rfqQuantity,

          rfqs: lineRfq.map((rfqLine) => ({
            rfqNumber:
              rfqs.find((rfq) => rfq.id === rfqLine.rfqId)?.rfqNumber ??
              "—",
            quantity: String(rfqLine.quantity),
          })),

          poQuantity,
          poCount: linePo.length,
        };
      }),

    approvalCycles: approvalCycles.map((cycle) => ({
      cycleNumber: cycle.cycleNumber,
      status: cycle.status,
      submittedAt: cycle.submittedAt.toISOString(),
      completedAt: cycle.completedAt?.toISOString() ?? null,
    })),
  };
}

const approvalAdapter: ApprovalDocumentAdapter = {
  async load(tx, input) {
    const client = tx as { orm: typeof db.orm };
    const document = await client.orm.public.PurchaseRequisition.where({
      id: input.documentId,
      companyId: input.companyId,
    }).first();
    if (!document) return null;
    const lines = (await client.orm.public.PurchaseRequisitionLine.where({
      requisitionId: document.id,
    }).all()).filter((line) => line.status !== "CANCELLED");
    return {
      companyId: document.companyId,
      fields: {
        ...document,
        requisitionNumber: document.requisitionNumber,
        requisitionDate: document.requisitionDate,
        requiredDate: document.requiredDate,
        estimatedAmount: Number(sum(lines.map((line) => line.estimatedAmount))),
        lineCount: lines.length,
        branchId: lines.every((l) => l.branchId === lines[0]?.branchId) ? (lines[0]?.branchId ?? null) : null,
        costCenterId: document.costCenterId,
      },
    };
  },
};

async function assertNoPendingCycle(companyId: string, id: string) {
  const pending = await p.ApprovalCycle.where({
    companyId,
    documentType: DOCUMENT_TYPE,
    documentId: id,
    status: "PENDING",
  }).first();
  if (pending)
    throw new PurchaseRequestError(
      "Purchase Requisition masih dalam proses approval.",
      "CONFLICT",
    );
}

export async function submitPurchaseRequisition(
  companyId: string,
  userId: string,
  id: string,
) {
  const row = await p.PurchaseRequisition.where({ id, companyId }).first();
  if (!row)
    throw new PurchaseRequestError(
      "Purchase Requisition tidak ditemukan.",
      "NOT_FOUND",
    );
  if (row.status !== "DRAFT" && row.status !== "REJECTED")
    throw new PurchaseRequestError(
      "Status Purchase Requisition tidak dapat disubmit.",
    );
  const lines = (await p.PurchaseRequisitionLine.where({
    requisitionId: id,
  }).all()).filter((line) => line.status !== "CANCELLED");
  if (!lines.length)
    throw new PurchaseRequestError("Purchase Requisition harus memiliki item.");
  for (const line of lines) {
    if (!line.branchId || !line.warehouseId)
      throw new PurchaseRequestError(
        `Branch dan Warehouse wajib diisi pada baris ${line.lineNumber}.`,
      );
    const branch = await p.Branch.where({
      id: line.branchId,
      companyId,
      isActive: true,
    }).first();
    const warehouse = await p.Warehouse.where({
      id: line.warehouseId,
      branchId: line.branchId,
      isActive: true,
    }).first();
    if (!branch || !warehouse)
      throw new PurchaseRequestError(
        `Lokasi pada baris ${line.lineNumber} tidak valid atau tidak aktif.`,
      );
  }
  const result = await submitForApproval({
    companyId,
    actorUserId: userId,
    documentType: DOCUMENT_TYPE,
    documentId: id,
    adapter: approvalAdapter,
  });
  if (!result.success) {
    const pending = await p.ApprovalCycle.where({
      companyId,
      documentType: DOCUMENT_TYPE,
      documentId: id,
      status: "PENDING",
    }).first();
    if (result.status !== "CONFLICT" || !pending)
      throw new PurchaseRequestError(result.message, result.status);
    await p.PurchaseRequisition.where({ id, companyId }).updateFirst({
      status: "SUBMITTED",
      submittedAt: pending.submittedAt,
    });
    return {
      status: "SUBMITTED",
      message: "Status dokumen disinkronkan dengan approval yang berjalan.",
    };
  }
  const nextStatus =
    result.status === "NOT_REQUIRED" || result.status === "APPROVED"
      ? "APPROVED"
      : "SUBMITTED";
  await db.transaction(async (tx) => {
    const current = await tx.orm.public.PurchaseRequisition.where({
      id,
      companyId,
    })
      .forUpdate()
      .first();
    if (
      !current ||
      (current.status !== "DRAFT" && current.status !== "REJECTED")
    )
      throw new PurchaseRequestError(
        "Dokumen telah berubah atau sudah disubmit oleh proses lain.",
        "CONFLICT",
      );
    await tx.orm.public.PurchaseRequisition.where({
      id,
      companyId,
    }).updateFirst({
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
        ? "Purchase Requisition disetujui tanpa approval wajib."
        : "Purchase Requisition berhasil disubmit untuk approval.",
  };
}

/** Sinkronisasi outcome approval mengikuti pola dokumen procurement existing. */
export async function syncPurchaseRequisitionApprovalOutcome(
  companyId: string,
  id: string,
) {
  const row = await p.PurchaseRequisition.where({ id, companyId }).first();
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
    const last = decisions.sort(
      (a, b) => b.decidedAt.getTime() - a.decidedAt.getTime(),
    )[0];
    await p.PurchaseRequisition.where({
      id,
      companyId,
      status: "SUBMITTED",
    }).updateFirst({
      status: "APPROVED",
      approvedAt: latest.completedAt ?? new Date(),
      approvedById: last?.actorUserId ?? null,
    });
  } else if (latest.status === "REJECTED") {
    await p.PurchaseRequisition.where({
      id,
      companyId,
      status: "SUBMITTED",
    }).updateFirst({ status: "REJECTED" });
  } else if (latest.status === "RETURNED") {
    await p.PurchaseRequisition.where({
      id,
      companyId,
      status: "SUBMITTED",
    }).updateFirst({ status: "DRAFT" });
  }
}

export async function cancelPurchaseRequisition(
  companyId: string,
  userId: string,
  id: string,
  reason: string,
) {
  if (!reason.trim())
    throw new PurchaseRequestError("Alasan pembatalan wajib diisi.");
  await assertNoPendingCycle(companyId, id);
  await cancelRequisition(companyId, userId, id, reason);
}

// -----------------------------------------------------------------------------
// Standalone CRUD: requisition lines may be entered manually or sourced from PR.
// Source links remain optional and are stored only when a PR line is selected.
// -----------------------------------------------------------------------------
export type PurchaseRequisitionLineInput = {
  id?: string | null;
  sourceRequestLineId?: string | null;
  branchId: string | null;
  warehouseId: string | null;
  inventoryItemId: string | null;
  description: string;
  quantity: string;
  uomId: string;
  requiredDate: string | null;
  estimatedUnitCost: string;
};
export type PurchaseRequisitionInput = {
  requisitionDate: string;
  requiredDate: string;
  branchId: string | null;
  costCenterId: string | null;
  description: string;
  lines: PurchaseRequisitionLineInput[];
};

function normalizedDecimal(value: string, label: string, positive = false) {
  const raw = value.trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,6})?$/.test(raw))
    throw new PurchaseRequestError(
      `${label} harus berupa angka desimal yang valid.`,
    );
  const [whole, fraction = ""] = raw.split(".");
  const scaled =
    BigInt(whole || "0") * 1_000_000n +
    BigInt((fraction + "000000").slice(0, 6));
  if (positive && scaled <= 0n)
    throw new PurchaseRequestError(`${label} harus lebih besar dari nol.`);
  return `${whole || "0"}.${(fraction + "000000").slice(0, 6)}`;
}
function multiplyRequisitionDecimal(a: string, b: string) {
  const scale = (v: string) => {
    const [w, f = ""] = v.split(".");
    return BigInt(w || "0") * 1_000_000n + BigInt((f + "000000").slice(0, 6));
  };
  const n = (scale(a) * scale(b)) / 1_000_000n;
  return `${n / 1_000_000n}.${String(n % 1_000_000n).padStart(6, "0")}`;
}
function requisitionScaled(value: unknown): bigint {
  const raw = String(value ?? "0");
  const [whole, fraction = ""] = raw.split(".");
  return (
    BigInt(whole || "0") * 1_000_000n +
    BigInt((fraction + "000000").slice(0, 6))
  );
}
function requisitionFromScaled(value: bigint): string {
  const sign = value < 0n ? "-" : "";
  const absolute = value < 0n ? -value : value;
  return `${sign}${absolute / 1_000_000n}.${String(absolute % 1_000_000n).padStart(6, "0")}`;
}
function validateRequisitionInput(input: PurchaseRequisitionInput) {
  const date = (v: string, label: string) => {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
      Number.isNaN(new Date(`${v}T00:00:00Z`).getTime())
    )
      throw new PurchaseRequestError(
        `${label} wajib diisi dengan tanggal valid.`,
      );
    return v;
  };
  const requisitionDate = date(input.requisitionDate, "Requisition Date");
  const requiredDate = date(input.requiredDate, "Required Date");
  if (requiredDate < requisitionDate)
    throw new PurchaseRequestError(
      "Required Date tidak boleh lebih awal dari Requisition Date.",
    );
  if (!input.lines.length)
    throw new PurchaseRequestError("Minimal satu item harus ditambahkan.");
  const lines = input.lines.map((line, index) => {
    const description = line.description.trim();
    if (!description)
      throw new PurchaseRequestError(
        `Description baris ${index + 1} wajib diisi.`,
      );
    if (!line.uomId)
      throw new PurchaseRequestError(`UOM baris ${index + 1} wajib dipilih.`);
    const quantity = normalizedDecimal(
      line.quantity,
      `Quantity baris ${index + 1}`,
      true,
    );
    const estimatedUnitCost = normalizedDecimal(
      line.estimatedUnitCost || "0",
      `Estimated Unit Cost baris ${index + 1}`,
    );
    const required = line.requiredDate
      ? date(line.requiredDate, `Required Date baris ${index + 1}`)
      : null;
    return {
      ...line,
      description,
      quantity,
      estimatedUnitCost,
      estimatedAmount: multiplyRequisitionDecimal(quantity, estimatedUnitCost),
      requiredDate: required,
    };
  });
  return { requisitionDate, requiredDate, lines };
}

 export async function loadPurchaseRequisitionOptions(companyId: string) {
  const [
    branches,
    costCenters,
    items,
    uoms,
    warehouses,
    requests,
    requestLines,
    links,
    users,
    currencies,
  ] = await Promise.all([
    p.Branch.where({ companyId, isActive: true }).all(),
    p.CostCenter.where({ companyId, isActive: true }).all(),
    p.InventoryItem.where({ isActive: true }).all(),
    p.UnitOfMeasure.where({ isActive: true }).all(),
    p.Warehouse.where({ isActive: true }).all(),
    p.PurchaseRequest.where({ companyId, status: "APPROVED" }).all(),
    p.PurchaseRequestLine.where({}).all(),
    p.PurchaseRequisitionRequestLine.where({}).all(),
    p.AppUser.where({}).all(),
    p.Currency.where({}).all(),
  ]);

  const approvedIds = new Set(requests.map((r) => r.id));
  const requestMap = new Map(requests.map((r) => [r.id, r]));
  const branchMap = new Map(branches.map((x) => [x.id, x]));
  const warehouseMap = new Map(warehouses.map((x) => [x.id, x]));
  const centerMap = new Map(costCenters.map((x) => [x.id, x]));
  const userMap = new Map(users.map((x) => [x.id, x]));

  const itemMap = new Map(items.map((x) => [x.id, x]));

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

    uoms: uoms.map((x) => ({
      id: x.id,
      label: `${x.uomCode} - ${x.uomName}`,
    })),

    warehouses: warehouses
      .filter((x) => branches.some((b) => b.id === x.branchId))
      .map((x) => ({
        id: x.id,
        branchId: x.branchId,
        label: `${x.warehouseCode} - ${x.warehouseName}`,
      })),

    // Currency options
    currencies: currencies
      .sort((a, b) =>
        a.currencyCode.localeCompare(b.currencyCode),
      )
      .map((currency) => ({
        id: currency.id,
        code: currency.currencyCode,
        label: currency.currencyName,
      })),

    sourceLines: requestLines
      .filter((line) => approvedIds.has(line.purchaseRequestId))
      .map((line) => {
        const request = requestMap.get(line.purchaseRequestId)!;

        const allocated = links
          .filter(
            (link) =>
              link.requestLineId === line.id && !link.cancelledAt,
          )
          .reduce(
            (sum, link) => sum + requisitionScaled(link.quantity),
            0n,
          );

        const remaining =
          requisitionScaled(line.quantity) -
          allocated -
          requisitionScaled(line.cancelledQuantity);

        const remainingText = requisitionFromScaled(
          remaining > 0n ? remaining : 0n,
        );

        const branch = line.branchId
          ? branchMap.get(line.branchId)
          : null;

        const warehouse = line.warehouseId
          ? warehouseMap.get(line.warehouseId)
          : null;

        const requestedBy = request.requestedById
          ? userMap.get(request.requestedById)
          : null;

        const costCenter = request.costCenterId
          ? centerMap.get(request.costCenterId)
          : null;

        const inventoryItem = line.inventoryItemId
          ? itemMap.get(line.inventoryItemId)
          : null;

        return {
          id: line.id,
          requestNumber: request.requestNumber,
          requestDate: dateText(request.requestDate),
          requestRequiredDate: dateText(request.requiredDate),
          requestDescription: request.description ?? "",

          requestedBy: requestedBy?.fullName ?? "—",

          costCenterLabel: costCenter
            ? `${costCenter.costCenterCode} - ${costCenter.costCenterName}`
            : "—",

          lineNumber: line.lineNumber,

          label: `${request.requestNumber} / Line ${line.lineNumber} — ${line.description}`,

          remaining: remainingText,
          requestedQuantity: String(line.quantity),

          branchId: line.branchId ?? "",
          branchLabel: branch
            ? `${branch.branchCode} - ${branch.branchName}`
            : "—",

          warehouseId: line.warehouseId ?? "",
          warehouseLabel: warehouse
            ? `${warehouse.warehouseCode} - ${warehouse.warehouseName}`
            : "—",

          inventoryItemId: line.inventoryItemId ?? "",

          itemLabel: inventoryItem
            ? `${inventoryItem.itemCode} - ${inventoryItem.itemName}`
            : "Non-inventory item",

          description: line.description,
          quantity: remainingText,
          uomId: line.uomId,
          requiredDate: dateText(line.requiredDate),
          estimatedUnitCost: String(line.estimatedUnitCost),
        };
      }),
  };
}

export async function createPurchaseRequisition(
  companyId: string,
  input: PurchaseRequisitionInput,
) {
  const normalized = validateRequisitionInput(input);
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;
    const company = await q.Company.where({ id: companyId })
      .forUpdate()
      .first();
    if (!company)
      throw new PurchaseRequestError("Company tidak ditemukan.", "NOT_FOUND");
    if (
      input.branchId &&
      !(await q.Branch.where({
        id: input.branchId,
        companyId,
        isActive: true,
      }).first())
    )
      throw new PurchaseRequestError("Branch header tidak valid.");
    if (
      input.costCenterId &&
      !(await q.CostCenter.where({
        id: input.costCenterId,
        companyId,
        isActive: true,
      }).first())
    )
      throw new PurchaseRequestError("Cost Center tidak valid.");
    const requests = await q.PurchaseRequisition.where({ companyId }).all();
    const prefix = `RQ-${new Date().getUTCFullYear()}-`;
    const max = requests.reduce((n, row) => {
      const value = row.requisitionNumber.startsWith(prefix)
        ? Number(row.requisitionNumber.slice(prefix.length))
        : 0;
      return Number.isSafeInteger(value) ? Math.max(n, value) : n;
    }, 0);
    const currencyId =
      company.baseCurrencyId ?? (await q.Currency.where({ currencyCode: "IDR" }).first())?.id;
    if (!currencyId)
      throw new PurchaseRequestError("Base currency company belum dikonfigurasi.");
    const header = await q.PurchaseRequisition.create({
      companyId,
      currencyId,
      requisitionNumber: `${prefix}${String(max + 1).padStart(5, "0")}`,
      requisitionDate: normalized.requisitionDate as never,
      requiredDate: normalized.requiredDate as never,
      costCenterId: input.costCenterId,
      description: input.description.trim() || null,
      status: "DRAFT",
    });
    for (const [index, line] of normalized.lines.entries()) {
      await assertLocation(
        orm,
        companyId,
        line,
        `baris ${index + 1}`,
        line.inventoryItemId,
      );
      const uom = await q.UnitOfMeasure.where({
        id: line.uomId,
        isActive: true,
      }).first();
      if (!uom)
        throw new PurchaseRequestError(`UOM baris ${index + 1} tidak valid.`);
      if (line.inventoryItemId) {
        const item = await q.InventoryItem.where({
          id: line.inventoryItemId,
          isActive: true,
        }).first();
        if (!item)
          throw new PurchaseRequestError(
            `Item baris ${index + 1} tidak valid.`,
          );
        if (
          item.baseUomId !== line.uomId &&
          !(await q.ItemUomConversion.where({
            inventoryItemId: item.id,
            uomId: line.uomId,
            isActive: true,
          }).first())
        )
          throw new PurchaseRequestError(
            `UOM baris ${index + 1} tidak memiliki konversi untuk item tersebut.`,
          );
      }
      const created = await q.PurchaseRequisitionLine.create({
        requisitionId: header.id,
        lineNumber: index + 1,
        inventoryItemId: line.inventoryItemId,
        description: line.description,
        quantity: new BigNumber(line.quantity),
        uomId: line.uomId,
        requiredDate: line.requiredDate as never,
        estimatedUnitCost: new BigNumber(line.estimatedUnitCost),
        estimatedAmount: new BigNumber(line.estimatedAmount),
        status: "OPEN",
        branchId: line.branchId!,
        warehouseId: line.warehouseId!,
      });
      if (line.sourceRequestLineId) {
        const source = await q.PurchaseRequestLine.where({
          id: line.sourceRequestLineId,
        })
          .forUpdate()
          .first();
        const request =
          source &&
          (await q.PurchaseRequest.where({
            id: source.purchaseRequestId,
            companyId,
          })
            .forUpdate()
            .first());
        if (!source || !request || request.status !== "APPROVED")
          throw new PurchaseRequestError(
            `Sumber PR baris ${index + 1} tidak valid atau belum Approved.`,
          );
        if (
          source.inventoryItemId !== line.inventoryItemId ||
          source.uomId !== line.uomId ||
          source.branchId !== line.branchId ||
          source.warehouseId !== line.warehouseId
        )
          throw new PurchaseRequestError(
            `Item, UOM, Branch, dan Warehouse baris ${index + 1} harus sama dengan sumber PR.`,
          );
        const existingLinks = await q.PurchaseRequisitionRequestLine.where({
          requestLineId: source.id,
        }).all();
        const allocated = existingLinks
          .filter((link) => !link.cancelledAt)
          .reduce((sum, link) => sum + requisitionScaled(link.quantity), 0n);
        const remaining =
          requisitionScaled(source.quantity) -
          allocated -
          requisitionScaled(source.cancelledQuantity);
        if (requisitionScaled(line.quantity) > remaining)
          throw new PurchaseRequestError(
            `Alokasi sumber PR baris ${index + 1} melebihi sisa ${requisitionFromScaled(remaining > 0n ? remaining : 0n)}.`,
          );
        await q.PurchaseRequisitionRequestLine.create({
          requisitionLineId: created.id,
          requestLineId: source.id,
          quantity: new BigNumber(line.quantity),
        });
        await syncLineFulfillment(orm, source.id);
      }
    }
    return header.id;
  });
}

export async function updatePurchaseRequisition(
  companyId: string,
  id: string,
  input: PurchaseRequisitionInput,
) {
  const normalized = validateRequisitionInput(input);
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;
    const header = await q.PurchaseRequisition.where({ id, companyId })
      .forUpdate()
      .first();
    if (!header)
      throw new PurchaseRequestError(
        "Purchase Requisition tidak ditemukan.",
        "NOT_FOUND",
      );
    if (header.status !== "DRAFT" && header.status !== "REJECTED")
      throw new PurchaseRequestError(
        "Hanya Draft atau Rejected yang dapat diedit.",
      );
    const oldLines = await q.PurchaseRequisitionLine.where({
      requisitionId: id,
    }).all();
    const oldIds = new Set(oldLines.map((line) => line.id));
    const submittedIds = normalized.lines.flatMap((line) =>
      line.id ? [line.id] : [],
    );
    if (
      new Set(submittedIds).size !== submittedIds.length ||
      submittedIds.some((lineId) => !oldIds.has(lineId))
    )
      throw new PurchaseRequestError(
        "Baris dokumen tidak valid. Muat ulang halaman.",
        "CONFLICT",
      );
    for (const line of oldLines) {
      if (
        (await q.RequestForQuotationLine.where({
          requisitionLineId: line.id,
        }).first()) ||
        (await q.PurchaseOrderLine.where({
          requisitionLineId: line.id,
        }).first())
      )
        throw new PurchaseRequestError(
          "Requisition sudah digunakan RFQ/PO dan tidak dapat diedit.",
        );
    }
    if (
      input.branchId &&
      !(await q.Branch.where({
        id: input.branchId,
        companyId,
        isActive: true,
      }).first())
    )
      throw new PurchaseRequestError("Branch header tidak valid.");
    if (
      input.costCenterId &&
      !(await q.CostCenter.where({
        id: input.costCenterId,
        companyId,
        isActive: true,
      }).first())
    )
      throw new PurchaseRequestError("Cost Center tidak valid.");
    await q.PurchaseRequisition.where({ id, companyId }).updateFirst({
      requisitionDate: normalized.requisitionDate as never,
      requiredDate: normalized.requiredDate as never,
      costCenterId: input.costCenterId,
      description: input.description.trim() || null,
    });
    const retained = new Set(submittedIds);
    for (const old of oldLines.filter((line) => !retained.has(line.id))) {
      const links = await q.PurchaseRequisitionRequestLine.where({
        requisitionLineId: old.id,
      }).all();
      for (const link of links.filter((x) => !x.cancelledAt)) {
        await q.PurchaseRequisitionRequestLine.where({
          id: link.id,
        }).updateFirst({
          cancelledAt: new Date(),
          cancelReason: "Removed during requisition edit",
        });
        await syncLineFulfillment(orm, link.requestLineId);
      }
      await q.PurchaseRequisitionLine.where({ id: old.id }).updateFirst({
        status: "CANCELLED",
      });
    }
    let nextLine = oldLines.reduce(
      (max, line) => Math.max(max, line.lineNumber),
      0,
    );
    for (const [index, line] of normalized.lines.entries()) {
      await assertLocation(
        orm,
        companyId,
        line,
        `baris ${index + 1}`,
        line.inventoryItemId,
      );
      if (
        !(await q.UnitOfMeasure.where({
          id: line.uomId,
          isActive: true,
        }).first())
      )
        throw new PurchaseRequestError(`UOM baris ${index + 1} tidak valid.`);
      if (line.inventoryItemId) {
        const item = await q.InventoryItem.where({
          id: line.inventoryItemId,
          isActive: true,
        }).first();
        if (!item)
          throw new PurchaseRequestError(
            `Item baris ${index + 1} tidak valid.`,
          );
        if (
          item.baseUomId !== line.uomId &&
          !(await q.ItemUomConversion.where({
            inventoryItemId: item.id,
            uomId: line.uomId,
            isActive: true,
          }).first())
        )
          throw new PurchaseRequestError(
            `UOM baris ${index + 1} tidak memiliki konversi untuk item tersebut.`,
          );
      }
      const data = {
        inventoryItemId: line.inventoryItemId,
        description: line.description,
        quantity: new BigNumber(line.quantity),
        uomId: line.uomId,
        requiredDate: line.requiredDate as never,
        estimatedUnitCost: new BigNumber(line.estimatedUnitCost),
        estimatedAmount: new BigNumber(line.estimatedAmount),
        branchId: line.branchId!,
        warehouseId: line.warehouseId!,
        status: "OPEN" as const,
      };
      let target;
      if (line.id) {
        target = oldLines.find((old) => old.id === line.id)!;
        await q.PurchaseRequisitionLine.where({ id: target.id }).updateFirst(
          data,
        );
      } else {
        target = await q.PurchaseRequisitionLine.create({
          requisitionId: id,
          lineNumber: ++nextLine,
          ...data,
        });
      }
      const oldLinks = await q.PurchaseRequisitionRequestLine.where({
        requisitionLineId: target.id,
      }).all();
      const activeLinks = oldLinks.filter((link) => !link.cancelledAt);
      const activeLink = activeLinks[0];
      if (
        activeLinks.length > 1 &&
        line.sourceRequestLineId !== activeLink?.requestLineId
      )
        throw new PurchaseRequestError(
          `Baris ${index + 1} menggabungkan beberapa sumber PR. Ubah sumbernya melalui proses alokasi, bukan edit satu sumber.`,
        );
      if (
        activeLinks.length > 1 &&
        requisitionScaled(line.quantity) !==
          activeLinks.reduce(
            (sum, link) => sum + requisitionScaled(link.quantity),
            0n,
          )
      )
        throw new PurchaseRequestError(
          `Quantity baris ${index + 1} yang menggabungkan beberapa sumber PR tidak dapat diubah dari form edit.`,
        );
      if (activeLink && activeLink.requestLineId !== line.sourceRequestLineId) {
        await q.PurchaseRequisitionRequestLine.where({
          id: activeLink.id,
        }).updateFirst({
          cancelledAt: new Date(),
          cancelReason: "Source changed during requisition edit",
        });
        await syncLineFulfillment(orm, activeLink.requestLineId);
      }
      if (line.sourceRequestLineId) {
        const source = await q.PurchaseRequestLine.where({
          id: line.sourceRequestLineId,
        })
          .forUpdate()
          .first();
        const request =
          source &&
          (await q.PurchaseRequest.where({
            id: source.purchaseRequestId,
            companyId,
          })
            .forUpdate()
            .first());
        if (!source || !request || request.status !== "APPROVED")
          throw new PurchaseRequestError(
            `Sumber PR baris ${index + 1} tidak valid.`,
          );
        if (
          source.inventoryItemId !== line.inventoryItemId ||
          source.uomId !== line.uomId ||
          source.branchId !== line.branchId ||
          source.warehouseId !== line.warehouseId
        )
          throw new PurchaseRequestError(
            `Data baris ${index + 1} harus sama dengan sumber PR.`,
          );
        const links = await q.PurchaseRequisitionRequestLine.where({
          requestLineId: source.id,
        }).all();
        const allocated = links
          .filter(
            (link) => !link.cancelledAt && link.requisitionLineId !== target.id,
          )
          .reduce((sum, link) => sum + requisitionScaled(link.quantity), 0n);
        const remaining =
          requisitionScaled(source.quantity) -
          allocated -
          requisitionScaled(source.cancelledQuantity);
        if (requisitionScaled(line.quantity) > remaining)
          throw new PurchaseRequestError(
            `Alokasi sumber PR baris ${index + 1} melebihi sisa ${requisitionFromScaled(remaining > 0n ? remaining : 0n)}.`,
          );
        if (activeLinks.length > 1) {
          // Existing grouped allocation is retained unchanged; its total was validated above.
        } else if (activeLink && activeLink.requestLineId === source.id) {
          await q.PurchaseRequisitionRequestLine.where({
            id: activeLink.id,
          }).updateFirst({ quantity: new BigNumber(line.quantity) });
        } else {
          const historical = await q.PurchaseRequisitionRequestLine.where({
            requisitionLineId: target.id,
            requestLineId: source.id,
          }).first();
          if (historical)
            throw new PurchaseRequestError(
              `Sumber PR yang pernah dibatalkan pada baris ${index + 1} tidak dapat dipakai ulang. Tambahkan baris baru untuk sumber tersebut.`,
            );
          await q.PurchaseRequisitionRequestLine.create({
            requisitionLineId: target.id,
            requestLineId: source.id,
            quantity: new BigNumber(line.quantity),
          });
        }
        await syncLineFulfillment(orm, source.id);
      }
    }
    return id;
  });
}
