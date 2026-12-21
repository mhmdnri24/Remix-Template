import { z } from "zod";
import { WAREHOUSE_TYPES } from "./types/warehouse.types";

// Field yang dipakai di create dan edit
const baseShape = {
  warehouseCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Warehouse Code is required.")
    .max(30, "Warehouse Code cannot exceed 30 characters."),

  warehouseName: z
    .string()
    .trim()
    .min(1, "Warehouse Name is required.")
    .max(150, "Warehouse Name cannot exceed 150 characters."),

  warehouseType: z.enum(WAREHOUSE_TYPES, {
    error: "Warehouse Type is required.",
  }),

  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters.")
    .transform((value) => value || null),

  isActive: z
    .enum(["true", "false"], { error: "Status is required." })
    .transform((value) => value === "true"),
};

// Create: Branch wajib dipilih
export const warehouseCreateSchema = z.object({
  branchId: z.string().trim().min(1, "Branch is required."),
  ...baseShape,
});

// Edit: Branch tidak bisa diubah, jadi tidak ada di schema
export const warehouseEditSchema = z.object(baseShape);

function readBase(formData: FormData) {
  return {
    warehouseCode: String(formData.get("warehouseCode") ?? ""),
    warehouseName: String(formData.get("warehouseName") ?? ""),
    warehouseType: String(formData.get("warehouseType") ?? ""),
    description: String(formData.get("description") ?? ""),
    isActive: String(formData.get("isActive") ?? "true"),
  };
}

export function parseWarehouseCreateForm(formData: FormData) {
  return warehouseCreateSchema.safeParse({
    branchId: String(formData.get("branchId") ?? ""),
    ...readBase(formData),
  });
}

export function parseWarehouseEditForm(formData: FormData) {
  return warehouseEditSchema.safeParse(readBase(formData));
}