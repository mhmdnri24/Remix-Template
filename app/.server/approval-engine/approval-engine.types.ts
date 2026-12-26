/** Generic, server-only contract for documents participating in Approval Engine. */
export type ApprovalDocumentType =
  | "PURCHASE_REQUEST"
  | "PURCHASE_REQUISITION"
  | "REQUEST_FOR_QUOTATION"
  | "VENDOR_QUOTATION"
  | "QUOTATION_COMPARISON"
  | "PURCHASE_ORDER"
  | "PURCHASE_RECEIPT"
  | "PURCHASE_RETURN"
  | "PURCHASE_ORDER_AMENDMENT"
  | "PURCHASE_REQUISITION_AWARD"
  | "AP_BILL";

export type ApprovalDecisionInput = "APPROVE" | "REJECT" | "RETURN";

export type ApprovalDocumentContext = {
  /** Must be loaded from the authoritative document row, never from browser input. */
  companyId: string;
  /** Flat or nested, trusted server-side document values exposed to Rule conditions. */
  fields: Record<string, unknown>;
};

/**
 * Adapters are deliberately injected: this runtime does not assume a document model.
 * Implementations must load the document through the supplied transaction and enforce
 * company scope in the document query itself.
 */
export interface ApprovalDocumentAdapter {
  load(
    tx: unknown,
    input: { documentType: ApprovalDocumentType; documentId: string; companyId: string },
  ): Promise<ApprovalDocumentContext | null>;
}

export type ApprovalEngineResult<T = unknown> =
  | { success: true; status: string; data?: T; message?: string }
  | { success: false; status: "NOT_FOUND" | "FORBIDDEN" | "INVALID_CONFIGURATION" | "CONFLICT" | "INVALID_STATE"; message: string };
