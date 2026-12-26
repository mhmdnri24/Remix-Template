import { BigNumber } from "bignumber.js";
import { db } from "../../../../src/prisma/db";
import { assertLocation } from "../../../.server/procurement/location.server";
import { PurchaseRequestError } from "../../../.server/procurement/errors";
import type { PurchaseReceiptInput } from "./purchase-receipt.schema";
import { postInventoryReceipt } from "../../../.server/inventory/inventory-receipt-post.server";
import { submitForApproval } from "../../../.server/approval-engine/approval-engine.server";
import {
  calculateProcurementProgress,
  type BillingState,
} from "../../../.server/procurement/procurement-progress.server";
import { purchaseReceiptApprovalAdapter } from "./purchase-receipt.adapter";

export { PurchaseRequestError };

const p = db.orm.public;
const DOCUMENT_TYPE = "PURCHASE_RECEIPT" as const;
const ELIGIBLE_PO_STATUSES = ["APPROVED", "PARTIALLY_RECEIVED"];

const dateText = (v: Date | string | null | undefined) =>
  v ? (v instanceof Date ? v : new Date(v)).toISOString().slice(0, 10) : null;

function toBn(raw: string, label: string, opts?: { positive?: boolean; nonNegative?: boolean }) {
  const normalized = raw.trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,6})?$/.test(normalized)) {
    throw new PurchaseRequestError(`${label} harus berupa angka desimal yang valid.`);
  }
  const bn = new BigNumber(normalized);
  if (opts?.positive && bn.lte(0)) {
    throw new PurchaseRequestError(`${label} harus lebih besar dari nol.`);
  }
  if (opts?.nonNegative && bn.lt(0)) {
    throw new PurchaseRequestError(`${label} tidak boleh negatif.`);
  }
  return bn;
}

function calcOpenQty(poLine: {
  quantity: unknown;
  receivedQuantity: unknown;
  returnedQuantity: unknown;
}) {
  return BigNumber.max(
    0,
    new BigNumber(String(poLine.quantity))
      .minus(String(poLine.receivedQuantity))
      .plus(String(poLine.returnedQuantity)),
  );
}

async function generateReceiptNumber(q: typeof db.orm.public, companyId: string) {
  const seq = await q.NumberingSequence.where({
    companyId,
    sequenceCode: "PURCHASE_RECEIPT",
    isActive: true,
  }).first();

  if (seq) {
    const next = BigInt(seq.nextNumber);
    const numStr = String(next).padStart(seq.paddingLength, "0");
    await q.NumberingSequence.where({ id: seq.id }).updateFirst({
      nextNumber: next + 1n,
    });
    return `${seq.prefix ?? "PR-"}${numStr}${seq.suffix ?? ""}`;
  }

  const existing = await q.PurchaseReceipt.where({ companyId }).all();
  const prefix = `PR-${new Date().getUTCFullYear()}-`;
  const max = existing.reduce((acc, r) => {
    const n = r.receiptNumber.startsWith(prefix) ? Number(r.receiptNumber.slice(prefix.length)) : 0;
    return Number.isSafeInteger(n) ? Math.max(acc, n) : acc;
  }, 0);
  return `${prefix}${String(max + 1).padStart(5, "0")}`;
}

async function generateInventoryReceiptNumber(q: typeof db.orm.public, companyId: string) {
  const seq = await q.NumberingSequence.where({
    companyId,
    sequenceCode: "INV_RECEIPT",
    isActive: true,
  }).first();

  if (seq) {
    const next = BigInt(seq.nextNumber);
    const numStr = String(next).padStart(seq.paddingLength, "0");
    await q.NumberingSequence.where({ id: seq.id }).updateFirst({
      nextNumber: next + 1n,
    });
    return `${seq.prefix ?? "IR-"}${numStr}${seq.suffix ?? ""}`;
  }

  const existing = await q.InventoryReceipt.where({ companyId }).all();
  const prefix = `IR-${new Date().getUTCFullYear()}-`;
  const max = existing.reduce((acc, r) => {
    const n = r.receiptNumber.startsWith(prefix) ? Number(r.receiptNumber.slice(prefix.length)) : 0;
    return Number.isSafeInteger(n) ? Math.max(acc, n) : acc;
  }, 0);
  return `${prefix}${String(max + 1).padStart(5, "0")}`;
}

async function resolveInventoryLocationId(
  q: typeof db.orm.public,
  inventoryItemId: string,
  warehouseId: string,
  preferredLocationId: string | null,
) {
  if (preferredLocationId) {
    const loc = await q.WarehouseLocation.where({
      id: preferredLocationId,
      warehouseId,
      isActive: true,
    }).first();
    if (loc) return loc.id;
  }

  const itemWh = await q.ItemWarehouse.where({
    inventoryItemId,
    warehouseId,
    isActive: true,
  }).first();
  if (itemWh?.defaultLocationId) {
    return itemWh.defaultLocationId;
  }

  const whLocations = await q.WarehouseLocation.where({
    warehouseId,
    isActive: true,
  }).all();
  const fallback =
    whLocations.find((l) => l.isDefault) ??
    whLocations.find((l) => l.locationType === "RECEIVING") ??
    whLocations[0];

  if (!fallback) {
    throw new PurchaseRequestError(
      `Tidak ada WarehouseLocation aktif untuk warehouse ${warehouseId}.`,
    );
  }
  return fallback.id;
}

