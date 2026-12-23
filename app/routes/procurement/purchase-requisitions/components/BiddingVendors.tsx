import { useState } from "react";
import { Link } from "react-router";
import { Button } from "~/components/horizon-ui-kit";
import { Input, Select } from "~/components/horizon-ui-kit/components/Field";
import type { BiddingData } from "~/.server/procurement/bidding.server";
import { Table, Tag, type Can, type Send } from "./bidding-shared";

export function BiddingVendors({ data, can, send, busy, onRecord }: {
  data: BiddingData; can: Can; send: Send; busy: boolean; onRecord: (vendorId: string) => void;
}) {
  const [vendorId, setVendorId] = useState("");
  const [remarks, setRemarks] = useState("");
  const open = data.biddable && !data.closed && !data.awards.some((a) => a.active);
  const manage = open && can("manage_bidding");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {manage && (
          <>
            <Select value={vendorId} onChange={(e: { target: { value: string } }) => setVendorId(e.target.value)}>
              <option value="">Pilih vendor</option>
              {data.vendorOptions
                .filter((v) => !data.vendors.some((b) => b.vendorId === v.id && b.status !== "CANCELLED"))
                .map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </Select>
            <Input placeholder="Catatan Purchasing" value={remarks} onChange={(e: { target: { value: string } }) => setRemarks(e.target.value)} />
            <Button small disabled={busy || !vendorId} onClick={() => { send("addVendor", { vendorId, remarks }); setVendorId(""); setRemarks(""); }}>
              Add Vendor
            </Button>
          </>
        )}
        {can("manage_bidding") && data.biddable && !data.awards.some((a) => a.active) && (
          <Button small disabled={busy} onClick={() => data.closed
            ? send("reopenBidding", {}, "Buka kembali bidding?")
            : send("closeBidding", {}, "Tutup bidding? Quotation tidak dapat diubah setelah ditutup.")}>
            {data.closed ? "Reopen Bidding" : "Close Bidding"}
          </Button>
        )}
      </div>
      <Table head={["Vendor", "Status", "Diundang", "Respons", "Catatan", "Tindakan"]} empty={!data.vendors.length}>
        {data.vendors.map((v) => (
          <tr key={v.id}>
            <td><Link className="text-[#0064d9] underline" to={`/master-data/vendors/edit/${v.vendorId}`}>{v.name}</Link></td>
            <td><Tag value={v.status} /></td>
            <td>{v.invitedAt ?? "—"}</td>
            <td>{v.respondedAt ?? "—"}</td>
            <td>{v.remarks || "—"}</td>
            <td className="space-x-1">
              {manage && v.status !== "CANCELLED" && (
                <>
                  <Select aria-label="Status partisipasi" value="" onChange={(e: { target: { value: string } }) =>
                    e.target.value && send("participation", { biddingVendorId: v.id, status: e.target.value })}>
                    <option value="">Ubah status…</option>
                    <option value="INTERESTED">Interested</option>
                    <option value="DECLINED">Declined</option>
                    <option value="NO_RESPONSE">No Response</option>
                  </Select>
                  <Button small variant="reject" disabled={busy}
                    onClick={() => send("participation", { biddingVendorId: v.id, status: "CANCELLED" }, `Keluarkan ${v.name} dari bidding?`)}>
                    Remove
                  </Button>
                </>
              )}
              {open && can("create_quotation") && !v.hasQuotation && v.status !== "CANCELLED" && (
                <Button small onClick={() => onRecord(v.vendorId)}>Record Quotation</Button>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
