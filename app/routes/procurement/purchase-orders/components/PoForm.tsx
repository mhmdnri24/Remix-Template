import { useEffect, useState } from "react";
import { BigNumber } from "bignumber.js";
import { useFetcher, useNavigate } from "react-router";
import type { ColDef } from "ag-grid-community";
import { Button, Select } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { MessageStrip } from "~/components/horizon-ui-kit/components/Feedback";
import { compact, Field, money, PrGrid, PrScreen } from "../../purchase-requests/components/PrUi";
import type { loadPurchaseOrderOptions, PurchaseOrderSourceType } from "../purchase-order.server";

type Options = Awaited<ReturnType<typeof loadPurchaseOrderOptions>>;
type OptionItem = { id: string; label: string };

export type PoFormInitial = {
  id?: string;
  orderNumber?: string;
  status?: string;
  sourceType?: PurchaseOrderSourceType;
  vendorId?: string;
  buyerId?: string | null;
  awardId?: string | null;
  directPurchaseId?: string | null;
  vendorReferenceNumber?: string;
  orderDate?: string | null;
  expectedDate?: string | null;
  currencyId?: string;
  exchangeRate?: string;
  freightAmount?: string;
  costCenterId?: string | null;
  paymentTermId?: string | null;
  shippingMethodId?: string | null;
  description?: string;
  lines?: Array<{
    id?: string;
    requisitionLineId?: string | null;
    quotationLineId?: string | null;
    directPurchaseLineId?: string | null;
    inventoryItemId?: string | null;
    branchId: string;
    warehouseId: string;
    shipToAddress?: string | null;
    description: string;
    quantity: string;
    uomId: string;
    unitPrice: string;
    discountAmount: string;
    taxAmount: string;
    requiredDate?: string | null;
    accountId?: string | null;
    taxCodeId?: string | null;
  }>;
};

type Line = NonNullable<PoFormInitial["lines"]>[number] & {
  _key: string;
  sourceRef?: string;
};

const blankLine = (key: string, branchId = "", uomId = ""): Line => ({
  _key: key,
  id: "",
  requisitionLineId: "",
  quotationLineId: "",
  directPurchaseLineId: "",
  sourceRef: "Standalone",
  inventoryItemId: "",
  branchId,
  warehouseId: "",
  shipToAddress: "",
  description: "",
  quantity: "1",
  uomId,
  unitPrice: "0",
  discountAmount: "0",
  taxAmount: "0",
  requiredDate: "",
  accountId: "",
  taxCodeId: "",
});

const resolveSourceType = (initial?: PoFormInitial): PurchaseOrderSourceType =>
  initial?.sourceType ??
  (initial?.awardId ? "AWARD" : initial?.directPurchaseId ? "DIRECT_PURCHASE" : "STANDALONE");

const buildHead = (initial: PoFormInitial | undefined, options: Options) => ({
  vendorId: initial?.vendorId ?? "",
  buyerId: initial?.buyerId ?? options.buyers[0]?.id ?? "",
  awardId: initial?.awardId ?? "",
  directPurchaseId: initial?.directPurchaseId ?? "",
  vendorReferenceNumber: initial?.vendorReferenceNumber ?? "",
  orderDate: initial?.orderDate ?? new Date().toISOString().slice(0, 10),
  expectedDate: initial?.expectedDate ?? "",
  currencyId: initial?.currencyId ?? options.currencies[0]?.id ?? "",
  exchangeRate: initial?.exchangeRate ?? "1",
  freightAmount: initial?.freightAmount ?? "0",
  costCenterId: initial?.costCenterId ?? "",
  paymentTermId: initial?.paymentTermId ?? "",
  shippingMethodId: initial?.shippingMethodId ?? "",
  description: initial?.description ?? "",
});

const buildLines = (initial: PoFormInitial | undefined, options: Options): Line[] =>
  initial?.lines?.length
    ? initial.lines.map((l, i) => ({
        ...l,
        id: l.id ?? "",
        requisitionLineId: l.requisitionLineId ?? "",
        quotationLineId: l.quotationLineId ?? "",
        directPurchaseLineId: l.directPurchaseLineId ?? "",
        inventoryItemId: l.inventoryItemId ?? "",
        branchId: l.branchId ?? options.branches[0]?.id ?? "",
        warehouseId: l.warehouseId ?? "",
        shipToAddress: l.shipToAddress ?? "",
        description: l.description ?? "",
        quantity: String(l.quantity ?? "1"),
        uomId: l.uomId ?? options.uoms[0]?.id ?? "",
        unitPrice: String(l.unitPrice ?? "0"),
        discountAmount: String(l.discountAmount ?? "0"),
        taxAmount: String(l.taxAmount ?? "0"),
        requiredDate: l.requiredDate ?? "",
        accountId: l.accountId ?? "",
        taxCodeId: l.taxCodeId ?? "",
        _key: l.id ? `line-${l.id}` : `old-${i}`,
        sourceRef: l.quotationLineId ? "Award" : l.directPurchaseLineId ? "Direct PO" : "Standalone",
      }))
    : [blankLine("new-0", options.branches[0]?.id ?? "", options.uoms[0]?.id ?? "")];