async function syncDraftInventoryReceiptsFromPurchaseReceipt(
  orm: typeof db.orm,
  companyId: string,
  purchaseReceiptId: string,
  opts?: {
    receiptNumber?: string;
    receiptDate?: Date | string;
    description?: string | null;
    orderNumber?: string | null;
  },
) {
  const q = orm.public;

  const receipt = await q.PurchaseReceipt.where({ id: purchaseReceiptId, companyId }).first();
  if (!receipt) throw new PurchaseRequestError("Purchase Receipt tidak ditemukan.", "NOT_FOUND");

  const existingLinked = (
    await q.InventoryReceipt.where({ companyId, purchaseReceiptId }).all()
  ).filter((r) => r.status !== "CANCELLED");

  if (existingLinked.some((r) => r.status === "CONFIRMED" || r.status === "POSTED")) {
    throw new PurchaseRequestError(
      "Inventory Receipt terkait sudah CONFIRMED/POSTED; draft tidak dapat disinkronkan ulang.",
    );
  }

  for (const draftIr of existingLinked) {
    const oldLines = await q.InventoryReceiptLine.where({ inventoryReceiptId: draftIr.id }).all();
    for (const oldLine of oldLines) {
      await q.InventoryReceiptLine.where({ id: oldLine.id }).deleteFirst();
    }
    await q.InventoryReceipt.where({ id: draftIr.id, companyId }).deleteFirst();
  }

  const [lines, poLines] = await Promise.all([
    q.PurchaseReceiptLine.where({ purchaseReceiptId }).all(),
    q.PurchaseOrderLine.where({ purchaseOrderId: receipt.purchaseOrderId }).all(),
  ]);
  const poLineMap = new Map(poLines.map((l) => [l.id, l]));

  const eligibleLines = lines
    .filter((l) => {
      const itemId = l.inventoryItemId ?? poLineMap.get(l.purchaseOrderLineId)?.inventoryItemId;
      return Boolean(itemId) && new BigNumber(String(l.acceptedQuantity)).gt(0);
    })
    .sort((a, b) => a.lineNumber - b.lineNumber);

  const linesByWarehouse = new Map<string, typeof eligibleLines>();
  for (const line of eligibleLines) {
    const bucket = linesByWarehouse.get(line.warehouseId) ?? [];
    bucket.push(line);
    linesByWarehouse.set(line.warehouseId, bucket);
  }

  const createdIds: string[] = [];

  for (const [warehouseId, whLines] of linesByWarehouse.entries()) {
    const receiptNumber = await generateInventoryReceiptNumber(q, companyId);
    const irHeader = await q.InventoryReceipt.create({
      companyId,
      branchId: whLines[0].branchId,
      warehouseId,
      receiptNumber,
      receiptDate: (opts?.receiptDate ?? receipt.receiptDate) as never,
      sourceType: "PURCHASE_RECEIPT",
      sourceId: receipt.id,
      purchaseReceiptId: receipt.id,
      description:
        opts?.description ??
        receipt.description ??
        `Generated from Purchase Receipt ${opts?.receiptNumber ?? receipt.receiptNumber}${
          opts?.orderNumber ? ` (PO ${opts.orderNumber})` : ""
        }`,
      status: "DRAFT",
    });

    for (const [idx, line] of whLines.entries()) {
      const poLine = poLineMap.get(line.purchaseOrderLineId);
      const itemId = line.inventoryItemId ?? poLine?.inventoryItemId;
      if (!itemId) continue;

      await assertLocation(
        orm,
        companyId,
        { branchId: line.branchId, warehouseId },
        `baris ${idx + 1}`,
        itemId,
      );

      const locationId = await resolveInventoryLocationId(q, itemId, warehouseId, line.locationId);
      const qty = new BigNumber(String(line.acceptedQuantity));
      const unitCost = new BigNumber(String(line.unitCost ?? poLine?.unitPrice ?? 0));
      const totalCost = qty.times(unitCost).decimalPlaces(4, BigNumber.ROUND_HALF_UP);

      await q.InventoryReceiptLine.create({
        inventoryReceiptId: irHeader.id,
        lineNumber: idx + 1,
        sourceLineId: line.id,
        purchaseReceiptLineId: line.id,
        inventoryItemId: itemId,
        uomId: line.uomId,
        locationId,
        lotId: null,
        quantity: qty,
        unitCost,
        totalCost,
        description: line.description,
      });
    }

    createdIds.push(irHeader.id);
  }

  return createdIds;
}

export async function loadPurchaseOrderOpenLines(companyId: string, purchaseOrderId: string) {
  const po = await p.PurchaseOrder.where({ id: purchaseOrderId, companyId }).first();
  if (!po) throw new PurchaseRequestError("Purchase Order tidak ditemukan.", "NOT_FOUND");

  const [poLines, items, uoms, branches, warehouses, locations] = await Promise.all([
    p.PurchaseOrderLine.where({ purchaseOrderId }).all(),
    p.InventoryItem.where({}).all(),
    p.UnitOfMeasure.where({}).all(),
    p.Branch.where({ companyId }).all(),
    p.Warehouse.where({}).all(),
    p.WarehouseLocation.where({ isActive: true }).all(),
  ]);

  const itemMap = new Map(items.map((i) => [i.id, i]));
  const uomMap = new Map(uoms.map((u) => [u.id, u]));
  const branchMap = new Map(branches.map((b) => [b.id, b]));
  const whMap = new Map(warehouses.map((w) => [w.id, w]));

  return poLines
    .sort((a, b) => a.lineNumber - b.lineNumber)
    .map((l) => {
      const openQty = calcOpenQty(l);
      const item = l.inventoryItemId ? itemMap.get(l.inventoryItemId) : undefined;
      return {
        purchaseOrderLineId: l.id,
        lineNumber: l.lineNumber,
        inventoryItemId: l.inventoryItemId ?? "",
        itemCode: item?.itemCode ?? "",
        itemName: item?.itemName ?? "",
        description: l.description,
        orderedQuantity: String(l.quantity),
        receivedQuantity: String(l.receivedQuantity),
        returnedQuantity: String(l.returnedQuantity),
        openQuantity: openQty.toString(),
        uomId: l.uomId,
        uomCode: uomMap.get(l.uomId)?.uomCode ?? "—",
        unitCost: String(l.unitPrice),
        branchId: l.branchId,
        branchName: branchMap.get(l.branchId)?.branchName ?? "—",
        warehouseId: l.warehouseId,
        warehouseName: whMap.get(l.warehouseId)?.warehouseName ?? "—",
        requiredDate: dateText(l.requiredDate),
        locations: locations
          .filter((loc) => loc.warehouseId === l.warehouseId)
          .map((loc) => ({ id: loc.id, label: `${loc.locationCode} - ${loc.locationName}` })),
      };
    })
    .filter((l) => new BigNumber(l.openQuantity).gt(0));
}

