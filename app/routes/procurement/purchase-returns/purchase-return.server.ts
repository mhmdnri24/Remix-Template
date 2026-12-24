import { BigNumber } from "bignumber.js";
import { db } from "../../../../src/prisma/db";
import { assertLocation } from "../../../.server/procurement/location.server";
import { PurchaseRequestError } from "../../../.server/procurement/errors";
import { postInventoryIssue } from "../../../.server/inventory/inventory-issue-post.server";
import type { PurchaseReturnInput } from "./purchase-return.schema";

export { PurchaseRequestError };

type PurchaseReceiptLineRecord = NonNullable<
  Awaited<ReturnType<Awaited<ReturnType<typeof p.PurchaseReceiptLine.where>>["first"]>>
>;

type ValidatedReturnLine = {
  receiptLine: PurchaseReceiptLineRecord;
  receipt: { id: string; purchaseOrderId: string; vendorId: string; status: string };
  quantity: BigNumber;
  unitCost: BigNumber;
  taxAmount: BigNumber;
  lineTotal: BigNumber;
};




const p = db.orm.public;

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


export async function generatePurchaseReturnNumber(q: typeof db.orm.public, companyId: string) {
  const seq = await q.NumberingSequence.where({
    companyId,
    sequenceCode: "PURCHASE_RETURN",
    isActive: true,
  }).first();

  if (seq) {
    const next = BigInt(seq.nextNumber);
    const numStr = String(next).padStart(seq.paddingLength, "0");
    await q.NumberingSequence.where({ id: seq.id }).updateFirst({ nextNumber: next + 1n });
    return `${seq.prefix ?? "PRT-"}${numStr}${seq.suffix ?? ""}`;
  }

  const existing = await q.PurchaseReturn.where({ companyId }).all();
  const prefix = `PRT-${new Date().getUTCFullYear()}-`;
  const max = existing.reduce((acc, r) => {
    const n = r.returnNumber.startsWith(prefix) ? Number(r.returnNumber.slice(prefix.length)) : 0;
    return Number.isSafeInteger(n) ? Math.max(acc, n) : acc;
  }, 0);
  return `${prefix}${String(max + 1).padStart(5, "0")}`;
}

export async function generateInventoryIssueNumber(q: typeof db.orm.public, companyId: string) {
  const seq = await q.NumberingSequence.where({
    companyId,
    sequenceCode: "INV_ISSUE",
    isActive: true,
  }).first();

  if (seq) {
    const next = BigInt(seq.nextNumber);
    const numStr = String(next).padStart(seq.paddingLength, "0");
    await q.NumberingSequence.where({ id: seq.id }).updateFirst({ nextNumber: next + 1n });
    return `${seq.prefix ?? "II-"}${numStr}${seq.suffix ?? ""}`;
  }

  const existing = await q.InventoryIssue.where({ companyId }).all();
  const prefix = `II-${new Date().getUTCFullYear()}-`;
  const max = existing.reduce((acc, r) => {
    const n = r.issueNumber.startsWith(prefix) ? Number(r.issueNumber.slice(prefix.length)) : 0;
    return Number.isSafeInteger(n) ? Math.max(acc, n) : acc;
  }, 0);
  return `${prefix}${String(max + 1).padStart(5, "0")}`;
}

async function resolveIssueLocationId(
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
  if (itemWh?.defaultLocationId) return itemWh.defaultLocationId;

  const whLocations = await q.WarehouseLocation.where({ warehouseId, isActive: true }).all();
  const fallback =
    whLocations.find((l) => l.isDefault) ??
    whLocations.find((l) => l.locationType === "SHIPPING") ??
    whLocations[0];
  if (!fallback) {
    throw new PurchaseRequestError(`Tidak ada WarehouseLocation aktif untuk warehouse ${warehouseId}.`);
  }
  return fallback.id;
}

async function computeReturnQuantitiesByReceiptLine(
  q: typeof db.orm.public,
  companyId: string,
  receiptLineIds: string[],
  excludeReturnId?: string,
) {
  const postedMap = new Map<string, BigNumber>();
  const reservedMap = new Map<string, BigNumber>();
  if (!receiptLineIds.length) return { postedMap, reservedMap };

  const [returns, returnLines] = await Promise.all([
    q.PurchaseReturn.where({ companyId }).all(),
    q.PurchaseReturnLine.where((rl) => rl.purchaseReceiptLineId.in(receiptLineIds)).all(),
  ]);
  const returnMap = new Map(returns.map((r) => [r.id, r]));

  for (const rl of returnLines) {
    const hdr = returnMap.get(rl.purchaseReturnId);
    if (!hdr || hdr.status === "CANCELLED" || hdr.id === excludeReturnId) continue;
    const qty = new BigNumber(String(rl.quantity));
    if (hdr.status === "POSTED") {
      postedMap.set(rl.purchaseReceiptLineId, (postedMap.get(rl.purchaseReceiptLineId) ?? new BigNumber(0)).plus(qty));
    } else {
      reservedMap.set(rl.purchaseReceiptLineId, (reservedMap.get(rl.purchaseReceiptLineId) ?? new BigNumber(0)).plus(qty));
    }
  }

  return { postedMap, reservedMap };
}

