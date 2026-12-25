import { BigNumber } from "bignumber.js";
 
 
import { db } from "../../../src/prisma/db";
import { PurchaseRequestError } from "../procurement/errors";

type OrmPublic = typeof db.orm.public;

export type PostInventoryReceiptResult = {
  inventoryReceiptId: string;
  receiptNumber: string;
  status: "POSTED";
  postedAt: string;
  postedLineCount: number;
};

async function resolveTargetLocationId(
  q: OrmPublic,
  inventoryItemId: string,
  warehouseId: string,
  locationId: string | null,
) {
  if (locationId) {
    const loc = await q.WarehouseLocation.where({
      id: locationId,
      warehouseId,
      isActive: true,
    }).first();
    if (!loc) {
      throw new PurchaseRequestError(
        `Location ${locationId} tidak valid atau tidak aktif untuk warehouse ${warehouseId}.`,
      );
    }
    return loc.id;
  }

  const itemWh = await q.ItemWarehouse.where({
    inventoryItemId,
    warehouseId,
    isActive: true,
  }).first();
  if (itemWh?.defaultLocationId) return itemWh.defaultLocationId;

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

async function convertToBaseQuantity(
  q: OrmPublic,
  inventoryItemId: string,
  uomId: string,
  quantity: BigNumber,
) {
  const item = await q.InventoryItem.where({ id: inventoryItemId }).first();
  if (!item) {
    throw new PurchaseRequestError(`InventoryItem ${inventoryItemId} tidak ditemukan.`, "NOT_FOUND");
  }

  if (!item.baseUomId || item.baseUomId === uomId) {
    return { baseQuantity: quantity, unitFactor: new BigNumber(1) };
  }

  const conv = await q.ItemUomConversion.where({
    inventoryItemId,
    uomId,
    isActive: true,
  }).first();

  if (!conv) {
    throw new PurchaseRequestError(
      `Konversi UOM tidak ditemukan untuk item ${item.itemCode} dengan UOM ${uomId}.`,
    );
  }

  const factor = new BigNumber(String(conv.conversionRate));
  if (factor.lte(0)) {
    throw new PurchaseRequestError(`Conversion rate tidak valid untuk item ${item.itemCode}.`);
  }

  return {
    baseQuantity: quantity.times(factor),
    unitFactor: factor,
  };
}

export async function postInventoryReceipt(
  companyId: string,
  userId: string,
  inventoryReceiptId: string,
  opts?: { txOrm?: typeof db.orm },
): Promise<PostInventoryReceiptResult> {
  const run = async (orm: typeof db.orm): Promise<PostInventoryReceiptResult> => {
    const q = orm.public;

    const receipt = await q.InventoryReceipt.where({
      id: inventoryReceiptId,
      companyId,
    })
      .forUpdate()
      .first();

    if (!receipt) {
      throw new PurchaseRequestError("Inventory Receipt tidak ditemukan.", "NOT_FOUND");
    }
    if (receipt.status === "POSTED") {
      throw new PurchaseRequestError("Inventory Receipt sudah POSTED (double posting dicegah).");
    }
    if (receipt.status === "CANCELLED") {
      throw new PurchaseRequestError("Inventory Receipt yang CANCELLED tidak dapat di-post.");
    }
    if (receipt.status !== "CONFIRMED") {
      throw new PurchaseRequestError("Hanya Inventory Receipt CONFIRMED yang dapat di-post.");
    }

    const lines = (
      await q.InventoryReceiptLine.where({ inventoryReceiptId: receipt.id }).all()
    ).sort((a, b) => a.lineNumber - b.lineNumber);

    if (!lines.length) {
      throw new PurchaseRequestError("Inventory Receipt tidak memiliki baris.");
    }

    let postedLineCount = 0;

    for (const line of lines) {
      const existingTx = await q.InventoryCostTransaction.where({
        companyId,
        sourceType: "INVENTORY_RECEIPT",
        sourceId: receipt.id,
        sourceLineId: line.id,
      }).first();

      if (existingTx) {
        throw new PurchaseRequestError(
          `Transaksi ledger untuk baris ${line.lineNumber} sudah tercatat.`,
        );
      }

      const rawQty = new BigNumber(String(line.quantity));
      if (rawQty.lte(0)) {
        continue;
      }

      const { baseQuantity, unitFactor } = await convertToBaseQuantity(
        q,
        line.inventoryItemId,
        line.uomId,
        rawQty,
      );

      const rawUnitCost = new BigNumber(String(line.unitCost ?? 0));
      const baseUnitCost = unitFactor.gt(0)
        ? rawUnitCost.dividedBy(unitFactor).decimalPlaces(8, BigNumber.ROUND_HALF_UP)
        : rawUnitCost;
      const totalCost = baseQuantity
        .times(baseUnitCost)
        .decimalPlaces(4, BigNumber.ROUND_HALF_UP);

      const locationId = await resolveTargetLocationId(
        q,
        line.inventoryItemId,
        receipt.warehouseId,
        line.locationId,
      );

      // 1. Update saldo biaya agregat per item + warehouse (Moving Average Cost)
      const costBalance = await q.InventoryCostBalance.where({
        inventoryItemId: line.inventoryItemId,
        warehouseId: receipt.warehouseId,
      })
        .forUpdate()
        .first();

      const prevQty = new BigNumber(String(costBalance?.quantityOnHand ?? 0));
      const prevVal = new BigNumber(String(costBalance?.inventoryValue ?? 0));
      const nextQty = prevQty.plus(baseQuantity);
      const nextVal = prevVal.plus(totalCost);
      const nextAvg = nextQty.gt(0)
        ? nextVal.dividedBy(nextQty).decimalPlaces(8, BigNumber.ROUND_HALF_UP)
        : new BigNumber(0);

      if (costBalance) {
        await q.InventoryCostBalance.where({ id: costBalance.id }).updateFirst({
          quantityOnHand: nextQty,
          inventoryValue: nextVal,
          averageCost: nextAvg,
        });
      } else {
        await q.InventoryCostBalance.create({
          inventoryItemId: line.inventoryItemId,
          warehouseId: receipt.warehouseId,
          quantityOnHand: nextQty,
          inventoryValue: nextVal,
          averageCost: nextAvg,
        });
      }

      // 2. Update saldo stok operasional per lokasi / lot
      const stockBalances = await q.InventoryStockBalance.where({
        companyId,
        inventoryItemId: line.inventoryItemId,
        warehouseId: receipt.warehouseId,
        locationId,
      }).all();

     const stockBalance = stockBalances.find(
  (sb) =>
    sb.companyId === companyId &&
    sb.inventoryItemId === line.inventoryItemId &&
    sb.warehouseId === receipt.warehouseId &&
    sb.locationId === locationId &&
    (sb.lotId ?? null) === (line.lotId ?? null),
);

      const prevStockQty = new BigNumber(String(stockBalance?.quantityOnHand ?? 0));
      const nextStockQty = prevStockQty.plus(baseQuantity);

      if (stockBalance) {
        await q.InventoryStockBalance.where({ id: stockBalance.id }).updateFirst({
          quantityOnHand: nextStockQty,
        });
      } else {
        await q.InventoryStockBalance.create({
          companyId,
          inventoryItemId: line.inventoryItemId,
          warehouseId: receipt.warehouseId,
          locationId,
          lotId: line.lotId ?? null,
          quantityOnHand: nextStockQty,
          quantityReserved: new BigNumber(0),
        });
      }

      // 3. Tulis kartu mutasi & biaya (idempoten per sourceType + sourceId + sourceLineId)
      await q.InventoryCostTransaction.create({
        companyId,
        inventoryItemId: line.inventoryItemId,
        warehouseId: receipt.warehouseId,
        locationId,
        lotId: line.lotId ?? null,
        serialId: null,
        transactionDate: receipt.receiptDate,
        transactionType: "RECEIPT",
        sourceType: "INVENTORY_RECEIPT",
        sourceId: receipt.id,
        sourceLineId: line.id,
        quantityIn: baseQuantity,
        quantityOut: new BigNumber(0),
        unitCost: baseUnitCost,
        totalCost,
        balanceQuantity: nextQty,
        balanceValue: nextVal,
        averageCost: nextAvg,
      });

      postedLineCount += 1;
    }

    if (postedLineCount === 0) {
      throw new PurchaseRequestError(
        "Tidak ada baris dengan quantity > 0 untuk di-post.",
      );
    }

    const postedAt = new Date();
    await q.InventoryReceipt.where({ id: receipt.id, companyId }).updateFirst({
      status: "POSTED",
      postedAt,
      postedById: userId,
    });

    return {
      inventoryReceiptId: receipt.id,
      receiptNumber: receipt.receiptNumber,
      status: "POSTED",
      postedAt: postedAt.toISOString(),
      postedLineCount,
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