export async function loadEligiblePurchaseOrders(companyId: string) {
  const [orders, vendors, allLines] = await Promise.all([
    p.PurchaseOrder.where({ companyId }).all(),
    p.Vendor.where({ companyId }).all(),
    p.PurchaseOrderLine.where({}).all(),
  ]);

  const vendorMap = new Map(vendors.map((v) => [v.id, v]));
  const eligible = orders.filter((o) => ELIGIBLE_PO_STATUSES.includes(o.status));

  return eligible
    .map((o) => {
      const lines = allLines.filter((l) => l.purchaseOrderId === o.id);
      const openLineCount = lines.filter((l) => calcOpenQty(l).gt(0)).length;
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        orderDate: dateText(o.orderDate),
        vendorId: o.vendorId,
        vendorName: vendorMap.get(o.vendorId)?.vendorName ?? "—",
        status: o.status,
        openLineCount,
      };
    })
    .filter((o) => o.openLineCount > 0)
    .sort((a, b) => b.orderNumber.localeCompare(a.orderNumber));
}

export async function loadPurchaseReceiptOptions(companyId: string) {
  const [eligibleOrders, locations] = await Promise.all([
    loadEligiblePurchaseOrders(companyId),
    p.WarehouseLocation.where({ isActive: true }).all(),
  ]);
  return {
    purchaseOrders: eligibleOrders,
    locations: locations.map((l) => ({
      id: l.id,
      warehouseId: l.warehouseId,
      label: `${l.locationCode} - ${l.locationName}`,
    })),
  };
}

async function validateReceiptLines(
  q: typeof db.orm.public,
  companyId: string,
  purchaseOrderId: string,
  inputLines: PurchaseReceiptInput["lines"],
  excludeReceiptId?: string,
) {
  const po = await q.PurchaseOrder.where({ id: purchaseOrderId, companyId }).first();
  if (!po) throw new PurchaseRequestError("Purchase Order tidak ditemukan.", "NOT_FOUND");
  if (!ELIGIBLE_PO_STATUSES.includes(po.status)) {
    throw new PurchaseRequestError("Purchase Order belum APPROVED atau sudah tidak dapat diterima.");
  }

  const poLines = await q.PurchaseOrderLine.where({ purchaseOrderId }).all();
  const poLineMap = new Map(poLines.map((l) => [l.id, l]));

  const seenPoLineIds = new Set<string>();
  const otherReceipts = (await q.PurchaseReceipt.where({ companyId, purchaseOrderId }).all()).filter(
    (r) => r.id !== excludeReceiptId && r.status !== "CANCELLED",
  );
  const otherReceiptLines = otherReceipts.length
    ? await q.PurchaseReceiptLine.where((rl) =>
        rl.purchaseReceiptId.in(otherReceipts.map((r) => r.id)),
      ).all()
    : [];

  const validated: Array<{
    poLine: (typeof poLines)[number];
    receivedQty: BigNumber;
    acceptedQty: BigNumber;
    rejectedQty: BigNumber;
    locationId: string | null;
  }> = [];

  for (const [idx, line] of inputLines.entries()) {
    if (seenPoLineIds.has(line.purchaseOrderLineId)) {
      throw new PurchaseRequestError(`Duplikasi Purchase Order Line pada baris ${idx + 1}.`);
    }
    seenPoLineIds.add(line.purchaseOrderLineId);

    const poLine = poLineMap.get(line.purchaseOrderLineId);
    if (!poLine || poLine.status === "CANCELLED") {
      throw new PurchaseRequestError(`PO Line pada baris ${idx + 1} tidak valid.`);
    }

    const receivedQty = toBn(line.receivedQuantity, `Received Qty baris ${idx + 1}`, {
      nonNegative: true,
    });
    const acceptedQty = toBn(line.acceptedQuantity, `Accepted Qty baris ${idx + 1}`, {
      nonNegative: true,
    });
    const rejectedQty = toBn(line.rejectedQuantity, `Rejected Qty baris ${idx + 1}`, {
      nonNegative: true,
    });

    if (!acceptedQty.plus(rejectedQty).eq(receivedQty)) {
      throw new PurchaseRequestError(
        `Baris ${idx + 1}: Accepted + Rejected harus sama dengan Received Quantity.`,
      );
    }

    const reservedInOtherDrafts = otherReceipts
      .filter((r) => r.status === "DRAFT" || r.status === "CONFIRMED")
      .reduce((sum, r) => {
        const rl = otherReceiptLines.find(
          (x) => x.purchaseReceiptId === r.id && x.purchaseOrderLineId === poLine.id,
        );
        return rl ? sum.plus(String(rl.receivedQuantity)) : sum;
      }, new BigNumber(0));

    const openQty = calcOpenQty(poLine);
    if (receivedQty.plus(reservedInOtherDrafts).gt(openQty)) {
      throw new PurchaseRequestError(
        `Baris ${idx + 1}: Received Qty melebihi Open Qty PO (${openQty.toString()}).`,
      );
    }

    let locationId: string | null = line.locationId || null;
    if (locationId) {
      const loc = await q.WarehouseLocation.where({
        id: locationId,
        warehouseId: poLine.warehouseId,
        isActive: true,
      }).first();
      if (!loc) {
        throw new PurchaseRequestError(`Location baris ${idx + 1} tidak sesuai Warehouse PO Line.`);
      }
    }

    validated.push({ poLine, receivedQty, acceptedQty, rejectedQty, locationId });
  }

  if (!validated.some((v) => v.receivedQty.gt(0))) {
    throw new PurchaseRequestError("Minimal satu baris harus memiliki Received Qty > 0.");
  }

  return { po, validated };
}

