import { z } from "zod";

export const departmentSchema = z.object({
  departmentCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Department Code is required.")
    .max(30, "Department Code cannot exceed 30 characters."),

  departmentName: z
    .string()
    .trim()
    .min(1, "Department Name is required.")
    .max(150, "Department Name cannot exceed 150 characters."),

  // "" = company-wide (tidak terikat ke branch tertentu)
  branchId: z
    .string()
    .trim()
    .transform((value) => value || null),

  isActive: z
    .enum(["true", "false"], { error: "Status is required." })
    .transform((value) => value === "true"),
});

export type DepartmentSchema = z.infer<typeof departmentSchema>;

export function parseDepartmentForm(formData: FormData) {
  return departmentSchema.safeParse({
    departmentCode: String(formData.get("departmentCode") ?? ""),
    departmentName: String(formData.get("departmentName") ?? ""),
    branchId: String(formData.get("branchId") ?? ""),
    isActive: String(formData.get("isActive") ?? "true"),
  });
}