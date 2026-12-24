import { BigNumber } from "bignumber.js";
import { db } from "../../../src/prisma/db";
import { PurchaseRequestError } from "./errors";
import { fromScaled, lineFulfillment, toScaled } from "./fulfillment";
import { assertLocation } from "./location.server";

type Orm = typeof db.orm;
export type AllocationInput = { requestLineId: string; quantity: string };

export async function activeAllocated(orm: Orm, requestLineId: string): Promise<bigint> {
  const links = await orm.public.PurchaseRequisitionRequestLine.where({ requestLineId }).all();
  return links.filter((l) => !l.cancelledAt).reduce((sum, l) => sum + toScaled(l.quantity), 0n);
}

export async function syncLineFulfillment(orm: Orm, requestLineId: string) {
  const line = await orm.public.PurchaseRequestLine.where({ id: requestLineId }).first();
  if (!line) return;
  const status = lineFulfillment(
    toScaled(line.quantity),
    await activeAllocated(orm, requestLineId),
    toScaled(line.cancelledQuantity),
  );
  await orm.public.PurchaseRequestLine.where({ id: requestLineId }).updateFirst({ fulfillmentStatus: status });
}

async function lockCompany(orm: Orm, companyId: string) {
  // Menserialkan alokasi per company: mencegah over-allocation dan nomor ganda.
  const company = await orm.public.Company.where({ id: companyId }).forUpdate().first();
  if (!company) throw new PurchaseRequestError("Company tidak ditemukan.", "NOT_FOUND");
  return company;
}

/** Membuat Draft Purchase Requisition dari satu atau banyak PR line. */
export async function createRequisitionFromRequestLines(companyId: string, allocations: AllocationInput[]) {
  if (!allocations.length) throw new PurchaseRequestError("Pilih minimal satu line untuk dialokasikan.");
  if (new Set(allocations.map((a) => a.requestLineId)).size !== allocations.length)
    throw new PurchaseRequestError("PR Line yang sama tidak boleh dikirim dua kali.");

  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as Orm;
    const p = orm.public;
    const company = await lockCompany(orm, companyId);
    const currencyId = company.baseCurrencyId ?? (await p.Currency.where({ currencyCode: "IDR" }).first())?.id;
    if (!currencyId) throw new PurchaseRequestError("Base currency company belum dikonfigurasi.");

    const picked = [];
    for (const input of [...allocations].sort((a, b) => a.requestLineId.localeCompare(b.requestLineId))) {
      if (!/^\d+(\.\d{1,6})?$/.test(input.quantity) || toScaled(input.quantity) <= 0n)
        throw new PurchaseRequestError("Quantity alokasi harus lebih besar dari nol (maks. 6 desimal).");
      const ref = await p.PurchaseRequestLine.where({ id: input.requestLineId }).first();
      const request = ref && (await p.PurchaseRequest.where({ id: ref.purchaseRequestId, companyId }).forUpdate().first());
      const line = request && (await p.PurchaseRequestLine.where({ id: input.requestLineId }).forUpdate().first());
      if (!request || !line) throw new PurchaseRequestError("PR Line tidak ditemukan pada company ini.", "NOT_FOUND");
      if (request.status !== "APPROVED")
        throw new PurchaseRequestError(`${request.requestNumber} belum berstatus APPROVED.`);
      const label = `${request.requestNumber} baris ${line.lineNumber}`;
      await assertLocation(orm, companyId, line, label, line.inventoryItemId);
      const quantity = toScaled(input.quantity);
      const remaining =
        toScaled(line.quantity) - (await activeAllocated(orm, line.id)) - toScaled(line.cancelledQuantity);
      if (quantity > remaining)
        throw new PurchaseRequestError(`${label}: alokasi melebihi sisa ${fromScaled(remaining < 0n ? 0n : remaining)}.`, "CONFLICT");
      picked.push({ request, line, quantity });
    }

    // Lokasi, item, UOM, deskripsi, dan harga harus sama agar boleh digabung.
    const groups = new Map<string, typeof picked>();
    for (const row of picked) {
      const l = row.line;
      const key = [l.inventoryItemId ?? "", l.description, l.uomId, l.branchId, l.warehouseId, toScaled(l.estimatedUnitCost)].join("|");
      groups.set(key, [...(groups.get(key) ?? []), row]);
    }

    const common = <T,>(values: T[]) => (values.every((v) => v === values[0]) ? values[0]! : null);
    const year = new Date().getUTCFullYear();
    const prefix = `RQ-${year}-`;
    const existing = await p.PurchaseRequisition.where({ companyId }).all();
    const next = existing.reduce((max, r) => {
      const n = r.requisitionNumber.startsWith(prefix) ? Number(r.requisitionNumber.slice(prefix.length)) : 0;
      return Number.isSafeInteger(n) ? Math.max(max, n) : max;
    }, 0) + 1;
    const dates = picked.map((x) => x.line.requiredDate ?? x.request.requiredDate);

    const requisition = await p.PurchaseRequisition.create({
      companyId,
      currencyId,
      costCenterId: common(picked.map((x) => x.request.costCenterId)),
      requisitionNumber: `${prefix}${String(next).padStart(5, "0")}`,
      requisitionDate: new Date().toISOString().slice(0, 10) as never,
      requiredDate: [...dates].sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0]!,
      description: `Dari ${[...new Set(picked.map((x) => x.request.requestNumber))].join(", ")}`,
      status: "DRAFT",
    });

    let lineNumber = 1;
    for (const rows of groups.values()) {
      const first = rows[0]!.line;
      const quantity = rows.reduce((s, r) => s + r.quantity, 0n);
      const amount = (quantity * toScaled(first.estimatedUnitCost)) / 1_000_000n;
      const target = await p.PurchaseRequisitionLine.create({
        requisitionId: requisition.id,
        lineNumber: lineNumber++,
        inventoryItemId: first.inventoryItemId,
        description: first.description,
        uomId: first.uomId,
        branchId: first.branchId!,
        warehouseId: first.warehouseId!,
        requiredDate: first.requiredDate,
        quantity: new BigNumber(fromScaled(quantity)),
        estimatedUnitCost: first.estimatedUnitCost,
        estimatedAmount: new BigNumber(fromScaled(amount)),
        status: "OPEN",
      });
      for (const row of rows) {
        await p.PurchaseRequisitionRequestLine.create({
          requisitionLineId: target.id,
          requestLineId: row.line.id,
          quantity: new BigNumber(fromScaled(row.quantity)),
        });
        await syncLineFulfillment(orm, row.line.id);
      }
    }
    return { id: requisition.id, requisitionNumber: requisition.requisitionNumber };
  });
}

