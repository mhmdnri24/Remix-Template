export const DOCUMENT_TYPES = [
  "PURCHASE_REQUEST",
  "PURCHASE_REQUISITION",
  "REQUEST_FOR_QUOTATION",
  "VENDOR_QUOTATION",
  "QUOTATION_COMPARISON",
  "PURCHASE_ORDER",
  "PURCHASE_RECEIPT",
  "PURCHASE_RETURN",
  "PURCHASE_ORDER_AMENDMENT",
  "PURCHASE_REQUISITION_AWARD",
  "AP_BILL",
] as const;

export type ApprovalDocumentType = (typeof DOCUMENT_TYPES)[number];

export type ApprovalSettingRow = {
  id: string;
  settingId: string | null;
  documentType: ApprovalDocumentType;
  documentTypeLabel: string;
  configured: boolean;
  requireApproval: boolean | null;
  approvalMapId: string | null;
  approvalMapCode: string | null;
  approvalMapName: string | null;
  isActive: boolean | null;
  updatedAt: string | null;
};

export type ApprovalMapOption = {
  id: string;
  code: string;
  name: string;
  documentType: ApprovalDocumentType;
  isActive: boolean;
};

export type ApprovalSettingFormValues = {
  documentType: ApprovalDocumentType;
  requireApproval: boolean;
  approvalMapId: string | null;
  isActive: boolean;
};

export type ApprovalSettingFieldErrors = Partial<
  Record<"documentType" | "requireApproval" | "approvalMapId", string[]>
>;

export type ApprovalSettingActionData = {
  success: boolean;
  message: string;
  fieldErrors?: ApprovalSettingFieldErrors;
};

export type ApprovalSettingListData = {
  rows: ApprovalSettingRow[];
  totalCount: number;
  search: string;
  requireFilter: string;
  companyExists: boolean;
};

export function isApprovalDocumentType(value: string): value is ApprovalDocumentType {
  return (DOCUMENT_TYPES as readonly string[]).includes(value);
}

export function formatDocumentType(value: string): string {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
