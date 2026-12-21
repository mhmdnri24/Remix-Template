import { useMemo, useRef, useState } from "react";
import { type ColDef, type GridApi, type ICellRendererParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { ChevronDown, Copy, Menu, Pencil, Plus, RefreshCw, Settings, Trash2 } from "lucide-react";
import "~/lib/ag-grid";
import "~/styles/fiori-grid.css";
import { fioriTheme } from "~/themes/ag-grid";
import type { ItemClassAccountMappingRow } from "../types/item-account-mapping.types";

type Props = {
  rows: ItemClassAccountMappingRow[];
  totalCount?: number;
  onCreate?: () => void;
  onEdit?: (row: ItemClassAccountMappingRow) => void;
  onDelete?: (rows: ItemClassAccountMappingRow[]) => void;
  onRefresh?: () => void;
};

export function ItemAccountMappingGrid({ rows, totalCount, onCreate, onEdit, onDelete, onRefresh }: Props) {
  const gridApiRef = useRef<GridApi<ItemClassAccountMappingRow> | null>(null);
  const [selectedRows, setSelectedRows] = useState<ItemClassAccountMappingRow[]>([]);
  const colDefs = useMemo<ColDef<ItemClassAccountMappingRow>[]>(() => [
    { field: "itemClassCode", headerName: "Item Class Code", width: 170, pinned: "left", cellRenderer: (p: ICellRendererParams<ItemClassAccountMappingRow>) => p.data ? <button type="button" className="fiori-link font-semibold" onClick={() => onEdit?.(p.data!)}>{p.data.itemClassCode}</button> : null },
    { field: "itemClassName", headerName: "Item Class Name", flex: 1.2, minWidth: 200 },
    { field: "accountRole", headerName: "Account Role", flex: 1, minWidth: 210, valueFormatter: (p) => String(p.value ?? "").replaceAll("_", " ") },
    { field: "accountCode", headerName: "Account Code", width: 160 },
    { field: "accountName", headerName: "Account Name", flex: 1.3, minWidth: 220 },
    { colId: "actions", headerName: "", width: 80, sortable: false, filter: false, resizable: false, pinned: "right", cellRenderer: (p: ICellRendererParams<ItemClassAccountMappingRow>) => p.data ? <div className="flex h-full items-center justify-end gap-1"><button type="button" className="fiori-grid-icon-btn" title="Delete" aria-label="Delete mapping" onClick={() => onDelete?.([p.data!])}><Trash2 size={15} className="text-[#aa0808]" /></button><button type="button" className="fiori-row-chevron" title="Edit" aria-label="Edit mapping" onClick={() => onEdit?.(p.data!)}>›</button></div> : null },
  ], [onEdit, onDelete]);
  const hasSelection = selectedRows.length > 0;

  return <div className="fiori-grid-shell">
    <div className="fiori-grid-toolbar">
      <div className="fiori-grid-title-wrap"><h2 className="fiori-grid-title">Item Class Account Mapping ({totalCount ?? rows.length})</h2><button type="button" className="fiori-grid-variant-btn"><span>Standard</span><ChevronDown size={14} /></button></div>
      <div className="fiori-grid-actions">
        <button type="button" className="fiori-grid-action-btn font-semibold" onClick={onCreate}><Plus size={15} className="mr-1 inline" />Create</button>
        <button type="button" className="fiori-grid-action-btn" disabled={selectedRows.length !== 1} onClick={() => onEdit?.(selectedRows[0])}><Pencil size={14} className="mr-1 inline" />Edit</button>
        <button type="button" className="fiori-grid-action-btn text-[#aa0808]" disabled={!hasSelection} onClick={() => onDelete?.(selectedRows)}><Trash2 size={14} className="mr-1 inline" />Delete{selectedRows.length > 1 ? ` (${selectedRows.length})` : ""}</button>
        <button type="button" className="fiori-grid-action-btn" onClick={onRefresh}><RefreshCw size={14} className="mr-1 inline" />Refresh</button>
        <span className="fiori-grid-sep" />
        <button type="button" className="fiori-grid-icon-btn" title="Columns" onClick={() => gridApiRef.current?.openToolPanel("columns")}><Menu size={15} /></button>
        <button type="button" className="fiori-grid-icon-btn" title="Filters" onClick={() => gridApiRef.current?.openToolPanel("filters")}><Settings size={15} /></button>
        <button type="button" className="fiori-grid-icon-btn" title="Export Excel" onClick={() => gridApiRef.current?.exportDataAsExcel()}><Copy size={15} /></button>
      </div>
    </div>
    <div className="ag-theme-quartz" style={{ width: "100%", height: "calc(100% - 52px)" }}>
      <AgGridReact<ItemClassAccountMappingRow>
        theme={fioriTheme}
        rowData={rows}
        columnDefs={colDefs}
        defaultColDef={{ sortable: true, filter: true, resizable: true }}
        rowSelection={{ mode: "multiRow", checkboxes: true, headerCheckbox: true }}
        onGridReady={(event) => { gridApiRef.current = event.api; }}
        onSelectionChanged={(event) => setSelectedRows(event.api.getSelectedRows())}
        pagination
        paginationPageSize={25}
        sideBar={{ toolPanels: ["columns", "filters"] }}
      />
    </div>
  </div>;
}
