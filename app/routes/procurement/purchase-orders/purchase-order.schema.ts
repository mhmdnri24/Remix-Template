import { z } from "zod";
import type { PurchaseOrderInput } from "./purchase-order.server";

const poLineSchema = z.object({
  id: z.string().optional().default(""),
  requisitionLineId: z.string().optional().default(""),
  quotationLineId: z.string().optional().default(""),
  directPurchaseLineId: z.string().optional().default(""),
  inventoryItemId: z.string().optional().default(""),
  branchId: z.string().min(1, "Branch baris wajib dipilih."),
  warehouseId: z.string().min(1, "Warehouse baris wajib dipilih."),
  shipToAddress: z.string().optional().default(""),
  description: z.string().min(1, "Description baris wajib diisi."),
  quantity: z.string().min(1, "Quantity wajib diisi."),
  uomId: z.string().min(1, "UOM wajib dipilih."),
  unitPrice: z.string().min(1, "Unit Price wajib diisi."),
  discountAmount: z.string().optional().default("0"),
  taxAmount: z.string().optional().default("0"),
  requiredDate: z.string().optional().default(""),
  accountId: z.string().optional().default(""),
  taxCodeId: z.string().optional().default(""),
});

export function parsePurchaseOrderForm(
  formData: FormData,
): { success: true; data: PurchaseOrderInput } | { success: false; message: string } {
  let lines: unknown;
  try {
    lines = JSON.parse(String(formData.get("lines") ?? "[]"));
  } catch {
    return { success: false, message: "Format detail baris PO tidak valid." };
  }

  const parsed = z
    .object({
      sourceType: z.enum(["AWARD", "DIRECT_PURCHASE", "STANDALONE"]).default("STANDALONE"),
      vendorId: z.string().min(1, "Vendor wajib dipilih."),
      buyerId: z.string().optional().default(""),
      awardId: z.string().optional().default(""),
      directPurchaseId: z.string().optional().default(""),
      idempotencyKey: z.string().optional().default(""),
      vendorReferenceNumber: z.string().optional().default(""),
      orderDate: z.string().min(1, "Order Date wajib diisi."),
      expectedDate: z.string().optional().default(""),
      currencyId: z.string().min(1, "Currency wajib dipilih."),
      exchangeRate: z.string().optional().default("1"),
      freightAmount: z.string().optional().default("0"),
      costCenterId: z.string().optional().default(""),
      paymentTermId: z.string().optional().default(""),
      shippingMethodId: z.string().optional().default(""),
      description: z.string().optional().default(""),
      lines: z.array(poLineSchema).min(1, "Minimal satu baris PO harus ditambahkan."),
    })
    .safeParse({
      sourceType: formData.get("sourceType") ?? "STANDALONE",
      vendorId: formData.get("vendorId"),
      buyerId: formData.get("buyerId") ?? "",
      awardId: formData.get("awardId") ?? "",
      directPurchaseId: formData.get("directPurchaseId") ?? "",
      idempotencyKey: formData.get("idempotencyKey") ?? "",
      vendorReferenceNumber: formData.get("vendorReferenceNumber") ?? "",
      orderDate: formData.get("orderDate"),
      expectedDate: formData.get("expectedDate") ?? "",
      currencyId: formData.get("currencyId"),
      exchangeRate: formData.get("exchangeRate") ?? "1",
      freightAmount: formData.get("freightAmount") ?? "0",
      costCenterId: formData.get("costCenterId") ?? "",
      paymentTermId: formData.get("paymentTermId") ?? "",
      shippingMethodId: formData.get("shippingMethodId") ?? "",
      description: formData.get("description") ?? "",
      lines,
    });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Input PO tidak valid.",
    };
  }

  const d = parsed.data;
  const awardId = d.sourceType === "AWARD" ? d.awardId || null : null;
  const directPurchaseId =
    d.sourceType === "DIRECT_PURCHASE" ? d.directPurchaseId || null : null;

  if (d.awardId && d.directPurchaseId) {
    return {
      success: false,
      message: "Award dan Direct Purchase tidak boleh dipilih bersamaan.",
    };
  }
  if (d.sourceType === "AWARD" && !awardId) {
    return { success: false, message: "Award wajib dipilih untuk PO berbasis Award." };
  }
  if (d.sourceType === "DIRECT_PURCHASE" && !directPurchaseId) {
    return {
      success: false,
      message: "Direct Purchase wajib dipilih untuk PO berbasis Direct Purchase.",
    };
  }

  return {
    success: true,
    data: {
      sourceType: d.sourceType,
      vendorId: d.vendorId,
      buyerId: d.buyerId || null,
      awardId,
      directPurchaseId,
      idempotencyKey: d.idempotencyKey || null,
      vendorReferenceNumber: d.vendorReferenceNumber || null,
      orderDate: d.orderDate,
      expectedDate: d.expectedDate || null,
      currencyId: d.currencyId,
      exchangeRate: d.exchangeRate || "1",
      freightAmount: d.freightAmount || "0",
      costCenterId: d.costCenterId || null,
      paymentTermId: d.paymentTermId || null,
      shippingMethodId: d.shippingMethodId || null,
      description: d.description || "",
      lines: d.lines.map((line) => ({
        id: line.id || null,
        requisitionLineId: line.requisitionLineId || null,
        quotationLineId: line.quotationLineId || null,
        directPurchaseLineId: line.directPurchaseLineId || null,
        inventoryItemId: line.inventoryItemId || null,
        branchId: line.branchId,
        warehouseId: line.warehouseId,
        shipToAddress: line.shipToAddress || null,
        description: line.description,
        quantity: line.quantity,
        uomId: line.uomId,
        unitPrice: line.unitPrice,
        discountAmount: line.discountAmount || "0",
        taxAmount: line.taxAmount || "0",
        requiredDate: line.requiredDate || null,
        accountId: line.accountId || null,
        taxCodeId: line.taxCodeId || null,
      })),
    },
  };
}