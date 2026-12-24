import { useMemo, useRef } from "react";
import {
  type ColDef,
  type GridApi,
  type ICellRendererParams,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import {
  ChevronDown,
  Pencil,
  RefreshCw,
  Menu,
  Settings,
  Copy,
  MoreHorizontal,
  Plus,
} from "lucide-react";

import "~/lib/ag-grid";
import "~/styles/fiori-grid.css";

import { fioriTheme } from "~/themes/ag-grid";
import type { ApprovalSettingRow } from "../types/approval-setting.types";

type Props = {
  rows: ApprovalSettingRow[];
  totalCount: number;
  onEdit: (row: ApprovalSettingRow) => void;
  onRefresh?: () => void;
};

function StatusPill({
  value,
  tone,
}: {
  value: string;
  tone: "success" | "muted" | "warning";
}) {
  const classes = {
    success: "bg-[#e5f5e8] text-[#256f3a]",
    muted: "bg-[#f2f4f7] text-[#667085]",
    warning: "bg-[#fff4e5] text-[#8a4b08]",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${classes[tone]}`}
    >
      {value}
    </span>
  );
}

export function ApprovalSettingGrid({
  rows,
  totalCount,
  onEdit,
  onRefresh,
}: Props) {
  const gridApiRef = useRef<GridApi<ApprovalSettingRow> | null>(null);

  const colDefs = useMemo<ColDef<ApprovalSettingRow>[]>(
    () => [
      {
        field: "documentTypeLabel",
        headerName: "Document Type",
        minWidth: 230,
        flex: 1.1,
        pinned: "left",
        cellRenderer: (params: ICellRendererParams<ApprovalSettingRow>) =>
          params.data ? (
            <button
              type="button"
              className="fiori-link font-semibold"
              onClick={() => onEdit(params.data!)}
            >
              {params.data.documentTypeLabel}
            </button>
          ) : null,
      },
      {
        field: "requireApproval",
        headerName: "Require Approval",
        width: 160,
        cellRenderer: (params: ICellRendererParams<ApprovalSettingRow>) => {
          const row = params.data;
          if (!row) return null;
          if (!row.configured) {
            return <StatusPill value="Not Configured" tone="warning" />;
          }
          return row.requireApproval ? (
            <StatusPill value="Enabled" tone="success" />
          ) : (
            <StatusPill value="Disabled" tone="muted" />
          );
        },
      },
      {
        field: "approvalMapCode",
        headerName: "Approval Map",
        minWidth: 270,
        flex: 1.4,
        valueGetter: (params) => {
          const row = params.data;
          if (!row?.configured) return "—";
          if (!row.requireApproval) return "Not required";
          if (!row.approvalMapCode) return "Not assigned";
          return `${row.approvalMapCode} - ${row.approvalMapName ?? ""}`;
        },
      },
      {
        field: "isActive",
        headerName: "Status",
        width: 120,
        cellRenderer: (params: ICellRendererParams<ApprovalSettingRow>) => {
          const row = params.data;
          if (!row || !row.configured) return <span>—</span>;
          return row.isActive ? (
            <StatusPill value="Active" tone="success" />
          ) : (
            <StatusPill value="Inactive" tone="muted" />
          );
        },
      },
      {
        field: "updatedAt",
        headerName: "Updated At",
        width: 175,
        valueFormatter: (params) =>
          params.value ? new Date(params.value).toLocaleString() : "—",
      },
      {
        colId: "actions",
        headerName: "",
        width: 84,
        sortable: false,
        filter: false,
        resizable: false,
        pinned: "right",
        cellRenderer: (params: ICellRendererParams<ApprovalSettingRow>) =>
          params.data ? (
            <div className="flex h-full items-center justify-end gap-1">
              <button
                type="button"
                className="fiori-grid-icon-btn"
                title={params.data.configured ? "Edit settings" : "Configure"}
                aria-label={
                  params.data.configured ? "Edit settings" : "Configure"
                }
                onClick={() => onEdit(params.data!)}
              >
                {params.data.configured ? <Pencil size={15} /> : <Plus size={15} />}
              </button>
              <button
                type="button"
                className="fiori-row-chevron"
                aria-label="Open approval setting"
                onClick={() => onEdit(params.data!)}
              >
                ›
              </button>
            </div>
          ) : null,
      },
    ],
    [onEdit],
  );

  return (
    <div className="fiori-grid-shell">
      <div className="fiori-grid-toolbar">
        <div className="fiori-grid-title-wrap">
          <h2 className="fiori-grid-title">Approval Settings ({totalCount})</h2>
          <button type="button" className="fiori-grid-variant-btn">
            <span>Standard</span>
            <ChevronDown size={14} />
          </button>
        </div>

        <div className="fiori-grid-actions">
          <button
            type="button"
            className="fiori-grid-action-btn"
            onClick={onRefresh}
          >
            <RefreshCw size={14} className="mr-1 inline" />
            Refresh
          </button>
          <span className="fiori-grid-sep" />
          <button
            type="button"
            className="fiori-grid-icon-btn"
            title="Columns"
            onClick={() => gridApiRef.current?.openToolPanel("columns")}
          >
            <Menu size={15} />
          </button>
          <button
            type="button"
            className="fiori-grid-icon-btn"
            title="Filters"
            onClick={() => gridApiRef.current?.openToolPanel("filters")}
          >
            <Settings size={15} />
          </button>
          <button
            type="button"
            className="fiori-grid-icon-btn"
            title="Export Excel"
            onClick={() => gridApiRef.current?.exportDataAsExcel()}
          >
            <Copy size={15} />
          </button>
          <button
            type="button"
            className="fiori-grid-icon-btn"
            title="Fit Columns"
            onClick={() => gridApiRef.current?.sizeColumnsToFit()}
          >
            <MoreHorizontal size={15} />
          </button>
        </div>
      </div>

      <div className="fiori-grid-body min-h-0 w-full flex-1">
        <AgGridReact<ApprovalSettingRow>
          theme={fioriTheme}
          rowData={rows}
          getRowId={(params) => params.data.id}
          columnDefs={colDefs}
          pagination
          paginationPageSize={10}
          defaultColDef={{
            sortable: true,
            filter: true,
            resizable: true,
            suppressMovable: false,
          }}
          onGridReady={(event) => {
            gridApiRef.current = event.api;
          }}
          sideBar={{
            toolPanels: ["columns", "filters"],
            hiddenByDefault: true,
          }}
        />
      </div>
    </div>
  );
}