/** Membatalkan requisition: alokasi ditandai batal (bukan dihapus) dan status PR line dihitung ulang. */
export async function cancelRequisition(companyId: string, userId: string, requisitionId: string, reason: string) {
  await db.transaction(async (tx) => {
    const orm = tx.orm as unknown as Orm;
    const p = orm.public;
    await lockCompany(orm, companyId);
    const doc = await p.PurchaseRequisition.where({ id: requisitionId, companyId }).forUpdate().first();
    if (!doc) throw new PurchaseRequestError("Purchase Requisition tidak ditemukan.", "NOT_FOUND");
    if (doc.status !== "DRAFT" && doc.status !== "REJECTED")
      throw new PurchaseRequestError("Hanya requisition DRAFT atau REJECTED yang dapat dibatalkan.");
    const lines = await p.PurchaseRequisitionLine.where({ requisitionId: requisitionId }).all();
    for (const line of lines) {
      if (
        (await p.RequestForQuotationLine.where({ requisitionLineId: line.id }).first()) ||
        (await p.PurchaseOrderLine.where({ requisitionLineId: line.id }).first())
      )
        throw new PurchaseRequestError("Requisition sudah dipakai RFQ atau PO.");
      const links = await p.PurchaseRequisitionRequestLine.where({ requisitionLineId: line.id }).all();
      for (const link of links.filter((l) => !l.cancelledAt)) {
        await p.PurchaseRequisitionRequestLine.where({ id: link.id }).updateFirst({
          cancelledAt: new Date(),
          cancelledById: userId,
          cancelReason: reason.trim() || null,
        });
        await syncLineFulfillment(orm, link.requestLineId);
      }
      await p.PurchaseRequisitionLine.where({ id: line.id }).updateFirst({ status: "CANCELLED" });
    }
    await p.PurchaseRequisition.where({ id: requisitionId }).updateFirst({ status: "CANCELLED" });
  });
}

/** Membatalkan sisa kebutuhan sebuah PR line secara eksplisit. */
export async function cancelRemaining(companyId: string, userId: string, requestLineId: string, reason: string) {
  if (!reason.trim()) throw new PurchaseRequestError("Alasan pembatalan wajib diisi.");
  await db.transaction(async (tx) => {
    const orm = tx.orm as unknown as Orm;
    const p = orm.public;
    await lockCompany(orm, companyId);
    const ref = await p.PurchaseRequestLine.where({ id: requestLineId }).first();
    const request = ref && (await p.PurchaseRequest.where({ id: ref.purchaseRequestId, companyId }).forUpdate().first());
    const line = request && (await p.PurchaseRequestLine.where({ id: requestLineId }).forUpdate().first());
    if (!request || !line) throw new PurchaseRequestError("PR Line tidak ditemukan.", "NOT_FOUND");
    if (request.status !== "APPROVED") throw new PurchaseRequestError("PR belum berstatus APPROVED.");
    const allocated = await activeAllocated(orm, line.id);
    if (toScaled(line.quantity) - allocated - toScaled(line.cancelledQuantity) <= 0n)
      throw new PurchaseRequestError("Line tidak memiliki sisa untuk dibatalkan.");
    await p.PurchaseRequestLine.where({ id: line.id }).updateFirst({
      cancelledQuantity: new BigNumber(fromScaled(toScaled(line.quantity) - allocated)),
      cancelledAt: new Date(),
      cancelledById: userId,
      cancelReason: reason.trim(),
    });
    await syncLineFulfillment(orm, line.id);
  });
}
