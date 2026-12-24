import { useState } from "react";
import { BigNumber } from "bignumber.js";
import { useFetcher, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import { Button, Select } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { MessageStrip } from "~/components/horizon-ui-kit/components/Feedback";
import type {
  PurchaseRequestOption,
  PurchaseRequestOptions,
  PurchaseRequestLineForm,
} from "../types/purchase-request.types";
import { compact, Field, money, PrGrid, PrScreen } from "~/components/PrUi";

type Line = PurchaseRequestLineForm & { _key: string };
type Props = {
  options: PurchaseRequestOptions;
  initial?: {
    requestNumber?: string;
    status?: string;
    estimatedTotalCost?: string;
    requestDate: string | null;
    requiredDate: string | null;
    branchId: string | null;
    costCenterId: string | null;
    departmentId: string | null;
    requestClassId: string | null;
    currencyId: string | null;
    description: string;
    lines: Array<{
      id: string;
      branchId: string | null;
      warehouseId: string | null;
      inventoryItemId: string | null;
      description: string;
      quantity: string;
      uomId: string;
      requiredDate: string | null;
      estimatedUnitCost: string;
    }>;
  };
  submitLabel: string;
};

const blank = (key: string): Line => ({
  _key: key,
  id: "",
  branchId: "",
  warehouseId: "",
  inventoryItemId: "",
  description: "",
  quantity: "1",
  uomId: "",
  requiredDate: "",
  estimatedUnitCost: "0",
});
const amount = (l: Line) =>
  new BigNumber(l.quantity || "0").multipliedBy(l.estimatedUnitCost || "0");
const select = (
  list: PurchaseRequestOption[],
  empty: string,
): ColDef<Line> => ({
  cellEditor: "agSelectCellEditor",
  cellEditorParams: { values: ["", ...list.map((x) => x.id)], valueListGap: 0 },
  valueFormatter: (p) => list.find((x) => x.id === p.value)?.label ?? empty,
});

export function PurchaseRequestForm({ options, initial, submitLabel }: Props) {
  const navigate = useNavigate();
  const fetcher = useFetcher<{ success: boolean; message: string }>();
  const submitting = fetcher.state !== "idle";
  const [head, setHead] = useState({
    requestDate: initial?.requestDate ?? new Date().toISOString().slice(0, 10),
    requiredDate: initial?.requiredDate ?? "",
    branchId: initial?.branchId ?? "",
    costCenterId: initial?.costCenterId ?? "",
    departmentId: initial?.departmentId ?? "",
    requestClassId: initial?.requestClassId ?? "",
    currencyId: initial?.currencyId ?? "",
    description: initial?.description ?? "",
  });
  const [lines, setLines] = useState<Line[]>(
    () =>
      initial?.lines.map((l, i) => ({
        ...l,
        _key: `old-${i}`,
        branchId: l.branchId ?? "",
        warehouseId: l.warehouseId ?? "",
        inventoryItemId: l.inventoryItemId ?? "",
        requiredDate: l.requiredDate ?? "",
      })) ?? [{ ...blank("new-0"), branchId: initial?.branchId ?? "" }],
  );
  const bind = (name: keyof typeof head) => ({
    name,
    value: head[name],
    onChange: (e: { target: { value: string } }) =>
      setHead((h) => ({ ...h, [name]: e.target.value })),
  });
  const selectedCurrency = options.currencies.find(
    (x) => x.id === head.currencyId,
  );
  const total = lines.reduce(
    (sum, line) => sum.plus(amount(line)),
    new BigNumber(0),
  );
  const formattedTotal = new Intl.NumberFormat("id-ID", {
    style: selectedCurrency ? "currency" : "decimal",
    currency: selectedCurrency?.code ?? "IDR",
    minimumFractionDigits: selectedCurrency?.decimalPlaces ?? 2,
    maximumFractionDigits: selectedCurrency?.decimalPlaces ?? 2,
  }).format(total.toNumber());
  const save = () =>
    fetcher.submit(
      { ...head, lines: JSON.stringify(lines) },
      { method: "post" },
    );

  const edit = (key: string, field: string, raw: unknown) =>
    setLines((prev) =>
      prev.map((l) => {
        if (l._key !== key) return l;
        let value = String(raw ?? "");
        if (field === "quantity" || field === "estimatedUnitCost")
          value = value.replace(",", ".") || "0";
        const item =
          field === "inventoryItemId"
            ? options.items.find((x) => x.id === value)
            : undefined;
        const movedBranch =
          field === "branchId" &&
          !options.warehouses.some(
            (w) => w.id === l.warehouseId && w.branchId === value,
          );
        return {
          ...l,
          [field]: value,
          ...(movedBranch && { warehouseId: "" }),
          ...(item && { description: item.description, uomId: item.uomId }),
        };
      }),
    );

  const cols: ColDef<Line>[] = [
    {
      headerName: "#",
      valueGetter: (p) => (p.node?.rowIndex ?? 0) + 1,
      width: 60,
      minWidth: 60,
      editable: false,
    },
    {
      field: "inventoryItemId",
      headerName: "Inventory ID",
      width: 200,
      ...select(options.items, "Manual"),
    },
    {
      field: "description",
      headerName: "Description *",
      flex: 1,
      minWidth: 220,
    },
    {
      field: "branchId",
      headerName: "Branch *",
      width: 180,
      ...select(options.branches, "Pilih"),
    },
    {
      field: "warehouseId",
      headerName: "Warehouse *",
      width: 190,
      cellEditor: "agSelectCellEditor",
      cellEditorParams: (p: { data: Line }) => ({
        values: [
          "",
          ...options.warehouses
            .filter((w) => w.branchId === p.data.branchId)
            .map((w) => w.id),
        ],
      }),
      valueFormatter: (p) =>
        options.warehouses.find((w) => w.id === p.value)?.label ??
        (p.data?.branchId ? "Pilih" : "Pilih Branch dulu"),
    },
    {
      field: "uomId",
      headerName: "UOM *",
      width: 110,
      ...select(options.uoms, "Pilih"),
    },
    {
      field: "quantity",
      headerName: "Order Qty. *",
      type: "rightAligned",
      width: 120,
    },
    {
      field: "estimatedUnitCost",
      headerName: "Est. Unit Cost",
      type: "rightAligned",
      width: 150,
      valueFormatter: (p) => money(p.value),
    },
    {
      headerName: "Est. Ext. Cost",
      type: "rightAligned",
      width: 160,
      editable: false,
      valueGetter: (p) => (p.data ? amount(p.data) : 0),
      valueFormatter: (p) => money(p.value),
    },
    {
      field: "requiredDate",
      headerName: "Required Date",
      width: 150,
      cellEditor: "agDateStringCellEditor",
    },
    {
      headerName: "",
      width: 60,
      minWidth: 60,
      pinned: "right",
      editable: false,
      sortable: false,
      cellRenderer: (p: { data?: Line }) => (
        <button
          type="button"
          className="fiori-grid-icon-btn text-[#aa0808]"
          aria-label="Hapus baris"
          disabled={lines.length === 1}
          onClick={() =>
            setLines((prev) => prev.filter((l) => l._key !== p.data?._key))
          }
        >
          ✕
        </button>
      ),
    },
  ];

  return (
    <div className="hz-root space-y-3">
      {fetcher.data?.success === false && (
        <MessageStrip tone="err">{fetcher.data.message}</MessageStrip>
      )}
      <PrScreen
        title={initial?.requestNumber ?? "Purchase Request"}
        status={initial?.status ?? "DRAFT"}
        toolbar={
          <>
            <Button
              type="button"
              small
              onClick={() => navigate("/procurement/purchase-requests")}
            >
              Back
            </Button>
            <Button
              type="button"
              small
              variant="emph"
              disabled={submitting}
              onClick={save}
            >
              {submitting ? "Saving..." : submitLabel}
            </Button>
            <Button type="button" small onClick={() => navigate(-1)}>
              Cancel
            </Button>
          </>
        }
        columns={[
          <>
            <Field label="Ref. Nbr.">
              <Input
                className={compact}
                readOnly
                value={initial?.requestNumber ?? "<NEW>"}
              />
            </Field>
            <Field label="Request Date *">
              <Input className={compact} type="date" {...bind("requestDate")} />
            </Field>
            <Field label="Required Date *">
              <Input
                className={compact}
                type="date"
                min={head.requestDate}
                {...bind("requiredDate")}
              />
            </Field>
          </>,
          <>
            <Field label="Department">
              <Select className={compact} {...bind("departmentId")}>
                <option value="">Select department</option>
                {options.departments.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Cost Center">
              <Select className={compact} {...bind("costCenterId")}>
                <option value="">Select cost center</option>
                {options.costCenters.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Currency">
              <Select className={compact} {...bind("currencyId")}>
                <option value="">Select currency</option>
                {options.currencies.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Request Class *">
              <Select className={compact} {...bind("requestClassId")}>
                <option value="">Select request class</option>
                {options.requestClasses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Description">
              <Input className={compact} {...bind("description")} />
            </Field>
          </>,
          <>
            <Field label="Est. Ext. Cost">
              <Input
                className={`${compact} text-right font-bold`}
                readOnly
                value={formattedTotal}
              />
            </Field>
            <Field label="Total Qty.">
              <Input
                className={`${compact} text-right`}
                readOnly
                value={lines.reduce((s, l) => s + (Number(l.quantity) || 0), 0)}
              />
            </Field>
          </>,
        ]}
        panels={{
          details: (
            <PrGrid<Line>
              title={`Requested Items (${lines.length})`}
              actions={
                <button
                  type="button"
                  className="fiori-grid-action-btn font-semibold"
                  onClick={() =>
                    setLines((p) => [
                      ...p,
                      {
                        ...blank(`new-${Date.now()}`),
                        branchId: head.branchId,
                      },
                    ])
                  }
                >
                  + Add Row
                </button>
              }
              rowData={lines}
              columnDefs={cols}
              getRowId={(p) => p.data._key}
              defaultColDef={{ editable: true, sortable: false }}
              height={250}
              readOnlyEdit
              singleClickEdit
              stopEditingWhenCellsLoseFocus
              onCellEditRequest={(e) =>
                edit(e.data._key, e.colDef.field!, e.newValue)
              }
            />
          ),
        }}
      />
    </div>
  );
}