export async function loadEligiblePurchaseReceipts(companyId: string, vendorId?: string, purchaseOrderId?: string) {
  const [receipts, orders, vendors, receiptLines] = await Promise.all([
    p.PurchaseReceipt.where({ companyId, status: "POSTED" }).all(),
    p.PurchaseOrder.where({ companyId }).all(),
    p.Vendor.where({ companyId }).all(),
    p.PurchaseReceiptLine.where({}).all(),
  ]);

  const poMap = new Map(orders.map((o) => [o.id, o]));
  const vendorMap = new Map(vendors.map((v) => [v.id, v]));
  const postedReceipts = receipts.filter(
    (r) => (!vendorId || r.vendorId === vendorId) && (!purchaseOrderId || r.purchaseOrderId === purchaseOrderId),
  );
  const targetLines = receiptLines.filter((l) => postedReceipts.some((r) => r.id === l.purchaseReceiptId));
  const { postedMap, reservedMap } = await computeReturnQuantitiesByReceiptLine(
    p,
    companyId,
    targetLines.map((l) => l.id),
  );

  return postedReceipts
    .map((r) => {
      const lines = targetLines.filter((l) => l.purchaseReceiptId === r.id && l.inventoryItemId);
      const returnableLineCount = lines.filter((l) => {
        const avail = BigNumber.max(
          0,
          new BigNumber(String(l.acceptedQuantity))
            .minus(postedMap.get(l.id) ?? 0)
            .minus(reservedMap.get(l.id) ?? 0),
        );
        return avail.gt(0);
      }).length;
      return {
        id: r.id,
        receiptNumber: r.receiptNumber,
        receiptDate: dateText(r.receiptDate),
        purchaseOrderId: r.purchaseOrderId,
        orderNumber: poMap.get(r.purchaseOrderId)?.orderNumber ?? "—",
        vendorId: r.vendorId,
        vendorName: vendorMap.get(r.vendorId)?.vendorName ?? "—",
        returnableLineCount,
      };
    })
    .filter((r) => r.returnableLineCount > 0)
    .sort((a, b) => b.receiptNumber.localeCompare(a.receiptNumber));
}

export async function loadPurchaseReceiptReturnableLines(
  companyId: string,
  purchaseReceiptId: string,
  excludeReturnId?: string,
) {
  const receipt = await p.PurchaseReceipt.where({ id: purchaseReceiptId, companyId }).first();
  if (!receipt) throw new PurchaseRequestError("Purchase Receipt tidak ditemukan.", "NOT_FOUND");
  if (receipt.status !== "POSTED") {
    throw new PurchaseRequestError("Purchase Receipt belum POSTED.");
  }

  const [lines, poLines, items, uoms, branches, warehouses, po] = await Promise.all([
    p.PurchaseReceiptLine.where({ purchaseReceiptId }).all(),
    p.PurchaseOrderLine.where({ purchaseOrderId: receipt.purchaseOrderId }).all(),
    p.InventoryItem.where({}).all(),
    p.UnitOfMeasure.where({}).all(),
    p.Branch.where({ companyId }).all(),
    p.Warehouse.where({}).all(),
    p.PurchaseOrder.where({ id: receipt.purchaseOrderId, companyId }).first(),
  ]);

  const stockLines = lines.filter((l) => Boolean(l.inventoryItemId));
  const { postedMap, reservedMap } = await computeReturnQuantitiesByReceiptLine(
    p,
    companyId,
    stockLines.map((l) => l.id),
    excludeReturnId,
  );

  const poLineMap = new Map(poLines.map((l) => [l.id, l]));
  const itemMap = new Map(items.map((i) => [i.id, i]));
  const uomMap = new Map(uoms.map((u) => [u.id, u]));
  const branchMap = new Map(branches.map((b) => [b.id, b]));
  const whMap = new Map(warehouses.map((w) => [w.id, w]));

  return stockLines
    .sort((a, b) => a.lineNumber - b.lineNumber)
    .map((l) => {
      const acceptedQty = new BigNumber(String(l.acceptedQuantity));
      const prevReturned = postedMap.get(l.id) ?? new BigNumber(0);
      const reservedQty = reservedMap.get(l.id) ?? new BigNumber(0);
      const availableQty = BigNumber.max(0, acceptedQty.minus(prevReturned).minus(reservedQty));
      const item = itemMap.get(l.inventoryItemId!);

      return {
        purchaseReceiptLineId: l.id,
        purchaseReceiptId: receipt.id,
        receiptNumber: receipt.receiptNumber,
        purchaseOrderId: receipt.purchaseOrderId,
        orderNumber: po?.orderNumber ?? "—",
        vendorId: receipt.vendorId,
        purchaseOrderLineId: l.purchaseOrderLineId,
        lineNumber: l.lineNumber,
        inventoryItemId: l.inventoryItemId!,
        itemCode: item?.itemCode ?? "",
        itemName: item?.itemName ?? "",
        description: l.description,
        acceptedQuantity: acceptedQty.toString(),
        previouslyReturned: prevReturned.toString(),
        reservedReturn: reservedQty.toString(),
        availableReturn: availableQty.toString(),
        uomId: l.uomId,
        uomCode: uomMap.get(l.uomId)?.uomCode ?? "—",
        branchId: l.branchId,
        branchName: branchMap.get(l.branchId)?.branchName ?? "—",
        warehouseId: l.warehouseId,
        warehouseName: whMap.get(l.warehouseId)?.warehouseName ?? "—",
        unitCost: String(l.unitCost),
        poLineStatus: poLineMap.get(l.purchaseOrderLineId)?.status ?? "OPEN",
      };
    })
    .filter((l) => new BigNumber(l.availableReturn).gt(0));
}

