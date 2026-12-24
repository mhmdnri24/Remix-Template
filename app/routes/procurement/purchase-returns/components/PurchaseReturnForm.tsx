import { useEffect, useState } from "react";
import { BigNumber } from "bignumber.js";
import { useFetcher, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import { Button, Select } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
import { MessageStrip } from "~/components/horizon-ui-kit/components/Feedback";
import { compact, Field, money, PrGrid, PrScreen } from "~/components/PrUi";
import type { loadPurchaseReturnOptions } from "../purchase-return.server";

type Options = Awaited<ReturnType<typeof loadPurchaseReturnOptions>>;

export type ReturnableReceiptLine = {
  id?: string;
  purchaseReceiptLineId: string;
  purchaseReceiptId: string;
  receiptNumber: string;
  purchaseOrderId: string;
  orderNumber: string;
  vendorId: string;
  lineNumber: number;
  inventoryItemId: string;
  itemCode: string;
  itemName: string;
  description: string;
  acceptedQuantity: string;
  previouslyReturned: string;
  reservedReturn: string;
  availableReturn: string;
  quantity?: string;
  taxAmount?: string;
  uomId: string;
  uomCode: string;
  branchId: string;
  branchName: string;
  warehouseId: string;
  warehouseName: string;
  unitCost: string;
};

export type ReturnFormLine = ReturnableReceiptLine & {
  _key: string;
  quantity: string;
  taxAmount: string;
};

export type ReturnInitial = {
  id?: string;
  returnNumber?: string;
  status?: string;
  vendorId?: string;
  purchaseOrderId?: string;
  returnDate?: string | null;
  reason?: string;
  description?: string;
  lines?: ReturnFormLine[];
};

export function PurchaseReturnForm({
  options,
  initial,
  initialAvailableLines = [],
  submitLabel,
}: {
  options: Options;
  initial?: ReturnInitial;
  initialAvailableLines?: ReturnableReceiptLine[];
  submitLabel: string;
}) {
  const navigate = useNavigate();
  const fetcher = useFetcher<{ success: boolean; message?: string }>();
  const lineFetcher = useFetcher<{ receipts?: Options["purchaseReceipts"]; lines?: ReturnableReceiptLine[] }>();
  const submitting = fetcher.state !== "idle";

  const [vendorId, setVendorId] = useState(initial?.vendorId ?? "");
  const [purchaseOrderId, setPurchaseOrderId] = useState(initial?.purchaseOrderId ?? "");
  const [selectedReceiptId, setSelectedReceiptId] = useState("");
  const [returnDate, setReturnDate] = useState(
    initial?.returnDate ?? new Date().toISOString().slice(0, 10),
  );
  const [reason, setReason] = useState(initial?.reason ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [receiptOptions, setReceiptOptions] = useState(options.purchaseReceipts);
  const [availableLines, setAvailableLines] = useState<ReturnableReceiptLine[]>(initialAvailableLines);
  const [lines, setLines] = useState<ReturnFormLine[]>(() =>
    (initial?.lines ?? []).map((l, i) => ({
      ...l,
      _key: l.id || l.purchaseReceiptLineId || `row-${i}`,
      quantity: l.quantity ?? l.availableReturn,
      taxAmount: l.taxAmount ?? "0",
    })),
  );
  const [pickOpen, setPickOpen] = useState(false);
  const [pickedIds, setPickedIds] = useState<string[]>([]);

  useEffect(() => {
    if (lineFetcher.data?.receipts) setReceiptOptions(lineFetcher.data.receipts);
    if (lineFetcher.data?.lines) setAvailableLines(lineFetcher.data.lines);
  }, [lineFetcher.data]);

  const existingIds = new Set(lines.map((l) => l.purchaseReceiptLineId));
  const selectableLines = availableLines.filter((l) => !existingIds.has(l.purchaseReceiptLineId));

  const onVendorChange = (nextVendorId: string) => {
    setVendorId(nextVendorId);
    setPurchaseOrderId("");
    setSelectedReceiptId("");
    setAvailableLines([]);
    if (nextVendorId) {
      lineFetcher.load(`/procurement/purchase-returns/new?optionsOnly=1&vendorId=${nextVendorId}`);
    }
  };

  const onReceiptChange = (nextReceiptId: string) => {
    setSelectedReceiptId(nextReceiptId);
    if (!nextReceiptId) {
      setAvailableLines([]);
      return;
    }
    lineFetcher.load(`/procurement/purchase-returns/new?linesOnly=1&purchaseReceiptId=${nextReceiptId}`);
  };

  const confirmPickLines = () => {
    const toAdd = selectableLines
      .filter((l) => pickedIds.includes(l.purchaseReceiptLineId))
      .map((l, i) => ({
        ...l,
        _key: `${l.purchaseReceiptLineId}-${Date.now()}-${i}`,
        quantity: l.availableReturn,
        taxAmount: "0",
      }));
    if (toAdd.length && !purchaseOrderId) {
      setPurchaseOrderId(toAdd[0].purchaseOrderId);
    }
    setLines((prev) => [...prev, ...toAdd]);
    setPickedIds([]);
    setPickOpen(false);
  };

  const editLine = (key: string, field: "quantity" | "taxAmount", raw: unknown) =>
    setLines((prev) => prev.map((l) => (l._key === key ? { ...l, [field]: String(raw ?? "") } : l)));

  const subtotal = lines.reduce(
    (a, l) => a.plus(new BigNumber(l.quantity || "0").times(l.unitCost || "0")),
    new BigNumber(0),
  );
  const taxTotal = lines.reduce((a, l) => a.plus(l.taxAmount || "0"), new BigNumber(0));
  const grandTotal = subtotal.plus(taxTotal);
  const totalQty = lines.reduce((a, l) => a.plus(l.quantity || "0"), new BigNumber(0));

  const cols: ColDef<ReturnFormLine>[] = [
    { field: "lineNumber", headerName: "Line", width: 65, editable: false },
    { field: "receiptNumber", headerName: "Receipt #", width: 135, editable: false },
    {
      headerName: "Item Code",
      width: 120,
      editable: false,
      valueGetter: (p) => p.data?.itemCode ?? "",
    },
    { field: "description", headerName: "Description", flex: 1, minWidth: 180, editable: false },
    { field: "uomCode", headerName: "UOM", width: 75, editable: false },
    { field: "acceptedQuantity", headerName: "Accepted", width: 105, type: "rightAligned", editable: false },
    { field: "previouslyReturned", headerName: "Prev. Ret.", width: 105, type: "rightAligned", editable: false },
    { field: "reservedReturn", headerName: "Reserved", width: 100, type: "rightAligned", editable: false },
    { field: "availableReturn", headerName: "Available", width: 105, type: "rightAligned", editable: false },
    { field: "quantity", headerName: "Return Qty *", width: 115, type: "rightAligned" },
    { field: "branchName", headerName: "Branch", width: 130, editable: false },
    { field: "warehouseName", headerName: "Warehouse", width: 145, editable: false },
    { field: "unitCost", headerName: "Unit Cost", width: 120, type: "rightAligned", editable: false, valueFormatter: (p) => money(p.value) },
    { field: "taxAmount", headerName: "Tax", width: 110, type: "rightAligned" },
    {
      headerName: "Line Total",
      width: 130,
      type: "rightAligned",
      editable: false,
      valueGetter: (p) =>
        p.data
          ? new BigNumber(p.data.quantity || "0").times(p.data.unitCost || "0").plus(p.data.taxAmount || "0").toNumber()
          : 0,
      valueFormatter: (p) => money(p.value),
    },
    {
      headerName: "",
      width: 55,
      pinned: "right",
      editable: false,
      sortable: false,
      cellRenderer: (p: { data?: ReturnFormLine }) => (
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
        vendorId,
        purchaseOrderId,
        returnDate,
        reason,
        description,
        lines: JSON.stringify(
          lines.map((l) => ({
            id: l.id ?? "",
            purchaseReceiptLineId: l.purchaseReceiptLineId,
            quantity: l.quantity,
            taxAmount: l.taxAmount,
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
        title={initial?.returnNumber ?? "Purchase Return"}
        status={initial?.status ?? "DRAFT"}
        tabs={[{ id: "details", label: "Return Lines" }]}
        toolbar={
          <>
            <Button type="button" small onClick={() => navigate("/procurement/purchase-returns")}>
              Back
            </Button>
            <Button type="button" small variant="emph" disabled={submitting} onClick={save}>
              {submitting ? "Saving..." : submitLabel}
            </Button>
          </>
        }
        columns={[
          <>
            <Field label="Return Nbr.">
              <Input className={compact} readOnly value={initial?.returnNumber ?? "<NEW>"} />
            </Field>
            <Field label="Return Date *">
              <Input
                className={compact}
                type="date"
                value={returnDate}
                onChange={(e: { target: { value: string } }) => setReturnDate(e.target.value)}
              />
            </Field>
            <Field label="Vendor *">
              <Select
                className={compact}
                disabled={Boolean(initial?.id)}
                value={vendorId}
                onChange={(e: { target: { value: string } }) => onVendorChange(e.target.value)}
              >
                <option value="">Select vendor</option>
                {options.vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Purchase Order (Optional)">
              <Select
                className={compact}
                value={purchaseOrderId}
                onChange={(e: { target: { value: string } }) => setPurchaseOrderId(e.target.value)}
              >
                <option value="">Auto / None</option>
                {options.purchaseOrders
                  .filter((o) => !vendorId || o.vendorId === vendorId)
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orderNumber}
                    </option>
                  ))}
              </Select>
            </Field>
          </>,
          <>
            <Field label="Posted Receipt Source">
              <Select
                className={compact}
                value={selectedReceiptId}
                onChange={(e: { target: { value: string } }) => onReceiptChange(e.target.value)}
              >
                <option value="">Select POSTED receipt</option>
                {receiptOptions
                  .filter((r) => !vendorId || r.vendorId === vendorId)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.receiptNumber} — PO {r.orderNumber}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Reason">
              <Input className={compact} value={reason} onChange={(e: { target: { value: string } }) => setReason(e.target.value)} />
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
            <Field label="Total Lines">
              <Input className={`${compact} text-right`} readOnly value={String(lines.length)} />
            </Field>
            <Field label="Total Return Qty">
              <Input className={`${compact} text-right`} readOnly value={totalQty.toString()} />
            </Field>
            <Field label="Subtotal">
              <Input className={`${compact} text-right`} readOnly value={money(subtotal.toString())} />
            </Field>
            <Field label="Tax">
              <Input className={`${compact} text-right`} readOnly value={money(taxTotal.toString())} />
            </Field>
            <Field label="Grand Total">
              <Input className={`${compact} text-right`} readOnly value={money(grandTotal.toString())} />
            </Field>
          </>,
        ]}
        panels={{
          details: (
            <PrGrid<ReturnFormLine>
              title={`Return Lines (${lines.length})`}
              actions={
                <button
                  type="button"
                  className="fiori-grid-action-btn font-semibold"
                  disabled={!selectableLines.length}
                  onClick={() => setPickOpen(true)}
                >
                  + Add Receipt Lines
                </button>
              }
              height={280}
              rowData={lines}
              columnDefs={cols}
              getRowId={(p) => p.data._key}
              defaultColDef={{ editable: true, sortable: false }}
              readOnlyEdit
              singleClickEdit
              stopEditingWhenCellsLoseFocus
              onCellEditRequest={(e) => {
                const f = e.colDef.field;
                if (f === "quantity" || f === "taxAmount") editLine(e.data._key, f, e.newValue);
              }}
            />
          ),
        }}
      />

      <Dialog
        open={pickOpen}
        title="Select Returnable Receipt Lines"
        confirmLabel="Add Selected"
        onClose={() => setPickOpen(false)}
        onConfirm={confirmPickLines}
      >
        <div className="max-h-72 space-y-2 overflow-y-auto text-sm">
          {selectableLines.map((l) => (
            <label key={l.purchaseReceiptLineId} className="flex items-center gap-2 border-b py-1.5">
              <input
                type="checkbox"
                checked={pickedIds.includes(l.purchaseReceiptLineId)}
                onChange={(e) =>
                  setPickedIds((prev) =>
                    e.target.checked
                      ? [...prev, l.purchaseReceiptLineId]
                      : prev.filter((x) => x !== l.purchaseReceiptLineId),
                  )
                }
              />
              <span>
                {l.receiptNumber} #{l.lineNumber} {l.description} — Available: <b>{l.availableReturn}</b> {l.uomCode} ({l.warehouseName})
              </span>
            </label>
          ))}
        </div>
      </Dialog>
    </div>
  );
}