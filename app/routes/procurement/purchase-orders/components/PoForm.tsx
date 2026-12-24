import { useEffect, useState } from "react";
import { BigNumber } from "bignumber.js";
import { useFetcher, useNavigate } from "react-router";
import { Button } from "~/components/horizon-ui-kit";
import { MessageStrip } from "~/components/horizon-ui-kit/components/Feedback";
import { PrScreen } from "~/components/PrUi";
import type { PurchaseOrderSourceType } from "../purchase-order.server";
import {
  blankLine,
  buildHead,
  buildLines,
  lineGross,
  poTabs,
  resolveSourceType,
  type PoFormInitial,
  type PoLine,
  type PoOptions,
} from "./po-form.types";
import {
  PoOrderInfoFields,
  PoSourceCurrencyFields,
  PoTotalsFields,
} from "./PoHeaderColumns";
import { PoLinesGrid } from "./PoLinesGrid";
import { PoSourceTab } from "./PoSourceTab";
import { PoTermsTab } from "./PoTermsTab";

export type { PoFormInitial } from "./po-form.types";

export function PoForm({
  options,
  initial,
  submitLabel,
}: {
  options: PoOptions;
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
  const [lines, setLines] = useState<PoLine[]>(() => buildLines(initial, options));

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
          <PoOrderInfoFields
            key="order-info"
            orderNumber={initial?.orderNumber}
            head={head}
            options={options}
            isSourced={isSourced}
            bind={bind}
          />,
          <PoSourceCurrencyFields
            key="source-currency"
            sourceType={sourceType}
            options={options}
            bind={bind}
            onSourceChange={confirmSourceChange}
          />,
          <PoTotalsFields
            key="totals"
            currencyCode={selectedCurrency?.code}
            subtotal={subtotal}
            discountTotal={discountTotal}
            taxTotal={taxTotal}
            grandTotal={grandTotal}
            bind={bind}
          />,
        ]}
        panels={{
          details: (
            <PoLinesGrid
              lines={lines}
              options={options}
              isSourced={isSourced}
              onAddLine={(line) => setLines((prev) => [...prev, line])}
              onEditLine={editLine}
              onRemoveLine={(key) => setLines((prev) => prev.filter((l) => l._key !== key))}
            />
          ),
          source: (
            <PoSourceTab
              sourceType={sourceType}
              awardId={head.awardId}
              directPurchaseId={head.directPurchaseId}
              options={options}
              onSelectAward={applyAward}
              onSelectDirectPurchase={applyDirectPurchase}
            />
          ),
          terms: <PoTermsTab options={options} bind={bind} />,
        }}
      />
    </div>
  );
}
