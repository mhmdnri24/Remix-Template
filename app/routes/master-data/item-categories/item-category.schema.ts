import { z } from "zod";

const optionalText = (label: string, max: number) => z.string().trim().max(max, `${label} cannot exceed ${max} characters.`).transform((value) => value || null);
const yesNo = z.enum(["true", "false"], { error: "Status is required." }).transform((value) => value === "true");

export const itemCategorySchema = z.object({
  categoryCode: z.string().trim().toUpperCase().min(1, "Category Code is required.").max(40, "Category Code cannot exceed 40 characters."),
  categoryName: z.string().trim().min(1, "Category Name is required.").max(150, "Category Name cannot exceed 150 characters."),
  parentId: z.string().trim().transform((value) => value || null),
  description: optionalText("Description", 2000),
  isActive: yesNo,
});

export type ItemCategorySchema = z.infer<typeof itemCategorySchema>;

export function parseItemCategoryForm(formData: FormData) {
  const read = (name: string, fallback = "") => String(formData.get(name) ?? fallback);
  return itemCategorySchema.safeParse({
    categoryCode: read("categoryCode"),
    categoryName: read("categoryName"),
    parentId: read("parentId"),
    description: read("description"),
    isActive: read("isActive", "true"),
  });
}
