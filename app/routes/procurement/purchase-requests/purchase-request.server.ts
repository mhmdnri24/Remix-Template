import { db } from "../../../../src/prisma/db";
import { submitForApproval } from "../../../.server/approval-engine/approval-engine.server";
import type { ApprovalDocumentAdapter } from "../../../.server/approval-engine/approval-engine.types";
import { BigNumber } from "bignumber.js";
import { PurchaseRequestError } from "../../../.server/procurement/errors";
import {
  fromScaled,
  headerFulfillment,
  lineFulfillment,
  toScaled,
} from "../../../.server/procurement/fulfillment";
import { assertLocation } from "../../../.server/procurement/location.server";

export { PurchaseRequestError };

const p = db.orm.public;
const DOCUMENT_TYPE = "PURCHASE_REQUEST" as const;

export type PurchaseRequestLineInput = {
  id?: string | null;
  branchId: string | null;
  warehouseId: string | null;
  inventoryItemId: string | null;
  description: string;
  quantity: string;
  uomId: string;
  requiredDate: string | null;
  estimatedUnitCost: string;
};
type NormalizedLine = {
  id: string | null;
  branchId: string | null;
  warehouseId: string | null;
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
  costCenterId: string | null;
  departmentId: string | null;
  requestClassId: string | null;
  currencyId: string | null;
  description: string;
  lines: PurchaseRequestLineInput[];
};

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
      id: line.id || null,
      branchId: line.branchId || null,
      warehouseId: line.warehouseId || null,
      inventoryItemId: line.inventoryItemId || null,
      description,
      quantity,
      uomId: line.uomId,
      requiredDate: itemRequiredDate,
      estimatedUnitCost,
      estimatedAmount: multiplyDecimal(quantity, estimatedUnitCost),
    };
  });
  const estimatedTotalCost = addDecimals(
    lines.map((line) => line.estimatedAmount),
  );
  return { requestDate, requiredDate, lines, estimatedTotalCost };
}

async function validateRelations(
  companyId: string,
  input: PurchaseRequestInput,
) {
  if (input.departmentId) {
    const department = await p.Department.where({
      id: input.departmentId,
      companyId,
      isActive: true,
    }).first();
    if (!department)
      throw new PurchaseRequestError(
        "Department tidak ditemukan, tidak aktif, atau bukan milik company aktif.",
      );
  }
  if (input.currencyId) {
    const currency = await p.Currency.where({
      id: input.currencyId,
      isActive: true,
    }).first();
    if (!currency)
      throw new PurchaseRequestError(
        "Currency tidak ditemukan atau tidak aktif.",
      );
  }
  // requestClassId is retained as a nullable contract scalar. This project snapshot
  // does not contain a PurchaseRequestClass model/master to validate against.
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
  for (const [index, line] of input.lines.entries()) {
    await assertLocation(
      db.orm,
      companyId,
      line,
      `baris ${index + 1}`,
      line.inventoryItemId,
    );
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
      if (
        item.baseUomId !== line.uomId &&
        !(await p.ItemUomConversion.where({
          inventoryItemId: item.id,
          uomId: line.uomId,
          isActive: true,
        }).first())
      )
        throw new PurchaseRequestError(
          `UOM baris ${index + 1} tidak memiliki konversi untuk item tersebut.`,
        );
    }
  }
}