export async function createPurchaseReceipt(
  companyId: string,
  _actorUserId: string,
  input: PurchaseReceiptInput,
) {
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;

    const { po, validated } = await validateReceiptLines(
      q,
      companyId,
      input.purchaseOrderId,
      input.lines,
    );

    const receiptNumber = await generateReceiptNumber(q, companyId);
    const header = await q.PurchaseReceipt.create({
      companyId,
      purchaseOrderId: po.id,
      vendorId: po.vendorId,
      receiptNumber,
      receiptDate: input.receiptDate as never,
      vendorDeliveryRef: input.vendorDeliveryRef || null,
      description: input.description || null,
      status: "DRAFT",
    });

    for (const [idx, item] of validated.entries()) {
      await assertLocation(
        orm,
        companyId,
        { branchId: item.poLine.branchId, warehouseId: item.poLine.warehouseId },
        `baris ${idx + 1}`,
        item.poLine.inventoryItemId,
      );
      await q.PurchaseReceiptLine.create({
        purchaseReceiptId: header.id,
        lineNumber: idx + 1,
        purchaseOrderLineId: item.poLine.id,
        inventoryItemId: item.poLine.inventoryItemId,
        description: item.poLine.description,
        receivedQuantity: item.receivedQty,
        acceptedQuantity: item.acceptedQty,
        rejectedQuantity: item.rejectedQty,
        uomId: item.poLine.uomId,
        locationId: item.locationId,
        branchId: item.poLine.branchId,
        warehouseId: item.poLine.warehouseId,
        unitCost: new BigNumber(String(item.poLine.unitPrice)),
      });
    }

    await syncDraftInventoryReceiptsFromPurchaseReceipt(orm, companyId, header.id, {
      receiptNumber,
      receiptDate: input.receiptDate,
      description: input.description || null,
      orderNumber: po.orderNumber,
    });

    return header.id;
  });
}

export async function updatePurchaseReceipt(
  companyId: string,
  id: string,
  input: PurchaseReceiptInput,
) {
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;

    const current = await q.PurchaseReceipt.where({ id, companyId }).forUpdate().first();
    if (!current) throw new PurchaseRequestError("Purchase Receipt tidak ditemukan.", "NOT_FOUND");
    if (current.status !== "DRAFT") {
      throw new PurchaseRequestError("Hanya Purchase Receipt berstatus DRAFT yang dapat diedit.");
    }
    const pendingCycle = await q.ApprovalCycle.where({
      companyId,
      documentType: DOCUMENT_TYPE,
      documentId: id,
      status: "PENDING",
    }).first();
    if (pendingCycle) {
      throw new PurchaseRequestError(
        "Purchase Receipt sedang menunggu approval dan tidak dapat diedit.",
      );
    }

    const { po, validated } = await validateReceiptLines(
      q,
      companyId,
      input.purchaseOrderId,
      input.lines,
      id,
    );

    await q.PurchaseReceipt.where({ id, companyId }).updateFirst({
      purchaseOrderId: po.id,
      vendorId: po.vendorId,
      receiptDate: input.receiptDate as never,
      vendorDeliveryRef: input.vendorDeliveryRef || null,
      description: input.description || null,
    });

    const oldLines = await q.PurchaseReceiptLine.where({ purchaseReceiptId: id }).all();
    for (const old of oldLines) {
      await q.PurchaseReceiptLine.where({ id: old.id }).deleteFirst();
    }

    for (const [idx, item] of validated.entries()) {
      await assertLocation(
        orm,
        companyId,
        { branchId: item.poLine.branchId, warehouseId: item.poLine.warehouseId },
        `baris ${idx + 1}`,
        item.poLine.inventoryItemId,
      );
      await q.PurchaseReceiptLine.create({
        purchaseReceiptId: id,
        lineNumber: idx + 1,
        purchaseOrderLineId: item.poLine.id,
        inventoryItemId: item.poLine.inventoryItemId,
        description: item.poLine.description,
        receivedQuantity: item.receivedQty,
        acceptedQuantity: item.acceptedQty,
        rejectedQuantity: item.rejectedQty,
        uomId: item.poLine.uomId,
        locationId: item.locationId,
        branchId: item.poLine.branchId,
        warehouseId: item.poLine.warehouseId,
        unitCost: new BigNumber(String(item.poLine.unitPrice)),
      });
    }

    await syncDraftInventoryReceiptsFromPurchaseReceipt(orm, companyId, id, {
      receiptNumber: current.receiptNumber,
      receiptDate: input.receiptDate,
      description: input.description || null,
      orderNumber: po.orderNumber,
    });

    return id;
  });
}

export async function confirmPurchaseReceipt(companyId: string, id: string) {
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;

    const receipt = await q.PurchaseReceipt.where({ id, companyId }).forUpdate().first();
    if (!receipt) throw new PurchaseRequestError("Purchase Receipt tidak ditemukan.", "NOT_FOUND");
    if (receipt.status !== "DRAFT") {
      throw new PurchaseRequestError("Hanya receipt DRAFT yang dapat di-confirm.");
    }

    const lines = await q.PurchaseReceiptLine.where({ purchaseReceiptId: id }).all();
    if (!lines.length) throw new PurchaseRequestError("Receipt harus memiliki minimal 1 baris.");

    await validateReceiptLines(
      q,
      companyId,
      receipt.purchaseOrderId,
      lines.map((l) => ({
        id: l.id,
        purchaseOrderLineId: l.purchaseOrderLineId,
        receivedQuantity: String(l.receivedQuantity),
        acceptedQuantity: String(l.acceptedQuantity),
        rejectedQuantity: String(l.rejectedQuantity),
        locationId: l.locationId,
      })),
      id,
    );

    for (const [idx, l] of lines.entries()) {
      await assertLocation(
        orm,
        companyId,
        { branchId: l.branchId, warehouseId: l.warehouseId },
        `baris ${idx + 1}`,
        l.inventoryItemId,
      );
    }

    let linkedReceipts = (
      await q.InventoryReceipt.where({ companyId, purchaseReceiptId: id }).all()
    ).filter((r) => r.status !== "CANCELLED");

    if (!linkedReceipts.length) {
      const po = await q.PurchaseOrder.where({ id: receipt.purchaseOrderId, companyId }).first();
      await syncDraftInventoryReceiptsFromPurchaseReceipt(orm, companyId, id, {
        receiptNumber: receipt.receiptNumber,
        receiptDate: receipt.receiptDate,
        description: receipt.description,
        orderNumber: po?.orderNumber ?? null,
      });
      linkedReceipts = (
        await q.InventoryReceipt.where({ companyId, purchaseReceiptId: id }).all()
      ).filter((r) => r.status !== "CANCELLED");
    }

    const confirmedAt = new Date();
    for (const ir of linkedReceipts) {
      if (ir.status === "DRAFT") {
        await q.InventoryReceipt.where({ id: ir.id, companyId }).updateFirst({
          status: "CONFIRMED",
          confirmedAt,
        });
      }
    }

    await q.PurchaseReceipt.where({ id, companyId }).updateFirst({
      status: "CONFIRMED",
      confirmedAt,
    });
  });
}