const lineGross = (l: Line) => new BigNumber(l.quantity || "0").multipliedBy(l.unitPrice || "0");
const lineTotal = (l: Line) =>
  lineGross(l).minus(l.discountAmount || "0").plus(l.taxAmount || "0");

const selectCol = (list: OptionItem[], empty: string): ColDef<Line> => ({
  cellEditor: "agSelectCellEditor",
  cellEditorParams: { values: ["", ...list.map((x) => x.id)], valueListGap: 0 },
  valueFormatter: (p) => list.find((x) => x.id === p.value)?.label ?? empty,
});

const poTabs = [
  { id: "details", label: "PO Lines" },
  { id: "source", label: "Source Selection" },
  { id: "terms", label: "Terms & Shipping" },
];

export function PoForm({
  options,
  initial,
  submitLabel,
}: {
  options: Options;
  initial?: PoFormInitial;
  submitLabel: string;
}) {
  const navigate = useNavigate();
  const fetcher = useFetcher<{ success: boolean; message?: string }>();
  const submitting = fetcher.state !== "idle";
  const recordKey = initial?.id ?? initial?.orderNumber ?? "new";

  const [idempotencyKey, setIdempotencyKey] = useState(
    () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
  );
  const [sourceType, setSourceType] = useState<PurchaseOrderSourceType>(() =>
    resolveSourceType(initial),
  );
  const [head, setHead] = useState(() => buildHead(initial, options));
  const [lines, setLines] = useState<Line[]>(() => buildLines(initial, options));

  useEffect(() => {
    setSourceType(resolveSourceType(initial));
    setHead(buildHead(initial, options));
    setLines(buildLines(initial, options));
    setIdempotencyKey(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);
  }, [recordKey, initial, options]);

  const isSourced = sourceType !== "STANDALONE";
  const selectedCurrency = options.currencies.find((c) => c.id === head.currencyId);

  const confirmSourceChange = (nextType: PurchaseOrderSourceType) => {
    if (nextType === sourceType) return;
    const hasMeaningfulLines = lines.some(
      (l) => Boolean(l.description || l.inventoryItemId || l.quotationLineId || l.directPurchaseLineId),
    );
    if (
      hasMeaningfulLines &&
      !window.confirm("Mengganti Source Type akan mengganti/mengosongkan baris PO. Lanjutkan?")
    ) {
      return;
    }
    setSourceType(nextType);
    setHead((h) => ({ ...h, awardId: "", directPurchaseId: "" }));
    setLines([blankLine(`src-${Date.now()}`, options.branches[0]?.id ?? "", options.uoms[0]?.id ?? "")]);
  };

  const applyAward = (awardId: string) => {
    const found = options.awards.find((a) => a.id === awardId);
    setHead((h) => ({
      ...h,
      awardId,
      vendorId: found?.vendorId ?? h.vendorId,
      currencyId: found?.currencyId ?? h.currencyId,
      exchangeRate: found?.exchangeRate ?? h.exchangeRate,
    }));
    if (found) {
      setLines(
        found.lines.map((l, idx) => ({
          _key: `aw-${idx}-${l.quotationLineId}`,
          id: "",
          sourceRef: `Award ${found.id.slice(0, 6)}`,
          requisitionLineId: l.requisitionLineId,
          quotationLineId: l.quotationLineId,
          directPurchaseLineId: "",
          inventoryItemId: l.inventoryItemId,
          branchId: l.branchId || options.branches[0]?.id || "",
          warehouseId: l.warehouseId,
          shipToAddress: "",
          description: l.description,
          quantity: l.quantity,
          uomId: l.uomId,
          unitPrice: l.unitPrice,
          discountAmount: l.discountAmount,
          taxAmount: l.taxAmount,
          requiredDate: l.requiredDate,
          accountId: "",
          taxCodeId: "",
        })),
      );
    }
  };

  const applyDirectPurchase = (dpId: string) => {
    const found = options.directPurchases.find((d) => d.id === dpId);
    setHead((h) => ({
      ...h,
      directPurchaseId: dpId,
      vendorId: found?.vendorId ?? h.vendorId,
      currencyId: found?.currencyId ?? h.currencyId,
      exchangeRate: found?.exchangeRate ?? h.exchangeRate,
    }));
    if (found) {
      setLines(
        found.lines.map((l, idx) => ({
          _key: `dp-${idx}-${l.directPurchaseLineId}`,
          id: "",
          sourceRef: `DP ${found.id.slice(0, 6)}`,
          requisitionLineId: l.requisitionLineId,
          quotationLineId: "",
          directPurchaseLineId: l.directPurchaseLineId,
          inventoryItemId: l.inventoryItemId,
          branchId: l.branchId || options.branches[0]?.id || "",
          warehouseId: l.warehouseId,
          shipToAddress: "",
          description: l.description,
          quantity: l.quantity,
          uomId: l.uomId,
          unitPrice: l.unitPrice,
          discountAmount: l.discountAmount,
          taxAmount: l.taxAmount,
          requiredDate: l.requiredDate,
          accountId: "",
          taxCodeId: "",
        })),
      );
    }
  };

  const bind = (name: keyof typeof head) => ({
    name,
    value: head[name],
    onChange: (e: { target: { value: string } }) =>
      setHead((h) => ({ ...h, [name]: e.target.value })),
  });

  const subtotal = lines.reduce((s, l) => s.plus(lineGross(l)), new BigNumber(0));
  const discountTotal = lines.reduce((s, l) => s.plus(l.discountAmount || "0"), new BigNumber(0));
  const taxTotal = lines.reduce((s, l) => s.plus(l.taxAmount || "0"), new BigNumber(0));
  const freight = new BigNumber(head.freightAmount || "0");
  const grandTotal = subtotal.minus(discountTotal).plus(taxTotal).plus(freight);

  const editLine = (key: string, field: string, raw: unknown) =>
    setLines((prev) =>
      prev.map((l) => {
        if (l._key !== key) return l;
        let value = String(raw ?? "");
        if (["quantity", "unitPrice", "discountAmount", "taxAmount"].includes(field)) {
          value = value.replace(",", ".") || "0";
        }
        const item =
          field === "inventoryItemId"
            ? options.items.find((x) => x.id === value)
            : undefined;
        const movedBranch =
          field === "branchId" &&
          !options.warehouses.some((w) => w.id === l.warehouseId && w.branchId === value);
        return {
          ...l,
          [field]: value,
          ...(movedBranch && { warehouseId: "" }),
          ...(item && { uomId: item.uomId, description: l.description || item.label }),
        };
      }),
    );

  const cols: ColDef<Line>[] = [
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
      cellEditorParams: (p: { data: Line }) => ({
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
      cellRenderer: (p: { data?: Line }) => (
        <button
          type="button"
          className="fiori-grid-icon-btn text-[#aa0808]"
          aria-label="Hapus baris"
          disabled={lines.length === 1}
          onClick={() => setLines((prev) => prev.filter((l) => l._key !== p.data?._key))}
        >
          ✕
        </button>
      ),
    },
  ];

  const save = () =>
    fetcher.submit(
      {
        ...head,
        sourceType,
        idempotencyKey,
        lines: JSON.stringify(lines),
      },
      { method: "post" },
    );

  return (
    <div className="hz-root space-y-3">
      {fetcher.data?.success === false && fetcher.data.message && (
        <MessageStrip tone="err">{fetcher.data.message}</MessageStrip>
      )}
      <PrScreen
        title={initial?.orderNumber ?? "Purchase Order"}
        status={initial?.status ?? "DRAFT"}
        tabs={poTabs}
        toolbar={
          <>
            <Button type="button" small onClick={() => navigate("/procurement/purchase-orders")}>
              Back
            </Button>
            <Button type="button" small variant="emph" disabled={submitting} onClick={save}>
              {submitting ? "Saving..." : submitLabel}
            </Button>
            <Button type="button" small onClick={() => navigate(-1)}>
              Cancel
            </Button>
          </>
        }
        columns={[
          <>
            <Field label="Order Nbr.">
              <Input className={compact} readOnly value={initial?.orderNumber ?? "<NEW>"} />
            </Field>
            <Field label="Order Date *">
              <Input className={compact} type="date" {...bind("orderDate")} />
            </Field>
            <Field label="Expected Date">
              <Input className={compact} type="date" min={head.orderDate} {...bind("expectedDate")} />
            </Field>
            <Field label="Vendor *">
              <Select className={compact} disabled={isSourced} {...bind("vendorId")}>
                <option value="">Select vendor</option>
                {options.vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Buyer">
              <Select className={compact} {...bind("buyerId")}>
                <option value="">Select buyer</option>
                {options.buyers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </Select>
            </Field>
          </>,
          <>
            <Field label="Source Type *">
              <Select
                className={compact}
                value={sourceType}
                onChange={(e: { target: { value: string } }) =>
                  confirmSourceChange(e.target.value as PurchaseOrderSourceType)
                }
              >
                <option value="STANDALONE">Standalone (Tanpa Sumber)</option>
                <option value="AWARD">PRQ Award</option>
                <option value="DIRECT_PURCHASE">Direct Purchase</option>
              </Select>
            </Field>
            <Field label="Currency *">
              <Select className={compact} {...bind("currencyId")}>
                {options.currencies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Exchange Rate">
              <Input className={compact} {...bind("exchangeRate")} />
            </Field>
            <Field label="Cost Center">
              <Select className={compact} {...bind("costCenterId")}>
                <option value="">Select cost center</option>
                {options.costCenters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Vendor Ref.">
              <Input className={compact} {...bind("vendorReferenceNumber")} />
            </Field>
            <Field label="Description">
              <Input className={compact} {...bind("description")} />
            </Field>
          </>,
          <>
            <Field label="Currency">
              <Input className={compact} readOnly value={selectedCurrency?.code ?? "—"} />
            </Field>
            <Field label="Subtotal">
              <Input className={`${compact} text-right`} readOnly value={money(subtotal.toNumber())} />
            </Field>
            <Field label="Discount">
              <Input
                className={`${compact} text-right`}
                readOnly
                value={money(discountTotal.toNumber())}
              />
            </Field>
            <Field label="Tax">
              <Input className={`${compact} text-right`} readOnly value={money(taxTotal.toNumber())} />
            </Field>
            <Field label="Freight">
              <Input className={`${compact} text-right`} {...bind("freightAmount")} />
            </Field>
            <Field label="Grand Total">
              <Input
                className={`${compact} text-right font-bold`}
                readOnly
                value={money(grandTotal.toNumber())}
              />
            </Field>
          </>,
        ]}
        panels={{
          details: (
            <PrGrid<Line>
              title={`Purchase Order Lines (${lines.length})`}
              actions={
                <button
                  type="button"
                  className="fiori-grid-action-btn font-semibold"
                  onClick={() =>
                    setLines((prev) => [
                      ...prev,
                      blankLine(
                        `new-${Date.now()}`,
                        options.branches[0]?.id ?? "",
                        options.uoms[0]?.id ?? "",
                      ),
                    ])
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
              onCellEditRequest={(e) => editLine(e.data._key, e.colDef.field!, e.newValue)}
            />
          ),
          source: (
            <div className="grid max-w-2xl gap-2">
              {sourceType === "AWARD" && (
                <Field label="Award *">
                  <Select
                    className={compact}
                    value={head.awardId}
                    onChange={(e: { target: { value: string } }) => applyAward(e.target.value)}
                  >
                    <option value="">Select approved award</option>
                    {options.awards.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              {sourceType === "DIRECT_PURCHASE" && (
                <Field label="Direct PO *">
                  <Select
                    className={compact}
                    value={head.directPurchaseId}
                    onChange={(e: { target: { value: string } }) =>
                      applyDirectPurchase(e.target.value)
                    }
                  >
                    <option value="">Select confirmed direct purchase</option>
                    {options.directPurchases.map((dp) => (
                      <option key={dp.id} value={dp.id}>
                        {dp.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              {sourceType === "STANDALONE" && (
                <p className="text-sm text-[#556b82]">
                  PO Standalone tidak terikat ke Award maupun Direct Purchase. Pilih Vendor dan isi
                  baris PO langsung pada tab PO Lines.
                </p>
              )}
            </div>
          ),
          terms: (
            <div className="grid max-w-2xl gap-2">
              <Field label="Payment Term">
                <Select className={compact} {...bind("paymentTermId")}>
                  <option value="">Select payment term</option>
                  {options.paymentTerms.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Shipping">
                <Select className={compact} {...bind("shippingMethodId")}>
                  <option value="">Select shipping method</option>
                  {options.shippingMethods.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          ),
        }}
      />
    </div>
  );
}