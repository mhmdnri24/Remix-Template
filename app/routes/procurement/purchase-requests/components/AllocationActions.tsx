import { useState } from "react";
import { Button } from "~/components/horizon-ui-kit";
import { Input } from "~/components/horizon-ui-kit/components/Field";
import { Dialog } from "~/components/horizon-ui-kit/components/Overlay";
import { StatusBadge } from "~/components/PrUi";

type Line = {
  id: string; lineNumber: number; description: string; branch: string; warehouse: string;
  remainingQuantity: string; uom: string;
};
type Allocation = {
  id: string; lineNumber: number; requisitionId: string; requisitionNumber: string; requisitionStatus: string;
  quantity: string; active: boolean; createdAt: string; cancelReason: string | null;
};
type Target = { intent: "cancelRequisition" | "cancelRemaining"; id: string; label: string };

export function AllocationActions({ lines, allocations, busy, canAllocate, canCancelRequisition, canCancelLine, submit }: {
  lines: Line[]; allocations: Allocation[]; busy: boolean;
  canAllocate: boolean; canCancelRequisition: boolean; canCancelLine: boolean;
  submit: (data: Record<string, string>) => void;
}) {
  const [qty, setQty] = useState<Record<string, string>>({});
  const [target, setTarget] = useState<Target | null>(null);
  const [reason, setReason] = useState("");
  const open = lines.filter((l) => Number(l.remainingQuantity) > 0);
  const chosen = open.flatMap((l) => {
    const quantity = (qty[l.id] ?? "").trim().replace(",", ".");
    return quantity ? [{ requestLineId: l.id, quantity }] : [];
  });
  const th = "border-b border-[#a8b3bd] px-2 py-1 text-left";
  const td = "border-b border-[#e5e5e5] px-2 py-1";

  return (
    <div className="space-y-5 text-[13px]">
      {(canAllocate || canCancelLine) && open.length > 0 && (
        <section>
          <h3 className="mb-1 font-bold">Sisa kebutuhan</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr>{["Baris", "Item", "Tujuan", "Sisa", "Alokasikan", ""].map((h, i) => <th key={i} className={th}>{h}</th>)}</tr></thead>
              <tbody>
                {open.map((l) => (
                  <tr key={l.id}>
                    <td className={td}>{l.lineNumber}</td>
                    <td className={td}>{l.description}</td>
                    <td className={td}>{l.branch} / {l.warehouse}</td>
                    <td className={td}>{Number(l.remainingQuantity)} {l.uom}</td>
                    <td className={td}>
                      {canAllocate && (
                        <Input className="!w-28 text-right" inputMode="decimal" aria-label={`Quantity baris ${l.lineNumber}`}
                          value={qty[l.id] ?? ""} onChange={(e) => setQty((q) => ({ ...q, [l.id]: e.target.value }))} />
                      )}
                    </td>
                    <td className={td}>
                      {canCancelLine && (
                        <Button small variant="reject" disabled={busy}
                          onClick={() => setTarget({ intent: "cancelRemaining", id: l.id, label: `sisa baris ${l.lineNumber}` })}>
                          Batalkan sisa
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {canAllocate && (
            <Button small variant="emph" className="mt-2" disabled={busy || !chosen.length}
              onClick={() => { submit({ intent: "allocate", allocations: JSON.stringify(chosen) }); setQty({}); }}>
              Buat Draft Requisition
            </Button>
          )}
        </section>
      )}
      <section>
        <h3 className="mb-1 font-bold">Riwayat alokasi</h3>
        {allocations.length === 0 ? (
          <p className="text-[#556b82]">Belum ada alokasi ke Purchase Requisition.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr>{["Requisition", "Baris PR", "Qty", "Tanggal", "Status", ""].map((h, i) => <th key={i} className={th}>{h}</th>)}</tr></thead>
              <tbody>
                {allocations.map((a) => (
                  <tr key={a.id} className={a.active ? "" : "text-[#556b82] line-through"}>
                    <td className={td}>{a.requisitionNumber}</td>
                    <td className={td}>{a.lineNumber}</td>
                    <td className={td}>{Number(a.quantity)}</td>
                    <td className={td}>{a.createdAt}</td>
                    <td className={td} title={a.cancelReason ?? undefined}><StatusBadge status={a.requisitionStatus} /></td>
                    <td className={td}>
                      {canCancelRequisition && a.active && ["DRAFT", "REJECTED"].includes(a.requisitionStatus) && (
                        <Button small variant="reject" disabled={busy}
                          onClick={() => setTarget({ intent: "cancelRequisition", id: a.requisitionId, label: a.requisitionNumber })}>
                          Batalkan requisition
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <Dialog open={target !== null} title="Konfirmasi pembatalan" confirmLabel="Batalkan" cancelLabel="Kembali"
        confirmVariant="reject" onClose={() => { setTarget(null); setReason(""); }}
        onConfirm={() => {
          if (!target) return;
          submit({
            intent: target.intent, reason,
            ...(target.intent === "cancelRequisition" ? { requisitionId: target.id } : { requestLineId: target.id }),
          });
          setTarget(null); setReason("");
        }}>
        <p className="mb-2">Batalkan {target?.label}?</p>
        <Input placeholder="Alasan" aria-label="Alasan" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Dialog>
    </div>
  );
}
