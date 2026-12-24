import type { db } from "../../../src/prisma/db";
import { PurchaseRequestError } from "./errors";

type Orm = typeof db.orm;
export type Location = { branchId: string | null; warehouseId: string | null };

/** Branch aktif milik company, warehouse aktif di bawah branch tersebut. */
export async function assertLocation(
  orm: Orm,
  companyId: string,
  location: Location,
  label: string,
  inventoryItemId?: string | null,
) {
  const { branchId, warehouseId } = location;
  if (!branchId) throw new PurchaseRequestError(`Branch ${label} wajib dipilih.`);
  if (!warehouseId) throw new PurchaseRequestError(`Warehouse ${label} wajib dipilih.`);
  const p = orm.public;
  if (!(await p.Branch.where({ id: branchId, companyId, isActive: true }).first()))
    throw new PurchaseRequestError(`Branch ${label} tidak aktif atau bukan milik company aktif.`);
  if (!(await p.Warehouse.where({ id: warehouseId, branchId, isActive: true }).first()))
    throw new PurchaseRequestError(`Warehouse ${label} tidak aktif atau tidak berada di Branch yang dipilih.`);
  // ItemWarehouse tidak wajib ada; hanya konfigurasi yang dinonaktifkan yang ditolak.
  if (inventoryItemId) {
    const config = await p.ItemWarehouse.where({ inventoryItemId, warehouseId }).first();
    if (config && !config.isActive)
      throw new PurchaseRequestError(`Item ${label} dinonaktifkan pada Warehouse tersebut.`);
  }
}