export async function loadPurchaseReturnOptions(companyId: string) {
  const [vendors, orders, eligibleReceipts] = await Promise.all([
    p.Vendor.where({ companyId, isActive: true }).all(),
    p.PurchaseOrder.where({ companyId }).all(),
    loadEligiblePurchaseReceipts(companyId),
  ]);

  return {
    vendors: vendors.map((v) => ({ id: v.id, label: `${v.vendorCode} - ${v.vendorName}` })),
    purchaseOrders: orders.map((o) => ({ id: o.id, vendorId: o.vendorId, orderNumber: o.orderNumber })),
    purchaseReceipts: eligibleReceipts,
  };
}

export async function validatePurchaseReturnLines(
  q: typeof db.orm.public,
  companyId: string,
  vendorId: string,
  purchaseOrderId: string | null,
  inputLines: PurchaseReturnInput["lines"],
  excludeReturnId?: string,
) {
  const vendor = await q.Vendor.where({ id: vendorId, companyId }).first();
  if (!vendor) throw new PurchaseRequestError("Vendor tidak ditemukan.", "NOT_FOUND");

  if (purchaseOrderId) {
    const po = await q.PurchaseOrder.where({ id: purchaseOrderId, companyId }).first();
    if (!po) throw new PurchaseRequestError("Purchase Order tidak ditemukan.", "NOT_FOUND");
    if (po.vendorId !== vendorId) {
      throw new PurchaseRequestError("Vendor tidak sesuai dengan Purchase Order.");
    }
  }

  const seenReceiptLineIds = new Set<string>();
 const validated: ValidatedReturnLine[] = [];

  const lineIds = inputLines.map((l) => l.purchaseReceiptLineId);
  const { postedMap, reservedMap } = await computeReturnQuantitiesByReceiptLine(
    q,
    companyId,
    lineIds,
    excludeReturnId,
  );

  for (const [idx, line] of inputLines.entries()) {
    if (seenReceiptLineIds.has(line.purchaseReceiptLineId)) {
      throw new PurchaseRequestError(`Duplikasi Purchase Receipt Line pada baris ${idx + 1}.`);
    }
    seenReceiptLineIds.add(line.purchaseReceiptLineId);

    const receiptLine = await q.PurchaseReceiptLine.where({ id: line.purchaseReceiptLineId })
      .forUpdate()
      .first();
    if (!receiptLine) {
      throw new PurchaseRequestError(`Purchase Receipt Line baris ${idx + 1} tidak ditemukan.`, "NOT_FOUND");
    }

    const receipt = await q.PurchaseReceipt.where({
      id: receiptLine.purchaseReceiptId,
      companyId,
    }).first();
    if (!receipt) {
      throw new PurchaseRequestError(`Purchase Receipt baris ${idx + 1} tidak ditemukan.`, "NOT_FOUND");
    }
    if (receipt.status !== "POSTED") {
      throw new PurchaseRequestError(`Purchase Receipt baris ${idx + 1} belum POSTED.`);
    }
    if (receipt.vendorId !== vendorId) {
      throw new PurchaseRequestError(`Vendor tidak sesuai dengan sumber Receipt baris ${idx + 1}.`);
    }
    if (purchaseOrderId && receipt.purchaseOrderId !== purchaseOrderId) {
      throw new PurchaseRequestError(`Purchase Order tidak sesuai dengan sumber Receipt baris ${idx + 1}.`);
    }
    if (!receiptLine.inventoryItemId) {
      throw new PurchaseRequestError(`Baris ${idx + 1} bukan item stok dan tidak dapat diretur.`);
    }

    const qty = toBn(line.quantity, `Return Qty baris ${idx + 1}`, { positive: true });
    const taxAmount = toBn(line.taxAmount ?? "0", `Tax Amount baris ${idx + 1}`, { nonNegative: true });

    const acceptedQty = new BigNumber(String(receiptLine.acceptedQuantity));
    const prevReturned = postedMap.get(receiptLine.id) ?? new BigNumber(0);
    const reservedQty = reservedMap.get(receiptLine.id) ?? new BigNumber(0);
    const available = BigNumber.max(0, acceptedQty.minus(prevReturned).minus(reservedQty));

    if (qty.gt(available)) {
      throw new PurchaseRequestError(
        `Return Qty baris ${idx + 1} melebihi Available Return Quantity (${available.toString()}).`,
      );
    }

    const unitCost = new BigNumber(String(receiptLine.unitCost));
    const subtotal = qty.times(unitCost).decimalPlaces(4, BigNumber.ROUND_HALF_UP);
    const lineTotal = subtotal.plus(taxAmount).decimalPlaces(4, BigNumber.ROUND_HALF_UP);

    validated.push({ receiptLine, receipt, quantity: qty, unitCost, taxAmount, lineTotal });
  }

  const derivedPoId =
    purchaseOrderId ??
    (validated.every((v) => v.receipt.purchaseOrderId === validated[0].receipt.purchaseOrderId)
      ? validated[0].receipt.purchaseOrderId
      : null);

  return { derivedPoId, validated };
}

