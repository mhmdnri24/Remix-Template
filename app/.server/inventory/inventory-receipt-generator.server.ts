import { BigNumber } from "bignumber.js";
 import { db } from "../../../src/prisma/db";
 import { PurchaseRequestError } from "../procurement/errors";
 import { assertLocation } from "../procurement/location.server";
 
 
 

type OrmPublic = typeof db.orm.public;

export type GenerateInventoryReceiptsResult = {
  purchaseReceiptId: string;
  receipts: Array<{
    id: string;
    receiptNumber: string;
    warehouseId: string;
    status: string;
    created: boolean;
    lineCount: number;
  }>;
};

async function generateInventoryReceiptNumber(q: OrmPublic, companyId: string) {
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

async function resolveLocationId(
  q: OrmPublic,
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

/**
 * Meng-generate dokumen InventoryReceipt (DRAFT/CONFIRMED) dari PurchaseReceipt
 * secara idempoten dan dikelompokkan per warehouseId.
 *
 * Tidak menyentuh InventoryCostTransaction, InventoryCostBalance, maupun InventoryStockBalance.
 */
export async function generateInventoryReceiptsFromPurchaseReceipt(
  companyId: string,
  purchaseReceiptId: string,
  opts?: {
    targetStatus?: "DRAFT" | "CONFIRMED";
    txOrm?: typeof db.orm;
  },
): Promise<GenerateInventoryReceiptsResult> {
  const run = async (orm: typeof db.orm): Promise<GenerateInventoryReceiptsResult> => {
    const q = orm.public;
    const targetStatus = opts?.targetStatus ?? "DRAFT";

    const receipt = await q.PurchaseReceipt.where({ id: purchaseReceiptId, companyId })
      .forUpdate()
      .first();
    if (!receipt) {
      throw new PurchaseRequestError("Purchase Receipt tidak ditemukan.", "NOT_FOUND");
    }
    if (receipt.status === "CANCELLED") {
      throw new PurchaseRequestError(
        "Purchase Receipt yang sudah CANCELLED tidak dapat di-generate.",
      );
    }

    const [po, lines, poLines] = await Promise.all([
      q.PurchaseOrder.where({ id: receipt.purchaseOrderId, companyId }).first(),
      q.PurchaseReceiptLine.where({ purchaseReceiptId: receipt.id }).all(),
      q.PurchaseOrderLine.where({ purchaseOrderId: receipt.purchaseOrderId }).all(),
    ]);
    const poLineMap = new Map(poLines.map((l) => [l.id, l]));

    const eligibleLines = lines
      .filter((l) => new BigNumber(String(l.acceptedQuantity)).gt(0))
      .sort((a, b) => a.lineNumber - b.lineNumber);

    if (!eligibleLines.length) {
      throw new PurchaseRequestError(
        "Tidak ada baris Purchase Receipt dengan Accepted Qty > 0.",
      );
    }

    const linesByWarehouse = new Map<string, typeof eligibleLines>();
    for (const line of eligibleLines) {
      const arr = linesByWarehouse.get(line.warehouseId) ?? [];
      arr.push(line);
      linesByWarehouse.set(line.warehouseId, arr);
    }

    const existingReceipts = (
      await q.InventoryReceipt.where({ companyId, purchaseReceiptId: receipt.id }).all()
    ).filter((r) => r.status !== "CANCELLED");

    const results: GenerateInventoryReceiptsResult["receipts"] = [];

    for (const [warehouseId, whLines] of linesByWarehouse.entries()) {
      const existing = existingReceipts.find((r) => r.warehouseId === warehouseId);
      if (existing) {
        const existingLines = await q.InventoryReceiptLine.where({
          inventoryReceiptId: existing.id,
        }).all();
        results.push({
          id: existing.id,
          receiptNumber: existing.receiptNumber,
          warehouseId: existing.warehouseId,
          status: existing.status,
          created: false,
          lineCount: existingLines.length,
        });
        continue;
      }

      const receiptNumber = await generateInventoryReceiptNumber(q, companyId);
      const branchId = whLines[0].branchId;
      const now = new Date();

      const header = await q.InventoryReceipt.create({
        companyId,
        branchId,
        warehouseId,
        receiptNumber,
        receiptDate: receipt.receiptDate,
        sourceType: "PURCHASE_RECEIPT",
        sourceId: receipt.id,
        purchaseReceiptId: receipt.id,
        description:
          receipt.description ??
          `Generated from Purchase Receipt ${receipt.receiptNumber}${
            po ? ` (PO ${po.orderNumber})` : ""
          }`,
        status: targetStatus,
        confirmedAt: targetStatus === "CONFIRMED" ? now : null,
      });

      for (const [idx, line] of whLines.entries()) {
        const poLine = poLineMap.get(line.purchaseOrderLineId);
        const itemId = line.inventoryItemId ?? poLine?.inventoryItemId ?? null;
        if (!itemId) {
          throw new PurchaseRequestError(
            `Baris ${line.lineNumber} tidak memiliki inventoryItemId untuk InventoryReceipt.`,
          );
        }

        await assertLocation(
          orm,
          companyId,
          { branchId: line.branchId, warehouseId: line.warehouseId },
          `baris ${idx + 1}`,
          itemId,
        );

        const locationId = await resolveLocationId(q, itemId, warehouseId, line.locationId);
        const qty = new BigNumber(String(line.acceptedQuantity));
        const unitCost = new BigNumber(String(line.unitCost ?? poLine?.unitPrice ?? 0));
        const totalCost = qty.times(unitCost).decimalPlaces(4, BigNumber.ROUND_HALF_UP);

        await q.InventoryReceiptLine.create({
          inventoryReceiptId: header.id,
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

      results.push({
        id: header.id,
        receiptNumber: header.receiptNumber,
        warehouseId: header.warehouseId,
        status: header.status,
        created: true,
        lineCount: whLines.length,
      });
    }

    return {
      purchaseReceiptId: receipt.id,
      receipts: results,
    };
  };

  if (opts?.txOrm) {
    return run(opts.txOrm);
  }

  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    return run(orm);
  });
}