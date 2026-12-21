export const WAREHOUSE_TYPES = [
  "GENERAL",
  "RAW_MATERIAL",
  "FINISHED_GOODS",
  "TRANSIT",
  "CONSIGNMENT",
] as const;

export type WarehouseType = (typeof WAREHOUSE_TYPES)[number];

export const WAREHOUSE_TYPE_LABELS: Record<WarehouseType, string> = {
  GENERAL: "General",
  RAW_MATERIAL: "Raw Material",
  FINISHED_GOODS: "Finished Goods",
  TRANSIT: "Transit",
  CONSIGNMENT: "Consignment",
};

export type WarehouseRow = {
  id: string;
  warehouseCode: string;
  warehouseName: string;
  warehouseType: WarehouseType;
  branchId: string;
  branchName: string;
  description: string | null;
  isActive: boolean;
};

export type BranchOption = {
  id: string;
  branchCode: string;
  branchName: string;
};

export type WarehouseFieldErrors = Partial<
  Record<
    | "branchId"
    | "warehouseCode"
    | "warehouseName"
    | "warehouseType"
    | "description"
    | "isActive",
    string[]
  >
>;

export type WarehouseActionData = {
  success: boolean;
  message: string;
  fieldErrors?: WarehouseFieldErrors;
};