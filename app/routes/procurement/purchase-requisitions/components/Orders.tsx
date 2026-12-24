import { useState } from "react";
import { BigNumber } from "bignumber.js";
import { Button, Select } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import type { BiddingData } from "~/.server/procurement/bidding.server";
import { amount, Table, Tag, type Send } from "./bidding-shared";

type Change = { target: { value: string } };
type BalanceRow = BiddingData["balance"][number];
type ActiveAward = Extract<BiddingData["awards"][number], { active: true }>;

const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
const toBn = (raw: string | number | null | undefined) => {
  const normalized = String(raw ?? "").trim().replace(",", ".");
  if (!normalized) return new BigNumber(0);
  const bn = new BigNumber(normalized);
  return bn.isNaN() ? new BigNumber(0) : bn;
};

export type OrderFormOptions = {
  buyerId?: string;
  buyers?: Array<{ id: string; label: string }>;
  costCenters?: Array<{ id: string; label: string }>;
  paymentTerms?: Array<{ id: string; label: string }>;
  shippingMethods?: Array<{ id: string; label: string }>;
  defaultCostCenterId?: string | null;
  defaultPaymentTermId?: string | null;
};
type AwardRow = BiddingData["awards"][number];

function OrderForm({
  data,
  options,
  send,
  busy,
}: {
  data: BiddingData;
  options?: OrderFormOptions;
  send: Send;
  busy: boolean;
}) {
  const [key] = useState(newKey);
const activeAward = data.awards.find(
  (a): a is AwardRow => Boolean(a.active && a.status === "APPROVED"),
  );
  const [orderDate, setOrderDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedDate, setExpectedDate] = useState("");
  const [vendorReferenceNumber, setVendorReferenceNumber] = useState("");
  const [buyerId, setBuyerId] = useState(options?.buyerId ?? "");
  const [costCenterId, setCostCenterId] = useState(options?.defaultCostCenterId ?? "");
  const [paymentTermId, setPaymentTermId] = useState(options?.defaultPaymentTermId ?? "");
  const [shippingMethodId, setShippingMethodId] = useState("");
  const [freightAmount, setFreightAmount] = useState("0");
  const [description, setDescription] = useState(
    activeAward ? `PO dari Award ${activeAward.id.slice(0, 8)}` : "",
  );
  const [qty, setQty] = useState<Record<string, string>>({});

  const currency = activeAward?.currency ?? "";

  const submitOrder = () => {
    if (!activeAward) return;

    const selectedLines = data.balance
      .map((b: BalanceRow) => {
        const rawQty = (qty[b.requisitionLineId] ?? "").trim();
        const bnQty = toBn(rawQty);
        if (!bnQty.gt(0)) return null;

        return {
          requisitionLineId: b.requisitionLineId,
          description: b.description,
          quantity: bnQty.toString(),
          unitPrice: toBn(b.unitPrice).toString(),
          discountAmount: "0",
          taxAmount: "0",
          requiredDate: expectedDate || null,
        };
      })
      .filter((l): l is NonNullable<typeof l> => l !== null);

    if (!selectedLines.length) return;

    send(
      "createOrder",
      {
        payload: JSON.stringify({
          awardId: activeAward.id,
          vendorId: activeAward.vendorId,
          currencyId: activeAward.currencyId,
          exchangeRate: toBn(activeAward.exchangeRate ?? "1").toString(),
          buyerId: buyerId || null,
          costCenterId: costCenterId || null,
          paymentTermId: paymentTermId || null,
          shippingMethodId: shippingMethodId || null,
          vendorReferenceNumber: vendorReferenceNumber.trim() || null,
          orderDate,
          expectedDate: expectedDate || null,
          freightAmount: toBn(freightAmount || "0").toString(),
          description: description.trim() || null,
          idempotencyKey: key,
          lines: selectedLines,
        }),
      },
      "Buat Purchase Order dari Award?",
    );
  };

  const hasValidQty = Object.values(qty).some((v) => toBn(v).gt(0));

  return (
    <div className="space-y-3 rounded-lg border border-[#d5dce3] bg-white p-3">
      <div className="grid gap-2 text-[13px] md:grid-cols-3">
        <label className="grid gap-1">
          <span>Order Date *</span>
          <Input type="date" value={orderDate} onChange={(e: Change) => setOrderDate(e.target.value)} />
        </label>
        <label className="grid gap-1">
          <span>Expected Date</span>
          <Input type="date" value={expectedDate} onChange={(e: Change) => setExpectedDate(e.target.value)} />
        </label>
        <label className="grid gap-1">
          <span>Vendor Ref. No.</span>
          <Input
            value={vendorReferenceNumber}
            onChange={(e: Change) => setVendorReferenceNumber(e.target.value)}
            placeholder="Opsional"
          />
        </label>

        {options?.buyers?.length ? (
          <label className="grid gap-1">
            <span>Buyer</span>
            <Select value={buyerId} onChange={(e: Change) => setBuyerId(e.target.value)}>
              <option value="">Default user aktif</option>
              {options.buyers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </Select>
          </label>
        ) : null}

        {options?.costCenters?.length ? (
          <label className="grid gap-1">
            <span>Cost Center</span>
            <Select value={costCenterId} onChange={(e: Change) => setCostCenterId(e.target.value)}>
              <option value="">—</option>
              {options.costCenters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </Select>
          </label>
        ) : null}

        {options?.paymentTerms?.length ? (
          <label className="grid gap-1">
            <span>Payment Term</span>
            <Select value={paymentTermId} onChange={(e: Change) => setPaymentTermId(e.target.value)}>
              <option value="">—</option>
              {options.paymentTerms.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </Select>
          </label>
        ) : null}

        {options?.shippingMethods?.length ? (
          <label className="grid gap-1">
            <span>Shipping Method</span>
            <Select value={shippingMethodId} onChange={(e: Change) => setShippingMethodId(e.target.value)}>
              <option value="">—</option>
              {options.shippingMethods.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </Select>
          </label>
        ) : null}

        <label className="grid gap-1">
          <span>Freight Amount</span>
          <Input value={freightAmount} onChange={(e: Change) => setFreightAmount(e.target.value)} />
        </label>

        <label className="grid gap-1">
          <span>Description</span>
          <Input value={description} onChange={(e: Change) => setDescription(e.target.value)} />
        </label>
      </div>

      <Table
        head={[
          "Item",
          "Award Qty",
          "Sudah PO",
          "Remaining",
          "Unit Price",
          "Disc",
          "Tax",
          "Qty PO ini",
        ]}
      >
        {data.balance.map((b) => (
          <tr key={b.requisitionLineId}>
            <td>
              {b.lineNumber}. {b.description}
            </td>
            <td>{b.awarded}</td>
            <td>{b.ordered}</td>
            <td>{b.remaining}</td>
            <td className="text-right">{amount(b.unitPrice, currency)}</td>
            <td className="text-right">{amount(0, currency)}</td>
            <td className="text-right">{amount(0, currency)}</td>
            <td>
              <Input
                aria-label={`Qty PO baris ${b.lineNumber}`}
                disabled={!toBn(b.remaining).gt(0)}
                value={qty[b.requisitionLineId] ?? ""}
                onChange={(e: Change) =>
                  setQty((prev) => ({ ...prev, [b.requisitionLineId]: e.target.value }))
                }
              />
            </td>
          </tr>
        ))}
      </Table>

      <div className="flex flex-wrap gap-2">
        <Button
          small
          disabled={busy}
          onClick={() =>
            setQty(
              Object.fromEntries(data.balance.map((b) => [b.requisitionLineId, b.remaining])),
            )
          }
        >
          Isi semua sisa
        </Button>
        <Button
          small
          variant="emph"
          disabled={busy || !activeAward || !hasValidQty}
          onClick={submitOrder}
        >
          Create PO
        </Button>
      </div>
    </div>
  );
}

export function Orders({
  data,
  options,
  send,
  busy,
  canCreate,
}: {
  data: BiddingData;
  options?: OrderFormOptions;
  send: Send;
  busy: boolean;
  canCreate: boolean;
}) {
  const approved = data.awards.some((a) => a.active && a.status === "APPROVED");
  const remaining = data.balance.some((b) => toBn(b.remaining).gt(0));
  return (
    <div className="space-y-3">
      {canCreate && approved && remaining && (
        <OrderForm key={data.orders.length} data={data} options={options} send={send} busy={busy} />
      )}
      {!approved && <p className="text-sm text-[#718096]">PO dapat dibuat setelah Award disetujui.</p>}
      <Table head={["PO Number", "Tanggal", "Vendor", "Total", "Status"]} empty={!data.orders.length}>
        {data.orders.map((o) => (
          <tr key={o.id}>
            <td>{o.number}</td>
            <td>{o.date}</td>
            <td>{o.vendorName}</td>
            <td className="text-right">{amount(o.grandTotal, o.currency)}</td>
            <td>
              <Tag value={o.status} />
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}