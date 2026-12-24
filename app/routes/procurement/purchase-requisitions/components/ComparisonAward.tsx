
import React, { useMemo, useState } from "react";
import { Button } from "~/components/horizon-ui-kit";
import {
  Panel,
  Avatar,
} from "~/components/horizon-ui-kit/components/Containers";
import { DataTable } from "~/components/horizon-ui-kit/components/DataTable";
import {
  Badge,
  MessageStrip,
  ProgressBar,
} from "~/components/horizon-ui-kit/components/Feedback";
import {
  Input,
  Label,
} from "~/components/horizon-ui-kit/components/Field";
import { Icon } from "~/components/horizon-ui-kit/components/Icon";
import type { BiddingData } from "~/.server/procurement/bidding.server";
import { amount, Table, Tag, type Can, type Send } from "./bidding-shared";
import { Check, CheckCircle, FileText, Scale, SendIcon, TrendingDown } from "lucide-react";

type Change = { target: { value: string } };

const VENDOR_COLORS = [
  { bg: "#EBF8FF", color: "#0070F2" },
  { bg: "#F3EFFF", color: "#7256B5" },
  { bg: "#EAF7F0", color: "#18864B" },
  { bg: "#FFF5E5", color: "#B7791F" },
  { bg: "#FDEEEF", color: "#C43D4B" },
];

function VendorAvatar({
  name,
  index,
}: {
  name: string;
  index: number;
}) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const color = VENDOR_COLORS[index % VENDOR_COLORS.length];

  return (
    <Avatar
      initials={initials || "V"}
      title={name}
    />
  );
}

function Metric({
  title,
  value,
  description,
  icon,
}: {
  title: string;
  value: React.ReactNode;
  description: string;
  icon: any;
}) {

 
  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-[#556B82]">{title}</p>
          <div className="mt-2 text-xl font-bold text-[#1D2D3E]">
            {value}
          </div>
          <p className="mt-1 text-xs text-[#718096]">{description}</p>
        </div>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EBF8FF] text-[#0070F2]">
          {icon}
        </div>
      </div>
    </Panel>
  );
}

