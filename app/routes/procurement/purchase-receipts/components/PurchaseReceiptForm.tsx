import { useEffect, useState } from "react";
import { BigNumber } from "bignumber.js";
import { useFetcher, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import { Button, Select } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
import { MessageStrip } from "~/components/horizon-ui-kit/components/Feedback";
import { compact, Field, money, PrGrid, PrScreen } from "~/components/PrUi";
import type { loadPurchaseReceiptOptions } from "../purchase-receipt.server";

type Options = Awaited<ReturnType<typeof loadPurchaseReceiptOptions>>;
  

export type OpenPoLine = {
  id?: string;
  purchaseOrderLineId: string;
  lineNumber: number;
  inventoryItemId: string;
  itemCode: string;
  itemName: string;
  description: string;
  orderedQuantity: string;
  previouslyReceived: string;
  returnedQuantity?: string;
  openQuantity: string;
  receivedQuantity?: string;
  acceptedQuantity?: string;
  rejectedQuantity?: string;
  locationId?: string;
  uomId: string;
  uomCode: string;
  unitCost: string;
  branchId: string;
  branchName: string;
  warehouseId: string;
  warehouseName: string;
  requiredDate: string | null;
  locations: Array<{ id: string; label: string }>;
};

export type ReceiptFormLine = OpenPoLine & {
  _key: string;
  receivedQuantity: string;
  acceptedQuantity: string;
  rejectedQuantity: string;
  locationId: string;
};

const toReceiptLines = (
  openLines: OpenPoLine[],
  initialLines?: OpenPoLine[],
): ReceiptFormLine[] => {
  const source = initialLines?.length ? initialLines : openLines;
  return source.map((l, i) => {
    const rec = l.receivedQuantity ?? l.openQuantity;
    const rej = l.rejectedQuantity ?? "0";
    const acc = l.acceptedQuantity ?? l.openQuantity;
    return {
      ...l,
      _key: l.id || l.purchaseOrderLineId || `row-${i}`,
      receivedQuantity: rec,
      acceptedQuantity: acc,
      rejectedQuantity: rej,
      locationId: l.locationId ?? l.locations[0]?.id ?? "",
    };
  });
};

export type ReceiptInitial = {
  id?: string;
  receiptNumber?: string;
  status?: string;
  purchaseOrderId: string;
  orderNumber?: string;
  vendorName?: string;
  receiptDate?: string | null;
  vendorDeliveryRef?: string;
  description?: string;
  lines?: ReceiptFormLine[];
};

 

export function PurchaseReceiptForm({
  options,
  initial,
  initialOpenLines = [],
  submitLabel,
}: {
  options: Options;
  initial?: ReceiptInitial;
  initialOpenLines?: OpenPoLine[];
  submitLabel: string;
}) {
  const navigate = useNavigate();
  const fetcher = useFetcher<{ success: boolean; message?: string }>();
  const lineFetcher = useFetcher<{ openLines?: OpenPoLine[] }>();
  const submitting = fetcher.state !== "idle";

  const [purchaseOrderId, setPurchaseOrderId] = useState(initial?.purchaseOrderId ?? "");
  const [receiptDate, setReceiptDate] = useState(
    initial?.receiptDate ?? new Date().toISOString().slice(0, 10),
  );
  const [vendorDeliveryRef, setVendorDeliveryRef] = useState(initial?.vendorDeliveryRef ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [availableOpenLines, setAvailableOpenLines] = useState<OpenPoLine[]>(initialOpenLines);
  const [lines, setLines] = useState<ReceiptFormLine[]>(() =>
    toReceiptLines(initialOpenLines, initial?.lines),
  );
  const [addLineOpen, setAddLineOpen] = useState(false);
  const [pickedIds, setPickedIds] = useState<string[]>([]);

  useEffect(() => {
    if (lineFetcher.data?.openLines) {
      const next = lineFetcher.data.openLines;
      setAvailableOpenLines(next);
      setLines(toReceiptLines(next));
    }
  }, [lineFetcher.data]);

  const selectedPo = options.purchaseOrders.find((o) => o.id === purchaseOrderId);
  const existingIds = new Set(lines.map((l) => l.purchaseOrderLineId));
  const selectableLines = availableOpenLines.filter((l) => !existingIds.has(l.purchaseOrderLineId));

  const onSelectPo = (nextPoId: string) => {
    setPurchaseOrderId(nextPoId);
    if (!nextPoId) {
      setAvailableOpenLines([]);
      setLines([]);
      return;
    }
    lineFetcher.load(`/procurement/purchase-receipts/new?poLinesOnly=1&purchaseOrderId=${nextPoId}`);
  };

  const addAllOpenPo = () => {
    setLines(toReceiptLines(availableOpenLines));
  };

  const confirmAddSelectedLines = () => {
    const toAdd = selectableLines.filter((l) => pickedIds.includes(l.purchaseOrderLineId));
    setLines((prev) => [...prev, ...toReceiptLines(toAdd)]);
    setPickedIds([]);
    setAddLineOpen(false);
  };

  const editLine = (key: string, field: string, raw: unknown) =>
    setLines((prev) =>
      prev.map((l) => {
        if (l._key !== key) return l;
        const val = String(raw ?? "");
        if (field === "receivedQuantity") {
          const rec = new BigNumber(val.replace(",", ".") || "0");
          const rej = new BigNumber(l.rejectedQuantity || "0");
          const acc = BigNumber.max(0, rec.minus(rej));
          return {
            ...l,
            receivedQuantity: val,
            acceptedQuantity: acc.toString(),
          };
        }
        if (field === "rejectedQuantity") {
          const rej = new BigNumber(val.replace(",", ".") || "0");
          const rec = new BigNumber(l.receivedQuantity || "0");
          const acc = BigNumber.max(0, rec.minus(rej));
          return {
            ...l,
            rejectedQuantity: val,
            acceptedQuantity: acc.toString(),
          };
        }
        return { ...l, [field]: val };
      }),
    );

  const totalOrdered = lines.reduce((a, l) => a.plus(l.orderedQuantity || "0"), new BigNumber(0));
  const prevReceived = lines.reduce((a, l) => a.plus(l.previouslyReceived || "0"), new BigNumber(0));
  const currReceived = lines.reduce((a, l) => a.plus(l.receivedQuantity || "0"), new BigNumber(0));
  const totalAccepted = lines.reduce((a, l) => a.plus(l.acceptedQuantity || "0"), new BigNumber(0));
  const totalRejected = lines.reduce((a, l) => a.plus(l.rejectedQuantity || "0"), new BigNumber(0));

  const cols: ColDef<ReceiptFormLine>[] = [
    { field: "lineNumber", headerName: "Line", width: 65, editable: false },
    {
      headerName: "Inventory Item",
      width: 195,
      editable: false,
      valueGetter: (p) =>
        p.data?.itemCode ? `${p.data.itemCode} - ${p.data.itemName}` : "Non-stock",
    },
    { field: "description", headerName: "Description", flex: 1, minWidth: 190, editable: false },
    { field: "orderedQuantity", headerName: "Ordered Qty", width: 115, type: "rightAligned", editable: false },
    { field: "previouslyReceived", headerName: "Prev. Received", width: 125, type: "rightAligned", editable: false },
    { field: "openQuantity", headerName: "Open Qty", width: 110, type: "rightAligned", editable: false },
    { field: "receivedQuantity", headerName: "Received Qty *", width: 125, type: "rightAligned" },
    { field: "acceptedQuantity", headerName: "Accepted Qty *", width: 125, type: "rightAligned" },
    { field: "rejectedQuantity", headerName: "Rejected Qty *", width: 125, type: "rightAligned" },
    { field: "uomCode", headerName: "UOM", width: 85, editable: false },
    { field: "warehouseName", headerName: "Warehouse", width: 150, editable: false },
    {
      field: "locationId",
      headerName: "Location",
      width: 165,
      cellEditor: "agSelectCellEditor",
      cellEditorParams: (p: { data: ReceiptFormLine }) => ({
        values: ["", ...p.data.locations.map((x) => x.id)],
      }),
      valueFormatter: (p) =>
        p.data?.locations.find((x) => x.id === p.value)?.label ?? "Default",
    },
    {
      field: "unitCost",
      headerName: "Unit Cost",
      width: 125,
      type: "rightAligned",
      editable: false,
      valueFormatter: (p) => money(p.value),
    },
    {
      headerName: "Total",
      width: 135,
      type: "rightAligned",
      editable: false,
      valueGetter: (p) =>
        p.data
          ? new BigNumber(p.data.receivedQuantity || "0").times(p.data.unitCost || "0").toNumber()
          : 0,
      valueFormatter: (p) => money(p.value),
    },
    {
      headerName: "",
      width: 55,
      pinned: "right",
      editable: false,
      sortable: false,
      cellRenderer: (p: { data?: ReceiptFormLine }) => (
        <button
          type="button"
          className="fiori-grid-icon-btn text-[#aa0808]"
          disabled={lines.length === 1}
          onClick={() => setLines((prev) => prev.filter((x) => x._key !== p.data?._key))}
        >
          ✕
        </button>
      ),
    },
  ];

  const save = () =>
    fetcher.submit(
      {
        purchaseOrderId,
        receiptDate,
        vendorDeliveryRef,
        description,
        lines: JSON.stringify(
          lines.map((l) => ({
            id: l.id ?? "",
            purchaseOrderLineId: l.purchaseOrderLineId,
            receivedQuantity: l.receivedQuantity,
            acceptedQuantity: l.acceptedQuantity,
            rejectedQuantity: l.rejectedQuantity,
            locationId: l.locationId,
          })),
        ),
      },
      { method: "post" },
    );

  return (
    <div className="hz-root space-y-3">
      {fetcher.data?.success === false && fetcher.data.message && (
        <MessageStrip tone="err">{fetcher.data.message}</MessageStrip>
      )}
      <PrScreen
        title={initial?.receiptNumber ?? "Purchase Receipt"}
        status={initial?.status ?? "DRAFT"}
        tabs={[{ id: "details", label: "Receipt Lines" }]}
        toolbar={
          <>
            <Button type="button" small onClick={() => navigate("/procurement/purchase-receipts")}>
              Back
            </Button>
            <Button type="button" small variant="emph" disabled={submitting} onClick={save}>
              {submitting ? "Saving..." : submitLabel}
            </Button>
          </>
        }
        columns={[
          <>
            <Field label="Receipt Nbr.">
              <Input className={compact} readOnly value={initial?.receiptNumber ?? "<NEW>"} />
            </Field>
            <Field label="Receipt Date *">
              <Input
                className={compact}
                type="date"
                value={receiptDate}
                onChange={(e: { target: { value: string } }) => setReceiptDate(e.target.value)}
              />
            </Field>
            <Field label="Purchase Order *">
              <Select
                className={compact}
                disabled={Boolean(initial?.id)}
                value={purchaseOrderId}
                onChange={(e: { target: { value: string } }) => onSelectPo(e.target.value)}
              >
                <option value="">Select eligible PO</option>
                {options.purchaseOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} — {o.vendorName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Vendor">
              <Input
                className={compact}
                readOnly
                value={selectedPo?.vendorName ?? initial?.vendorName ?? "—"}
              />
            </Field>
          </>,
          <>
            <Field label="Vendor Delivery Ref.">
              <Input
                className={compact}
                value={vendorDeliveryRef}
                onChange={(e: { target: { value: string } }) => setVendorDeliveryRef(e.target.value)}
              />
            </Field>
            <Field label="Description">
              <Input
                className={compact}
                value={description}
                onChange={(e: { target: { value: string } }) => setDescription(e.target.value)}
              />
            </Field>
          </>,
          <>
            <Field label="Total Ordered">
              <Input className={`${compact} text-right`} readOnly value={totalOrdered.toString()} />
            </Field>
            <Field label="Prev. Received">
              <Input className={`${compact} text-right`} readOnly value={prevReceived.toString()} />
            </Field>
            <Field label="Current Received">
              <Input className={`${compact} text-right`} readOnly value={currReceived.toString()} />
            </Field>
            <Field label="Accepted Qty">
              <Input className={`${compact} text-right`} readOnly value={totalAccepted.toString()} />
            </Field>
            <Field label="Rejected Qty">
              <Input className={`${compact} text-right`} readOnly value={totalRejected.toString()} />
            </Field>
          </>,
        ]}
        panels={{
          details: (
            <PrGrid<ReceiptFormLine>
              title={`Receipt Lines (${lines.length})`}
              actions={
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="fiori-grid-action-btn"
                    disabled={!availableOpenLines.length}
                    onClick={addAllOpenPo}
                  >
                    Add PO (All Open)
                  </button>
                  <button
                    type="button"
                    className="fiori-grid-action-btn font-semibold"
                    disabled={!selectableLines.length}
                    onClick={() => setAddLineOpen(true)}
                  >
                    + Add PO Line
                  </button>
                </div>
              }
              height={280}
              rowData={lines}
              columnDefs={cols}
              getRowId={(p) => p.data._key}
              defaultColDef={{ editable: true, sortable: false }}
              readOnlyEdit
              singleClickEdit
              stopEditingWhenCellsLoseFocus
              onCellEditRequest={(e) => editLine(e.data._key, e.colDef.field!, e.newValue)}
            />
          ),
        }}
      />

      <Dialog
        open={addLineOpen}
        title="Add PO Lines"
        confirmLabel="Add Selected"
        onClose={() => setAddLineOpen(false)}
        onConfirm={confirmAddSelectedLines}
      >
        <div className="max-h-72 space-y-2 overflow-y-auto text-sm">
          {selectableLines.map((l) => (
            <label key={l.purchaseOrderLineId} className="flex items-center gap-2 border-b py-1.5">
              <input
                type="checkbox"
                checked={pickedIds.includes(l.purchaseOrderLineId)}
                onChange={(e) =>
                  setPickedIds((prev) =>
                    e.target.checked
                      ? [...prev, l.purchaseOrderLineId]
                      : prev.filter((x) => x !== l.purchaseOrderLineId),
                  )
                }
              />
              <span>
                #{l.lineNumber} {l.description} — Open: <b>{l.openQuantity}</b> {l.uomCode} ({l.warehouseName})
              </span>
            </label>
          ))}
        </div>
      </Dialog>
    </div>
  );
}
