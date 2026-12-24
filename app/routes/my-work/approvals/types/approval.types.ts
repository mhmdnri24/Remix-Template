export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED" | "RETURNED" | "CANCELLED";
export type ApprovalDecision = "APPROVE" | "REJECT" | "RETURN";
export type ApprovalRow = {
  id: string; cycleId: string; documentType: string; documentId: string;
  requester: string; requesterId: string; submittedAt: string; currentStep: number;
  stepName: string; stepMode: string; assignment: string; approvalMapLabel: string; status: ApprovalStatus;
  cycleStatus: string; subject: string; snapshot: unknown; taskSnapshot: unknown;
  canProcess: boolean; approverNames: string[];
  decisions: Array<{ actor: string; decision: string; comments: string | null; decidedAt: string }>;
  history: Array<{ action: string; description: string | null; actor: string; createdAt: string }>;
};
export type ApprovalSummary = { pending: number; approved: number; rejected: number; returned: number };
