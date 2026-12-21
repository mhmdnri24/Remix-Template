export const ITEM_TYPES = ["STOCK", "NON_STOCK", "SERVICE"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];
export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  STOCK: "Stock",
  NON_STOCK: "Non-Stock",
  SERVICE: "Service",
};

export const VALUATION_METHODS = [
  "AVERAGE",
  "FIFO",
  "STANDARD",
  "SPECIFIC",
] as const;
export type ValuationMethod = (typeof VALUATION_METHODS)[number];
export const VALUATION_METHOD_LABELS: Record<ValuationMethod, string> = {
  AVERAGE: "Average",
  FIFO: "FIFO",
  STANDARD: "Standard",
  SPECIFIC: "Specific",
};

export const TRACKING_METHODS = ["NONE", "LOT", "SERIAL"] as const;
export type TrackingMethod = (typeof TRACKING_METHODS)[number];
export const TRACKING_METHOD_LABELS: Record<TrackingMethod, string> = {
  NONE: "None",
  LOT: "Lot",
  SERIAL: "Serial",
};

// ---------- Grid ----------

export type ItemRow = {
  id: string;
  itemCode: string;
  itemName: string;
  classLabel: string;
  categoryLabel: string | null;
  uomCode: string;
  // nilai efektif (override ?? default item class)
  itemType: ItemType;
  valuationMethod: ValuationMethod;
  trackingMethod: TrackingMethod;
  hasOverride: boolean;
  manufacturer: string | null;
  brand: string | null;
  barcode: string | null;
  isActive: boolean;
};

// ---------- Dropdown options ----------

export type ItemClassOption = {
  id: string;
  classCode: string;
  className: string;
  itemType: ItemType;
  valuationMethod: ValuationMethod;
  trackingMethod: TrackingMethod;
  isPurchasable: boolean;
  isSellable: boolean;
  isActive: boolean;
};

export type CategoryOption = {
  id: string;
  categoryCode: string;
  categoryName: string;
  isActive: boolean;
};

export type UomOption = {
  id: string;
  uomCode: string;
  uomName: string;
  isActive: boolean;
};

export type ItemOptions = {
  classes: ItemClassOption[];
  categories: CategoryOption[];
  uoms: UomOption[];
};

// ---------- Form ----------

export type ItemFormDefaults = {
  itemCode: string;
  itemName: string;
  description: string | null;
  itemClassId: string;
  categoryId: string | null;
  baseUomId: string;
  itemTypeOverride: ItemType | null;
  valuationMethodOverride: ValuationMethod | null;
  trackingMethodOverride: TrackingMethod | null;
  isPurchasableOverride: boolean | null;
  isSellableOverride: boolean | null;
  manufacturer: string | null;
  brand: string | null;
  barcode: string | null;
  isActive: boolean;
};

export type ItemFieldErrors = Partial<
  Record<
    | "itemCode"
    | "itemName"
    | "description"
    | "itemClassId"
    | "categoryId"
    | "baseUomId"
    | "itemTypeOverride"
    | "valuationMethodOverride"
    | "trackingMethodOverride"
    | "isPurchasableOverride"
    | "isSellableOverride"
    | "manufacturer"
    | "brand"
    | "barcode"
    | "isActive",
    string[]
  >
>;

export type ItemActionData = {
  success: boolean;
  message: string;
  fieldErrors?: ItemFieldErrors;
};