export async function submitPurchaseReceipt(companyId: string, userId: string, id: string) {
  const receipt = await p.PurchaseReceipt.where({ id, companyId }).first();
  if (!receipt) throw new PurchaseRequestError("Purchase Receipt tidak ditemukan.", "NOT_FOUND");
  if (!["DRAFT", "CONFIRMED"].includes(receipt.status)) {
    throw new PurchaseRequestError(
      "Hanya Purchase Receipt DRAFT atau CONFIRMED yang dapat diajukan untuk approval.",
    );
  }
  const lines = await p.PurchaseReceiptLine.where({ purchaseReceiptId: id }).all();
  if (!lines.length) {
    throw new PurchaseRequestError("Purchase Receipt harus memiliki minimal 1 baris.");
  }

  const result = await submitForApproval({
    companyId,
    actorUserId: userId,
    documentType: DOCUMENT_TYPE,
    documentId: id,
    adapter: purchaseReceiptApprovalAdapter,
  });
  if (!result.success) {
    throw new PurchaseRequestError(result.message, result.status);
  }

  await p.AuditLog.create({
    userId,
    action: "SUBMIT",
    module: "PROCUREMENT",
    entityName: "PurchaseReceipt",
    entityId: id,
    description: `Submit Purchase Receipt ${receipt.receiptNumber} (${result.status})`,
  });

  return {
    approvalStatus: result.status,
    message:
      result.status === "NOT_REQUIRED" || result.status === "APPROVED"
        ? "Purchase Receipt siap untuk dikonfirmasi dan di-post."
        : "Purchase Receipt berhasil diajukan untuk approval.",
  };
}

export async function syncPurchaseReceiptApprovalOutcome(companyId: string, id: string) {
  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const receipt = await q.PurchaseReceipt.where({ id, companyId }).forUpdate().first();
    if (!receipt) return;

    const cycles = await q.ApprovalCycle.where({
      companyId,
      documentType: DOCUMENT_TYPE,
      documentId: id,
    }).all();
    const latest = cycles.sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
    if (!latest || latest.status === "PENDING") return;

    if (["APPROVED", "REJECTED", "RETURNED"].includes(latest.status)) {
      const actionMap = {
        APPROVED: "APPROVE",
        REJECTED: "REJECT",
        RETURNED: "RETURN",
      } as const;
      await q.AuditLog.create({
        userId: latest.submittedById,
        action: actionMap[latest.status as keyof typeof actionMap],
        module: "PROCUREMENT",
        entityName: "PurchaseReceipt",
        entityId: id,
        description: `Purchase Receipt ${receipt.receiptNumber} ${latest.status} melalui Approval Engine`,
        newValues: { cycleId: latest.id, cycleStatus: latest.status },
      });
    }
  });
}

export async function postPurchaseReceipt(companyId: string, userId: string, id: string) {
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;

    const receipt = await q.PurchaseReceipt.where({ id, companyId }).forUpdate().first();
    if (!receipt) throw new PurchaseRequestError("Purchase Receipt tidak ditemukan.", "NOT_FOUND");
    if (receipt.status === "POSTED") {
      throw new PurchaseRequestError("Purchase Receipt sudah POSTED (double posting dicegah).");
    }
    if (receipt.status !== "CONFIRMED") {
      throw new PurchaseRequestError("Hanya receipt CONFIRMED yang dapat di-post.");
    }

    const approvalSetting = await q.ApprovalEntitySetting.where({
      companyId,
      documentType: DOCUMENT_TYPE,
      isActive: true,
    }).first();
    if (approvalSetting?.requireApproval) {
      const cycles = await q.ApprovalCycle.where({
        companyId,
        documentType: DOCUMENT_TYPE,
        documentId: id,
      }).all();
      const latestCycle = cycles.sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
      if (!latestCycle || latestCycle.status !== "APPROVED") {
        throw new PurchaseRequestError(
          "Purchase Receipt wajib disetujui melalui Approval Engine sebelum di-post ke inventory.",
        );
      }
    }

    const po = await q.PurchaseOrder.where({ id: receipt.purchaseOrderId, companyId })
      .forUpdate()
      .first();
    if (!po || !ELIGIBLE_PO_STATUSES.includes(po.status)) {
      throw new PurchaseRequestError("Purchase Order tidak valid untuk posting receipt.");
    }

    const lines = await q.PurchaseReceiptLine.where({ purchaseReceiptId: id }).all();
    if (!lines.length) throw new PurchaseRequestError("Receipt tidak memiliki baris.");

    for (const [idx, line] of lines.entries()) {
      const poLine = await q.PurchaseOrderLine.where({ id: line.purchaseOrderLineId })
        .forUpdate()
        .first();
      if (!poLine) throw new PurchaseRequestError("PO Line tidak ditemukan.");

      const receivedQty = new BigNumber(String(line.receivedQuantity));
      const acceptedQty = new BigNumber(String(line.acceptedQuantity));
      const rejectedQty = new BigNumber(String(line.rejectedQuantity));
      if (!acceptedQty.plus(rejectedQty).eq(receivedQty)) {
        throw new PurchaseRequestError("Validasi Accepted + Rejected = Received gagal.");
      }

      const openQty = calcOpenQty(poLine);
      if (receivedQty.gt(openQty)) {
        throw new PurchaseRequestError(
          `Received Qty melebihi Open Qty PO Line ${poLine.lineNumber}.`,
        );
      }

      const nextPoReceived = new BigNumber(String(poLine.receivedQuantity)).plus(receivedQty);
      const nextPoLineStatus = nextPoReceived.gte(String(poLine.quantity))
        ? "COMPLETED"
        : "PARTIALLY_PROCESSED";

      await q.PurchaseOrderLine.where({ id: poLine.id }).updateFirst({
        receivedQuantity: nextPoReceived,
        status: nextPoLineStatus,
      });

      const itemId = line.inventoryItemId ?? poLine.inventoryItemId;
      if (itemId && acceptedQty.gt(0)) {
        await assertLocation(
          orm,
          companyId,
          { branchId: line.branchId, warehouseId: line.warehouseId },
          `baris ${idx + 1}`,
          itemId,
        );
      }
    }

    let linkedReceipts = (
      await q.InventoryReceipt.where({ companyId, purchaseReceiptId: id }).all()
    ).filter((r) => r.status !== "CANCELLED");

    if (!linkedReceipts.length) {
      await syncDraftInventoryReceiptsFromPurchaseReceipt(orm, companyId, id, {
        receiptNumber: receipt.receiptNumber,
        receiptDate: receipt.receiptDate,
        description: receipt.description,
        orderNumber: po.orderNumber,
      });
      linkedReceipts = (
        await q.InventoryReceipt.where({ companyId, purchaseReceiptId: id }).all()
      ).filter((r) => r.status !== "CANCELLED");
    }

    const postedInventoryReceiptIds: string[] = [];
    for (const ir of linkedReceipts) {
      if (ir.status === "DRAFT") {
        await q.InventoryReceipt.where({ id: ir.id, companyId }).updateFirst({
          status: "CONFIRMED",
          confirmedAt: ir.confirmedAt ?? new Date(),
        });
      }
      if (ir.status !== "POSTED") {
        const posted = await postInventoryReceipt(companyId, userId, ir.id, { txOrm: orm });
        postedInventoryReceiptIds.push(posted.inventoryReceiptId);
      } else {
        postedInventoryReceiptIds.push(ir.id);
      }
    }

    const updatedPoLines = await q.PurchaseOrderLine.where({ purchaseOrderId: po.id }).all();
    const activePoLines = updatedPoLines.filter((l) => l.status !== "CANCELLED");
    const allReceived = activePoLines.every((l) =>
      new BigNumber(String(l.receivedQuantity)).gte(String(l.quantity)),
    );

    await q.PurchaseOrder.where({ id: po.id, companyId }).updateFirst({
      status: allReceived ? "RECEIVED" : "PARTIALLY_RECEIVED",
    });

    await q.PurchaseReceipt.where({ id, companyId }).updateFirst({
      status: "POSTED",
      postedAt: new Date(),
      postedById: userId,
    });

    return { inventoryReceiptIds: postedInventoryReceiptIds };
  });
}

