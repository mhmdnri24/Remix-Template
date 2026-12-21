import { useMemo, useRef, useState } from "react";
import { type ColDef, type GridApi, type ICellRendererParams } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { ChevronDown, Plus, Pencil, Trash2, RefreshCw, Menu, Settings, Copy, MoreHorizontal } from "lucide-react";
import "~/lib/ag-grid";
import "~/styles/fiori-grid.css";
import type { ItemCategoryRow } from "../types/item-category.types";
import { fioriTheme } from "~/themes/ag-grid";

type Props = { rows: ItemCategoryRow[]; totalCount?: number; onCreate?: () => void; onEdit?: (row: ItemCategoryRow) => void; onDelete?: (rows: ItemCategoryRow[]) => void; onRefresh?: () => void };

export function ItemCategoryGrid({ rows, totalCount, onCreate, onEdit, onDelete, onRefresh }: Props) {
  const gridApiRef = useRef<GridApi<ItemCategoryRow> | null>(null);
  const [selectedRows, setSelectedRows] = useState<ItemCategoryRow[]>([]);
  const hasSelection = selectedRows.length > 0;
  const colDefs = useMemo<ColDef<ItemCategoryRow>[]>(() => [
    { field: "categoryCode", headerName: "Category Code", width: 190, pinned: "left", cellRenderer: (params: ICellRendererParams<ItemCategoryRow>) => params.data ? <button type="button" className="fiori-link font-semibold" onClick={() => onEdit?.(params.data!)}>{params.data.categoryCode}</button> : null },
    { field: "categoryName", headerName: "Category Name", flex: 1.3, minWidth: 220 },
    { field: "parentLabel", headerName: "Parent Category", flex: 1, minWidth: 200, valueFormatter: (params) => params.value || "Root Category" },
    { field: "description", headerName: "Description", flex: 1.4, minWidth: 220, valueFormatter: (params) => params.value || "-" },
    { field: "isActive", headerName: "Status", width: 115, cellRenderer: (params: ICellRendererParams<ItemCategoryRow>) => params.data ? <span className={params.data.isActive ? "inline-flex rounded-full bg-[#e5f5e8] px-2.5 py-1 text-xs font-semibold text-[#256f3a]" : "inline-flex rounded-full bg-[#f2f4f7] px-2.5 py-1 text-xs font-semibold text-[#667085]"}>{params.data.isActive ? "Active" : "Inactive"}</span> : null },
    { colId: "actions", headerName: "", width: 80, sortable: false, filter: false, resizable: false, pinned: "right", cellRenderer: (params: ICellRendererParams<ItemCategoryRow>) => params.data ? <div className="flex h-full items-center justify-end gap-1"><button type="button" className="fiori-grid-icon-btn" aria-label="Delete item category" title="Delete" onClick={() => onDelete?.([params.data!])}><Trash2 size={15} className="text-[#aa0808]" /></button><button type="button" className="fiori-row-chevron" aria-label="Edit item category" onClick={() => onEdit?.(params.data!)}>›</button></div> : null },
  ], [onEdit, onDelete]);

  return <div className="fiori-grid-shell">
    <div className="fiori-grid-toolbar">
      <div className="fiori-grid-title-wrap"><h2 className="fiori-grid-title">Item Categories ({totalCount ?? rows.length})</h2><button type="button" className="fiori-grid-variant-btn"><span>Standard</span><ChevronDown size={14} /></button></div>
      <div className="fiori-grid-actions">
        <button type="button" className="fiori-grid-action-btn font-semibold" onClick={onCreate}><Plus size={15} className="mr-1 inline" /> Create</button>
        <button type="button" className="fiori-grid-action-btn" disabled={selectedRows.length !== 1} onClick={() => onEdit?.(selectedRows[0])}><Pencil size={14} className="mr-1 inline" /> Edit</button>
        <button type="button" className="fiori-grid-action-btn text-[#aa0808]" disabled={!hasSelection} onClick={() => onDelete?.(selectedRows)}><Trash2 size={14} className="mr-1 inline" />Delete{selectedRows.length > 1 ? ` (${selectedRows.length})` : ""}</button>
        <button type="button" className="fiori-grid-action-btn" onClick={onRefresh}><RefreshCw size={14} className="mr-1 inline" /> Refresh</button>
        <span className="fiori-grid-sep" />
        <button type="button" className="fiori-grid-icon-btn" title="Columns" onClick={() => gridApiRef.current?.openToolPanel("columns")}><Menu size={15} /></button>
        <button type="button" className="fiori-grid-icon-btn" title="Filters" onClick={() => gridApiRef.current?.openToolPanel("filters")}><Settings size={15} /></button>
        <button type="button" className="fiori-grid-icon-btn" title="Export Excel" onClick={() => gridApiRef.current?.exportDataAsExcel()}><Copy size={15} /></button>
        <button type="button" className="fiori-grid-icon-btn" title="Fit Columns" onClick={() => gridApiRef.current?.sizeColumnsToFit()}><MoreHorizontal size={15} /></button>
      </div>
    </div>
    <div className="fiori-grid-body min-h-0 w-full flex-1"><AgGridReact<ItemCategoryRow> theme={fioriTheme} rowData={rows} getRowId={(params) => params.data.id} columnDefs={colDefs} defaultColDef={{ sortable: true, filter: true, resizable: true, suppressMovable: false }} rowSelection={{ mode: "multiRow", checkboxes: true, headerCheckbox: true }} onGridReady={(event) => { gridApiRef.current = event.api; }} onSelectionChanged={(event) => setSelectedRows(event.api.getSelectedRows())} sideBar={{ toolPanels: ["columns", "filters"], hiddenByDefault: true }} /></div>
  </div>;
}
