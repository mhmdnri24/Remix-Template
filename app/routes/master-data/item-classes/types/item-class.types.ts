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

export type ItemClassRow = {
  id: string;
  classCode: string;
  className: string;
  itemType: ItemType;
  valuationMethod: ValuationMethod;
  trackingMethod: TrackingMethod;
  isPurchasable: boolean;
  isSellable: boolean;
  description: string | null;
  isActive: boolean;
};

export type ItemClassFieldErrors = Partial<
  Record<
    | "classCode"
    | "className"
    | "itemType"
    | "valuationMethod"
    | "trackingMethod"
    | "isPurchasable"
    | "isSellable"
    | "description"
    | "isActive",
    string[]
  >
>;

export type ItemClassActionData = {
  success: boolean;
  message: string;
  fieldErrors?: ItemClassFieldErrors;
};