export async function cancelPurchaseReceipt(companyId: string, id: string) {
  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const receipt = await q.PurchaseReceipt.where({ id, companyId }).forUpdate().first();
    if (!receipt) throw new PurchaseRequestError("Purchase Receipt tidak ditemukan.", "NOT_FOUND");
    if (receipt.status !== "CONFIRMED") {
      throw new PurchaseRequestError("Hanya receipt CONFIRMED yang dapat dibatalkan.");
    }

    const linkedReceipts = (
      await q.InventoryReceipt.where({ companyId, purchaseReceiptId: id }).all()
    ).filter((r) => r.status !== "CANCELLED");

    if (linkedReceipts.some((r) => r.status === "POSTED")) {
      throw new PurchaseRequestError(
        "Purchase Receipt tidak dapat dibatalkan karena Inventory Receipt terkait sudah POSTED.",
      );
    }

    for (const ir of linkedReceipts) {
      await q.InventoryReceipt.where({ id: ir.id, companyId }).updateFirst({
        status: "CANCELLED",
      });
    }

    await q.PurchaseReceipt.where({ id, companyId }).updateFirst({ status: "CANCELLED" });
  });
}

export async function deletePurchaseReceiptDraft(companyId: string, id: string) {
  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const receipt = await q.PurchaseReceipt.where({ id, companyId }).forUpdate().first();
    if (!receipt) throw new PurchaseRequestError("Purchase Receipt tidak ditemukan.", "NOT_FOUND");
    if (receipt.status !== "DRAFT") {
      throw new PurchaseRequestError("Hanya receipt DRAFT yang dapat dihapus.");
    }

    const linkedReceipts = (
      await q.InventoryReceipt.where({ companyId, purchaseReceiptId: id }).all()
    ).filter((r) => r.status !== "CANCELLED");

    if (linkedReceipts.some((r) => r.status !== "DRAFT")) {
      throw new PurchaseRequestError(
        "Purchase Receipt tidak dapat dihapus karena Inventory Receipt terkait sudah CONFIRMED atau POSTED.",
      );
    }

    for (const ir of linkedReceipts) {
      const irLines = await q.InventoryReceiptLine.where({ inventoryReceiptId: ir.id }).all();
      for (const irLine of irLines) {
        await q.InventoryReceiptLine.where({ id: irLine.id }).deleteFirst();
      }
      await q.InventoryReceipt.where({ id: ir.id, companyId }).deleteFirst();
    }

    const lines = await q.PurchaseReceiptLine.where({ purchaseReceiptId: id }).all();
    for (const l of lines) {
      await q.PurchaseReceiptLine.where({ id: l.id }).deleteFirst();
    }
    await q.PurchaseReceipt.where({ id, companyId }).deleteFirst();
  });
}

export async function loadPurchaseReceipts(companyId: string) {
  const [receipts, orders, vendors, lines, cycles] = await Promise.all([
    p.PurchaseReceipt.where({ companyId }).all(),
    p.PurchaseOrder.where({ companyId }).all(),
    p.Vendor.where({ companyId }).all(),
    p.PurchaseReceiptLine.where({}).all(),
    p.ApprovalCycle.where({ companyId, documentType: DOCUMENT_TYPE }).all(),
  ]);

  const poMap = new Map(orders.map((o) => [o.id, o]));
  const vendorMap = new Map(vendors.map((v) => [v.id, v]));

  return receipts
    .map((r) => {
      const ownLines = lines.filter((l) => l.purchaseReceiptId === r.id);
      const latestCycle = cycles
        .filter((c) => c.documentId === r.id)
        .sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
      const sum = (fn: (x: (typeof ownLines)[number]) => string) =>
        ownLines.reduce((acc, l) => acc.plus(fn(l)), new BigNumber(0)).toString();
      return {
        id: r.id,
        receiptNumber: r.receiptNumber,
        receiptDate: dateText(r.receiptDate),
        purchaseOrderId: r.purchaseOrderId,
        orderNumber: poMap.get(r.purchaseOrderId)?.orderNumber ?? "—",
        vendorId: r.vendorId,
        vendorName: vendorMap.get(r.vendorId)?.vendorName ?? "—",
        vendorDeliveryRef: r.vendorDeliveryRef ?? "—",
        totalLines: ownLines.length,
        totalReceived: sum((l) => String(l.receivedQuantity)),
        totalAccepted: sum((l) => String(l.acceptedQuantity)),
        totalRejected: sum((l) => String(l.rejectedQuantity)),
        status: r.status,
        approvalStatus: latestCycle?.status ?? null,
        createdAt: r.createdAt.toISOString().slice(0, 10),
      };
    })
    .sort((a, b) => (b.receiptDate ?? "").localeCompare(a.receiptDate ?? ""));
}

