/**
 * Aturan lokasi untuk modul PO, Receipt, dan Return.
 * Modul-modul tersebut belum ada di project; service-nya wajib memanggil fungsi ini.
 */
import type { db } from "../../../src/prisma/db";
import { PurchaseRequestError } from "./errors";
import type { Location } from "./location.server";

type Orm = typeof db.orm;

/** PO line: lokasi line, lalu lokasi requisition line, lalu header (kompatibel dengan PO lama). */
export async function resolvePurchaseOrderLineLocation(orm: Orm, purchaseOrderLineId: string): Promise<Location> {
  const p = orm.public;
  const line = await p.PurchaseOrderLine.where({ id: purchaseOrderLineId }).first();
  if (!line) throw new PurchaseRequestError("PO Line tidak ditemukan.", "NOT_FOUND");
  if (line.warehouseId) return { branchId: line.branchId, warehouseId: line.warehouseId };
  if (line.requisitionLineId) {
    const source = await p.PurchaseRequisitionLine.where({ id: line.requisitionLineId }).first();
    if (source?.warehouseId) return { branchId: source.branchId, warehouseId: source.warehouseId };
  }
  const order = await p.PurchaseOrder.where({ id: line.purchaseOrderId }).first();
  return { branchId: order?.branchId ?? null, warehouseId: order?.warehouseId ?? null };
}

/** Satu receipt hanya untuk satu warehouse; PO multi tujuan diterima lewat beberapa receipt. */
export async function assertReceiptWarehouse(orm: Orm, warehouseId: string, purchaseOrderLineIds: string[]) {
  for (const id of purchaseOrderLineIds) {
    const target = await resolvePurchaseOrderLineLocation(orm, id);
    if (target.warehouseId && target.warehouseId !== warehouseId)
      throw new PurchaseRequestError("Warehouse receipt berbeda dari tujuan PO Line.");
  }
}

/** WarehouseLocation harus berada pada warehouse receipt. */
export async function assertReceiptBin(orm: Orm, warehouseId: string, locationId: string) {
  if (!(await orm.public.WarehouseLocation.where({ id: locationId, warehouseId }).first()))
    throw new PurchaseRequestError("Lokasi penyimpanan tidak berada di Warehouse receipt.");
}

/** Retur memakai warehouse tempat barang benar-benar diterima, bukan header PO. */
export async function resolveReturnWarehouse(orm: Orm, purchaseReceiptLineIds: string[]): Promise<string> {
  const found = new Set<string>();
  for (const id of purchaseReceiptLineIds) {
    const line = await orm.public.PurchaseReceiptLine.where({ id }).first();
    const receipt = line && (await orm.public.PurchaseReceipt.where({ id: line.purchaseReceiptId }).first());
    if (!receipt) throw new PurchaseRequestError("Receipt Line tidak ditemukan.", "NOT_FOUND");
    found.add(receipt.warehouseId);
  }
  if (found.size !== 1)
    throw new PurchaseRequestError("Satu retur hanya boleh berisi barang dari satu Warehouse penerimaan.");
  return [...found][0]!;
}
