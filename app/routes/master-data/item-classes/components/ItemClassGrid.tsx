import { useMemo, useRef, useState } from "react";
import {
  type ColDef,
  type GridApi,
  type ICellRendererParams,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import {
  ChevronDown,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Menu,
  Settings,
  Copy,
  MoreHorizontal,
} from "lucide-react";

import "~/lib/ag-grid";
import "~/styles/fiori-grid.css";

import {
  ITEM_TYPE_LABELS,
  TRACKING_METHOD_LABELS,
  VALUATION_METHOD_LABELS,
  type ItemClassRow,
} from "../types/item-class.types";
import { fioriTheme } from "~/themes/ag-grid";

type Props = {
  rows: ItemClassRow[];
  totalCount?: number;
  onCreate?: () => void;
  onEdit?: (row: ItemClassRow) => void;
  onDelete?: (rows: ItemClassRow[]) => void;
  onRefresh?: () => void;
};

function YesNoBadge({ value }: { value: boolean }) {
  return (
    <span
      className={
        value
          ? "inline-flex rounded-full bg-[#e5f5e8] px-2.5 py-1 text-xs font-semibold text-[#256f3a]"
          : "inline-flex rounded-full bg-[#f2f4f7] px-2.5 py-1 text-xs font-semibold text-[#667085]"
      }
    >
      {value ? "Yes" : "No"}
    </span>
  );
}

export function ItemClassGrid({
  rows,
  totalCount,
  onCreate,
  onEdit,
  onDelete,
  onRefresh,
}: Props) {
  const gridApiRef = useRef<GridApi<ItemClassRow> | null>(null);

  const [selectedRows, setSelectedRows] = useState<ItemClassRow[]>([]);

  const displayCount = totalCount ?? rows.length;
  const hasSelection = selectedRows.length > 0;

  const colDefs = useMemo<ColDef<ItemClassRow>[]>(
    () => [
      {
        field: "classCode",
        headerName: "Class Code",
        width: 170,
        pinned: "left",
        cellRenderer: (p: ICellRendererParams<ItemClassRow>) =>
          p.data ? (
            <button
              type="button"
              className="fiori-link font-semibold"
              onClick={() => onEdit?.(p.data!)}
            >
              {p.data.classCode}
            </button>
          ) : null,
      },
      {
        field: "className",
        headerName: "Class Name",
        flex: 1.3,
        minWidth: 220,
      },
      {
        field: "itemType",
        headerName: "Item Type",
        width: 130,
        valueFormatter: (p) =>
          ITEM_TYPE_LABELS[p.value as keyof typeof ITEM_TYPE_LABELS] ??
          p.value ??
          "-",
      },
      {
        field: "valuationMethod",
        headerName: "Valuation",
        width: 130,
        valueFormatter: (p) =>
          VALUATION_METHOD_LABELS[
            p.value as keyof typeof VALUATION_METHOD_LABELS
          ] ??
          p.value ??
          "-",
      },
      {
        field: "trackingMethod",
        headerName: "Tracking",
        width: 120,
        valueFormatter: (p) =>
          TRACKING_METHOD_LABELS[
            p.value as keyof typeof TRACKING_METHOD_LABELS
          ] ??
          p.value ??
          "-",
      },
      {
        field: "isPurchasable",
        headerName: "Purchasable",
        width: 130,
        cellRenderer: (p: ICellRendererParams<ItemClassRow>) =>
          p.data ? <YesNoBadge value={p.data.isPurchasable} /> : null,
      },
      {
        field: "isSellable",
        headerName: "Sellable",
        width: 115,
        cellRenderer: (p: ICellRendererParams<ItemClassRow>) =>
          p.data ? <YesNoBadge value={p.data.isSellable} /> : null,
      },
      {
        field: "description",
        headerName: "Description",
        flex: 1.4,
        minWidth: 200,
        valueFormatter: (p) => p.value || "-",
      },
      {
        field: "isActive",
        headerName: "Status",
        width: 115,
        cellRenderer: (p: ICellRendererParams<ItemClassRow>) =>
          p.data ? (
            <span
              className={
                p.data.isActive
                  ? "inline-flex rounded-full bg-[#e5f5e8] px-2.5 py-1 text-xs font-semibold text-[#256f3a]"
                  : "inline-flex rounded-full bg-[#f2f4f7] px-2.5 py-1 text-xs font-semibold text-[#667085]"
              }
            >
              {p.data.isActive ? "Active" : "Inactive"}
            </span>
          ) : null,
      },
      {
        colId: "actions",
        headerName: "",
        width: 80,
        sortable: false,
        filter: false,
        resizable: false,
        pinned: "right",
        cellRenderer: (p: ICellRendererParams<ItemClassRow>) =>
          p.data ? (
            <div className="flex h-full items-center justify-end gap-1">
              <button
                type="button"
                className="fiori-grid-icon-btn"
                aria-label="Delete item class"
                title="Delete"
                onClick={() => onDelete?.([p.data!])}
              >
                <Trash2 size={15} className="text-[#aa0808]" />
              </button>

              <button
                type="button"
                className="fiori-row-chevron"
                aria-label="Edit item class"
                onClick={() => onEdit?.(p.data!)}
              >
                ›
              </button>
            </div>
          ) : null,
      },
    ],
    [onEdit, onDelete],
  );

  return (
    <div className="fiori-grid-shell">
      <div className="fiori-grid-toolbar">
        <div className="fiori-grid-title-wrap">
          <h2 className="fiori-grid-title">Item Classes ({displayCount})</h2>

          <button type="button" className="fiori-grid-variant-btn">
            <span>Standard</span>
            <ChevronDown size={14} />
          </button>
        </div>

        <div className="fiori-grid-actions">
          <button
            type="button"
            className="fiori-grid-action-btn font-semibold"
            onClick={onCreate}
          >
            <Plus size={15} className="mr-1 inline" />
            Create
          </button>

          <button
            type="button"
            className="fiori-grid-action-btn"
            disabled={selectedRows.length !== 1}
            onClick={() => onEdit?.(selectedRows[0])}
          >
            <Pencil size={14} className="mr-1 inline" />
            Edit
          </button>

          <button
            type="button"
            className="fiori-grid-action-btn text-[#aa0808]"
            disabled={!hasSelection}
            onClick={() => onDelete?.(selectedRows)}
          >
            <Trash2 size={14} className="mr-1 inline" />
            Delete{selectedRows.length > 1 ? ` (${selectedRows.length})` : ""}
          </button>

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
        <AgGridReact<ItemClassRow>
          theme={fioriTheme}
          rowData={rows}
          getRowId={(params) => params.data.id}
          columnDefs={colDefs}
          defaultColDef={{
            sortable: true,
            filter: true,
            resizable: true,
            suppressMovable: false,
          }}
          rowSelection={{
            mode: "multiRow",
            checkboxes: true,
            headerCheckbox: true,
          }}
          onGridReady={(e) => {
            gridApiRef.current = e.api;
          }}
          onSelectionChanged={(e) => {
            setSelectedRows(e.api.getSelectedRows());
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