function VendorCard({
  vendor,
  index,
  currency,
  lowest,
  selectable,
  remarks,
  busy,
  onSelect,
}: {
  vendor: BiddingData["comparison"][number];
  index: number;
  currency: string;
  lowest: boolean;
  selectable: boolean;
  remarks: string;
  busy: boolean;
  onSelect: () => void;
}) {
  return (
    <Panel>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <VendorAvatar name={vendor.vendorName} index={index} />
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-[#1D2D3E]">
                {vendor.vendorName}
              </h3>
              <p className="mt-1 text-xs text-[#556B82]">
                {vendor.number} · Rev {vendor.revision}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1">
            {lowest && <Badge tone="ok">Lowest Offer</Badge>}
            {vendor.eligible ? (
              <Badge tone="ok">Eligible</Badge>
            ) : (
              <Badge tone="err">Not Eligible</Badge>
            )}
          </div>
        </div>

        <div className="rounded-lg bg-[#F5F6F7] p-3">
          <p className="text-xs text-[#556B82]">
            Normalized Total · {currency}
          </p>
          <p className="mt-1 break-words text-xl font-bold text-[#0070F2]">
            {amount(vendor.normalized, currency)}
          </p>
          <p className="mt-2 text-xs text-[#718096]">
            Original: {amount(vendor.amount, vendor.currency)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-[#718096]">Delivery</p>
            <p className="mt-1 text-sm font-semibold text-[#1D2D3E]">
              {vendor.deliveryDays == null
                ? "—"
                : `${vendor.deliveryDays} hari`}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#718096]">Payment Terms</p>
            <p className="mt-1 text-sm font-semibold text-[#1D2D3E]">
              {vendor.paymentTerm || "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#718096]">Valid Until</p>
            <p className="mt-1 text-sm font-semibold text-[#1D2D3E]">
              {vendor.validUntil || "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#718096]">Exchange Rate</p>
            <p className="mt-1 text-sm font-semibold text-[#1D2D3E]">
              {vendor.exchangeRate}
            </p>
          </div>
        </div>

        {!vendor.eligible && (
          <MessageStrip tone="err">
            <div>
              <p className="font-semibold">Quotation tidak memenuhi syarat</p>
              <ul className="mt-1 list-inside list-disc">
                {vendor.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          </MessageStrip>
        )}

        {selectable && (
          <div className="border-t border-[#E5E8EB] pt-3">
            <Button
              variant="emph"
              small
              disabled={busy || !vendor.eligible || !remarks.trim()}
              onClick={onSelect}
            >
              <Check/>
              Select as Award
            </Button>
          </div>
        )}
      </div>
    </Panel>
  );
}

export function Comparison({
  data,
  can,
  send,
  busy,
  status,
}: {
  data: BiddingData;
  can: Can;
  send: Send;
  busy: boolean;
  status: string;
}) {
  const [remarks, setRemarks] = useState("");
  const vendors = data.comparison;

  const selectable =
    data.closed &&
    status === "APPROVED" &&
    !data.awards.some((a) => a.active) &&
    can("select_award");

  const eligible = useMemo(
    () => vendors.filter((vendor) => vendor.eligible),
    [vendors],
  );

  const lowest = useMemo(() => {
    if (!eligible.length) return null;

    return eligible.reduce((a, b) =>
      Number(a.normalized) <= Number(b.normalized) ? a : b,
    );
  }, [eligible]);

  const highest = useMemo(() => {
    if (!eligible.length) return null;

    return eligible.reduce((a, b) =>
      Number(a.normalized) >= Number(b.normalized) ? a : b,
    );
  }, [eligible]);

  const difference =
    lowest && highest
      ? Number(highest.normalized) - Number(lowest.normalized)
      : null;

  if (!can("view_comparison")) {
    return (
      <MessageStrip tone="warn">
        Anda tidak memiliki akses untuk melihat quotation comparison.
      </MessageStrip>
    );
  }

  if (!vendors.length) {
    return (
      <Panel title="Quotation Comparison">
        <div className="py-8 text-center">
          <FileText/>
          <p className="mt-3 text-sm font-semibold text-[#1D2D3E]">
            Belum ada quotation
          </p>
          <p className="mt-1 text-xs text-[#556B82]">
            Quotation vendor akan ditampilkan setelah Purchasing memasukkan
            penawaran.
          </p>
        </div>
      </Panel>
    );
  }

  return (
    <div className="hz-root space-y-6">
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#1D2D3E]">
              Quotation Comparison
            </h2>
            <p className="mt-1 text-sm text-[#556B82]">
              Evaluasi harga dan commercial terms antar vendor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {data.closed ? (
              <Badge tone="ok">Bidding Closed</Badge>
            ) : (
              <Badge tone="warn">Bidding Open</Badge>
            )}
            {status === "APPROVED" ? (
              <Badge tone="info">PRQ Approved</Badge>
            ) : (
              <Badge tone="warn">{status}</Badge>
            )}
          </div>
        </div>
      </div>

      {/* Summary */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          title="Total Quotations"
          value={vendors.length}
          description="Quotation tersedia"
          icon={<FileText/>}
        />
        <Metric
          title="Eligible Quotations"
          value={`${eligible.length} / ${vendors.length}`}
          description="Memenuhi persyaratan PRQ"
          icon={<CheckCircle/>}
        />
        <Metric
          title="Lowest Offer"
          value={
            lowest
              ? amount(lowest.normalized, data.prqCurrency)
              : "—"
          }
          description={lowest?.vendorName || "Belum ada quotation eligible"}
          icon={<TrendingDown/>}
        />
        <Metric
          title="Price Difference"
          value={
            difference !== null
              ? amount(difference, data.prqCurrency)
              : "—"
          }
          description="Selisih penawaran eligible"
          icon={<Scale/>}
        />
      </section>

      {/* Process Status */}
      {!data.closed && (
        <MessageStrip tone="warn">
          Bidding masih terbuka. Anda dapat melakukan evaluasi awal, tetapi
          pemilihan Award hanya dapat dilakukan setelah bidding ditutup.
        </MessageStrip>
      )}

      {data.closed && status !== "APPROVED" && (
        <MessageStrip tone="warn">
          PRQ belum Approved. Pemilihan vendor belum dapat dilakukan.
        </MessageStrip>
      )}

      {data.closed && status === "APPROVED" && !eligible.length && (
        <MessageStrip tone="err">
          Tidak ada quotation eligible. Periksa kembali kelengkapan penawaran
          dan persyaratan seluruh item PRQ.
        </MessageStrip>
      )}

        {/* Decision */}
      {selectable && (
        <Panel title="Evaluation Decision">
          <div className="space-y-3">
            <MessageStrip tone="info">
              Pemilihan vendor merupakan keputusan Purchasing. Lowest Offer
              hanya merupakan referensi evaluasi dan bukan penetapan pemenang
              otomatis.
            </MessageStrip>

            <div>
              <Label required>Evaluation Remarks</Label>
              <Input
                placeholder="Masukkan alasan pemilihan vendor..."
                value={remarks}
                onChange={(e: Change) => setRemarks(e.target.value)}
              />
              <p className="mt-1 text-xs text-[#718096]">
                Alasan keputusan akan disimpan pada dokumen Award.
              </p>
            </div>
          </div>
        </Panel>
      )}


      {/* Vendor Offers */}
      <section className="space-y-3">
        <div>
          <h3 className="text-sm font-bold text-[#1D2D3E]">
            Vendor Offers
          </h3>
          <p className="mt-1 text-xs text-[#556B82]">
            Ringkasan penawaran dan evaluasi kelayakan setiap vendor.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {vendors.map((vendor, index) => (
            <VendorCard
              key={vendor.quotationId}
              vendor={vendor}
              index={index}
              currency={data.prqCurrency}
              lowest={lowest?.quotationId === vendor.quotationId}
              selectable={selectable}
              remarks={remarks}
              busy={busy}
              onSelect={() =>
                send(
                  "createAward",
                  {
                    quotationId: vendor.quotationId,
                    remarks,
                  },
                  `Tetapkan ${vendor.vendorName} sebagai pemenang?`,
                )
              }
            />
          ))}
        </div>
      </section>

    
      {data.awards.some((a) => a.active) && (
        <MessageStrip tone="info">
          PRQ telah memiliki Award aktif. Pemilihan vendor baru tidak tersedia
          selama Award tersebut masih aktif.
        </MessageStrip>
      )}

      {/* Line Comparison */}
      <Panel title="Item Price Comparison">
        <p className="mb-4 text-xs text-[#556B82]">
          Perbandingan harga berdasarkan quantity yang diminta pada PRQ.
        </p>

        <div className="overflow-x-auto">
          <Table
            head={[
              "Item / Description",
              "Qty",
              "UOM",
              ...vendors.flatMap((v) => [
                `${v.vendorName} · Unit Price`,
                `${v.vendorName} · Total`,
              ]),
            ]}
          >
            {data.lines.map((line, index) => (
              <tr key={line.id}>
                <td className="sticky left-0 bg-white">
                  <div>
                    <span className="text-xs text-[#718096]">
                      Line {line.lineNumber}
                    </span>
                    <p className="font-semibold text-[#1D2D3E]">
                      {line.description}
                    </p>
                  </div>
                </td>
                <td className="text-right">{line.quantity}</td>
                <td>{line.uom}</td>
                {vendors.flatMap((vendor) => {
                  // Existing data contract does not expose line identifier
                  // in the provided snippet; retain original index mapping.
                  const quotationLine = vendor.lines[index];

                  return [
                    <td
                      key={`${vendor.quotationId}-unit-${line.id}`}
                      className="text-right whitespace-nowrap"
                    >
                      {quotationLine
                        ? amount(quotationLine.unitPrice, vendor.currency)
                        : "—"}
                    </td>,
                    <td
                      key={`${vendor.quotationId}-total-${line.id}`}
                      className="text-right whitespace-nowrap"
                    >
                      {quotationLine
                        ? amount(quotationLine.total, vendor.currency)
                        : "Not Offered"}
                    </td>,
                  ];
                })}
              </tr>
            ))}
          </Table>
        </div>
      </Panel>

      {/* Commercial Terms */}
      <Panel title="Commercial Terms Comparison">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-sm">
            <thead>
              <tr>
                <th className="px-3 py-3 text-left text-xs font-semibold text-[#556B82]">
                  Commercial Terms
                </th>
                {vendors.map((vendor) => (
                  <th
                    key={vendor.quotationId}
                    className="px-3 py-3 text-center text-xs font-semibold text-[#1D2D3E]"
                  >
                    {vendor.vendorName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                {
                  label: "Quotation / Revision",
                  get: (v: (typeof vendors)[number]) =>
                    `${v.number} · Rev ${v.revision}`,
                },
                {
                  label: "Currency / Exchange Rate",
                  get: (v: (typeof vendors)[number]) =>
                    `${v.currency} @ ${v.exchangeRate}`,
                },
                {
                  label: "Delivery Lead Time",
                  get: (v: (typeof vendors)[number]) =>
                    v.deliveryDays == null ? "—" : `${v.deliveryDays} hari`,
                },
                {
                  label: "Payment Terms",
                  get: (v: (typeof vendors)[number]) => v.paymentTerm || "—",
                },
                {
                  label: "Valid Until",
                  get: (v: (typeof vendors)[number]) => v.validUntil || "—",
                },
                {
                  label: "Discount",
                  get: (v: (typeof vendors)[number]) =>
                    amount(v.discount, v.currency),
                },
                {
                  label: "Tax",
                  get: (v: (typeof vendors)[number]) =>
                    amount(v.tax, v.currency),
                },
                {
                  label: "Grand Total",
                  get: (v: (typeof vendors)[number]) =>
                    amount(v.amount, v.currency),
                },
                {
                  label: `Normalized (${data.prqCurrency})`,
                  get: (v: (typeof vendors)[number]) =>
                    amount(v.normalized, data.prqCurrency),
                },
              ].map((item) => (
                <tr key={item.label}>
                  <td className="px-3 py-3 text-xs font-semibold text-[#556B82]">
                    {item.label}
                  </td>
                  {vendors.map((vendor) => (
                    <td
                      key={vendor.quotationId}
                      className="px-3 py-3 text-center text-xs text-[#1D2D3E]"
                    >
                      {item.get(vendor)}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className="px-3 py-3 text-xs font-semibold text-[#556B82]">
                  Eligibility
                </td>
                {vendors.map((vendor) => (
                  <td
                    key={vendor.quotationId}
                    className="px-3 py-3 text-center"
                  >
                    {vendor.eligible ? (
                      <Badge tone="ok">Eligible</Badge>
                    ) : (
                      <Badge tone="err">Not Eligible</Badge>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>

      <MessageStrip tone="info">
        Normalized total menggunakan exchange-rate snapshot pada quotation.
        Sistem tidak memilih pemenang secara otomatis.
      </MessageStrip>
    </div>
  );
}

export function Award({
  data,
  can,
  send,
  busy,
}: {
  data: BiddingData;
  can: Can;
  send: Send;
  busy: boolean;
}) {
  const [reason, setReason] = useState("");
  const active = data.awards.find((a) => a.active);

  const canSubmit =
    active?.status === "DRAFT" && can("submit_award");

  const canCancel =
    !!active &&
    active.status !== "PENDING_APPROVAL" &&
    can("cancel_award");

  return (
    <div className="hz-root space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1D2D3E]">
            Award Management
          </h2>
          <p className="mt-1 text-sm text-[#556B82]">
            Penetapan vendor dan riwayat Award.
          </p>
        </div>

        {active ? (
          <Badge tone="ok">Active Award</Badge>
        ) : (
          <Badge tone="none">No Active Award</Badge>
        )}
      </div>

      {/* Active Award */}
      {active ? (
        <Panel title="Current Award">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <Avatar
                  initials={active.vendorName
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join("")
                    .toUpperCase()}
                  title={active.vendorName}
                />
                <div>
                  <h3 className="text-base font-bold text-[#1D2D3E]">
                    {active.vendorName}
                  </h3>
                  <p className="mt-1 text-xs text-[#556B82]">
                    {active.quotationNumber} · Rev {active.revision}
                  </p>
                </div>
              </div>

              <Tag value={active.status} />
            </div>

            <div className="rounded-lg bg-[#F5F6F7] p-4">
              <p className="text-xs text-[#556B82]">
                Award Grand Total
              </p>
              <p className="mt-1 break-words text-2xl font-bold text-[#0070F2]">
                {amount(active.grandTotal, active.currency)}
              </p>
              <p className="mt-1 text-xs text-[#718096]">
                Exchange Rate: {active.exchangeRate}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs text-[#718096]">Award Date</p>
                <p className="mt-1 text-sm font-semibold text-[#1D2D3E]">
                  {active.awardedAt || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#718096]">Awarded By</p>
                <p className="mt-1 text-sm font-semibold text-[#1D2D3E]">
                  {active.awardedBy || "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#718096]">Quotation</p>
                <p className="mt-1 text-sm font-semibold text-[#1D2D3E]">
                  {active.quotationNumber}
                </p>
              </div>
            </div>

            {active.remarks && (
              <div>
                <Label>Evaluation Remarks</Label>
                <p className="text-sm leading-6 text-[#1D2D3E]">
                  {active.remarks}
                </p>
              </div>
            )}

            {active.status === "PENDING_APPROVAL" && (
              <MessageStrip tone="warn">
                Award sedang menunggu approval. Proses pembuatan PO harus
                menunggu persetujuan.
              </MessageStrip>
            )}

            {active.status === "APPROVED" && (
              <MessageStrip tone="ok">
                Award telah disetujui. Proses pembuatan Purchase Order dapat
                dilanjutkan sesuai alokasi quantity.
              </MessageStrip>
            )}

            {active.cancelReason && (
              <MessageStrip tone="err">
                Cancellation Reason: {active.cancelReason}
              </MessageStrip>
            )}

            {(canSubmit || canCancel) && (
              <div className="flex flex-wrap items-end gap-3 border-t border-[#E5E8EB] pt-4">
                {canSubmit && (
                  <Button
                    variant="emph"
                    small
                    disabled={busy}
                    onClick={() =>
                      send("submitAward", {}, "Submit Award?")
                    }
                  >
                    <SendIcon />
                    Submit Award
                  </Button>
                )}

                {canCancel && (
                  <div className="flex min-w-[240px] flex-1 flex-wrap items-end gap-2">
                    <div className="min-w-[200px] flex-1">
                      <Label required>Cancellation Reason</Label>
                      <Input
                        placeholder="Masukkan alasan pembatalan..."
                        value={reason}
                        onChange={(e: Change) => setReason(e.target.value)}
                      />
                    </div>
                    <Button
                      variant="reject"
                      small
                      disabled={busy || !reason.trim()}
                      onClick={() =>
                        send(
                          "cancelAward",
                          { reason },
                          "Batalkan Award ini?",
                        )
                      }
                    >
                      <Icon name="delete" />
                      Cancel Award
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </Panel>
      ) : (
        <Panel title="Current Award">
          <div className="py-7 text-center">
            <FileText/>
            <p className="mt-3 text-sm font-semibold text-[#1D2D3E]">
              Belum ada Award aktif
            </p>
            <p className="mt-1 text-xs text-[#556B82]">
              Award akan ditampilkan setelah Purchasing menetapkan vendor
              pemenang.
            </p>
          </div>
        </Panel>
      )}

      {/* Award History */}
      <Panel title="Award History">
        <p className="mb-4 text-xs text-[#556B82]">
          Riwayat penetapan vendor, termasuk Award yang sudah dibatalkan.
        </p>

        <div className="overflow-x-auto">
          <Table
            head={[
              "Vendor",
              "Quotation",
              "Rev",
              "Total",
              "Rate",
              "Status",
              "Tanggal",
              "Oleh",
              "Catatan",
            ]}
            empty={!data.awards.length}
          >
            {data.awards.map((award) => (
              <tr key={award.id}>
                <td>
                  <div className="flex items-center gap-2">
                    <Avatar
                      initials={award.vendorName
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((part) => part[0])
                        .join("")
                        .toUpperCase()}
                      title={award.vendorName}
                    />
                    <div>
                      <p className="font-semibold text-[#1D2D3E]">
                        {award.vendorName}
                      </p>
                      {award.active && (
                        <Badge tone="ok">Current</Badge>
                      )}
                    </div>
                  </div>
                </td>
                <td>{award.quotationNumber}</td>
                <td>{award.revision}</td>
                <td className="text-right">
                  {amount(award.grandTotal, award.currency)}
                </td>
                <td>{award.exchangeRate}</td>
                <td>
                  <Tag value={award.status} />
                </td>
                <td>{award.awardedAt || "—"}</td>
                <td>{award.awardedBy || "—"}</td>
                <td>
                  <div className="max-w-[220px] whitespace-normal">
                    {award.remarks || "—"}
                    {award.cancelReason && (
                      <p className="mt-1 text-xs text-[#BB0000]">
                        Cancelled: {award.cancelReason}
                      </p>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        </div>
      </Panel>

      <MessageStrip tone="info">
        Award merupakan dokumen resmi penetapan vendor. Seluruh riwayat tetap
        disimpan untuk kebutuhan audit dan validasi transaksi Purchase Order.
      </MessageStrip>
    </div>
  );
}
