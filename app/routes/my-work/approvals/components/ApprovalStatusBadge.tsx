import type { ApprovalStatus } from "../types/approval.types";
export function ApprovalStatusBadge({ status }: { status: ApprovalStatus | string }) {
  const styles: Record<string, string> = { PENDING: "bg-[#fff4ce] text-[#8d5a00]", APPROVED: "bg-[#e5f5e8] text-[#256f3a]", REJECTED: "bg-[#ffeaf0] text-[#aa0808]", RETURNED: "bg-[#e1f4ff] text-[#02507a]", CANCELLED: "bg-[#f2f4f7] text-[#667085]" };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status] ?? styles.CANCELLED}`}>{status}</span>;
}
