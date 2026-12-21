import { z } from "zod";
import {
  ITEM_TYPES,
  TRACKING_METHODS,
  VALUATION_METHODS,
} from "./types/item-class.types";

const yesNo = (label: string) =>
  z
    .enum(["true", "false"], { error: `${label} is required.` })
    .transform((value) => value === "true");

export const itemClassSchema = z.object({
  classCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Class Code is required.")
    .max(40, "Class Code cannot exceed 40 characters."),

  className: z
    .string()
    .trim()
    .min(1, "Class Name is required.")
    .max(150, "Class Name cannot exceed 150 characters."),

  itemType: z.enum(ITEM_TYPES, { error: "Item Type is required." }),

  valuationMethod: z.enum(VALUATION_METHODS, {
    error: "Valuation Method is required.",
  }),

  trackingMethod: z.enum(TRACKING_METHODS, {
    error: "Tracking Method is required.",
  }),

  isPurchasable: yesNo("Purchasable"),
  isSellable: yesNo("Sellable"),

  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters.")
    .transform((value) => value || null),

  isActive: yesNo("Status"),
});

export type ItemClassSchema = z.infer<typeof itemClassSchema>;

export function parseItemClassForm(formData: FormData) {
  return itemClassSchema.safeParse({
    classCode: String(formData.get("classCode") ?? ""),
    className: String(formData.get("className") ?? ""),
    itemType: String(formData.get("itemType") ?? ""),
    valuationMethod: String(formData.get("valuationMethod") ?? ""),
    trackingMethod: String(formData.get("trackingMethod") ?? ""),
    isPurchasable: String(formData.get("isPurchasable") ?? "true"),
    isSellable: String(formData.get("isSellable") ?? "false"),
    description: String(formData.get("description") ?? ""),
    isActive: String(formData.get("isActive") ?? "true"),
  });
}