async function syncDraftInventoryIssuesFromPurchaseReturn(
  orm: typeof db.orm,
  companyId: string,
  purchaseReturnId: string,
) {
  const q = orm.public;
  const ret = await q.PurchaseReturn.where({ id: purchaseReturnId, companyId }).first();
  if (!ret) throw new PurchaseRequestError("Purchase Return tidak ditemukan.", "NOT_FOUND");

  const existingLinked = (
    await q.InventoryIssue.where({
      companyId,
      sourceType: "PURCHASE_RETURN",
      sourceId: purchaseReturnId,
    }).all()
  ).filter((i) => i.status !== "CANCELLED");

  if (existingLinked.some((i) => i.status === "CONFIRMED" || i.status === "POSTED")) {
    throw new PurchaseRequestError(
      "Inventory Issue terkait sudah CONFIRMED atau POSTED; draft tidak dapat disinkronkan.",
    );
  }

  for (const draft of existingLinked) {
    const oldLines = await q.InventoryIssueLine.where({ inventoryIssueId: draft.id }).all();
    for (const l of oldLines) {
      await q.InventoryIssueLine.where({ id: l.id }).deleteFirst();
    }
    await q.InventoryIssue.where({ id: draft.id, companyId }).deleteFirst();
  }

  const returnLines = (
    await q.PurchaseReturnLine.where({ purchaseReturnId }).all()
  ).sort((a, b) => a.lineNumber - b.lineNumber);

  const byWarehouse = new Map<string, typeof returnLines>();
  for (const rl of returnLines) {
    const bucket = byWarehouse.get(rl.warehouseId) ?? [];
    bucket.push(rl);
    byWarehouse.set(rl.warehouseId, bucket);
  }

  const createdIds: string[] = [];
  for (const [warehouseId, whLines] of byWarehouse.entries()) {
    const issueNumber = await generateInventoryIssueNumber(q, companyId);
    const header = await q.InventoryIssue.create({
      companyId,
      branchId: whLines[0].branchId,
      warehouseId,
      issueNumber,
      issueDate: ret.returnDate,
      sourceType: "PURCHASE_RETURN",
      sourceId: ret.id,
      reason: ret.reason ?? "PURCHASE_RETURN",
      description: ret.description ?? `Purchase Return ${ret.returnNumber}`,
      status: "DRAFT",
    });

    for (const [idx, rl] of whLines.entries()) {
      const receiptLine = await q.PurchaseReceiptLine.where({ id: rl.purchaseReceiptLineId }).first();
      await assertLocation(
        orm,
        companyId,
        { branchId: rl.branchId, warehouseId },
        `baris ${idx + 1}`,
        rl.inventoryItemId,
      );
      const locationId = await resolveIssueLocationId(
        q,
        rl.inventoryItemId,
        warehouseId,
        receiptLine?.locationId ?? null,
      );
      const qty = new BigNumber(String(rl.quantity));
      const unitCost = new BigNumber(String(rl.unitCost));
      const totalCost = qty.times(unitCost).decimalPlaces(4, BigNumber.ROUND_HALF_UP);

      await q.InventoryIssueLine.create({
        inventoryIssueId: header.id,
        lineNumber: idx + 1,
        sourceLineId: rl.id,
        inventoryItemId: rl.inventoryItemId,
        uomId: rl.uomId,
        locationId,
        lotId: null,
        quantity: qty,
        unitCost,
        totalCost,
        description: rl.description,
      });
    }
    createdIds.push(header.id);
  }

  return createdIds;
}

