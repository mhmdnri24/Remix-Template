import { z } from "zod";
import type { PurchaseRequisitionInput } from "./purchase-requisition.server";

const lineSchema = z.object({
  id: z.string().optional().default(""),
  sourceRequestLineId: z.string().optional().default(""),
  branchId: z.string().min(1, "Branch baris wajib dipilih."),
  warehouseId: z.string().min(1, "Warehouse baris wajib dipilih."),
  inventoryItemId: z.string().optional().default(""),
  description: z.string(),
  quantity: z.string(),
  uomId: z.string(),
  requiredDate: z.string().optional().default(""),
  estimatedUnitCost: z.string().optional().default("0"),
});

export function parsePurchaseRequisitionForm(formData: FormData):
  | { success: true; data: PurchaseRequisitionInput }
  | { success: false; message: string } {
  let lines: unknown;
  try { lines = JSON.parse(String(formData.get("lines") ?? "[]")); }
  catch { return { success: false, message: "Format detail item tidak valid." }; }
  const parsed = z.object({
    requisitionDate: z.string().min(1, "Requisition Date wajib diisi."),
    requiredDate: z.string().min(1, "Required Date wajib diisi."),
    costCenterId: z.string().optional().default(""),
    description: z.string().optional().default(""),
    sourcingMethod: z.enum(["BIDDING", "DIRECT_PURCHASE"]).default("BIDDING"),
    lines: z.array(lineSchema).min(1, "Minimal satu item harus ditambahkan."),
  }).safeParse({
    requisitionDate: formData.get("requisitionDate"),
    requiredDate: formData.get("requiredDate"),
    costCenterId: formData.get("costCenterId") ?? "",
    description: formData.get("description") ?? "",
    sourcingMethod: formData.get("sourcingMethod") ?? "BIDDING",
    lines,
  });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  return { success: true, data: {
    ...parsed.data,
    costCenterId: parsed.data.costCenterId || null,
    lines: parsed.data.lines.map((line) => ({
      id: line.id || null,
      sourceRequestLineId: line.sourceRequestLineId || null,
      branchId: line.branchId,
      warehouseId: line.warehouseId,
      inventoryItemId: line.inventoryItemId || null,
      description: line.description,
      quantity: line.quantity,
      uomId: line.uomId,
      requiredDate: line.requiredDate || null,
      estimatedUnitCost: line.estimatedUnitCost,
    })),
  }};
}
