import type { db } from "../../../../src/prisma/db";
import type { ApprovalDocumentAdapter } from "../../../.server/approval-engine/approval-engine.types";

export const purchaseReturnApprovalAdapter: ApprovalDocumentAdapter = {
  async load(tx, input) {
    const client = tx as { orm: typeof db.orm };
    const doc = await client.orm.public.PurchaseReturn.where({
      id: input.documentId,
      companyId: input.companyId,
    }).first();
    if (!doc) return null;

    const lines = await client.orm.public.PurchaseReturnLine.where({
      purchaseReturnId: doc.id,
    }).all();

    const totalQuantity = lines.reduce((s, l) => s + Number(l.quantity), 0);
    const grandTotal = lines.reduce((s, l) => s + Number(l.lineTotal), 0);

    return {
      companyId: doc.companyId,
      fields: {
        ...doc,
        documentId: doc.id,
        companyId: doc.companyId,
        documentNumber: doc.returnNumber,
        documentDate: doc.returnDate,
        vendorId: doc.vendorId,
        purchaseOrderId: doc.purchaseOrderId,
        status: doc.status,
        lineCount: lines.length,
        totalQuantity,
        grandTotal,
      },
    };
  },
};