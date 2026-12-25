import { z } from "zod";

export type PurchaseReturnLineInput = {
  id?: string | null;
  purchaseReceiptLineId: string;
  quantity: string;
  taxAmount?: string | null;
};

export type PurchaseReturnInput = {
  vendorId: string;
  purchaseOrderId?: string | null;
  returnDate: string;
  reason?: string | null;
  description?: string | null;
  lines: PurchaseReturnLineInput[];
};

const returnLineSchema = z.object({
  id: z.string().optional().default(""),
  purchaseReceiptLineId: z.string().min(1, "Purchase Receipt Line wajib dipilih."),
  quantity: z.string().min(1, "Return Qty wajib diisi."),
  taxAmount: z.string().optional().default("0"),
});

export function parsePurchaseReturnForm(
  formData: FormData,
): { success: true; data: PurchaseReturnInput } | { success: false; message: string } {
  let linesRaw: unknown;
  try {
    linesRaw = JSON.parse(String(formData.get("lines") ?? "[]"));
  } catch {
    return { success: false, message: "Format baris Purchase Return tidak valid." };
  }

  const parsed = z
    .object({
      vendorId: z.string().min(1, "Vendor wajib dipilih."),
      purchaseOrderId: z.string().optional().default(""),
      returnDate: z.string().min(1, "Return Date wajib diisi."),
      reason: z.string().optional().default(""),
      description: z.string().optional().default(""),
      lines: z.array(returnLineSchema).min(1, "Minimal satu baris return harus diisi."),
    })
    .safeParse({
      vendorId: formData.get("vendorId"),
      purchaseOrderId: formData.get("purchaseOrderId") ?? "",
      returnDate: formData.get("returnDate"),
      reason: formData.get("reason") ?? "",
      description: formData.get("description") ?? "",
      lines: linesRaw,
    });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Input Purchase Return tidak valid.",
    };
  }

  return {
    success: true,
    data: {
      vendorId: parsed.data.vendorId,
      purchaseOrderId: parsed.data.purchaseOrderId.trim() || null,
      returnDate: parsed.data.returnDate,
      reason: parsed.data.reason.trim() || null,
      description: parsed.data.description.trim() || null,
      lines: parsed.data.lines.map((l) => ({
        id: l.id || null,
        purchaseReceiptLineId: l.purchaseReceiptLineId,
        quantity: l.quantity,
        taxAmount: l.taxAmount || "0",
      })),
    },
  };
}