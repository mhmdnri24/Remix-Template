/** Sekali jalan setelah migration: salin branch header ke line lama dan hitung ulang fulfillment. */
import { db } from "../src/prisma/db";
import { syncLineFulfillment } from "../app/.server/procurement/allocation.server";

const p = db.orm.public;
for (const line of await p.PurchaseRequestLine.where({}).all()) {
  const header = await p.PurchaseRequest.where({ id: line.purchaseRequestId }).first();
  if (!line.branchId && header?.branchId)
    await p.PurchaseRequestLine.where({ id: line.id }).updateFirst({ branchId: header.branchId });
  // Warehouse tidak bisa ditebak; dipilih pengguna saat dokumen diedit.
  await syncLineFulfillment(db.orm, line.id);
}
console.log("Backfill selesai.");
process.exit(0);