export async function createPurchaseReturn(
  companyId: string,
  _actorUserId: string,
  input: PurchaseReturnInput,
) {
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;
    const { derivedPoId, validated } = await validatePurchaseReturnLines(
      q,
      companyId,
      input.vendorId,
      input.purchaseOrderId ?? null,
      input.lines,
    );

    const returnNumber = await generatePurchaseReturnNumber(q, companyId);
    const header = await q.PurchaseReturn.create({
      companyId,
      purchaseOrderId: derivedPoId,
      vendorId: input.vendorId,
      returnNumber,
      returnDate: input.returnDate as never,
      reason: input.reason || null,
      description: input.description || null,
      status: "DRAFT",
    });

    for (const [idx, item] of validated.entries()) {
      await assertLocation(
        orm,
        companyId,
        { branchId: item.receiptLine.branchId, warehouseId: item.receiptLine.warehouseId },
        `baris ${idx + 1}`,
        item.receiptLine.inventoryItemId,
      );
      await q.PurchaseReturnLine.create({
        purchaseReturnId: header.id,
        lineNumber: idx + 1,
        purchaseReceiptLineId: item.receiptLine.id,
        inventoryItemId: item.receiptLine.inventoryItemId!,
        uomId: item.receiptLine.uomId,
        branchId: item.receiptLine.branchId,
        warehouseId: item.receiptLine.warehouseId,
        description: item.receiptLine.description,
        quantity: item.quantity,
        unitCost: item.unitCost,
        taxAmount: item.taxAmount,
        lineTotal: item.lineTotal,
      });
    }

    await syncDraftInventoryIssuesFromPurchaseReturn(orm, companyId, header.id);
    return header.id;
  });
}

export async function updatePurchaseReturn(
  companyId: string,
  id: string,
  input: PurchaseReturnInput,
) {
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;

    const current = await q.PurchaseReturn.where({ id, companyId }).forUpdate().first();
    if (!current) throw new PurchaseRequestError("Purchase Return tidak ditemukan.", "NOT_FOUND");
    if (current.status !== "DRAFT") {
      throw new PurchaseRequestError("Hanya dokumen DRAFT yang dapat diedit.");
    }

    const { derivedPoId, validated } = await validatePurchaseReturnLines(
      q,
      companyId,
      input.vendorId,
      input.purchaseOrderId ?? null,
      input.lines,
      id,
    );

    await q.PurchaseReturn.where({ id, companyId }).updateFirst({
      purchaseOrderId: derivedPoId,
      vendorId: input.vendorId,
      returnDate: input.returnDate as never,
      reason: input.reason || null,
      description: input.description || null,
    });

    const oldLines = await q.PurchaseReturnLine.where({ purchaseReturnId: id }).all();
    for (const l of oldLines) {
      await q.PurchaseReturnLine.where({ id: l.id }).deleteFirst();
    }

    for (const [idx, item] of validated.entries()) {
      await assertLocation(
        orm,
        companyId,
        { branchId: item.receiptLine.branchId, warehouseId: item.receiptLine.warehouseId },
        `baris ${idx + 1}`,
        item.receiptLine.inventoryItemId,
      );
      await q.PurchaseReturnLine.create({
        purchaseReturnId: id,
        lineNumber: idx + 1,
        purchaseReceiptLineId: item.receiptLine.id,
        inventoryItemId: item.receiptLine.inventoryItemId!,
        uomId: item.receiptLine.uomId,
        branchId: item.receiptLine.branchId,
        warehouseId: item.receiptLine.warehouseId,
        description: item.receiptLine.description,
        quantity: item.quantity,
        unitCost: item.unitCost,
        taxAmount: item.taxAmount,
        lineTotal: item.lineTotal,
      });
    }

    await syncDraftInventoryIssuesFromPurchaseReturn(orm, companyId, id);
    return id;
  });
}

