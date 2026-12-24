export type PurchaseRequestOption = { id: string; label: string };
export type PurchaseRequestCurrencyOption = PurchaseRequestOption & { code: string; symbol: string; decimalPlaces: number };
export type PurchaseRequestOptions = {
  branches: PurchaseRequestOption[];
  costCenters: PurchaseRequestOption[];
  departments: PurchaseRequestOption[];
  currencies: PurchaseRequestCurrencyOption[];
  items: (PurchaseRequestOption & { description: string; uomId: string })[];
  uoms: PurchaseRequestOption[];
  warehouses: (PurchaseRequestOption & { branchId: string })[];
  requestClasses: PurchaseRequestOption[];
};
export type PurchaseRequestLineForm = {
  id: string;
  branchId: string;
  warehouseId: string;
  inventoryItemId: string;
  description: string;
  quantity: string;
  uomId: string;
  requiredDate: string;
  estimatedUnitCost: string;
};
export type PurchaseRequestFormValues = {
  requestDate: string;
  requiredDate: string;
  branchId: string;
  costCenterId: string;
  departmentId: string;
  requestClassId: string;
  currencyId: string;
  description: string;
  lines: PurchaseRequestLineForm[];
};
