import { Badge } from "~/components/horizon-ui-kit/components/Feedback";

export function HistoryStatusBadge({ status }: { status: string }) {
  const tone = status === "APPROVED" ? "ok" : status === "REJECTED" ? "err" : status === "RETURNED" ? "warn" : status === "PENDING" ? "info" : "none";
  const label = status === "CANCELLED" ? "Cancelled" : status.charAt(0) + status.slice(1).toLowerCase();
  return <Badge tone={tone}>{label}</Badge>;
}