export async function confirmPurchaseReturn(companyId: string, id: string) {
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;

    const ret = await q.PurchaseReturn.where({ id, companyId }).forUpdate().first();
    if (!ret) throw new PurchaseRequestError("Purchase Return tidak ditemukan.", "NOT_FOUND");
    if (ret.status !== "DRAFT") {
      throw new PurchaseRequestError("Hanya Purchase Return DRAFT yang dapat di-confirm.");
    }

    const lines = await q.PurchaseReturnLine.where({ purchaseReturnId: id }).all();
    if (!lines.length) throw new PurchaseRequestError("Purchase Return harus memiliki minimal 1 baris.");

    await validatePurchaseReturnLines(
      q,
      companyId,
      ret.vendorId,
      ret.purchaseOrderId,
      lines.map((l) => ({
        id: l.id,
        purchaseReceiptLineId: l.purchaseReceiptLineId,
        quantity: String(l.quantity),
        taxAmount: String(l.taxAmount),
      })),
      id,
    );

    let linkedIssues = (
      await q.InventoryIssue.where({ companyId, sourceType: "PURCHASE_RETURN", sourceId: id }).all()
    ).filter((i) => i.status !== "CANCELLED");

    if (!linkedIssues.length) {
      await syncDraftInventoryIssuesFromPurchaseReturn(orm, companyId, id);
      linkedIssues = (
        await q.InventoryIssue.where({ companyId, sourceType: "PURCHASE_RETURN", sourceId: id }).all()
      ).filter((i) => i.status !== "CANCELLED");
    }

    const confirmedAt = new Date();
    for (const issue of linkedIssues) {
      if (issue.status === "DRAFT") {
        await q.InventoryIssue.where({ id: issue.id, companyId }).updateFirst({
          status: "CONFIRMED",
          confirmedAt,
        });
      }
    }

    await q.PurchaseReturn.where({ id, companyId }).updateFirst({ status: "CONFIRMED" });
  });
}

export async function postPurchaseReturn(companyId: string, userId: string, id: string) {
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;

    const ret = await q.PurchaseReturn.where({ id, companyId }).forUpdate().first();
    if (!ret) throw new PurchaseRequestError("Purchase Return tidak ditemukan.", "NOT_FOUND");
    if (ret.status === "POSTED") {
      throw new PurchaseRequestError("Purchase Return sudah POSTED (double posting dicegah).");
    }
    if (ret.status !== "CONFIRMED") {
      throw new PurchaseRequestError("Hanya Purchase Return CONFIRMED yang dapat di-post.");
    }

    const lines = await q.PurchaseReturnLine.where({ purchaseReturnId: id }).all();
    if (!lines.length) throw new PurchaseRequestError("Purchase Return tidak memiliki baris.");

    const { validated } = await validatePurchaseReturnLines(
      q,
      companyId,
      ret.vendorId,
      ret.purchaseOrderId,
      lines.map((l) => ({
        id: l.id,
        purchaseReceiptLineId: l.purchaseReceiptLineId,
        quantity: String(l.quantity),
        taxAmount: String(l.taxAmount),
      })),
      id,
    );

    let linkedIssues = (
      await q.InventoryIssue.where({ companyId, sourceType: "PURCHASE_RETURN", sourceId: id }).all()
    ).filter((i) => i.status !== "CANCELLED");

    if (!linkedIssues.length) {
      await syncDraftInventoryIssuesFromPurchaseReturn(orm, companyId, id);
      linkedIssues = (
        await q.InventoryIssue.where({ companyId, sourceType: "PURCHASE_RETURN", sourceId: id }).all()
      ).filter((i) => i.status !== "CANCELLED");
    }

    const postedIssueIds: string[] = [];
    for (const issue of linkedIssues) {
      if (issue.status === "DRAFT") {
        await q.InventoryIssue.where({ id: issue.id, companyId }).updateFirst({
          status: "CONFIRMED",
          confirmedAt: issue.confirmedAt ?? new Date(),
        });
      }
      if (issue.status !== "POSTED") {
        const posted = await postInventoryIssue(companyId, userId, issue.id, { txOrm: orm });
        postedIssueIds.push(posted.inventoryIssueId);
      } else {
        postedIssueIds.push(issue.id);
      }
    }

    for (const item of validated) {
      const poLine = await q.PurchaseOrderLine.where({ id: item.receiptLine.purchaseOrderLineId })
        .forUpdate()
        .first();
      if (!poLine) throw new PurchaseRequestError("PO Line terkait tidak ditemukan.");

      const nextReturned = new BigNumber(String(poLine.returnedQuantity)).plus(item.quantity);
      await q.PurchaseOrderLine.where({ id: poLine.id }).updateFirst({
        returnedQuantity: nextReturned,
      });
    }

    await q.PurchaseReturn.where({ id, companyId }).updateFirst({
      status: "POSTED",
      postedAt: new Date(),
      postedById: userId,
    });

    return { inventoryIssueIds: postedIssueIds };
  });
}

