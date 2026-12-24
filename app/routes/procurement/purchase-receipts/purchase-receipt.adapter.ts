import type { db } from "../../../../src/prisma/db";
import type { ApprovalDocumentAdapter } from "../../../.server/approval-engine/approval-engine.types";

export const purchaseReceiptApprovalAdapter: ApprovalDocumentAdapter = {
  async load(tx, input) {
    const client = tx as { orm: typeof db.orm };
    const doc = await client.orm.public.PurchaseReceipt.where({
      id: input.documentId,
      companyId: input.companyId,
    }).first();
    if (!doc) return null;

    const lines = await client.orm.public.PurchaseReceiptLine.where({
      purchaseReceiptId: doc.id,
    }).all();

    const totalReceived = lines.reduce((s, l) => s + Number(l.receivedQuantity), 0);
    const totalAccepted = lines.reduce((s, l) => s + Number(l.acceptedQuantity), 0);
    const totalRejected = lines.reduce((s, l) => s + Number(l.rejectedQuantity), 0);

    return {
      companyId: doc.companyId,
      fields: {
        ...doc,
        documentId: doc.id,
        companyId: doc.companyId,
        documentNumber: doc.receiptNumber,
        documentDate: doc.receiptDate,
        vendorId: doc.vendorId,
        purchaseOrderId: doc.purchaseOrderId,
        status: doc.status,
        lineCount: lines.length,
        totalReceived,
        totalAccepted,
        totalRejected,
      },
    };
  },
};
