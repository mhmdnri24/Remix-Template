import { useEffect, useState, type ReactNode, type Ref } from "react";
import { AgGridReact, type AgGridReactProps } from "ag-grid-react";
import "~/lib/ag-grid";
import "~/styles/fiori-grid.css";
import { fioriTheme } from "~/themes/ag-grid";
import { Badge, Tabs } from "~/components/horizon-ui-kit";

export const money = (v: string | number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 2 }).format(Number(v) || 0);

// export const compact = "!h-[26px] !min-h-0 !py-0 !text-[13px]";
export const compact = " !min-h-0 !py-0 !text-[13px] ";

export function StatusBadge({ status }: { status: string }) {
  const tone = ["APPROVED", "CLOSED", "COMPLETED"].includes(status) ? "ok" : ["REJECTED", "CANCELLED"].includes(status) ? "err" : ["SUBMITTED", "PARTIALLY_ALLOCATED"].includes(status) ? "warn" : "info";
  return <Badge tone={tone}>{status.replaceAll("_", " ")}</Badge>;
}

export function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <label className="grid items-center gap-2 text-[13px] sm:grid-cols-[110px_1fr]">
      <span className="text-[#556b82] sm:text-right">{label}:</span>
      {children}
    </label>
  );
}

export function PrGrid<T>({
  title,
  actions,
  gridRef,
  height = 580,
  bodyClassName,
  ...props
}: AgGridReactProps<T> & {
  title: string;
  actions?: ReactNode;
  gridRef?: Ref<AgGridReact<T>>;
  height?: number | string;
  bodyClassName?: string;
}) {
  return (
    <div className="fiori-grid-shell flex flex-col">
      <div className="fiori-grid-toolbar">
        <h2 className="fiori-grid-title">{title}</h2>
        <div className="fiori-grid-actions">{actions}</div>
      </div>
      <div
        className={`fiori-grid-body w-full ${bodyClassName ?? ""}`}
        style={{ height }}
      >
        <AgGridReact<T>
          ref={gridRef}
          theme={fioriTheme}
          rowHeight={34}
          headerHeight={34}
          {...props}
          defaultColDef={{
            resizable: true,
            sortable: true,
            minWidth: 110,
            cellDataType: false,
            ...props.defaultColDef,
          }}
        />
      </div>
    </div>
  );
}

const TABS = [
  { id: "details", label: "Details" }, { id: "allocations", label: "Allocations" }, { id: "shipping", label: "Shipping" },
  { id: "vendor", label: "Vendor Info" }, { id: "approvals", label: "Approvals" },
  { id: "budget", label: "Budget" }, { id: "other", label: "Other" },
];

const NOTES: Record<string, string> = {
  shipping: "Tujuan pengiriman (Branch dan Warehouse) ditentukan per baris pada tab Details.",
  allocations: "Belum ada alokasi ke Purchase Requisition.",
  vendor: "Vendor belum diperlukan pada Purchase Request.",
  approvals: "Riwayat approval muncul setelah dokumen disubmit.",
  budget: "Data budget belum tersedia untuk Purchase Request.",
  other: "Tidak ada informasi tambahan.",
};

export function PrScreen({ title, status, toolbar, columns, panels, tabs = TABS, tabRequest }: {
  title: string; status: string; toolbar: ReactNode;
  columns: [ReactNode, ReactNode, ReactNode]; panels: Record<string, ReactNode>;
  tabs?: { id: string; label: string }[];
  /** Pindah tab secara terprogram; kirim objek baru setiap permintaan. */
  tabRequest?: { id: string } | null;
}) {
  const [tab, setTab] = useState("details");
  useEffect(() => { if (tabRequest) setTab(tabRequest.id); }, [tabRequest]);
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow">
      <div className="flex items-center justify-between gap-2 px-4 py-2">
        <h2 className="m-0 text-xl font-bold text-[#1d2d3e]">{title}</h2>
        <StatusBadge status={status} />
      </div>
      <div className="flex flex-wrap gap-2 border-y border-[#e5e5e5] px-4 py-1.5">{toolbar}</div>
      <div className="grid gap-x-7 gap-y-2 px-4 py-3 lg:grid-cols-[1fr_1.15fr_.85fr]">
        <div className="grid content-start gap-1.5">{columns[0]}</div>
        <div className="grid content-start gap-1.5">{columns[1]}</div>
        <div className="grid content-start gap-1.5 rounded-lg bg-[#ebf8ff] p-3">{columns[2]}</div>
      </div>
      <div className="px-4"><Tabs tabs={tabs} activeId={tab} onChange={setTab} /></div>
      <div className="p-3">{panels[tab] ?? <p className="p-4 text-sm text-[#556b82]">{NOTES[tab]}</p>}</div>
    </div>
  );
}