export async function cancelPurchaseReturn(companyId: string, id: string) {
  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const ret = await q.PurchaseReturn.where({ id, companyId }).forUpdate().first();
    if (!ret) throw new PurchaseRequestError("Purchase Return tidak ditemukan.", "NOT_FOUND");
    if (ret.status === "POSTED") {
      throw new PurchaseRequestError("Purchase Return yang sudah POSTED tidak dapat dibatalkan.");
    }
    if (ret.status !== "CONFIRMED" && ret.status !== "DRAFT") {
      throw new PurchaseRequestError("Status Purchase Return tidak dapat dibatalkan.");
    }

    const linkedIssues = (
      await q.InventoryIssue.where({ companyId, sourceType: "PURCHASE_RETURN", sourceId: id }).all()
    ).filter((i) => i.status !== "CANCELLED");

    if (linkedIssues.some((i) => i.status === "POSTED")) {
      throw new PurchaseRequestError("Inventory Issue sudah POSTED; gunakan reversal.");
    }

    for (const issue of linkedIssues) {
      await q.InventoryIssue.where({ id: issue.id, companyId }).updateFirst({ status: "CANCELLED" });
    }
    await q.PurchaseReturn.where({ id, companyId }).updateFirst({ status: "CANCELLED" });
  });
}

export async function deletePurchaseReturnDraft(companyId: string, id: string) {
  return db.transaction(async (tx) => {
    const q = tx.orm.public;
    const ret = await q.PurchaseReturn.where({ id, companyId }).forUpdate().first();
    if (!ret) throw new PurchaseRequestError("Purchase Return tidak ditemukan.", "NOT_FOUND");
    if (ret.status !== "DRAFT") {
      throw new PurchaseRequestError("Hanya dokumen DRAFT yang dapat dihapus.");
    }

    const linkedIssues = (
      await q.InventoryIssue.where({ companyId, sourceType: "PURCHASE_RETURN", sourceId: id }).all()
    ).filter((i) => i.status !== "CANCELLED");

    if (linkedIssues.some((i) => i.status !== "DRAFT")) {
      throw new PurchaseRequestError("Inventory Issue terkait sudah CONFIRMED atau POSTED.");
    }

    for (const issue of linkedIssues) {
      const issueLines = await q.InventoryIssueLine.where({ inventoryIssueId: issue.id }).all();
      for (const l of issueLines) await q.InventoryIssueLine.where({ id: l.id }).deleteFirst();
      await q.InventoryIssue.where({ id: issue.id, companyId }).deleteFirst();
    }

    const lines = await q.PurchaseReturnLine.where({ purchaseReturnId: id }).all();
    for (const l of lines) await q.PurchaseReturnLine.where({ id: l.id }).deleteFirst();
    await q.PurchaseReturn.where({ id, companyId }).deleteFirst();
  });
}

export async function loadPurchaseReturns(companyId: string) {
  const [returns, orders, vendors, lines] = await Promise.all([
    p.PurchaseReturn.where({ companyId }).all(),
    p.PurchaseOrder.where({ companyId }).all(),
    p.Vendor.where({ companyId }).all(),
    p.PurchaseReturnLine.where({}).all(),
  ]);

  const poMap = new Map(orders.map((o) => [o.id, o]));
  const vendorMap = new Map(vendors.map((v) => [v.id, v]));

  return returns
    .map((r) => {
      const own = lines.filter((l) => l.purchaseReturnId === r.id);
      const totalQty = own.reduce((a, l) => a.plus(String(l.quantity)), new BigNumber(0));
      const totalAmount = own.reduce((a, l) => a.plus(String(l.lineTotal)), new BigNumber(0));
      return {
        id: r.id,
        returnNumber: r.returnNumber,
        returnDate: dateText(r.returnDate),
        purchaseOrderId: r.purchaseOrderId ?? "",
        orderNumber: r.purchaseOrderId ? (poMap.get(r.purchaseOrderId)?.orderNumber ?? "—") : "—",
        vendorId: r.vendorId,
        vendorName: vendorMap.get(r.vendorId)?.vendorName ?? "—",
        totalLines: own.length,
        totalQuantity: totalQty.toString(),
        totalAmount: totalAmount.toString(),
        status: r.status,
        createdAt: r.createdAt.toISOString().slice(0, 10),
      };
    })
    .sort((a, b) => (b.returnDate ?? "").localeCompare(a.returnDate ?? ""));
}

