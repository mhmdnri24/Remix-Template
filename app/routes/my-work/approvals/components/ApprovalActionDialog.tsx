import { useState } from "react";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
import type { ApprovalDecision, ApprovalRow } from "../types/approval.types";
export function ApprovalActionDialog({ row, decision, busy, onClose, onConfirm }: { row: ApprovalRow | null; decision: ApprovalDecision | null; busy: boolean; onClose: () => void; onConfirm: (comments: string) => void }) {
  const [comments, setComments] = useState("");
  const title = decision === "APPROVE" ? "Confirm Approval" : decision === "REJECT" ? "Reject Approval" : "Return for Revision";
  return <Dialog open={!!row && !!decision} title={title} onClose={() => { if (!busy) { setComments(""); onClose(); } }} onConfirm={() => { onConfirm(comments); setComments(""); }}>
    {row && <div className="space-y-3"><p>Document: <b>{row.documentType}</b> — {row.documentId}</p><p>Requester: {row.requester}</p><label className="block text-sm font-medium">{decision === "APPROVE" ? "Comments (optional)" : "Reason / comments (optional)"}<textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={4} className="mt-1 w-full rounded-md border border-[#cbd5e1] p-2" placeholder="Add a comment..." /></label><p className="text-xs text-[#667085]">{busy ? "Processing decision…" : "This action will be recorded in Approval History."}</p></div>}
  </Dialog>;
}
