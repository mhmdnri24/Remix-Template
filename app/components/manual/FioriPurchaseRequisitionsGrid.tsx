import { useMemo, useRef, useState } from "react";
import {
  themeQuartz,
  type ColDef,
  type GridApi,
  type ICellRendererParams,
} from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import "~/lib/ag-grid";
import "~/styles/fiori-grid.css";
import { ChevronDown, Copy, CopyIcon, MenuIcon, MoreHorizontal, Settings } from "lucide-react";

export type PurchaseRequisitionRow = {
  id: string;
  prNumber: string;
  itemNumber: number;
  materialId: string;
  materialGroup: string;
  mrpController: string;
  quantity: number;
  uom: string;
  totalValue: number;
  currency: string;
};

type Props = {
  rows: PurchaseRequisitionRow[];
  totalCount?: number;
  variantName?: string;
  onSelectPr?: (row: PurchaseRequisitionRow) => void;
  onCreateContract?: (selected: PurchaseRequisitionRow[]) => void;
  onCreatePo?: (selected: PurchaseRequisitionRow[]) => void;
  onCreateRfq?: (selected: PurchaseRequisitionRow[]) => void;
  onRowDrilldown?: (row: PurchaseRequisitionRow) => void;
};

 const fioriTheme = themeQuartz.withParams({
  backgroundColor: "#ffffff",
  foregroundColor: "#1d2d3e",

  // Header
  headerBackgroundColor: "#f5f8fc",
  headerTextColor: "#1d2d3e",
  headerFontSize: 13,
  headerFontWeight: 600,
  headerHeight: 38,

  // Row
  rowHeight: 36,
  fontSize: 13,
  fontFamily: '"72", "72full", Arial, Helvetica, sans-serif',

  // Zebra striping
  oddRowBackgroundColor: "#ecf8ff",

  // Border
  borderColor: "#e5e8eb",
  wrapperBorder: false,
  columnBorder: false,

  // Interaction
  rowHoverColor: "#e5f1fc",
  selectedRowBackgroundColor: "#d6eaff",

  // Checkbox
  checkboxCheckedBackgroundColor: "#0070f2",
  checkboxCheckedBorderColor: "#0070f2",

  cellHorizontalPaddingScale: 0.85,
});

