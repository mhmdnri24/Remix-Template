import { z } from "zod";
import type { PurchaseRequisitionInput } from "./purchase-requisition.server";

const lineSchema = z.object({
  id: z.string().optional().default(""),
  sourceRequestLineId: z.string().optional().default(""),
  branchId: z.string().optional().default(""),
  warehouseId: z.string().optional().default(""),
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
    branchId: z.string().optional().default(""),
    costCenterId: z.string().optional().default(""),
    description: z.string().optional().default(""),
    lines: z.array(lineSchema).min(1, "Minimal satu item harus ditambahkan."),
  }).safeParse({
    requisitionDate: formData.get("requisitionDate"),
    requiredDate: formData.get("requiredDate"),
    branchId: formData.get("branchId") ?? "",
    costCenterId: formData.get("costCenterId") ?? "",
    description: formData.get("description") ?? "",
    lines,
  });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  return { success: true, data: {
    ...parsed.data,
    branchId: parsed.data.branchId || null,
    costCenterId: parsed.data.costCenterId || null,
    lines: parsed.data.lines.map((line) => ({
      id: line.id || null,
      sourceRequestLineId: line.sourceRequestLineId || null,
      branchId: line.branchId || null,
      warehouseId: line.warehouseId || null,
      inventoryItemId: line.inventoryItemId || null,
      description: line.description,
      quantity: line.quantity,
      uomId: line.uomId,
      requiredDate: line.requiredDate || null,
      estimatedUnitCost: line.estimatedUnitCost,
    })),
  }};
}