export async function loadPurchaseRequestOptions(companyId: string) {
  const [
    branches,
    costCenters,
    departments,
    currencies,
    items,
    uoms,
    allWarehouses,
    requestClasses,
  ] = await Promise.all([
    p.Branch.where({ companyId, isActive: true }).all(),
    p.CostCenter.where({ companyId, isActive: true }).all(),
    p.Department.where({ companyId, isActive: true }).all(),
    p.Currency.where({ isActive: true }).all(),
    p.InventoryItem.where({ isActive: true }).all(),
    p.UnitOfMeasure.where({ isActive: true }).all(),
    p.Warehouse.where({ isActive: true }).all(),
    await p.PurchaseRequestClass.where({
      companyId,
      isActive: true,
    }).all(),
  ]);
  const branchIds = new Set<string>(branches.map((x) => x.id));
  return {
    warehouses: allWarehouses
      .filter((x) => branchIds.has(x.branchId))
      .map((x) => ({
        id: x.id,
        branchId: x.branchId,
        label: `${x.warehouseCode} - ${x.warehouseName}`,
      })),
    requestClasses: requestClasses.map((item) => ({
      id: item.id,
      label: `${item.code} - ${item.name}`,
    })),
    branches: branches.map((x) => ({
      id: x.id,
      label: `${x.branchCode} - ${x.branchName}`,
    })),
    costCenters: costCenters.map((x) => ({
      id: x.id,
      label: `${x.costCenterCode} - ${x.costCenterName}`,
    })),
    departments: departments.map((x) => ({
      id: x.id,
      label: `${x.departmentCode} - ${x.departmentName}`,
    })),
    currencies: currencies.map((x) => ({
      id: x.id,
      label: `${x.currencyCode} - ${x.currencyName}`,
      code: x.currencyCode,
      symbol: x.symbol ?? x.currencyCode,
      decimalPlaces: x.decimalPlaces,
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
  const [requests, branches, centers, departments, currencies, users] =
    await Promise.all([
      p.PurchaseRequest.where({ companyId }).all(),
      p.Branch.where({ companyId }).all(),
      p.CostCenter.where({ companyId }).all(),
      p.Department.where({ companyId }).all(),
      p.Currency.where({}).all(),
      p.AppUser.where({}).all(),
    ]);
  const [lines, cycles] = await Promise.all([
    p.PurchaseRequestLine.where((l) =>
      l.purchaseRequestId.in(requests.map((r) => r.id)),
    ).all(),
    p.ApprovalCycle.where({ companyId, documentType: DOCUMENT_TYPE }).all(),
  ]);
  const branchMap = new Map(branches.map((x) => [x.id, x]));
  const centerMap = new Map(centers.map((x) => [x.id, x]));
  const departmentMap = new Map(departments.map((x) => [x.id, x]));
  const currencyMap = new Map(currencies.map((x) => [x.id, x]));
  const userMap = new Map(users.map((x) => [x.id, x]));
  return requests
    .map((row) => {
      const requestLines = lines.filter(
        (line) => line.purchaseRequestId === row.id,
      );
      const total = String(row.estimatedTotalCost);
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
        branch:
          [
            ...new Set(
              requestLines
                .map((line) => branchMap.get(line?.branchId ?? "")?.branchName)
                .filter(Boolean),
            ),
          ].join(", ") || "—",
        costCenter: row.costCenterId
          ? (centerMap.get(row.costCenterId)?.costCenterName ?? "—")
          : "—",
        departmentId: row.departmentId ?? null,
        department: row.departmentId
          ? (departmentMap.get(row.departmentId)?.departmentName ?? "—")
          : "—",
        requestClassId: row.requestClassId ?? null,
        currencyId: row.currencyId ?? null,
        currencyCode: row.currencyId
          ? (currencyMap.get(row.currencyId)?.currencyCode ?? "—")
          : null,
        currencyDecimalPlaces: row.currencyId
          ? (currencyMap.get(row.currencyId)?.decimalPlaces ?? 2)
          : 2,
        description: row.description ?? "",
        estimatedTotalCost: String(row.estimatedTotalCost),
        totalItems: requestLines.length,
        estimatedAmount: total,
        status: row.status,
        fulfillment: headerFulfillment(
          requestLines.map((l) => l.fulfillmentStatus),
        ),
        createdAt: row.createdAt.toISOString().slice(0, 10),
        approvalStatus: latestCycle?.status ?? null,
      };
    })
    .sort((a, b) => (b.requestDate ?? "").localeCompare(a.requestDate ?? ""));
}

export async function getPurchaseRequest(companyId: string, id: string) {
  const row = await p.PurchaseRequest.where({ id, companyId }).first();
  if (!row) return null;
  const [
    lines,
    branches,
    centers,
    departments,
    currencies,
    users,
    cycles,
    requestClasses,
  ] = await Promise.all([
    p.PurchaseRequestLine.where({ purchaseRequestId: id }).all(),
    p.Branch.where({ companyId }).all(),
    p.CostCenter.where({ companyId }).all(),
    p.Department.where({ companyId }).all(),
    p.Currency.where({}).all(),
    p.AppUser.where({}).all(),
    p.ApprovalCycle.where({
      companyId,
      documentType: DOCUMENT_TYPE,
      documentId: id,
    }).all(),
    // p.Warehouse.where({ isActive: true }).all(),
    p.PurchaseRequestClass.where({
      companyId,
      isActive: true,
    }).all(),
  ]);
  // console.log(requestClasses, "requestClasses");
  const items = await p.InventoryItem.where({}).all();
  const uoms = await p.UnitOfMeasure.where({}).all();
  const warehouses = await p.Warehouse.where({}).all();
  const links = await p.PurchaseRequisitionRequestLine.where((l) =>
    l.requestLineId.in(lines.map((x) => x.id)),
  ).all();
  const reqLines = await p.PurchaseRequisitionLine.where((l) =>
    l.id.in(links.map((x) => x.requisitionLineId)),
  ).all();
  const reqs = await p.PurchaseRequisition.where((r) =>
    r.id.in(reqLines.map((x) => x.requisitionId)),
  ).all();
  const allocations = links.map((link) => {
    const reqLine = reqLines.find((x) => x.id === link.requisitionLineId)!;
    const req = reqs.find((x) => x.id === reqLine.requisitionId)!;
    return {
      id: link.id,
      requestLineId: link.requestLineId,
      lineNumber: lines.find((x) => x.id === link.requestLineId)!.lineNumber,
      requisitionId: req.id,
      requisitionNumber: req.requisitionNumber,
      requisitionStatus: req.status,
      quantity: fromScaled(toScaled(link.quantity)),
      active: !link.cancelledAt,
      createdAt: link.createdAt.toISOString().slice(0, 10),
      cancelReason: link.cancelReason,
    };
  });
  return {
    id: row.id,
    requestNumber: row.requestNumber,
    requestDate: dateText(row.requestDate),
    requiredDate: dateText(row.requiredDate),
    requestedById: row.requestedById,
    requester: row.requestedById
      ? (users.find((x) => x.id === row.requestedById)?.fullName ?? "—")
      : "—",

    costCenterId: row.costCenterId,
    costCenter:
      centers.find((x) => x.id === row.costCenterId)?.costCenterName ?? "—",
    departmentId: row.departmentId ?? null,
    department:
      departments.find((x) => x.id === row.departmentId)?.departmentName ?? "—",
    requestClass:
      requestClasses.find((x) => x.id === row.requestClassId)?.name ??
      "—",
    requestClassId: row.requestClassId ?? null,
    currencyId: row.currencyId ?? null,
    currency: currencies.find((x) => x.id === row.currencyId)
      ? {
          id: row.currencyId,
          currencyCode: currencies.find((x) => x.id === row.currencyId)!
            .currencyCode,
          currencyName: currencies.find((x) => x.id === row.currencyId)!
            .currencyName,
          symbol: currencies.find((x) => x.id === row.currencyId)!.symbol,
          decimalPlaces: currencies.find((x) => x.id === row.currencyId)!
            .decimalPlaces,
        }
      : null,
    description: row.description ?? "",
    estimatedTotalCost: String(row.estimatedTotalCost),
    status: row.status,
    submittedAt: row.submittedAt?.toISOString() ?? null,
    approvedAt: row.approvedAt?.toISOString() ?? null,
    approvedBy: users.find((x) => x.id === row.approvedById)?.fullName ?? null,
    fulfillment: headerFulfillment(lines.map((l) => l.fulfillmentStatus)),
    allocations,
    createdAt: row.createdAt.toISOString(),
    lines: lines
      .sort((a, b) => a.lineNumber - b.lineNumber)
      .map((line) => {
        const item = items.find((x) => x.id === line.inventoryItemId);
        const uom = uoms.find((x) => x.id === line.uomId);
        const mine = allocations.filter(
          (a) => a.requestLineId === line.id && a.active,
        );
        const allocatedQty = mine.reduce(
          (sum, a) => sum + toScaled(a.quantity),
          0n,
        );
        const cancelledQty = toScaled(line.cancelledQuantity);
        const requestedQty = toScaled(String(line.quantity));
        return {
          id: line.id,
          lineNumber: line.lineNumber,
          inventoryItemId: line.inventoryItemId,
          uomId: line.uomId,
          branchId: line.branchId,
          warehouseId: line.warehouseId,
          branch:
            branches.find((x) => x.id === line.branchId)?.branchName ?? "—",
          warehouse:
            warehouses.find((x) => x.id === line.warehouseId)?.warehouseName ??
            "—",
          inventoryItem: item ? `${item.itemCode} - ${item.itemName}` : "—",
          description: line.description,
          quantity: String(line.quantity),
          uom: uom?.uomCode ?? "—",
          requiredDate: dateText(line.requiredDate),
          estimatedUnitCost: String(line.estimatedUnitCost),
          estimatedAmount: String(line.estimatedAmount),
          allocatedQuantity: fromScaled(allocatedQty),
          cancelledQuantity: fromScaled(cancelledQty),
          remainingQuantity: fromScaled(
            requestedQty - allocatedQty - cancelledQty,
          ),
          fulfillment: lineFulfillment(
            requestedQty,
            allocatedQty,
            cancelledQty,
          ),
          requisitions:
            [...new Set(mine.map((a) => a.requisitionNumber))].join(", ") ||
            "—",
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

      costCenterId: input.costCenterId,
      departmentId: input.departmentId,
      requestClassId: input.requestClassId,
      currencyId: input.currencyId,
      description: input.description.trim() || null,
      estimatedTotalCost: new BigNumber(normalized.estimatedTotalCost),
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
        branchId: line.branchId,
        warehouseId: line.warehouseId,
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

      costCenterId: input.costCenterId,
      departmentId: input.departmentId,
      requestClassId: input.requestClassId,
      currencyId: input.currencyId,
      description: input.description.trim() || null,
      estimatedTotalCost: new BigNumber(normalized.estimatedTotalCost),
    });

    await assertNoPendingCycle(
      tx.orm as unknown as typeof db.orm,
      companyId,
      id,
    );

    const oldLines = await tx.orm.public.PurchaseRequestLine.where({
      purchaseRequestId: id,
    }).all();
    const oldById = new Map(oldLines.map((l) => [l.id as string, l]));
    const keptIds = normalized.lines.flatMap((l) => (l.id ? [l.id] : []));
    if (
      new Set(keptIds).size !== keptIds.length ||
      keptIds.some((x) => !oldById.has(x))
    )
      throw new PurchaseRequestError(
        "Line tidak valid. Muat ulang dokumen.",
        "CONFLICT",
      );

    for (const line of oldLines.filter((l) => !keptIds.includes(l.id))) {
      if (
        await tx.orm.public.PurchaseRequisitionRequestLine.where({
          requestLineId: line.id,
        }).first()
      )
        throw new PurchaseRequestError(
          `Baris ${line.lineNumber} memiliki riwayat alokasi dan tidak dapat dihapus.`,
        );
      await tx.orm.public.PurchaseRequestLine.where({
        id: line.id,
      }).deleteFirst();
    }

    let lineNumber = oldLines.reduce(
      (max, l) => Math.max(max, l.lineNumber),
      0,
    );
    for (const line of normalized.lines) {
      const data = {
        inventoryItemId: line.inventoryItemId,
        description: line.description,
        uomId: line.uomId,
        branchId: line.branchId,
        warehouseId: line.warehouseId,
        requiredDate: line.requiredDate,
        quantity: new BigNumber(line.quantity),
        estimatedUnitCost: new BigNumber(line.estimatedUnitCost),
        estimatedAmount: new BigNumber(line.estimatedAmount),
      };
      const old = line.id ? oldById.get(line.id) : undefined;
      if (!old) {
        await tx.orm.public.PurchaseRequestLine.create({
          ...data,
          purchaseRequestId: id,
          lineNumber: ++lineNumber,
          status: "OPEN",
        });
        continue;
      }
      const links = await tx.orm.public.PurchaseRequisitionRequestLine.where({
        requestLineId: old.id,
      }).all();
      const allocated = links
        .filter((l) => !l.cancelledAt)
        .reduce((s, l) => s + toScaled(l.quantity), 0n);
      if (
        allocated > 0n &&
        (old.inventoryItemId !== line.inventoryItemId ||
          old.uomId !== line.uomId ||
          old.branchId !== line.branchId ||
          old.warehouseId !== line.warehouseId)
      )
        throw new PurchaseRequestError(
          `Baris ${old.lineNumber} sudah dialokasikan: item, UOM, dan lokasi terkunci.`,
        );
      if (toScaled(line.quantity) < allocated + toScaled(old.cancelledQuantity))
        throw new PurchaseRequestError(
          `Quantity baris ${old.lineNumber} lebih kecil dari yang sudah dialokasikan/dibatalkan.`,
        );
      await tx.orm.public.PurchaseRequestLine.where({ id: old.id }).updateFirst(
        {
          ...data,
          fulfillmentStatus: lineFulfillment(
            toScaled(line.quantity),
            allocated,
            toScaled(old.cancelledQuantity),
          ),
        },
      );
    }

    return id;
  });
}

async function assertNoPendingCycle(
  orm: typeof db.orm,
  companyId: string,
  id: string,
) {
  const pending = await orm.public.ApprovalCycle.where({
    companyId,
    documentType: DOCUMENT_TYPE,
    documentId: id,
    status: "PENDING",
  }).first();
  if (pending)
    throw new PurchaseRequestError(
      "Dokumen masih dalam proses approval.",
      "CONFLICT",
    );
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
    await assertNoPendingCycle(
      tx.orm as unknown as typeof db.orm,
      companyId,
      id,
    );
    const lines = await tx.orm.public.PurchaseRequestLine.where({
      purchaseRequestId: id,
    }).all();
    for (const line of lines) {
      if (
        await tx.orm.public.PurchaseRequisitionRequestLine.where({
          requestLineId: line.id,
        }).first()
      )
        throw new PurchaseRequestError(
          "Dokumen memiliki riwayat alokasi dan tidak dapat dihapus.",
        );
      await tx.orm.public.PurchaseRequestLine.where({
        id: line.id,
      }).deleteFirst();
    }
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
        departmentId: row.departmentId ?? null,
        requestClassId: row.requestClassId ?? null,
        currencyId: row.currencyId ?? null,
        estimatedAmount: String(row.estimatedTotalCost),
        estimatedTotalCost: String(row.estimatedTotalCost),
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
  for (const line of lines)
    await assertLocation(
      db.orm,
      companyId,
      line,
      `baris ${line.lineNumber}`,
      line.inventoryItemId,
    );
  const result = await submitForApproval({
    companyId,
    actorUserId: userId,
    documentType: DOCUMENT_TYPE,
    documentId: id,
    adapter: approvalAdapter,
  });
  if (!result.success) {
    // Pulihkan dokumen bila cycle sudah dibuat tetapi update status sebelumnya gagal.
    const pending = await p.ApprovalCycle.where({
      companyId,
      documentType: DOCUMENT_TYPE,
      documentId: id,
      status: "PENDING",
    }).first();
    if (result.status !== "CONFLICT" || !pending)
      throw new PurchaseRequestError(result.message, result.status);
    await p.PurchaseRequest.where({ id, companyId }).updateFirst({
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

export async function cancelPurchaseRequest(
  companyId: string,
  userId: string,
  id: string,
) {
  await db.transaction(async (tx) => {
    // Lock company lebih dulu agar tidak berbalapan dengan proses alokasi.
    await tx.orm.public.Company.where({ id: companyId }).forUpdate().first();
    const row = await tx.orm.public.PurchaseRequest.where({ id, companyId })
      .forUpdate()
      .first();
    if (!row)
      throw new PurchaseRequestError(
        "Purchase Request tidak ditemukan.",
        "NOT_FOUND",
      );
    if (row.status !== "DRAFT" && row.status !== "APPROVED")
      throw new PurchaseRequestError(
        "Hanya Draft atau Approved tanpa alokasi yang dapat dibatalkan.",
      );
    await assertNoPendingCycle(
      tx.orm as unknown as typeof db.orm,
      companyId,
      id,
    );
    const lines = await tx.orm.public.PurchaseRequestLine.where({
      purchaseRequestId: id,
    }).all();
    for (const line of lines) {
      const links = await tx.orm.public.PurchaseRequisitionRequestLine.where({
        requestLineId: line.id,
      }).all();
      if (links.some((l) => !l.cancelledAt))
        throw new PurchaseRequestError(
          "Batalkan alokasi requisition terlebih dahulu.",
        );
    }
    for (const line of lines)
      await tx.orm.public.PurchaseRequestLine.where({
        id: line.id,
      }).updateFirst({
        fulfillmentStatus: "CANCELLED",
        cancelledQuantity: line.quantity,
        cancelledAt: new Date(),
        cancelledById: userId,
      });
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
