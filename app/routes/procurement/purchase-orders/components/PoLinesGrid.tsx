import type { ColDef } from "ag-grid-community";
import { money, PrGrid } from "~/components/PrUi";
import {
  blankLine,
  lineTotal,
  type OptionItem,
  type PoLine,
  type PoOptions,
} from "./po-form.types";

const selectCol = (list: OptionItem[], empty: string): ColDef<PoLine> => ({
  cellEditor: "agSelectCellEditor",
  cellEditorParams: { values: ["", ...list.map((x) => x.id)], valueListGap: 0 },
  valueFormatter: (p) => list.find((x) => x.id === p.value)?.label ?? empty,
});

export function PoLinesGrid({
  lines,
  options,
  isSourced,
  onAddLine,
  onEditLine,
  onRemoveLine,
}: {
  lines: PoLine[];
  options: PoOptions;
  isSourced: boolean;
  onAddLine: (line: PoLine) => void;
  onEditLine: (key: string, field: string, raw: unknown) => void;
  onRemoveLine: (key: string) => void;
}) {
  const cols: ColDef<PoLine>[] = [
    {
      headerName: "#",
      valueGetter: (p) => (p.node?.rowIndex ?? 0) + 1,
      width: 55,
      editable: false,
    },
    { field: "sourceRef", headerName: "Source Ref.", width: 130, editable: false },
    {
      field: "inventoryItemId",
      headerName: "Inventory Item",
      width: 195,
      ...selectCol(options.items, "Non-stock"),
    },
    { field: "description", headerName: "Description *", flex: 1, minWidth: 210 },
    { field: "branchId", headerName: "Branch *", width: 170, ...selectCol(options.branches, "Pilih") },
    {
      field: "warehouseId",
      headerName: "Warehouse *",
      width: 180,
      cellEditor: "agSelectCellEditor",
      cellEditorParams: (p: { data: PoLine }) => ({
        values: [
          "",
          ...options.warehouses.filter((w) => w.branchId === p.data.branchId).map((w) => w.id),
        ],
      }),
      valueFormatter: (p) =>
        options.warehouses.find((w) => w.id === p.value)?.label ??
        (p.data?.branchId ? "Pilih" : "Pilih Branch dulu"),
    },
    { field: "uomId", headerName: "UOM *", width: 110, ...selectCol(options.uoms, "Pilih") },
    { field: "quantity", headerName: "Qty *", type: "rightAligned", width: 110 },
    {
      field: "unitPrice",
      headerName: "Unit Price *",
      type: "rightAligned",
      width: 140,
      editable: !isSourced,
      valueFormatter: (p) => money(p.value),
    },
    {
      field: "discountAmount",
      headerName: "Discount",
      type: "rightAligned",
      width: 125,
      valueFormatter: (p) => money(p.value),
    },
    { field: "taxCodeId", headerName: "Tax Code", width: 125, ...selectCol(options.taxCodes, "—") },
    {
      field: "taxAmount",
      headerName: "Tax Amount",
      type: "rightAligned",
      width: 130,
      valueFormatter: (p) => money(p.value),
    },
    {
      headerName: "Line Total",
      type: "rightAligned",
      width: 150,
      editable: false,
      valueGetter: (p) => (p.data ? lineTotal(p.data).toNumber() : 0),
      valueFormatter: (p) => money(p.value),
    },
    { field: "accountId", headerName: "Account", width: 175, ...selectCol(options.accounts, "—") },
    {
      field: "requiredDate",
      headerName: "Required Date",
      width: 140,
      cellEditor: "agDateStringCellEditor",
    },
    { field: "shipToAddress", headerName: "Ship To", width: 160 },
    {
      headerName: "",
      width: 55,
      pinned: "right",
      editable: false,
      sortable: false,
      cellRenderer: (p: { data?: PoLine }) => (
        <button
          type="button"
          className="fiori-grid-icon-btn text-[#aa0808]"
          aria-label="Hapus baris"
          disabled={lines.length === 1}
          onClick={() => p.data?._key && onRemoveLine(p.data._key)}
        >
          ✕
        </button>
      ),
    },
  ];

  return (
    <PrGrid<PoLine>
      title={`Purchase Order Lines (${lines.length})`}
      actions={
        <button
          type="button"
          className="fiori-grid-action-btn font-semibold"
          onClick={() =>
            onAddLine(
              blankLine(
                `new-${Date.now()}`,
                options.branches[0]?.id ?? "",
                options.uoms[0]?.id ?? "",
              ),
            )
          }
        >
          + Add Row
        </button>
      }
      height={250}
      rowData={lines}
      columnDefs={cols}
      getRowId={(p) => p.data._key}
      defaultColDef={{ editable: true, sortable: false }}
      readOnlyEdit
      singleClickEdit
      stopEditingWhenCellsLoseFocus
      onCellEditRequest={(e) => onEditLine(e.data._key, e.colDef.field!, e.newValue)}
    />
  );
}
