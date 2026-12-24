import { useState } from "react";
import { Button } from "~/components/horizon-ui-kit";
import { Input, Select } from "~/components/horizon-ui-kit/components/Field";
import type { BiddingData } from "~/.server/procurement/bidding.server";
import { amount, Table, Tag, type Can, type Send } from "./bidding-shared";

type Quotation = BiddingData["quotations"][number];
export type Editing = { quotationId?: string; vendorId: string; readOnly?: boolean } | null;
type Change = { target: { value: string } };

function QuotationForm({ data, editing, send, busy, close }: {
  data: BiddingData; editing: NonNullable<Editing>; send: Send; busy: boolean; close: () => void;
}) {
  const source: Quotation | undefined = data.quotations.find((q) => q.id === editing.quotationId);
  const readOnly = Boolean(editing.readOnly);
  const [head, setHead] = useState({
    vendorId: editing.vendorId,
    vendorReference: source?.vendorReference ?? "",
    quotationDate: source?.quotationDate ?? new Date().toISOString().slice(0, 10),
    validUntil: source?.validUntil ?? "",
    currencyId: source?.currencyId ?? data.prqCurrencyId,
    exchangeRate: source?.exchangeRate ?? "",
    paymentTermId: source?.paymentTermId ?? "",
    deliveryDays: source?.deliveryDays ?? "",
    description: source?.description ?? "",
  });
  const [lines, setLines] = useState(() => data.lines.map((l) => {
    const old = source?.lines.find((x) => x.requisitionLineId === l.id);
    return {
      requisitionLineId: l.id, include: source ? Boolean(old) : true,
      quantity: old?.quantity ?? l.quantity, unitPrice: old?.unitPrice ?? "",
      discountAmount: old?.discountAmount ?? "0", taxAmount: old?.taxAmount ?? "0",
      deliveryDate: old?.deliveryDate ?? "", remarks: old?.remarks ?? "",
    };
  }));
  const set = (key: keyof typeof head) => (e: Change) => setHead({ ...head, [key]: e.target.value });
  const setLine = (index: number, patch: object) => setLines(lines.map((l, i) => (i === index ? { ...l, ...patch } : l)));
  const lineTotal = (l: (typeof lines)[number]) =>
    Number(l.quantity.replace(",", ".")) * Number(l.unitPrice.replace(",", ".")) - Number(l.discountAmount) + Number(l.taxAmount) || 0;
  const total = lines.filter((l) => l.include).reduce((s, l) => s + lineTotal(l), 0);
  const field = (label: string, node: React.ReactNode) => (
    <label className="grid gap-1 text-[13px]"><span className="text-[#556b82]">{label}</span>{node}</label>
  );

  return (
    <fieldset disabled={readOnly || busy} className="space-y-3 rounded-lg border border-[#d5dce3] p-3">
      <div className="grid gap-2 md:grid-cols-3">
        {field("Vendor *", (
          <Select value={head.vendorId} onChange={set("vendorId")} disabled={Boolean(source)}>
            <option value="">Pilih vendor</option>
            {data.vendorOptions.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
          </Select>
        ))}
        {field("No. Quotation Vendor", <Input value={head.vendorReference} onChange={set("vendorReference")} />)}
        {field("Quotation Date *", <Input type="date" value={head.quotationDate} onChange={set("quotationDate")} />)}
        {field("Valid Until", <Input type="date" value={head.validUntil} onChange={set("validUntil")} />)}
        {field("Currency *", (
          <Select value={head.currencyId} onChange={(e: Change) => setHead({ ...head, currencyId: e.target.value, exchangeRate: "" })}>
            {data.currencies.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </Select>
        ))}
        {head.currencyId !== data.prqCurrencyId && field(`Exchange Rate ke ${data.prqCurrency}`,
          <Input value={head.exchangeRate} onChange={set("exchangeRate")} placeholder="Kosong = tabel kurs" />)}
        {field("Payment Terms", (
          <Select value={head.paymentTermId} onChange={set("paymentTermId")}>
            <option value="">—</option>
            {data.paymentTerms.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </Select>
        ))}
        {field("Delivery Lead Time (hari)", <Input type="number" min="0" value={head.deliveryDays} onChange={set("deliveryDays")} />)}
        {field("Catatan", <Input value={head.description} onChange={set("description")} />)}
      </div>
      <Table head={["Ditawarkan", "Item", "Diminta", "Qty", "Unit Price", "Discount", "Tax", "Total", "Delivery", "Catatan"]}>
        {data.lines.map((l, i) => {
          const value = lines[i]!;
          const input = (key: "quantity" | "unitPrice" | "discountAmount" | "taxAmount" | "deliveryDate" | "remarks", type = "text") => (
            <Input type={type} aria-label={`${key} baris ${l.lineNumber}`} disabled={!value.include} value={value[key]}
              onChange={(e: Change) => setLine(i, { [key]: e.target.value })} />
          );
          return (
            <tr key={l.id}>
              <td><input type="checkbox" checked={value.include} onChange={(e) => setLine(i, { include: e.target.checked })} /></td>
              <td>{l.lineNumber}. {l.description}</td>
              <td>{l.quantity} {l.uom}</td>
              <td className="min-w-24">{input("quantity")}</td>
              <td className="min-w-32">{input("unitPrice")}</td>
              <td className="min-w-24">{input("discountAmount")}</td>
              <td className="min-w-24">{input("taxAmount")}</td>
              <td className="text-right">{amount(value.include ? lineTotal(value) : 0)}</td>
              <td>{input("deliveryDate", "date")}</td>
              <td className="min-w-32">{input("remarks")}</td>
            </tr>
          );
        })}
      </Table>
      <p className="text-right text-sm font-semibold">
        Grand Total: {amount(total, data.currencies.find((c) => c.id === head.currencyId)?.label)}
      </p>
      {!readOnly && (
        <Button small variant="emph" disabled={busy || !head.vendorId} onClick={() => send(
          source ? "updateQuotation" : "createQuotation",
          { quotationId: source?.id ?? "", payload: JSON.stringify({ ...head, lines: lines.filter((l) => l.include).map(({ include: _include, ...l }) => l) }) },
        )}>Save Draft</Button>
      )}
      {!readOnly && <button type="button" className="ml-2 text-sm underline" onClick={close}>Tutup</button>}
    </fieldset>
  );
}

export function Quotations({ data, can, send, busy, editing, setEditing }: {
  data: BiddingData; can: Can; send: Send; busy: boolean; editing: Editing; setEditing: (value: Editing) => void;
}) {
  const open = data.biddable && !data.closed && !data.awards.some((a) => a.active);
  const [history, setHistory] = useState("");
  const rows = data.quotations.filter((q) => q.isCurrent || q.vendorId === history);
  return (
    <div className="space-y-3">
      {open && can("create_quotation") && !editing && (
        <Button small onClick={() => setEditing({ vendorId: "" })}>Create Quotation</Button>
      )}
      {editing && (
        <>
          {editing.readOnly && <button type="button" className="text-sm underline" onClick={() => setEditing(null)}>← Tutup detail</button>}
          <QuotationForm key={editing.quotationId ?? editing.vendorId} data={data} editing={editing} send={send} busy={busy} close={() => setEditing(null)} />
        </>
      )}
      <Table head={["Vendor", "Quotation No.", "Rev", "Tanggal", "Valid Until", "Total", "Status", "Tindakan"]} empty={!rows.length}>
        {rows.map((q) => (
          <tr key={q.id} className={q.isCurrent ? "" : "text-[#718096]"}>
            <td>{q.vendorName}</td>
            <td>{q.number}{q.vendorReference ? ` · ${q.vendorReference}` : ""}</td>
            <td>{q.revision}{q.isCurrent ? " (current)" : ""}</td>
            <td>{q.quotationDate}</td>
            <td>{q.validUntil || "—"}</td>
            <td className="text-right">{amount(q.grandTotal, q.currency)}</td>
            <td><Tag value={q.status} /></td>
            <td className="space-x-1">
              <Button small onClick={() => setEditing({ quotationId: q.id, vendorId: q.vendorId, readOnly: true })}>Detail</Button>
              {q.isCurrent && q.status === "DRAFT" && open && can("edit_quotation") && (
                <>
                  <Button small onClick={() => setEditing({ quotationId: q.id, vendorId: q.vendorId })}>Edit</Button>
                  <Button small variant="emph" disabled={busy}
                    onClick={() => send("submitQuotation", { quotationId: q.id }, "Finalkan quotation? Setelah ini hanya bisa diubah lewat revisi.")}>Submit</Button>
                </>
              )}
              {q.isCurrent && q.status === "SUBMITTED" && open && can("revise_quotation") && (
                <Button small disabled={busy} onClick={() => send("reviseQuotation", { quotationId: q.id }, "Buat revisi baru?")}>Revise</Button>
              )}
              {q.isCurrent && q.revision > 1 && (
                <Button small onClick={() => setHistory(history === q.vendorId ? "" : q.vendorId)}>History</Button>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