export async function loadPurchaseReturn(companyId: string, id: string) {
  const ret = await p.PurchaseReturn.where({ id, companyId }).first();
  if (!ret) return null;

  const [po, vendor, lines, receiptLines, receipts, items, uoms, branches, warehouses, users, issues] =
    await Promise.all([
      ret.purchaseOrderId
        ? p.PurchaseOrder.where({ id: ret.purchaseOrderId, companyId }).first()
        : Promise.resolve(null),
      p.Vendor.where({ id: ret.vendorId, companyId }).first(),
      p.PurchaseReturnLine.where({ purchaseReturnId: id }).all(),
      p.PurchaseReceiptLine.where({}).all(),
      p.PurchaseReceipt.where({ companyId }).all(),
      p.InventoryItem.where({}).all(),
      p.UnitOfMeasure.where({}).all(),
      p.Branch.where({ companyId }).all(),
      p.Warehouse.where({}).all(),
      p.AppUser.where({}).all(),
      p.InventoryIssue.where({ companyId, sourceType: "PURCHASE_RETURN", sourceId: id }).all(),
    ]);

  const rlMap = new Map(receiptLines.map((l) => [l.id, l]));
  const rMap = new Map(receipts.map((r) => [r.id, r]));
  const itemMap = new Map(items.map((i) => [i.id, i]));
  const uomMap = new Map(uoms.map((u) => [u.id, u]));
  const branchMap = new Map(branches.map((b) => [b.id, b]));
  const whMap = new Map(warehouses.map((w) => [w.id, w]));
  const userMap = new Map(users.map((u) => [u.id, u]));

  const mappedLines = lines
    .sort((a, b) => a.lineNumber - b.lineNumber)
    .map((l) => {
      const rl = rlMap.get(l.purchaseReceiptLineId);
      const rc = rl ? rMap.get(rl.purchaseReceiptId) : undefined;
      const item = itemMap.get(l.inventoryItemId);
      const qty = new BigNumber(String(l.quantity));
      const unitCost = new BigNumber(String(l.unitCost));
      const taxAmount = new BigNumber(String(l.taxAmount));
      const subtotal = qty.times(unitCost).decimalPlaces(4, BigNumber.ROUND_HALF_UP);
      return {
        id: l.id,
        lineNumber: l.lineNumber,
        purchaseReceiptLineId: l.purchaseReceiptLineId,
        receiptNumber: rc?.receiptNumber ?? "—",
        inventoryItemId: l.inventoryItemId,
        itemCode: item?.itemCode ?? "",
        itemName: item?.itemName ?? "",
        inventoryItem: item ? `${item.itemCode} - ${item.itemName}` : l.inventoryItemId,
        description: l.description,
        acceptedQuantity: rl ? String(rl.acceptedQuantity) : "0",
        quantity: qty.toString(),
        uomId: l.uomId,
        uomCode: uomMap.get(l.uomId)?.uomCode ?? "—",
        branchId: l.branchId,
        branchName: branchMap.get(l.branchId)?.branchName ?? "—",
        warehouseId: l.warehouseId,
        warehouseName: whMap.get(l.warehouseId)?.warehouseName ?? "—",
        unitCost: unitCost.toString(),
        subtotal: subtotal.toString(),
        taxAmount: taxAmount.toString(),
        lineTotal: new BigNumber(String(l.lineTotal)).toString(),
      };
    });

  const subtotal = mappedLines.reduce((a, l) => a.plus(l.subtotal), new BigNumber(0));
  const taxTotal = mappedLines.reduce((a, l) => a.plus(l.taxAmount), new BigNumber(0));
  const grandTotal = mappedLines.reduce((a, l) => a.plus(l.lineTotal), new BigNumber(0));

  return {
    id: ret.id,
    returnNumber: ret.returnNumber,
    returnDate: dateText(ret.returnDate),
    reason: ret.reason ?? "",
    description: ret.description ?? "",
    status: ret.status,
    purchaseOrderId: ret.purchaseOrderId ?? "",
    orderNumber: po?.orderNumber ?? "—",
    vendorId: ret.vendorId,
    vendorCode: vendor?.vendorCode ?? "—",
    vendorName: vendor?.vendorName ?? "—",
    postedAt: ret.postedAt?.toISOString() ?? null,
    postedBy: ret.postedById ? (userMap.get(ret.postedById)?.fullName ?? "—") : "—",
    createdAt: ret.createdAt.toISOString(),
    updatedAt: ret.updatedAt.toISOString(),
    summary: {
      totalLines: mappedLines.length,
      totalQuantity: mappedLines.reduce((a, l) => a.plus(l.quantity), new BigNumber(0)).toString(),
      subtotal: subtotal.toString(),
      taxTotal: taxTotal.toString(),
      grandTotal: grandTotal.toString(),
    },
    lines: mappedLines,
    inventoryIssues: issues.map((i) => ({
      id: i.id,
      issueNumber: i.issueNumber,
      warehouseId: i.warehouseId,
      status: i.status,
    })),
  };
}