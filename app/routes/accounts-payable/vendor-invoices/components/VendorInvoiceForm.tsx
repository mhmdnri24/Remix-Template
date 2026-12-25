import { useEffect, useMemo, useState } from "react";
import { BigNumber } from "bignumber.js";
import { useFetcher, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import { Button, Select } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
import { MessageStrip } from "~/components/horizon-ui-kit/components/Feedback";
import { compact, Field, money, PrGrid, PrScreen } from "~/components/PrUi";
import type { loadVendorInvoiceOptions } from "../vendor-invoice.server";

type Options = Awaited<ReturnType<typeof loadVendorInvoiceOptions>>;

export type EligibleDirectOrderLine = {
  purchaseOrderId: string;
  orderNumber: string;
  purchaseOrderLineId: string;
  lineNumber: number;
  inventoryItemId: string;
  uomId: string;
  branchId: string;
  costCenterId: string | null;
  accountId: string;
  taxCodeId: string;
  description: string;
  orderedQuantity: string;
  billedQuantity: string;
  availableQuantity: string;
  unitCost: string;
};

export type EligibleReceiptLine = {
  purchaseReceiptId: string;
  receiptNumber: string;
  purchaseOrderId: string;
  orderNumber: string;
  purchaseReceiptLineId: string;
  lineNumber: number;
  inventoryItemId: string;
  uomId: string;
  branchId: string;
  costCenterId: string | null;
  description: string;
  acceptedQuantity: string;
  billedQuantity: string;
  availableQuantity: string;
  unitCost: string;
};

export type InvoiceFormLine = {
  _key: string;
  id?: string;
  description: string;
  inventoryItemId: string;
  uomId: string;
  quantity: string;
  unitCost: string;
  taxRate: string;
  taxCodeId: string;
  taxAccountId: string;
  accountId: string;
  branchId: string;
  costCenterId: string;
  receiptAllocations: Array<{
    purchaseReceiptLineId: string;
    billedQuantity: string;
    unitCost: string;
  }>;
  orderAllocations: Array<{
    purchaseOrderLineId: string;
    billedQuantity: string;
    unitCost: string;
  }>;
};

export type InvoiceInitial = {
  id?: string;
  billNumber?: string;
  status?: string;
  vendorId?: string;
  currencyId?: string;
  paymentTermId?: string;
  exchangeRate?: string;
  vendorInvoiceNumber?: string;
  billDate?: string | null;
  dueDate?: string | null;
  discountTotal?: string;
  description?: string;
  lines?: InvoiceFormLine[];
};

type AllocationFetcherData = {
  eligibleReceipts?: EligibleReceiptLine[];
  eligibleDirectOrders?: EligibleDirectOrderLine[];
};

export function VendorInvoiceForm({
  options,
  initial,
  eligibleReceipts = [],
  eligibleDirectOrders = [],
  receiptsEndpoint,
  submitLabel,
}: {
  options: Options;
  initial?: InvoiceInitial;
  eligibleReceipts?: EligibleReceiptLine[];
  eligibleDirectOrders?: EligibleDirectOrderLine[];
  receiptsEndpoint?: string;
  submitLabel: string;
}) {
  const navigate = useNavigate();
  const fetcher = useFetcher<{ success: boolean; message?: string }>();
  const allocationsFetcher = useFetcher<AllocationFetcherData>();
  const submitting = fetcher.state !== "idle";

  const [vendorId, setVendorId] = useState(initial?.vendorId ?? "");
  const [currencyId, setCurrencyId] = useState(
    initial?.currencyId ?? options.currencies[0]?.id ?? "",
  );
  const [paymentTermId, setPaymentTermId] = useState(initial?.paymentTermId ?? "");
  const [exchangeRate, setExchangeRate] = useState(initial?.exchangeRate ?? "1");
  const [vendorInvoiceNumber, setVendorInvoiceNumber] = useState(
    initial?.vendorInvoiceNumber ?? "",
  );
  const [billDate, setBillDate] = useState(
    initial?.billDate ?? new Date().toISOString().slice(0, 10),
  );
  const [dueDate, setDueDate] = useState(
    initial?.dueDate ?? new Date().toISOString().slice(0, 10),
  );
  const [discountTotal, setDiscountTotal] = useState(initial?.discountTotal ?? "0");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [lines, setLines] = useState<InvoiceFormLine[]>(
    (initial?.lines ?? []).map((l) => ({
      ...l,
      receiptAllocations: l.receiptAllocations ?? [],
      orderAllocations: l.orderAllocations ?? [],
    })),
  );

  // State picker Receipt (Stock)
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedReceiptId, setSelectedReceiptId] = useState("");
  const [pickedIds, setPickedIds] = useState<string[]>([]);

  // State picker Direct PO (Non-Stock / Service)
  const [orderPickerOpen, setOrderPickerOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [pickedOrderIds, setPickedOrderIds] = useState<string[]>([]);

  useEffect(() => {
    if (!receiptsEndpoint || !vendorId || !currencyId) return;
    const params = new URLSearchParams({
      intent: "eligible-allocations",
      vendorId,
      currencyId,
      ...(initial?.id ? { excludeApBillId: initial.id } : {}),
    });
    allocationsFetcher.load(`${receiptsEndpoint}?${params.toString()}`);
  }, [receiptsEndpoint, vendorId, currencyId, initial?.id]);

  const receiptCatalog = allocationsFetcher.data?.eligibleReceipts ?? eligibleReceipts;
  const directOrderCatalog =
    allocationsFetcher.data?.eligibleDirectOrders ?? eligibleDirectOrders;

  const availableReceipts = useMemo(() => {
    const alreadyAllocatedIds = new Set(
      lines.flatMap((l) => l.receiptAllocations.map((a) => a.purchaseReceiptLineId)),
    );
    return receiptCatalog.filter((r) => !alreadyAllocatedIds.has(r.purchaseReceiptLineId));
  }, [receiptCatalog, lines]);

  const availableDirectOrders = useMemo(() => {
    const alreadyAllocatedIds = new Set(
      lines.flatMap((l) => l.orderAllocations.map((a) => a.purchaseOrderLineId)),
    );
    return directOrderCatalog.filter((r) => !alreadyAllocatedIds.has(r.purchaseOrderLineId));
  }, [directOrderCatalog, lines]);

  const receiptGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        purchaseReceiptId: string;
        receiptNumber: string;
        orderNumber: string;
        lines: EligibleReceiptLine[];
      }
    >();
    for (const r of availableReceipts) {
      const existing = map.get(r.purchaseReceiptId);
      if (existing) existing.lines.push(r);
      else {
        map.set(r.purchaseReceiptId, {
          purchaseReceiptId: r.purchaseReceiptId,
          receiptNumber: r.receiptNumber,
          orderNumber: r.orderNumber,
          lines: [r],
        });
      }
    }
    return Array.from(map.values());
  }, [availableReceipts]);

  const orderGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        purchaseOrderId: string;
        orderNumber: string;
        lines: EligibleDirectOrderLine[];
      }
    >();
    for (const r of availableDirectOrders) {
      const existing = map.get(r.purchaseOrderId);
      if (existing) existing.lines.push(r);
      else {
        map.set(r.purchaseOrderId, {
          purchaseOrderId: r.purchaseOrderId,
          orderNumber: r.orderNumber,
          lines: [r],
        });
      }
    }
    return Array.from(map.values());
  }, [availableDirectOrders]);

  const activeGroup = useMemo(
    () =>
      receiptGroups.find((g) => g.purchaseReceiptId === selectedReceiptId) ??
      receiptGroups[0] ??
      null,
    [receiptGroups, selectedReceiptId],
  );

  const activeOrderGroup = useMemo(
    () =>
      orderGroups.find((g) => g.purchaseOrderId === selectedOrderId) ??
      orderGroups[0] ??
      null,
    [orderGroups, selectedOrderId],
  );

  const resetPickers = () => {
    setSelectedReceiptId("");
    setPickedIds([]);
    setSelectedOrderId("");
    setPickedOrderIds([]);
  };

  const addSelectedReceipts = () => {
    const selected = availableReceipts.filter((r) =>
      pickedIds.includes(r.purchaseReceiptLineId),
    );
    if (!selected.length) {
      setPickerOpen(false);
      return;
    }

    const defaultAccountId = options.accounts[0]?.id ?? "";
    const nextLines: InvoiceFormLine[] = selected.map((r, idx) => ({
      _key: `pr-${r.purchaseReceiptLineId}-${Date.now()}-${idx}`,
      description: `${r.receiptNumber} — ${r.description}`,
      inventoryItemId: r.inventoryItemId,
      uomId: r.uomId,
      quantity: r.availableQuantity,
      unitCost: r.unitCost,
      taxRate: "0",
      taxCodeId: "",
      taxAccountId: "",
      accountId: defaultAccountId,
      branchId: r.branchId,
      costCenterId: r.costCenterId ?? "",
      receiptAllocations: [
        {
          purchaseReceiptLineId: r.purchaseReceiptLineId,
          billedQuantity: r.availableQuantity,
          unitCost: r.unitCost,
        },
      ],
      orderAllocations: [],
    }));

    setLines((prev) => [...prev, ...nextLines]);
    setPickedIds([]);
    setPickerOpen(false);
  };

  const addSelectedDirectOrders = () => {
    const selected = availableDirectOrders.filter((r) =>
      pickedOrderIds.includes(r.purchaseOrderLineId),
    );
    if (!selected.length) {
      setOrderPickerOpen(false);
      return;
    }

    const defaultAccountId = options.accounts[0]?.id ?? "";
    const nextLines: InvoiceFormLine[] = selected.map((r, idx) => ({
      _key: `po-${r.purchaseOrderLineId}-${Date.now()}-${idx}`,
      description: `PO ${r.orderNumber} — ${r.description}`,
      inventoryItemId: r.inventoryItemId,
      uomId: r.uomId,
      quantity: r.availableQuantity,
      unitCost: r.unitCost,
      taxRate: "0",
      taxCodeId: r.taxCodeId || "",
      taxAccountId: "",
      accountId: r.accountId || defaultAccountId,
      branchId: r.branchId,
      costCenterId: r.costCenterId ?? "",
      receiptAllocations: [],
      orderAllocations: [
        {
          purchaseOrderLineId: r.purchaseOrderLineId,
          billedQuantity: r.availableQuantity,
          unitCost: r.unitCost,
        },
      ],
    }));

    setLines((prev) => [...prev, ...nextLines]);
    setPickedOrderIds([]);
    setOrderPickerOpen(false);
  };

  const subtotal = lines.reduce(
    (s, l) => s.plus(new BigNumber(l.quantity || "0").times(l.unitCost || "0")),
    new BigNumber(0),
  );
  const discBn = new BigNumber(discountTotal || "0");
  const taxTotal = lines.reduce((s, l) => {
    const sub = new BigNumber(l.quantity || "0").times(l.unitCost || "0");
    return s.plus(sub.times(l.taxRate || "0").div(100));
  }, new BigNumber(0));
  const grandTotal = subtotal.minus(discBn).plus(taxTotal);

  const cols: ColDef<InvoiceFormLine>[] = [
    { field: "description", headerName: "Description", flex: 1, minWidth: 220 },
    {
      headerName: "Source",
      width: 115,
      editable: false,
      valueGetter: (p) => {
        if (!p.data) return "";
        if (p.data.receiptAllocations.length > 0) return "Receipt";
        if (p.data.orderAllocations.length > 0) return "Direct PO";
        return "Manual";
      },
    },
    { field: "quantity", headerName: "Qty *", width: 110, type: "rightAligned" },
    {
      field: "unitCost",
      headerName: "Unit Cost *",
      width: 135,
      type: "rightAligned",
      valueFormatter: (p) => money(p.value),
    },
    { field: "taxRate", headerName: "Tax %", width: 95, type: "rightAligned" },
    {
      field: "accountId",
      headerName: "Account *",
      width: 220,
      cellEditor: "agSelectCellEditor",
      cellEditorParams: { values: options.accounts.map((a) => a.id) },
      valueFormatter: (p) => options.accounts.find((a) => a.id === p.value)?.label ?? p.value,
    },
    {
      headerName: "Total",
      width: 140,
      type: "rightAligned",
      editable: false,
      valueGetter: (p) =>
        p.data
          ? new BigNumber(p.data.quantity || "0")
              .times(p.data.unitCost || "0")
              .times(new BigNumber(1).plus(new BigNumber(p.data.taxRate || "0").div(100)))
              .toNumber()
          : 0,
      valueFormatter: (p) => money(p.value),
    },
  ];

  const save = () => {
    const sourceMap = new Map<
      string,
      {
        sourceType: "PURCHASE_ORDER" | "PURCHASE_RECEIPT";
        purchaseOrderId?: string | null;
        purchaseReceiptId?: string | null;
      }
    >();

    for (const l of lines) {
      for (const a of l.receiptAllocations) {
        const match = receiptCatalog.find(
          (r) => r.purchaseReceiptLineId === a.purchaseReceiptLineId,
        );
        if (!match) continue;
        sourceMap.set(`PO:${match.purchaseOrderId}`, {
          sourceType: "PURCHASE_ORDER",
          purchaseOrderId: match.purchaseOrderId,
        });
        sourceMap.set(`PR:${match.purchaseReceiptId}`, {
          sourceType: "PURCHASE_RECEIPT",
          purchaseReceiptId: match.purchaseReceiptId,
        });
      }

      for (const a of l.orderAllocations) {
        const match = directOrderCatalog.find(
          (o) => o.purchaseOrderLineId === a.purchaseOrderLineId,
        );
        if (!match) continue;
        sourceMap.set(`PO:${match.purchaseOrderId}`, {
          sourceType: "PURCHASE_ORDER",
          purchaseOrderId: match.purchaseOrderId,
        });
      }
    }

    fetcher.submit(
      {
        vendorId,
        currencyId,
        paymentTermId,
        exchangeRate,
        vendorInvoiceNumber,
        billDate,
        dueDate,
        discountTotal,
        description,
        sources: JSON.stringify(Array.from(sourceMap.values())),
        lines: JSON.stringify(
          lines.map((l) => ({
            id: l.id ?? "",
            description: l.description,
            inventoryItemId: l.inventoryItemId,
            uomId: l.uomId,
            quantity: l.quantity,
            unitCost: l.unitCost,
            taxRate: l.taxRate,
            taxCodeId: l.taxCodeId,
            taxAccountId: l.taxAccountId,
            accountId: l.accountId,
            branchId: l.branchId,
            costCenterId: l.costCenterId,
            receiptAllocations: l.receiptAllocations,
            orderAllocations: l.orderAllocations,
          })),
        ),
      },
      { method: "post" },
    );
  };

  return (
    <div className="hz-root space-y-3">
      {fetcher.data?.success === false && fetcher.data.message && (
        <MessageStrip tone="err">{fetcher.data.message}</MessageStrip>
      )}
      <PrScreen
        title={initial?.billNumber ?? "Vendor Invoice"}
        status={initial?.status ?? "DRAFT"}
        tabs={[{ id: "details", label: "Invoice Lines" }]}
        toolbar={
          <>
            <Button type="button" small onClick={() => navigate("/ap/vendor-invoices")}>
              Back
            </Button>
            <Button type="button" small variant="emph" disabled={submitting} onClick={save}>
              {submitting ? "Saving..." : submitLabel}
            </Button>
          </>
        }
        columns={[
          <>
            <Field label="Bill Number">
              <Input className={compact} readOnly value={initial?.billNumber ?? "<NEW>"} />
            </Field>
            <Field label="Vendor *">
              <Select
                className={compact}
                value={vendorId}
                onChange={(e: { target: { value: string } }) => {
                  const nextVendorId = e.target.value;
                  setVendorId(nextVendorId);
                  resetPickers();
                  const vendor = options.vendors.find((v) => v.id === nextVendorId);
                  if (vendor?.currencyId) setCurrencyId(vendor.currencyId);
                  if (vendor?.paymentTermId) setPaymentTermId(vendor.paymentTermId);
                }}
              >
                <option value="">Select vendor</option>
                {options.vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.vendorCode} — {v.vendorName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Vendor Invoice # *">
              <Input
                className={compact}
                value={vendorInvoiceNumber}
                onChange={(e: { target: { value: string } }) =>
                  setVendorInvoiceNumber(e.target.value)
                }
              />
            </Field>
            <Field label="Payment Term">
              <Select
                className={compact}
                value={paymentTermId}
                onChange={(e: { target: { value: string } }) => setPaymentTermId(e.target.value)}
              >
                <option value="">None</option>
                {options.paymentTerms.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.termCode} — {pt.termName}
                  </option>
                ))}
              </Select>
            </Field>
          </>,
          <>
            <Field label="Bill Date *">
              <Input
                className={compact}
                type="date"
                value={billDate}
                onChange={(e: { target: { value: string } }) => setBillDate(e.target.value)}
              />
            </Field>
            <Field label="Due Date *">
              <Input
                className={compact}
                type="date"
                value={dueDate}
                onChange={(e: { target: { value: string } }) => setDueDate(e.target.value)}
              />
            </Field>
            <Field label="Currency *">
              <Select
                className={compact}
                value={currencyId}
                onChange={(e: { target: { value: string } }) => {
                  setCurrencyId(e.target.value);
                  resetPickers();
                }}
              >
                {options.currencies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.currencyCode}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Exchange Rate *">
              <Input
                className={`${compact} text-right`}
                value={exchangeRate}
                onChange={(e: { target: { value: string } }) => setExchangeRate(e.target.value)}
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
            <Field label="Subtotal">
              <Input className={`${compact} text-right`} readOnly value={money(subtotal.toFixed(2))} />
            </Field>
            <Field label="Discount Total">
              <Input
                className={`${compact} text-right`}
                value={discountTotal}
                onChange={(e: { target: { value: string } }) => setDiscountTotal(e.target.value)}
              />
            </Field>
            <Field label="Tax Total">
              <Input className={`${compact} text-right`} readOnly value={money(taxTotal.toFixed(2))} />
            </Field>
            <Field label="Grand Total">
              <Input
                className={`${compact} text-right font-semibold`}
                readOnly
                value={money(grandTotal.toFixed(2))}
              />
            </Field>
          </>,
        ]}
        panels={{
          details: (
            <PrGrid<InvoiceFormLine>
              title={`Invoice Lines (${lines.length})`}
              actions={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="fiori-grid-action-btn font-semibold"
                    disabled={!vendorId || !currencyId}
                    onClick={() => setPickerOpen(true)}
                  >
                    + Allocate POSTED Receipt Lines
                  </button>
                  <button
                    type="button"
                    className="fiori-grid-action-btn font-semibold"
                    disabled={!vendorId || !currencyId}
                    onClick={() => setOrderPickerOpen(true)}
                  >
                    + Allocate PO Lines (Non-Stock)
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
              onCellEditRequest={(e) =>
                setLines((prev) =>
                  prev.map((row) => {
                    if (row._key !== e.data._key) return row;
                    const field = e.colDef.field;
                    if (!field) return row;
                    const val = String(e.newValue ?? "");
                    const nextReceiptAlloc =
                      field === "quantity" && row.receiptAllocations.length === 1
                        ? [{ ...row.receiptAllocations[0], billedQuantity: val }]
                        : row.receiptAllocations;
                    const nextOrderAlloc =
                      field === "quantity" && row.orderAllocations.length === 1
                        ? [{ ...row.orderAllocations[0], billedQuantity: val }]
                        : row.orderAllocations;
                    return {
                      ...row,
                      [field]: val,
                      receiptAllocations: nextReceiptAlloc,
                      orderAllocations: nextOrderAlloc,
                    };
                  }),
                )
              }
            />
          ),
        }}
      />

      {/* Dialog 1: Receipt Lines (Stock) */}
      <Dialog
        open={pickerOpen}
        title="Select POSTED Purchase Receipt Lines"
        confirmLabel="Add Selected"
        onClose={() => setPickerOpen(false)}
        onConfirm={addSelectedReceipts}
      >
        <div className="space-y-3 text-sm">
          {allocationsFetcher.state === "loading" ? (
            <p className="py-4 text-center text-gray-500">Memuat receipt lines...</p>
          ) : !receiptGroups.length ? (
            <p className="py-4 text-center text-gray-500">
              Tidak ada POSTED Purchase Receipt untuk Vendor & Currency ini.
            </p>
          ) : (
            <>
              <Field label="Purchase Receipt">
                <Select
                  className={compact}
                  value={activeGroup?.purchaseReceiptId ?? ""}
                  onChange={(e: { target: { value: string } }) =>
                    setSelectedReceiptId(e.target.value)
                  }
                >
                  {receiptGroups.map((g) => (
                    <option key={g.purchaseReceiptId} value={g.purchaseReceiptId}>
                      {g.receiptNumber} (PO {g.orderNumber}) — {g.lines.length} line
                    </option>
                  ))}
                </Select>
              </Field>

              {activeGroup && (
                <div className="max-h-60 space-y-1.5 overflow-y-auto rounded border p-2">
                  <div className="flex items-center justify-between border-b pb-1.5 text-xs text-gray-600">
                    <span>Lines di {activeGroup.receiptNumber}</span>
                    <button
                      type="button"
                      className="underline"
                      onClick={() => {
                        const ids = activeGroup.lines.map((l) => l.purchaseReceiptLineId);
                        const allSelected = ids.every((id) => pickedIds.includes(id));
                        setPickedIds((prev) =>
                          allSelected
                            ? prev.filter((id) => !ids.includes(id))
                            : Array.from(new Set([...prev, ...ids])),
                        );
                      }}
                    >
                      Pilih / lepas semua line receipt ini
                    </button>
                  </div>

                  {activeGroup.lines.map((r) => (
                    <label
                      key={r.purchaseReceiptLineId}
                      className="flex items-center gap-2 border-b py-1.5 last:border-b-0"
                    >
                      <input
                        type="checkbox"
                        checked={pickedIds.includes(r.purchaseReceiptLineId)}
                        onChange={(e) =>
                          setPickedIds((prev) =>
                            e.target.checked
                              ? [...prev, r.purchaseReceiptLineId]
                              : prev.filter((x) => x !== r.purchaseReceiptLineId),
                          )
                        }
                      />
                      <span>
                        #{r.lineNumber} {r.description} — Avail:{" "}
                        <b>{r.availableQuantity}</b> @ {money(r.unitCost)}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </Dialog>

      {/* Dialog 2: Direct PO Lines (Non-Stock / Service) */}
      <Dialog
        open={orderPickerOpen}
        title="Select Purchase Order Lines (Non-Stock / Service)"
        confirmLabel="Add Selected"
        onClose={() => setOrderPickerOpen(false)}
        onConfirm={addSelectedDirectOrders}
      >
        <div className="space-y-3 text-sm">
          {allocationsFetcher.state === "loading" ? (
            <p className="py-4 text-center text-gray-500">Memuat PO lines...</p>
          ) : !orderGroups.length ? (
            <p className="py-4 text-center text-gray-500">
              Tidak ada PO Non-Stock / Service yang tersedia untuk Vendor & Currency ini.
            </p>
          ) : (
            <>
              <Field label="Purchase Order">
                <Select
                  className={compact}
                  value={activeOrderGroup?.purchaseOrderId ?? ""}
                  onChange={(e: { target: { value: string } }) =>
                    setSelectedOrderId(e.target.value)
                  }
                >
                  {orderGroups.map((g) => (
                    <option key={g.purchaseOrderId} value={g.purchaseOrderId}>
                      {g.orderNumber} — {g.lines.length} line
                    </option>
                  ))}
                </Select>
              </Field>

              {activeOrderGroup && (
                <div className="max-h-60 space-y-1.5 overflow-y-auto rounded border p-2">
                  <div className="flex items-center justify-between border-b pb-1.5 text-xs text-gray-600">
                    <span>Lines di {activeOrderGroup.orderNumber}</span>
                    <button
                      type="button"
                      className="underline"
                      onClick={() => {
                        const ids = activeOrderGroup.lines.map((l) => l.purchaseOrderLineId);
                        const allSelected = ids.every((id) => pickedOrderIds.includes(id));
                        setPickedOrderIds((prev) =>
                          allSelected
                            ? prev.filter((id) => !ids.includes(id))
                            : Array.from(new Set([...prev, ...ids])),
                        );
                      }}
                    >
                      Pilih / lepas semua line PO ini
                    </button>
                  </div>

                  {activeOrderGroup.lines.map((r) => (
                    <label
                      key={r.purchaseOrderLineId}
                      className="flex items-center gap-2 border-b py-1.5 last:border-b-0"
                    >
                      <input
                        type="checkbox"
                        checked={pickedOrderIds.includes(r.purchaseOrderLineId)}
                        onChange={(e) =>
                          setPickedOrderIds((prev) =>
                            e.target.checked
                              ? [...prev, r.purchaseOrderLineId]
                              : prev.filter((x) => x !== r.purchaseOrderLineId),
                          )
                        }
                      />
                      <span>
                        #{r.lineNumber} {r.description} — Avail:{" "}
                        <b>{r.availableQuantity}</b> @ {money(r.unitCost)}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </Dialog>
    </div>
  );
}