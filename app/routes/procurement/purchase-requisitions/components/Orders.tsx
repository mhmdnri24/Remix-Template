import { useState } from "react";
import { Button } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import type { BiddingData } from "~/.server/procurement/bidding.server";
import { amount, Table, Tag, type Send } from "./bidding-shared";

type Change = { target: { value: string } };
const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

function OrderForm({ data, send, busy }: { data: BiddingData; send: Send; busy: boolean }) {
  // Kunci tetap sama selama form ini hidup, sehingga double submit tidak membuat PO ganda.
  const [key] = useState(newKey);
  const [orderDate, setOrderDate] = useState(new Date().toISOString().slice(0, 10));
  const [expectedDate, setExpectedDate] = useState("");
  const [qty, setQty] = useState<Record<string, string>>({});
  const currency = data.awards.find((a) => a.active)?.currency ?? "";
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        Order Date <Input type="date" value={orderDate} onChange={(e: Change) => setOrderDate(e.target.value)} />
        Expected <Input type="date" value={expectedDate} onChange={(e: Change) => setExpectedDate(e.target.value)} />
      </div>
      <Table head={["Item", "Award Qty", "Sudah PO", "Remaining", "Unit Price", "Qty PO ini"]}>
        {data.balance.map((b) => (
          <tr key={b.requisitionLineId}>
            <td>{b.lineNumber}. {b.description}</td><td>{b.awarded}</td><td>{b.ordered}</td><td>{b.remaining}</td>
            <td className="text-right">{amount(b.unitPrice, currency)}</td>
            <td>
              <Input aria-label={`Qty PO baris ${b.lineNumber}`} disabled={Number(b.remaining) <= 0}
                value={qty[b.requisitionLineId] ?? ""} onChange={(e: Change) => setQty({ ...qty, [b.requisitionLineId]: e.target.value })} />
            </td>
          </tr>
        ))}
      </Table>
      <Button small disabled={busy} onClick={() => setQty(Object.fromEntries(data.balance.map((b) => [b.requisitionLineId, b.remaining])))}>Isi semua sisa</Button>{" "}
      <Button small variant="emph" disabled={busy || !Object.values(qty).some((v) => Number(v.replace(",", ".")) > 0)}
        onClick={() => send("createOrder", {
          payload: JSON.stringify({ orderDate, expectedDate, idempotencyKey: key, lines: data.balance.map((b) => ({ requisitionLineId: b.requisitionLineId, quantity: qty[b.requisitionLineId] ?? "" })) }),
        }, "Buat Purchase Order dari Award?")}>
        Create PO
      </Button>
    </div>
  );
}

export function Orders({ data, send, busy, canCreate }: { data: BiddingData; send: Send; busy: boolean; canCreate: boolean }) {
  const approved = data.awards.some((a) => a.active && a.status === "APPROVED");
  const remaining = data.balance.some((b) => Number(b.remaining) > 0);
  return (
    <div className="space-y-3">
      {/* key: form (dan idempotency key) direset setiap jumlah PO bertambah. */}
      {canCreate && approved && remaining && <OrderForm key={data.orders.length} data={data} send={send} busy={busy} />}
      {!approved && <p className="text-sm text-[#718096]">PO dapat dibuat setelah Award disetujui.</p>}
      <Table head={["PO Number", "Tanggal", "Vendor", "Total", "Status"]} empty={!data.orders.length}>
        {data.orders.map((o) => (
          <tr key={o.id}><td>{o.number}</td><td>{o.date}</td><td>{o.vendorName}</td><td className="text-right">{amount(o.grandTotal, o.currency)}</td><td><Tag value={o.status} /></td></tr>
        ))}
      </Table>
    </div>
  );
}
