import { z } from "zod";

export type PurchaseReceiptLineInput = {
  id?: string | null;
  purchaseOrderLineId: string;
  receivedQuantity: string;
  acceptedQuantity: string;
  rejectedQuantity: string;
  locationId?: string | null;
};

export type PurchaseReceiptInput = {
  purchaseOrderId: string;
  receiptDate: string;
  vendorDeliveryRef?: string | null;
  description?: string | null;
  lines: PurchaseReceiptLineInput[];
};

const receiptLineSchema = z.object({
  id: z.string().optional().default(""),
  purchaseOrderLineId: z.string().min(1, "PO Line wajib dipilih."),
  receivedQuantity: z.string().min(1, "Received Qty wajib diisi."),
  acceptedQuantity: z.string().min(1, "Accepted Qty wajib diisi."),
  rejectedQuantity: z.string().min(1, "Rejected Qty wajib diisi."),
  locationId: z.string().optional().default(""),
});

export function parsePurchaseReceiptForm(
  formData: FormData,
): { success: true; data: PurchaseReceiptInput } | { success: false; message: string } {
  let linesRaw: unknown;
  try {
    linesRaw = JSON.parse(String(formData.get("lines") ?? "[]"));
  } catch {
    return { success: false, message: "Format baris Purchase Receipt tidak valid." };
  }

  const parsed = z
    .object({
      purchaseOrderId: z.string().min(1, "Purchase Order wajib dipilih."),
      receiptDate: z.string().min(1, "Receipt Date wajib diisi."),
      vendorDeliveryRef: z.string().optional().default(""),
      description: z.string().optional().default(""),
      lines: z.array(receiptLineSchema).min(1, "Minimal satu baris receipt harus diisi."),
    })
    .safeParse({
      purchaseOrderId: formData.get("purchaseOrderId"),
      receiptDate: formData.get("receiptDate"),
      vendorDeliveryRef: formData.get("vendorDeliveryRef") ?? "",
      description: formData.get("description") ?? "",
      lines: linesRaw,
    });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Input Purchase Receipt tidak valid.",
    };
  }

  return {
    success: true,
    data: {
      purchaseOrderId: parsed.data.purchaseOrderId,
      receiptDate: parsed.data.receiptDate,
      vendorDeliveryRef: parsed.data.vendorDeliveryRef.trim() || null,
      description: parsed.data.description.trim() || null,
      lines: parsed.data.lines.map((l) => ({
        id: l.id || null,
        purchaseOrderLineId: l.purchaseOrderLineId,
        receivedQuantity: l.receivedQuantity,
        acceptedQuantity: l.acceptedQuantity,
        rejectedQuantity: l.rejectedQuantity,
        locationId: l.locationId || null,
      })),
    },
  };
}
