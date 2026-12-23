import type { db } from "../../../../src/prisma/db";
import type { ApprovalDocumentAdapter } from "../../../.server/approval-engine/approval-engine.types";

export const purchaseOrderApprovalAdapter: ApprovalDocumentAdapter = {
  async load(tx, input) {
    const client = tx as { orm: typeof db.orm };
    const doc = await client.orm.public.PurchaseOrder.where({
      id: input.documentId,
      companyId: input.companyId,
    }).first();
    if (!doc) return null;

    const lines = await client.orm.public.PurchaseOrderLine.where({
      purchaseOrderId: doc.id,
    }).all();

    return {
      companyId: doc.companyId,
      fields: {
        ...doc,
        documentId: doc.id,
        companyId: doc.companyId,
        documentNumber: doc.orderNumber,
        documentDate: doc.orderDate,
        vendorId: doc.vendorId,
        buyerId: doc.buyerId,
        costCenterId: doc.costCenterId,
        currencyId: doc.currencyId,
        grandTotal: Number(doc.grandTotal),
        status: doc.status,
        lineCount: lines.length,
      },
    };
  },
};