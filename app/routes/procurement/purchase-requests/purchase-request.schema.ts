import { z } from "zod";
import type { PurchaseRequestInput } from "./purchase-request.server";

const lineSchema = z.object({
  id: z.string().optional().default(""),
  branchId: z.string().optional().default(""),
  warehouseId: z.string().optional().default(""),
  inventoryItemId: z.string().optional().default(""),
  description: z.string(),
  quantity: z.string(),
  uomId: z.string(),
  requiredDate: z.string().optional().default(""),
  estimatedUnitCost: z.string().optional().default("0"),
});

export function parsePurchaseRequestForm(formData: FormData):
  | { success: true; data: PurchaseRequestInput }
  | { success: false; message: string } {
  const rawLines = formData.get("lines");
  let lines: unknown;
  try { lines = JSON.parse(String(rawLines ?? "[]")); }
  catch { return { success: false, message: "Format detail item tidak valid." }; }
  const parsed = z.object({
    requestDate: z.string().min(1, "Request Date wajib diisi."),
    requiredDate: z.string().min(1, "Required Date wajib diisi."),
    branchId: z.string().optional().default(""),
    costCenterId: z.string().optional().default(""),
    description: z.string().optional().default(""),
    lines: z.array(lineSchema).min(1, "Minimal satu item harus ditambahkan."),
  }).safeParse({
    requestDate: formData.get("requestDate"),
    requiredDate: formData.get("requiredDate"),
    branchId: formData.get("branchId") ?? "",
    costCenterId: formData.get("costCenterId") ?? "",
    description: formData.get("description") ?? "",
    lines,
  });
  if (!parsed.success) return { success: false, message: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  return {
    success: true,
    data: {
      ...parsed.data,
      branchId: parsed.data.branchId || null,
      costCenterId: parsed.data.costCenterId || null,
      lines: parsed.data.lines.map((line) => ({
        id: line.id || null,
        branchId: line.branchId || null,
        warehouseId: line.warehouseId || null,
        inventoryItemId: line.inventoryItemId || null,
        description: line.description,
        quantity: line.quantity,
        uomId: line.uomId,
        requiredDate: line.requiredDate || null,
        estimatedUnitCost: line.estimatedUnitCost,
      })),
    },
  };
}
