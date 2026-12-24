import { BigNumber } from "bignumber.js";
 
import { PurchaseRequestError } from "../procurement/errors";
import { db } from "../../../src/prisma/db";

type OrmPublic = typeof db.orm.public;

export type PostInventoryIssueResult = {
  inventoryIssueId: string;
  issueNumber: string;
  status: "POSTED";
  postedAt: string;
  postedLineCount: number;
};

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
  return { baseQuantity: quantity.times(factor), unitFactor: factor };
}

export async function postInventoryIssue(
  companyId: string,
  userId: string,
  inventoryIssueId: string,
  opts?: { txOrm?: typeof db.orm },
): Promise<PostInventoryIssueResult> {
  const run = async (orm: typeof db.orm): Promise<PostInventoryIssueResult> => {
    const q = orm.public;

    const issue = await q.InventoryIssue.where({ id: inventoryIssueId, companyId })
      .forUpdate()
      .first();
    if (!issue) throw new PurchaseRequestError("Inventory Issue tidak ditemukan.", "NOT_FOUND");
    if (issue.status === "POSTED") {
      throw new PurchaseRequestError("Inventory Issue sudah POSTED (double posting dicegah).");
    }
    if (issue.status === "CANCELLED") {
      throw new PurchaseRequestError("Inventory Issue CANCELLED tidak dapat di-post.");
    }
    if (issue.status !== "CONFIRMED") {
      throw new PurchaseRequestError("Hanya Inventory Issue CONFIRMED yang dapat di-post.");
    }

    const lines = (
      await q.InventoryIssueLine.where({ inventoryIssueId: issue.id }).all()
    ).sort((a, b) => a.lineNumber - b.lineNumber);
    if (!lines.length) throw new PurchaseRequestError("Inventory Issue tidak memiliki baris.");

    let postedLineCount = 0;

    for (const line of lines) {
      const existingTx = await q.InventoryCostTransaction.where({
        companyId,
        sourceType: "INVENTORY_ISSUE",
        sourceId: issue.id,
        sourceLineId: line.id,
      }).first();
      if (existingTx) {
        throw new PurchaseRequestError(
          `Transaksi ledger untuk baris ${line.lineNumber} sudah tercatat.`,
        );
      }

      const rawQty = new BigNumber(String(line.quantity));
      if (rawQty.lte(0)) continue;

      const { baseQuantity, unitFactor } = await convertToBaseQuantity(
        q,
        line.inventoryItemId,
        line.uomId,
        rawQty,
      );

      const costBalance = await q.InventoryCostBalance.where({
        inventoryItemId: line.inventoryItemId,
        warehouseId: issue.warehouseId,
      })
        .forUpdate()
        .first();

      const prevQty = new BigNumber(String(costBalance?.quantityOnHand ?? 0));
      const prevVal = new BigNumber(String(costBalance?.inventoryValue ?? 0));
      if (prevQty.lt(baseQuantity)) {
        throw new PurchaseRequestError(
          `Stok tidak mencukupi untuk pengeluaran item ${line.inventoryItemId} (tersedia ${prevQty.toString()}, dibutuhkan ${baseQuantity.toString()}).`,
        );
      }

      const stockBalances = await q.InventoryStockBalance.where({
        companyId,
        inventoryItemId: line.inventoryItemId,
        warehouseId: issue.warehouseId,
        locationId: line.locationId,
      }).all();
      const stockBalance = stockBalances.find(
        (sb) => (sb.lotId ?? null) === (line.lotId ?? null),
      );

      const prevStockQty = new BigNumber(String(stockBalance?.quantityOnHand ?? 0));
      const reservedQty = new BigNumber(String(stockBalance?.quantityReserved ?? 0));
      if (!stockBalance || prevStockQty.lt(baseQuantity)) {
        throw new PurchaseRequestError(
          `Stok lokasi tidak mencukupi untuk pengeluaran baris ${line.lineNumber}.`,
        );
      }

      const lineUnitCost = new BigNumber(String(line.unitCost ?? 0));
      const fallbackUnitCost = unitFactor.gt(0)
        ? lineUnitCost.dividedBy(unitFactor)
        : lineUnitCost;
      const effectiveAvgCost =
        prevQty.gt(0) && prevVal.gt(0)
          ? prevVal.dividedBy(prevQty)
          : fallbackUnitCost;

      const issueCost = baseQuantity
        .times(effectiveAvgCost)
        .decimalPlaces(4, BigNumber.ROUND_HALF_UP);
      const nextQty = prevQty.minus(baseQuantity);
      const nextVal = BigNumber.max(0, prevVal.minus(issueCost));
      const nextAvg = nextQty.gt(0)
        ? nextVal.dividedBy(nextQty).decimalPlaces(8, BigNumber.ROUND_HALF_UP)
        : new BigNumber(0);

      await q.InventoryCostBalance.where({ id: costBalance!.id }).updateFirst({
        quantityOnHand: nextQty,
        inventoryValue: nextVal,
        averageCost: nextAvg,
      });

      const nextReserved = BigNumber.max(0, reservedQty.minus(baseQuantity));
      await q.InventoryStockBalance.where({ id: stockBalance.id }).updateFirst({
        quantityOnHand: prevStockQty.minus(baseQuantity),
        quantityReserved: nextReserved,
      });

      await q.InventoryCostTransaction.create({
        companyId,
        inventoryItemId: line.inventoryItemId,
        warehouseId: issue.warehouseId,
        locationId: line.locationId,
        lotId: line.lotId ?? null,
        serialId: null,
        transactionDate: issue.issueDate,
        transactionType: "ISSUE",
        sourceType: "INVENTORY_ISSUE",
        sourceId: issue.id,
        sourceLineId: line.id,
        quantityIn: new BigNumber(0),
        quantityOut: baseQuantity,
        unitCost: effectiveAvgCost.decimalPlaces(8, BigNumber.ROUND_HALF_UP),
        totalCost: issueCost,
        balanceQuantity: nextQty,
        balanceValue: nextVal,
        averageCost: nextAvg,
      });

      postedLineCount += 1;
    }

    if (postedLineCount === 0) {
      throw new PurchaseRequestError("Tidak ada baris dengan quantity > 0 untuk di-post.");
    }

    const postedAt = new Date();
    await q.InventoryIssue.where({ id: issue.id, companyId }).updateFirst({
      status: "POSTED",
      postedAt,
      postedById: userId,
    });

    return {
      inventoryIssueId: issue.id,
      issueNumber: issue.issueNumber,
      status: "POSTED",
      postedAt: postedAt.toISOString(),
      postedLineCount,
    };
  };

  if (opts?.txOrm) return run(opts.txOrm);
  return db.transaction(async (tx) => run(tx.orm as unknown as typeof db.orm));
}