export async function loadPurchaseReceipt(companyId: string, id: string) {
  const receipt = await p.PurchaseReceipt.where({ id, companyId }).first();
  if (!receipt) return null;

  const [
    po,
    vendor,
    lines,
    poLines,
    items,
    uoms,
    branches,
    warehouses,
    locations,
    users,
    linkedInventoryReceipts,
    approvalSetting,
    cycles,
  ] = await Promise.all([
    p.PurchaseOrder.where({ id: receipt.purchaseOrderId, companyId }).first(),
    p.Vendor.where({ id: receipt.vendorId, companyId }).first(),
    p.PurchaseReceiptLine.where({ purchaseReceiptId: id }).all(),
    p.PurchaseOrderLine.where({ purchaseOrderId: receipt.purchaseOrderId }).all(),
    p.InventoryItem.where({}).all(),
    p.UnitOfMeasure.where({}).all(),
    p.Branch.where({ companyId }).all(),
    p.Warehouse.where({}).all(),
    p.WarehouseLocation.where({}).all(),
    p.AppUser.where({}).all(),
    p.InventoryReceipt.where({ companyId, purchaseReceiptId: id }).all(),
    p.ApprovalEntitySetting.where({ companyId, documentType: DOCUMENT_TYPE, isActive: true }).first(),
    p.ApprovalCycle.where({ companyId, documentType: DOCUMENT_TYPE, documentId: id }).all(),
  ]);
  const cycleIds = cycles.map((c) => c.id);
  const approvalHistories = cycleIds.length
    ? await p.ApprovalHistory.where((h) => h.approvalCycleId.in(cycleIds)).all()
    : [];
  const latestCycle = [...cycles].sort((a, b) => b.cycleNumber - a.cycleNumber)[0];

  const poLineMap = new Map(poLines.map((l) => [l.id, l]));
  const itemMap = new Map(items.map((i) => [i.id, i]));
  const uomMap = new Map(uoms.map((u) => [u.id, u]));
  const branchMap = new Map(branches.map((b) => [b.id, b]));
  const whMap = new Map(warehouses.map((w) => [w.id, w]));
  const locMap = new Map(locations.map((l) => [l.id, l]));
  const userMap = new Map(users.map((u) => [u.id, u]));

  const receiptLineIds = lines.map((l) => l.id);
  const [progress, receiptSources, receiptAllocs] = await Promise.all([
    calculateProcurementProgress({ orm: db.orm }, companyId, receiptLineIds, []),
    p.ApBillSource.where({ purchaseReceiptId: id }).all(),
    receiptLineIds.length
      ? p.ApBillLineReceiptAllocation.where((a) =>
          a.purchaseReceiptLineId.in(receiptLineIds),
        ).all()
      : Promise.resolve([]),
  ]);
  const receiptProgressMap = new Map(
    progress.receiptLines.map((rl) => [rl.purchaseReceiptLineId, rl]),
  );

  const allocBillLineIds = Array.from(new Set(receiptAllocs.map((a) => a.apBillLineId)));
  const allocBillLines = allocBillLineIds.length
    ? await p.ApBillLine.where((l) => l.id.in(allocBillLineIds)).all()
    : [];
  const billLineToBillId = new Map(allocBillLines.map((l) => [l.id, l.apBillId]));
  const relatedBillIds = Array.from(
    new Set([...receiptSources.map((s) => s.apBillId), ...allocBillLines.map((l) => l.apBillId)]),
  );
  const relatedBills = relatedBillIds.length
    ? await p.ApBill.where((b) => b.id.in(relatedBillIds)).all()
    : [];

  const allocQtyByBillId = new Map<string, BigNumber>();
  const allocAmtByBillId = new Map<string, BigNumber>();
  for (const a of receiptAllocs) {
    const billId = billLineToBillId.get(a.apBillLineId);
    if (!billId) continue;
    const qty = new BigNumber(String(a.billedQuantity));
    const amt = qty.times(String(a.unitCost));
    allocQtyByBillId.set(billId, (allocQtyByBillId.get(billId) ?? new BigNumber(0)).plus(qty));
    allocAmtByBillId.set(billId, (allocAmtByBillId.get(billId) ?? new BigNumber(0)).plus(amt));
  }

  const mapBillingStatus = (
    state: BillingState | undefined,
  ): "NOT_BILLED" | "PARTIALLY_BILLED" | "BILLED" =>
    state === "FULLY_BILLED"
      ? "BILLED"
      : state === "PARTIALLY_BILLED"
        ? "PARTIALLY_BILLED"
        : "NOT_BILLED";

  const mappedLines = lines
    .sort((a, b) => a.lineNumber - b.lineNumber)
    .map((l) => {
      const poLine = poLineMap.get(l.purchaseOrderLineId);
      const item = l.inventoryItemId ? itemMap.get(l.inventoryItemId) : undefined;
      const orderedQty = poLine ? new BigNumber(String(poLine.quantity)) : new BigNumber(0);
      const prevReceived = poLine ? new BigNumber(String(poLine.receivedQuantity)) : new BigNumber(0);
      const openQty = poLine ? calcOpenQty(poLine) : new BigNumber(0);
      const recQty = new BigNumber(String(l.receivedQuantity));
      const unitCost = new BigNumber(String(l.unitCost));
      const rp = receiptProgressMap.get(l.id);
      const returnedQty = rp?.returnedQuantity ?? "0";
      const netReceivedQty = rp?.netReceivedQuantity ?? String(l.acceptedQuantity);
      const billedQty = rp?.billedQuantity ?? "0";
      const outstandingBillingQty = rp?.unbilledReceivedQuantity ?? netReceivedQty;
      return {
        id: l.id,
        lineNumber: l.lineNumber,
        purchaseOrderLineId: l.purchaseOrderLineId,
        poLineNumber: poLine?.lineNumber ?? 0,
        inventoryItemId: l.inventoryItemId ?? "",
        inventoryItem: item ? `${item.itemCode} - ${item.itemName}` : "Non-stock",
        description: l.description,
        orderedQuantity: orderedQty.toString(),
        previouslyReceived: prevReceived.toString(),
        openQuantity: openQty.toString(),
        receivedQuantity: recQty.toString(),
        acceptedQuantity: String(l.acceptedQuantity),
        rejectedQuantity: String(l.rejectedQuantity),
        returnedQuantity: returnedQty,
        netReceivedQuantity: netReceivedQty,
        billedQuantity: billedQty,
        outstandingBillingQuantity: outstandingBillingQty,
        billingStatus: mapBillingStatus(rp?.billingState),
        uomId: l.uomId,
        uom: uomMap.get(l.uomId)?.uomCode ?? "—",
        branchId: l.branchId,
        branch: branchMap.get(l.branchId)?.branchName ?? "—",
        warehouseId: l.warehouseId,
        warehouse: whMap.get(l.warehouseId)?.warehouseName ?? "—",
        locationId: l.locationId ?? "",
        location: l.locationId ? (locMap.get(l.locationId)?.locationCode ?? "—") : "—",
        unitCost: unitCost.toString(),
        total: recQty.times(unitCost).toString(),
      };
    });

  const sumLines = (fn: (x: (typeof mappedLines)[number]) => string) =>
    mappedLines.reduce((acc, l) => acc.plus(fn(l)), new BigNumber(0)).toString();

  const totalNetReceived = new BigNumber(sumLines((l) => l.netReceivedQuantity));
  const totalBilled = new BigNumber(sumLines((l) => l.billedQuantity));
  const receiptBillingStatus: "NOT_BILLED" | "PARTIALLY_BILLED" | "BILLED" =
    totalBilled.lte(0)
      ? "NOT_BILLED"
      : totalNetReceived.gt(0) && totalBilled.gte(totalNetReceived)
        ? "BILLED"
        : "PARTIALLY_BILLED";

  return {
    id: receipt.id,
    receiptNumber: receipt.receiptNumber,
    receiptDate: dateText(receipt.receiptDate),
    vendorDeliveryRef: receipt.vendorDeliveryRef ?? "",
    description: receipt.description ?? "",
    status: receipt.status,
    approvalStatus: latestCycle?.status ?? null,
    requireApproval: Boolean(approvalSetting?.requireApproval),
    billingStatus: receiptBillingStatus,
    purchaseOrderId: receipt.purchaseOrderId,
    orderNumber: po?.orderNumber ?? "—",
    orderDate: dateText(po?.orderDate),
    poStatus: po?.status ?? "—",
    vendorId: receipt.vendorId,
    vendorCode: vendor?.vendorCode ?? "—",
    vendorName: vendor?.vendorName ?? "—",
    confirmedAt: receipt.confirmedAt?.toISOString() ?? null,
    postedAt: receipt.postedAt?.toISOString() ?? null,
    postedBy: receipt.postedById ? (userMap.get(receipt.postedById)?.fullName ?? "—") : "—",
    createdAt: receipt.createdAt.toISOString(),
    updatedAt: receipt.updatedAt.toISOString(),
    summary: {
      totalOrdered: mappedLines.reduce((a, l) => a.plus(l.orderedQuantity), new BigNumber(0)).toString(),
      previouslyReceived: sumLines((l) => l.previouslyReceived),
      currentReceived: sumLines((l) => l.receivedQuantity),
      acceptedQuantity: sumLines((l) => l.acceptedQuantity),
      rejectedQuantity: sumLines((l) => l.rejectedQuantity),
      returnedQuantity: sumLines((l) => l.returnedQuantity),
      netReceivedQuantity: totalNetReceived.toString(),
      billedQuantity: totalBilled.toString(),
      outstandingBillingQuantity: sumLines((l) => l.outstandingBillingQuantity),
    },
    lines: mappedLines,
    apBills: relatedBills
      .sort((a, b) => a.billNumber.localeCompare(b.billNumber))
      .map((b) => ({
        id: b.id,
        billNumber: b.billNumber,
        vendorInvoiceNumber: b.vendorInvoiceNumber,
        billDate: dateText(b.billDate),
        grandTotal: String(b.grandTotal),
        allocatedQuantity: (allocQtyByBillId.get(b.id) ?? new BigNumber(0)).toString(),
        allocatedAmount: (allocAmtByBillId.get(b.id) ?? new BigNumber(0)).toFixed(2),
        status: b.status,
      })),
    approvalCycles: cycles
      .sort((a, b) => a.cycleNumber - b.cycleNumber)
      .map((c) => ({
        cycleNumber: c.cycleNumber,
        status: c.status,
        submittedAt: c.submittedAt.toISOString(),
        completedAt: c.completedAt?.toISOString() ?? null,
      })),
    approvalHistory: approvalHistories
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((h) => ({
        id: h.id,
        action: h.action,
        description: h.description ?? "",
        actor: h.actorUserId ? (userMap.get(h.actorUserId)?.fullName ?? "System") : "System",
        createdAt: h.createdAt.toISOString(),
      })),
    inventoryReceipts: linkedInventoryReceipts.map((ir) => ({
      id: ir.id,
      receiptNumber: ir.receiptNumber,
      warehouseId: ir.warehouseId,
      status: ir.status,
    })),
    poLines: poLines
      .sort((a, b) => a.lineNumber - b.lineNumber)
      .map((l) => ({
        id: l.id,
        lineNumber: l.lineNumber,
        description: l.description,
        quantity: String(l.quantity),
        receivedQuantity: String(l.receivedQuantity),
        returnedQuantity: String(l.returnedQuantity),
        openQuantity: calcOpenQty(l).toString(),
        unitPrice: String(l.unitPrice),
        status: l.status,
      })),
  };
}