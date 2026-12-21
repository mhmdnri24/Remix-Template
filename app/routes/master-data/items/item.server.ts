import { db } from "../../../../src/prisma/db";
import type {
  ItemClassOption,
  ItemOptions,
} from "./types/item.types";

const p = db.orm.public;

/** Data untuk dropdown Item Class, Category, dan Base UoM. */
export async function loadItemOptions(): Promise<ItemOptions> {
  const [classes, categories, uoms] = await Promise.all([
    p.ItemClass.where({}).all(),
    p.ItemCategory.where({}).all(),
    p.UnitOfMeasure.where({}).all(),
  ]);

  return {
    classes: classes.map((row) => ({
      id: row.id,
      classCode: row.classCode,
      className: row.className,
      itemType: row.itemType as ItemClassOption["itemType"],
      valuationMethod: row.valuationMethod as ItemClassOption["valuationMethod"],
      trackingMethod: row.trackingMethod as ItemClassOption["trackingMethod"],
      isPurchasable: row.isPurchasable,
      isSellable: row.isSellable,
      isActive: row.isActive,
    })),
    categories: categories.map((row) => ({
      id: row.id,
      categoryCode: row.categoryCode,
      categoryName: row.categoryName,
      isActive: row.isActive,
    })),
    uoms: uoms.map((row) => ({
      id: row.id,
      uomCode: row.uomCode,
      uomName: row.uomName,
      isActive: row.isActive,
    })),
  };
}

/**
 * true = item sudah punya stok, saldo biaya, atau transaksi biaya.
 * Dipakai untuk mengunci Item Class, Base UoM, dan konfigurasi valuasi.
 */
export async function hasStockActivity(
  inventoryItemId: string,
): Promise<boolean> {
  const [costTransaction, costBalance, itemWarehouse] = await Promise.all([
    p.InventoryCostTransaction.where({ inventoryItemId }).first(),
    p.InventoryCostBalance.where({ inventoryItemId }).first(),
    p.ItemWarehouse.where({ inventoryItemId }).first(),
  ]);

  return Boolean(costTransaction || costBalance || itemWarehouse);
}