export type PurchaseRequestOption = { id: string; label: string };
export type PurchaseRequestOptions = {
  branches: PurchaseRequestOption[];
  costCenters: PurchaseRequestOption[];
  items: (PurchaseRequestOption & { description: string; uomId: string })[];
  uoms: PurchaseRequestOption[];
};
export type PurchaseRequestLineForm = {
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
  description: string;
  lines: PurchaseRequestLineForm[];
};
