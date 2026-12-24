import type { ReactNode } from "react";
import { Badge } from "~/components/horizon-ui-kit";

export type Send = (intent: string, data?: Record<string, string>, confirmText?: string) => void;
export type Can = (action: string) => boolean;

export const amount = (value: string | number, currency = "") =>
  `${currency} ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 6 }).format(Number(value) || 0)}`.trim();

export function Tag({ value }: { value: string }) {
  const tone = ["APPROVED", "SUBMITTED", "QUOTATION_RECEIVED", "AWARDED"].includes(value) ? "ok"
    : ["REJECTED", "CANCELLED", "DECLINED"].includes(value) ? "err"
    : ["PENDING_APPROVAL", "NO_RESPONSE"].includes(value) ? "warn" : "info";
  return <Badge tone={tone}>{value.replaceAll("_", " ")}</Badge>;
}

export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto rounded border border-[#e5e5e5]">
      <table className="w-full whitespace-nowrap text-left text-[13px]">
        <thead className="bg-[#f5f6f7] text-[#556b82]">
          <tr>{head.map((h, i) => <th key={i} className="px-2 py-1.5 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="[&>tr]:border-t [&>tr]:border-[#e5e5e5] [&_td]:px-2 [&_td]:py-1.5">
          {empty ? <tr><td colSpan={head.length} className="text-[#718096]">Belum ada data.</td></tr> : children}
        </tbody>
      </table>
    </div>
  );
}
