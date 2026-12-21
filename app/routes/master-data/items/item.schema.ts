import { z } from "zod";
import {
  ITEM_TYPES,
  TRACKING_METHODS,
  VALUATION_METHODS,
} from "./types/item.types";

// "" = pakai konfigurasi Item Class (disimpan NULL)
const optionalEnum = <const T extends readonly [string, ...string[]]>(
  values: T,
  label: string,
) =>
  z
    .enum(["", ...values] as unknown as readonly ["", ...T], {
      error: `${label} is invalid.`,
    })
    .transform((value) => (value === "" ? null : (value as T[number])));

const optionalBoolean = (label: string) =>
  z
    .enum(["", "true", "false"], { error: `${label} is invalid.` })
    .transform((value) => (value === "" ? null : value === "true"));

const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters.`)
    .transform((value) => value || null);

export const itemSchema = z.object({
  itemCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Item Code is required.")
    .max(60, "Item Code cannot exceed 60 characters."),

  itemName: z
    .string()
    .trim()
    .min(1, "Item Name is required.")
    .max(200, "Item Name cannot exceed 200 characters."),

  description: optionalText("Description", 500),

  itemClassId: z.string().trim().min(1, "Item Class is required."),

  categoryId: z
    .string()
    .trim()
    .transform((value) => value || null),

  baseUomId: z.string().trim().min(1, "Base UoM is required."),

  itemTypeOverride: optionalEnum(ITEM_TYPES, "Item Type"),
  valuationMethodOverride: optionalEnum(VALUATION_METHODS, "Valuation Method"),
  trackingMethodOverride: optionalEnum(TRACKING_METHODS, "Tracking Method"),
  isPurchasableOverride: optionalBoolean("Purchasable"),
  isSellableOverride: optionalBoolean("Sellable"),

  manufacturer: optionalText("Manufacturer", 150),
  brand: optionalText("Brand", 100),
  barcode: optionalText("Barcode", 100),

  isActive: z
    .enum(["true", "false"], { error: "Status is required." })
    .transform((value) => value === "true"),
});

export type ItemSchema = z.infer<typeof itemSchema>;

export function parseItemForm(formData: FormData) {
  const read = (name: string, fallback = "") =>
    String(formData.get(name) ?? fallback);

  return itemSchema.safeParse({
    itemCode: read("itemCode"),
    itemName: read("itemName"),
    description: read("description"),
    itemClassId: read("itemClassId"),
    categoryId: read("categoryId"),
    baseUomId: read("baseUomId"),
    itemTypeOverride: read("itemTypeOverride"),
    valuationMethodOverride: read("valuationMethodOverride"),
    trackingMethodOverride: read("trackingMethodOverride"),
    isPurchasableOverride: read("isPurchasableOverride"),
    isSellableOverride: read("isSellableOverride"),
    manufacturer: read("manufacturer"),
    brand: read("brand"),
    barcode: read("barcode"),
    isActive: read("isActive", "true"),
  });
}