import { z } from "zod";

export type ApBillSourceInput = {
  sourceType: "PURCHASE_ORDER" | "PURCHASE_RECEIPT";
  purchaseOrderId?: string | null;
  purchaseReceiptId?: string | null;
};

export type ApBillReceiptAllocationInput = {
  purchaseReceiptLineId: string;
  billedQuantity: string;
  unitCost: string;
};

export type ApBillOrderAllocationInput = {
  purchaseOrderLineId: string;
  billedQuantity: string;
  unitCost: string;
};

export type ApBillLineInput = {
  id?: string | null;
  description?: string | null;
  inventoryItemId?: string | null;
  uomId?: string | null;
  quantity: string;
  unitCost: string;
  taxRate: string;
  taxCodeId?: string | null;
  taxAccountId?: string | null;
  accountId: string;
  branchId?: string | null;
  costCenterId?: string | null;
  receiptAllocations: ApBillReceiptAllocationInput[];
  orderAllocations: ApBillOrderAllocationInput[];
};

export type VendorInvoiceInput = {
  vendorId: string;
  currencyId: string;
  paymentTermId?: string | null;
  exchangeRate: string;
  vendorInvoiceNumber: string;
  billDate: string;
  dueDate: string;
  discountTotal: string;
  description?: string | null;
  sources: ApBillSourceInput[];
  lines: ApBillLineInput[];
};

const lineSchema = z.object({
  id: z.string().optional().default(""),
  description: z.string().optional().default(""),
  inventoryItemId: z.string().optional().default(""),
  uomId: z.string().optional().default(""),
  quantity: z.string().min(1, "Quantity wajib diisi."),
  unitCost: z.string().min(1, "Unit Cost wajib diisi."),
  taxRate: z.string().optional().default("0"),
  taxCodeId: z.string().optional().default(""),
  taxAccountId: z.string().optional().default(""),
  accountId: z.string().min(1, "Account wajib dipilih."),
  branchId: z.string().optional().default(""),
  costCenterId: z.string().optional().default(""),
  receiptAllocations: z
    .array(
      z.object({
        purchaseReceiptLineId: z.string().min(1),
        billedQuantity: z.string().min(1),
        unitCost: z.string().min(1),
      }),
    )
    .default([]),
  orderAllocations: z
    .array(
      z.object({
        purchaseOrderLineId: z.string().min(1),
        billedQuantity: z.string().min(1),
        unitCost: z.string().min(1),
      }),
    )
    .default([]),
});

export function parseVendorInvoiceForm(
  formData: FormData,
): { success: true; data: VendorInvoiceInput } | { success: false; message: string } {
  let linesRaw: unknown;
  let sourcesRaw: unknown;
  try {
    linesRaw = JSON.parse(String(formData.get("lines") ?? "[]"));
    sourcesRaw = JSON.parse(String(formData.get("sources") ?? "[]"));
  } catch {
    return { success: false, message: "Format lines/sources Vendor Invoice tidak valid." };
  }

  const parsed = z
    .object({
      vendorId: z.string().min(1, "Vendor wajib dipilih."),
      currencyId: z.string().min(1, "Currency wajib dipilih."),
      paymentTermId: z.string().optional().default(""),
      exchangeRate: z.string().min(1, "Exchange Rate wajib diisi."),
      vendorInvoiceNumber: z.string().min(1, "Vendor Invoice Number wajib diisi."),
      billDate: z.string().min(1, "Bill Date wajib diisi."),
      dueDate: z.string().min(1, "Due Date wajib diisi."),
      discountTotal: z.string().optional().default("0"),
      description: z.string().optional().default(""),
      sources: z
        .array(
          z.object({
            sourceType: z.enum(["PURCHASE_ORDER", "PURCHASE_RECEIPT"]),
            purchaseOrderId: z.string().nullable().optional(),
            purchaseReceiptId: z.string().nullable().optional(),
          }),
        )
        .default([]),
      lines: z.array(lineSchema).min(1, "Minimal satu baris invoice harus diisi."),
    })
    .safeParse({
      vendorId: formData.get("vendorId"),
      currencyId: formData.get("currencyId"),
      paymentTermId: formData.get("paymentTermId") ?? "",
      exchangeRate: formData.get("exchangeRate") ?? "1",
      vendorInvoiceNumber: formData.get("vendorInvoiceNumber"),
      billDate: formData.get("billDate"),
      dueDate: formData.get("dueDate"),
      discountTotal: formData.get("discountTotal") ?? "0",
      description: formData.get("description") ?? "",
      sources: sourcesRaw,
      lines: linesRaw,
    });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Input Vendor Invoice tidak valid.",
    };
  }

  return {
    success: true,
    data: {
      vendorId: parsed.data.vendorId,
      currencyId: parsed.data.currencyId,
      paymentTermId: parsed.data.paymentTermId || null,
      exchangeRate: parsed.data.exchangeRate,
      vendorInvoiceNumber: parsed.data.vendorInvoiceNumber.trim(),
      billDate: parsed.data.billDate,
      dueDate: parsed.data.dueDate,
      discountTotal: parsed.data.discountTotal,
      description: parsed.data.description.trim() || null,
      sources: parsed.data.sources,
      lines: parsed.data.lines.map((l) => ({
        id: l.id || null,
        description: l.description || null,
        inventoryItemId: l.inventoryItemId || null,
        uomId: l.uomId || null,
        quantity: l.quantity,
        unitCost: l.unitCost,
        taxRate: l.taxRate,
        taxCodeId: l.taxCodeId || null,
        taxAccountId: l.taxAccountId || null,
        accountId: l.accountId,
        branchId: l.branchId || null,
        costCenterId: l.costCenterId || null,
        receiptAllocations: l.receiptAllocations,
        orderAllocations: l.orderAllocations,
      })),
    },
  };
}