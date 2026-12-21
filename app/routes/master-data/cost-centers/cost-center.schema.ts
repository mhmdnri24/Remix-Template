import { z } from "zod";

const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters.`)
    .transform((value) => value || null);

const yesNo = (label: string) =>
  z
    .enum(["true", "false"], { error: `${label} is required.` })
    .transform((value) => value === "true");

export const costCenterSchema = z.object({
  costCenterCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Cost Center Code is required.")
    .max(40, "Cost Center Code cannot exceed 40 characters."),

  costCenterName: z
    .string()
    .trim()
    .min(1, "Cost Center Name is required.")
    .max(150, "Cost Center Name cannot exceed 150 characters."),

  branchId: z.string().trim().transform((value) => value || null),
  description: optionalText("Description", 2000),
  isActive: yesNo("Status"),
});

export type CostCenterSchema = z.infer<typeof costCenterSchema>;

export function parseCostCenterForm(formData: FormData) {
  const read = (name: string, fallback = "") =>
    String(formData.get(name) ?? fallback);

  return costCenterSchema.safeParse({
    costCenterCode: read("costCenterCode"),
    costCenterName: read("costCenterName"),
    branchId: read("branchId"),
    description: read("description"),
    isActive: read("isActive", "true"),
  });
}
