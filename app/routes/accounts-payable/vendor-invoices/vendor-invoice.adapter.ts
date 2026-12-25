import type { db } from "../../../../src/prisma/db";
import type { ApprovalDocumentAdapter } from "../../../.server/approval-engine/approval-engine.types";

export const apBillApprovalAdapter: ApprovalDocumentAdapter = {
  async load(tx, input) {
    const client = tx as { orm: typeof db.orm };
    const doc = await client.orm.public.ApBill.where({
      id: input.documentId,
      companyId: input.companyId,
    }).first();
    if (!doc) return null;

    const [lines, sources, vendor, currency] = await Promise.all([
      client.orm.public.ApBillLine.where({ apBillId: doc.id }).all(),
      client.orm.public.ApBillSource.where({ apBillId: doc.id }).all(),
      client.orm.public.Vendor.where({ id: doc.vendorId, companyId: doc.companyId }).first(),
      client.orm.public.Currency.where({ id: doc.currencyId }).first(),
    ]);

    const sourceTypes = Array.from(new Set(sources.map((s) => s.sourceType)));
    const allocs = await Promise.all(
      lines.map((l) =>
        client.orm.public.ApBillLineReceiptAllocation.where({ apBillLineId: l.id }).all(),
      ),
    );
    // const hasReceiptAllocation = allocs.some((arr) => arr.length > 0);

    const [receiptAllocs, orderAllocs] = await Promise.all([
      Promise.all(
        lines.map((l) =>
          client.orm.public.ApBillLineReceiptAllocation.where({ apBillLineId: l.id }).all(),
        ),
      ),
      Promise.all(
        lines.map((l) =>
          client.orm.public.ApBillLineOrderAllocation.where({ apBillLineId: l.id }).all(),
        ),
      ),
    ]);
    const hasReceiptAllocation = receiptAllocs.some((arr) => arr.length > 0);
    const hasOrderAllocation = orderAllocs.some((arr) => arr.length > 0);

    return {
      companyId: doc.companyId,
      fields: {
        ...doc,
        documentId: doc.id,
        companyId: doc.companyId,
        documentNumber: doc.billNumber,
        billNumber: doc.billNumber,
        vendorInvoiceNumber: doc.vendorInvoiceNumber,
        vendorId: doc.vendorId,
        vendorName: vendor?.vendorName ?? "",
        currencyId: doc.currencyId,
        currencyCode: currency?.currencyCode ?? "",
        totalAmount: Number(doc.grandTotal),
        grandTotal: Number(doc.grandTotal),
        subtotal: Number(doc.subtotal),
        taxTotal: Number(doc.taxTotal),
        discountTotal: Number(doc.discountTotal),
        sourceTypes,
        hasReceiptAllocation,
        branchId: lines[0]?.branchId ?? null,
        costCenterId: lines[0]?.costCenterId ?? null,
        status: doc.status,
        lineCount: lines.length,
        detailUrl: `/accounts-payable/vendor-invoices/${doc.id}`,
      },
    };
  },
};