export function FioriPurchaseRequisitionsGrid({
  rows,
  totalCount,
  variantName = "Standard",
  onSelectPr,
  onCreateContract,
  onCreatePo,
  onCreateRfq,
  onRowDrilldown,
}: Props) {
  const gridApiRef = useRef<GridApi<PurchaseRequisitionRow> | null>(null);
  const [selectedRows, setSelectedRows] = useState<PurchaseRequisitionRow[]>([]);

  const colDefs = useMemo<ColDef<PurchaseRequisitionRow>[]>(
    () => [
      {
        field: "prNumber",
        headerName: "Purchase Requisition ...",
        width: 195,
        cellRenderer: (p: ICellRendererParams<PurchaseRequisitionRow>) =>
          p.data ? (
            <button
              type="button"
              className="fiori-link"
              onClick={() => onSelectPr?.(p.data!)}
            >
              {p.data.prNumber}
            </button>
          ) : null,
      },
      {
        field: "itemNumber",
        headerName: "Item Number of ...",
        width: 145,
      },
      {
        field: "materialId",
        headerName: "Material ID",
        flex: 1.6,
        minWidth: 260,
        cellRenderer: (p: ICellRendererParams<PurchaseRequisitionRow>) =>
          p.data ? (
            <button
              type="button"
              className="fiori-link"
              onClick={() => onRowDrilldown?.(p.data!)}
            >
              {p.data.materialId}
            </button>
          ) : null,
      },
      {
        field: "materialGroup",
        headerName: "Material Group",
        flex: 1.1,
        minWidth: 190,
      },
      {
        field: "mrpController",
        headerName: "MRP Controller Name",
        flex: 1,
        minWidth: 175,
      },
      {
        field: "quantity",
        headerName: "Quantity",
        width: 150,
        type: "rightAligned",
        cellRenderer: (p: ICellRendererParams<PurchaseRequisitionRow>) =>
          p.data ? (
            <span className="tabular-nums">
              {p.data.quantity.toLocaleString("en-US")}
              <span className="fiori-unit">{p.data.uom}</span>
            </span>
          ) : null,
      },
      {
        field: "totalValue",
        headerName: "Total Value",
        width: 185,
        type: "rightAligned",
        cellRenderer: (p: ICellRendererParams<PurchaseRequisitionRow>) =>
          p.data ? (
            <span className="tabular-nums">
              {p.data.totalValue.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
              <span className="fiori-unit">{p.data.currency}</span>
            </span>
          ) : null,
      },
      {
        colId: "drilldown",
        headerName: "",
        width: 36,
        sortable: false,
        filter: false,
        resizable: false,
        pinned: "right",
        cellRenderer: (p: ICellRendererParams<PurchaseRequisitionRow>) =>
          p.data ? (
            <button
              type="button"
              className="fiori-row-chevron w-full"
              aria-label="Detail"
              onClick={() => onRowDrilldown?.(p.data!)}
            >
              ›
            </button>
          ) : null,
      },
    ],
    [onRowDrilldown, onSelectPr]
  );

  const hasSelection = selectedRows.length > 0;
  const displayCount = totalCount ?? rows.length;

  return (
    <div className="fiori-grid-shell">
      {/* Toolbar Header */}
      <div className="fiori-grid-toolbar">
        <div className="fiori-grid-title-wrap">
          <h2 className="fiori-grid-title">
            Purchase Requisitions ({displayCount})
          </h2>
          <button type="button" className="fiori-grid-variant-btn">
            <span>{variantName}</span>
            <ChevronDown className="fiori-grid-variant-icon" />
          </button>
        </div>

        <div className="fiori-grid-actions">
          <button
            type="button"
            className="fiori-grid-action-btn font-bold"
            disabled={!hasSelection}
            onClick={() => onCreateContract?.(selectedRows)}
          >
            Create Contract
          </button>
          <button
            type="button"
            className="fiori-grid-action-btn "
            disabled={!hasSelection}
            onClick={() => onCreatePo?.(selectedRows)}
          >
            Create Purchase Order
          </button>
          <button
            type="button"
            className="fiori-grid-action-btn "
            disabled={!hasSelection}
            onClick={() => onCreateRfq?.(selectedRows)}
          >
            Create RFQ
          </button>

          <span className="fiori-grid-sep" />

          <button
            type="button"
            className="fiori-grid-icon-btn"
            title="Columns"
            aria-label="Columns"
            onClick={() => gridApiRef.current?.openToolPanel("columns")}
          >
            <MenuIcon className="fiori-grid-icon" size={15} />
          </button>
          <button
            type="button"
            className="fiori-grid-icon-btn "
            title="Settings"
            aria-label="Settings"
            onClick={() => gridApiRef.current?.openToolPanel("filters")}
          >
           <Settings className="fiori-grid-icon" size={15} />
          </button>
          <button
            type="button"
            className="fiori-grid-icon-btn  "
            title="Export Excel"
            aria-label="Export Excel"
            onClick={() => gridApiRef.current?.exportDataAsExcel()}
          >
           <CopyIcon className="fiori-grid-icon" size={15} />
          </button>
          <button
            type="button"
            className="fiori-grid-icon-btn  "
            title="More"
            aria-label="More"
            onClick={() => gridApiRef.current?.sizeColumnsToFit()}
          >
            <MoreHorizontal className="fiori-grid-icon" size={15} />
          </button>
        </div>
      </div>

      {/* Body Full Grid */}
      <div className="fiori-grid-body min-h-0 flex-1 w-full">
        <AgGridReact<PurchaseRequisitionRow>
          theme={fioriTheme}
          rowData={rows}
          columnDefs={colDefs}
          defaultColDef={{
            sortable: true,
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