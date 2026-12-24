/**
 * Vendor bidding, quotation, comparison, Award, dan PO dari Award.
 * Semua mutasi: transaksi + lock Company lalu PRQ (urutan lock sama dengan allocation.server).
 */
import { BigNumber } from "bignumber.js";
import { db } from "../../../src/prisma/db";
import { submitForApproval } from "../approval-engine/approval-engine.server";
import type { ApprovalDocumentAdapter } from "../approval-engine/approval-engine.types";
import { PurchaseRequestError } from "./errors";

type Orm = typeof db.orm;
const p = db.orm.public;
const AWARD_TYPE = "PURCHASE_REQUISITION_AWARD" as const;
const BIDDABLE = ["APPROVED", "PARTIALLY_CONVERTED", "CONVERTED"];

// ---------------------------------------------------------------- helpers
const fail = (message: string, code = "INVALID"): never => {
  throw new PurchaseRequestError(message, code);
};
const num = (v: unknown) => new BigNumber(String(v ?? 0));
const dec = (v: BigNumber) => new BigNumber(v.toFixed(6));
const text = (v: BigNumber) => v.toFixed(6);
const day = (v: unknown): string | null =>
  v ? (v instanceof Date ? v.toISOString() : String(v)).slice(0, 10) : null;
const today = () => new Date().toISOString().slice(0, 10);
const prorate = (total: BigNumber, part: BigNumber, whole: BigNumber) =>
  whole.isZero()
    ? num(0)
    : new BigNumber(total.times(part).div(whole).toFixed(6));

function parseAmount(value: string, label: string, positive = false) {
  const raw = String(value ?? "")
    .trim()
    .replace(",", ".");
  if (!/^\d{1,15}(\.\d{1,8})?$/.test(raw))
    fail(`${label} harus berupa angka yang valid.`);
  const n = num(raw);
  if (positive && !n.gt(0)) fail(`${label} harus lebih besar dari nol.`);
  return n;
}
function parseDate(value: string, label: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value)))
    fail(`${label} wajib diisi dengan tanggal valid.`);
  return value;
}
function nextNumber(prefix: string, existing: string[]) {
  const max = existing.reduce((n, value) => {
    if (!value.startsWith(prefix)) return n;
    const parsed = Number.parseInt(value.slice(prefix.length), 10);
    return Number.isSafeInteger(parsed) ? Math.max(n, parsed) : n;
  }, 0);
  return `${prefix}${String(max + 1).padStart(5, "0")}`;
}

async function locked<T>(
  companyId: string,
  requisitionId: string,
  work: (
    orm: Orm,
    header: Awaited<ReturnType<typeof findHeader>>,
  ) => Promise<T>,
) {
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as Orm;
    if (
      !(await orm.public.Company.where({ id: companyId }).forUpdate().first())
    )
      fail("Company tidak ditemukan.", "NOT_FOUND");
    if (
      !(await orm.public.PurchaseRequisition.where({
        id: requisitionId,
        companyId,
      })
        .forUpdate()
        .first())
    )
      fail("Purchase Requisition tidak ditemukan.", "NOT_FOUND");
    return work(orm, await findHeader(orm, companyId, requisitionId));
  });
}
async function findHeader(orm: Orm, companyId: string, id: string) {
  const header = await orm.public.PurchaseRequisition.where({
    id,
    companyId,
  }).first();
  return header ?? fail("Purchase Requisition tidak ditemukan.", "NOT_FOUND");
}
function assertBidding(header: { status: string; sourcingMethod: string }) {
  if (header.sourcingMethod !== "BIDDING")
    fail("PRQ tidak memakai metode sourcing BIDDING.");
  if (!BIDDABLE.includes(header.status))
    fail("Bidding hanya dapat diproses setelah PRQ berstatus APPROVED.");
}
const activeAward = (orm: Orm, requisitionId: string) =>
  orm.public.PurchaseRequisitionAward.where({
    activeRequisitionId: requisitionId,
  }).first();
async function assertOpen(
  orm: Orm,
  header: {
    id: string;
    status: string;
    sourcingMethod: string;
    biddingClosedAt: unknown;
  },
) {
  assertBidding(header);
  if (header.biddingClosedAt)
    fail("Bidding sudah ditutup. Buka kembali bidding untuk mengubah data.");
  if (await activeAward(orm, header.id))
    fail("PRQ sudah memiliki Award aktif; data bidding dikunci.", "CONFLICT");
}
async function activeLines(orm: Orm, requisitionId: string) {
  const lines = await orm.public.PurchaseRequisitionLine.where({
    requisitionId,
  }).all();
  return lines
    .filter((l) => l.status !== "CANCELLED")
    .sort((a, b) => a.lineNumber - b.lineNumber);
}
async function audit(
  orm: Orm,
  userId: string,
  requisitionId: string,
  action: string,
  description: string,
  values?: Record<string, unknown>,
) {
  await orm.public.AuditLog.create({
    userId,
    action,
    module: "procurement.bidding",
    entityName: "PurchaseRequisition",
    entityId: requisitionId,
    description,
    newValues: values ? JSON.parse(JSON.stringify(values)) : null,
  });
}

// ---------------------------------------------------------------- bidding vendors
export async function addBiddingVendor(
  companyId: string,
  userId: string,
  requisitionId: string,
  vendorId: string,
  remarks = "",
) {
  await locked(companyId, requisitionId, async (orm, header) => {
    await assertOpen(orm, header);
    const vendor = await orm.public.Vendor.where({
      id: vendorId,
      companyId,
      isActive: true,
    }).first();
    if (!vendor) return fail("Vendor tidak valid atau tidak aktif.");
    const existing = await orm.public.PurchaseRequisitionBiddingVendor.where({
      requisitionId,
      vendorId,
    }).first();
    if (existing && existing.status !== "CANCELLED")
      fail("Vendor sudah terdaftar pada bidding ini.", "CONFLICT");
    const data = {
      status: "INVITED" as const,
      invitedAt: new Date(),
      respondedAt: null,
      remarks: remarks.trim() || null,
    };
    if (existing)
      await orm.public.PurchaseRequisitionBiddingVendor.where({
        id: existing.id,
      }).updateFirst(data);
    else
      await orm.public.PurchaseRequisitionBiddingVendor.create({
        requisitionId,
        vendorId,
        ...data,
      });
    await audit(
      orm,
      userId,
      requisitionId,
      "VENDOR_INVITED",
      `Vendor ${vendor.vendorName} ditambahkan ke bidding.`,
      { vendorId },
    );
  });
}

const PARTICIPATION = [
  "INVITED",
  "INTERESTED",
  "DECLINED",
  "NO_RESPONSE",
  "CANCELLED",
] as const;
export type Participation = (typeof PARTICIPATION)[number];

/** CANCELLED = "Remove Vendor": histori undangan tetap disimpan. */
export async function updateParticipation(
  companyId: string,
  userId: string,
  requisitionId: string,
  biddingVendorId: string,
  status: string,
  remarks?: string,
) {
  if (!PARTICIPATION.includes(status as Participation))
    fail("Status partisipasi tidak valid.");
  await locked(companyId, requisitionId, async (orm, header) => {
    await assertOpen(orm, header);
    const row = await orm.public.PurchaseRequisitionBiddingVendor.where({
      id: biddingVendorId,
      requisitionId,
    }).first();
    if (!row) return fail("Vendor bidding tidak ditemukan.", "NOT_FOUND");
    await orm.public.PurchaseRequisitionBiddingVendor.where({
      id: row.id,
    }).updateFirst({
      status: status as Participation,
      respondedAt:
        status === "INTERESTED" || status === "DECLINED"
          ? new Date()
          : row.respondedAt,
      remarks: remarks?.trim() || row.remarks,
    });
    await audit(
      orm,
      userId,
      requisitionId,
      "PARTICIPATION_CHANGED",
      `Status vendor: ${row.status} → ${status}.`,
      { vendorId: row.vendorId, from: row.status, to: status },
    );
  });
}

export async function setBiddingClosed(
  companyId: string,
  userId: string,
  requisitionId: string,
  closed: boolean,
) {
  await locked(companyId, requisitionId, async (orm, header) => {
    assertBidding(header);
    if (await activeAward(orm, requisitionId))
      fail(
        "Tidak dapat mengubah bidding yang sudah memiliki Award aktif.",
        "CONFLICT",
      );
    if (closed === Boolean(header.biddingClosedAt))
      fail("Status bidding sudah berubah. Muat ulang halaman.", "CONFLICT");
    if (
      closed &&
      !(await orm.public.VendorQuotation.where({
        requisitionId,
        status: "SUBMITTED",
        isCurrent: true,
      }).first())
    )
      fail(
        "Minimal satu quotation berstatus SUBMITTED diperlukan untuk menutup bidding.",
      );
    await orm.public.PurchaseRequisition.where({
      id: requisitionId,
    }).updateFirst({ biddingClosedAt: closed ? new Date() : null });
    await audit(
      orm,
      userId,
      requisitionId,
      closed ? "BIDDING_CLOSED" : "BIDDING_REOPENED",
      closed ? "Bidding ditutup." : "Bidding dibuka kembali.",
    );
  });
}

// ---------------------------------------------------------------- quotations
export type QuotationLineInput = {
  requisitionLineId: string;
  quantity: string;
  unitPrice: string;
  discountAmount: string;
  taxAmount: string;
  deliveryDate?: string;
  remarks?: string;
};
export type QuotationInput = {
  vendorId: string;
  vendorReference: string;
  quotationDate: string;
  validUntil: string;
  currencyId: string;
  exchangeRate: string;
  paymentTermId: string;
  deliveryDays: string;
  description: string;
  lines: QuotationLineInput[];
};

/** Kurs vendor → currency PRQ. Input manual menang; jika kosong ambil tabel ExchangeRate per tanggal quotation. */
async function resolveRate(
  orm: Orm,
  from: string,
  to: string,
  date: string,
  manual: string,
) {
  if (from === to) return { rate: num(1), rateDate: date };
  if (manual.trim())
    return { rate: parseAmount(manual, "Exchange Rate", true), rateDate: date };
  const rows = await orm.public.ExchangeRate.where({
    fromCurrencyId: from,
    toCurrencyId: to,
  }).all();
  const best = rows
    .filter((r) => day(r.effectiveDate)! <= date)
    .sort((a, b) =>
      day(b.effectiveDate)!.localeCompare(day(a.effectiveDate)!),
    )[0];
  if (!best)
    return fail(
      "Exchange rate belum tersedia untuk currency tersebut. Isi Exchange Rate secara manual.",
    );
  return { rate: num(best.exchangeRate), rateDate: day(best.effectiveDate)! };
}

async function buildQuotation(
  orm: Orm,
  companyId: string,
  header: { id: string; currencyId: string },
  input: QuotationInput,
) {
  const quotationDate = parseDate(input.quotationDate, "Quotation Date");
  const validUntil = input.validUntil
    ? parseDate(input.validUntil, "Valid Until")
    : null;
  if (validUntil && validUntil < quotationDate)
    fail("Valid Until tidak boleh sebelum Quotation Date.");
  if (
    !(await orm.public.Currency.where({
      id: input.currencyId,
      isActive: true,
    }).first())
  )
    fail("Currency tidak valid.");
  if (
    input.paymentTermId &&
    !(await orm.public.PaymentTerm.where({
      id: input.paymentTermId,
      companyId,
    }).first())
  )
    fail("Payment Term tidak valid.");
  if (input.deliveryDays && !/^\d{1,4}$/.test(input.deliveryDays))
    fail("Delivery lead time harus berupa jumlah hari.");
  const { rate, rateDate } = await resolveRate(
    orm,
    input.currencyId,
    header.currencyId,
    quotationDate,
    input.exchangeRate,
  );
  const prqLines = await activeLines(orm, header.id);
  if (!input.lines.length) fail("Quotation harus memiliki minimal satu baris.");
  if (
    new Set(input.lines.map((l) => l.requisitionLineId)).size !==
    input.lines.length
  )
    fail("Baris PRQ ganda pada quotation.");

  let subtotal = num(0),
    discountTotal = num(0),
    taxTotal = num(0);
  const lines = input.lines.map((line, index) => {
    const source =
      prqLines.find((l) => l.id === line.requisitionLineId) ??
      fail("Baris quotation tidak sesuai PRQ.", "CONFLICT");
    const label = `baris ${source.lineNumber}`;
    const quantity = parseAmount(line.quantity, `Quantity ${label}`, true);
    const unitPrice = parseAmount(line.unitPrice, `Unit Price ${label}`, true);
    const discount = parseAmount(
      line.discountAmount || "0",
      `Discount ${label}`,
    );
    const tax = parseAmount(line.taxAmount || "0", `Tax ${label}`);
    const gross = dec(quantity.times(unitPrice));
    if (discount.gt(gross)) fail(`Discount ${label} melebihi nilai barang.`);
    subtotal = subtotal.plus(gross);
    discountTotal = discountTotal.plus(discount);
    taxTotal = taxTotal.plus(tax);
    return {
      requisitionLineId: source.id,
      lineNumber: index + 1,
      inventoryItemId: source.inventoryItemId,
      description: source.description,
      uomId: source.uomId,
      quantity: dec(quantity),
      unitPrice: dec(unitPrice),
      discountAmount: dec(discount),
      taxAmount: dec(tax),
      lineTotal: dec(gross.minus(discount).plus(tax)),
      deliveryDate: (line.deliveryDate
        ? parseDate(line.deliveryDate, `Delivery Date ${label}`)
        : null) as never,
      remarks: line.remarks?.trim() || null,
    };
  });
  return {
    header: {
      vendorReference: input.vendorReference.trim() || null,
      quotationDate: quotationDate as never,
      validUntil: validUntil as never,
      currencyId: input.currencyId,
      exchangeRate: rate,
      exchangeRateDate: rateDate as never,
      paymentTermId: input.paymentTermId || null,
      deliveryDays: input.deliveryDays ? Number(input.deliveryDays) : null,
      description: input.description.trim() || null,
      subtotal: dec(subtotal),
      discountTotal: dec(discountTotal),
      taxTotal: dec(taxTotal),
      grandTotal: dec(subtotal.minus(discountTotal).plus(taxTotal)),
    },
    lines,
  };
}

const totalsForAudit = (built: Awaited<ReturnType<typeof buildQuotation>>) => ({
  grandTotal: text(built.header.grandTotal),
  exchangeRate: built.header.exchangeRate.toString(),
  lines: built.lines.map((l) => ({
    requisitionLineId: l.requisitionLineId,
    quantity: text(l.quantity),
    unitPrice: text(l.unitPrice),
  })),
});

/** Membuat quotation pertama vendor. Tidak mensyaratkan konfirmasi vendor. */
export async function createQuotation(
  companyId: string,
  userId: string,
  requisitionId: string,
  input: QuotationInput,
) {
  return locked(companyId, requisitionId, async (orm, header) => {
    await assertOpen(orm, header);
    const vendor = await orm.public.Vendor.where({
      id: input.vendorId,
      companyId,
      isActive: true,
    }).first();
    if (!vendor) return fail("Vendor tidak valid atau tidak aktif.");
    if (
      await orm.public.VendorQuotation.where({
        requisitionId,
        vendorId: vendor.id,
      }).first()
    )
      fail(
        "Vendor sudah memiliki quotation. Edit Draft atau buat Revisi.",
        "CONFLICT",
      );
    const built = await buildQuotation(orm, companyId, header, input);
    const all = await orm.public.VendorQuotation.where({ companyId }).all();
    const quotationNumber = nextNumber(
      `VQ-${new Date().getUTCFullYear()}-`,
      all.map((q) => q.quotationNumber),
    );
    const created = await orm.public.VendorQuotation.create({
      companyId,
      requisitionId,
      vendorId: vendor.id,
      quotationNumber,
      revisionNumber: 1,
      isCurrent: true,
      status: "DRAFT",
      ...built.header,
    });
    for (const line of built.lines)
      await orm.public.VendorQuotationLine.create({
        vendorQuotationId: created.id,
        ...line,
      });

    // Vendor yang dicatat manual otomatis masuk daftar bidding.
    const invite = await orm.public.PurchaseRequisitionBiddingVendor.where({
      requisitionId,
      vendorId: vendor.id,
    }).first();
    const received = {
      status: "QUOTATION_RECEIVED" as const,
      respondedAt: new Date(),
    };
    if (invite)
      await orm.public.PurchaseRequisitionBiddingVendor.where({
        id: invite.id,
      }).updateFirst(received);
    else
      await orm.public.PurchaseRequisitionBiddingVendor.create({
        requisitionId,
        vendorId: vendor.id,
        invitedAt: new Date(),
        ...received,
      });
    await audit(
      orm,
      userId,
      requisitionId,
      "QUOTATION_CREATED",
      `${quotationNumber} (${vendor.vendorName}) dicatat.`,
      totalsForAudit(built),
    );
    return created.id;
  });
}

async function currentQuotation(orm: Orm, requisitionId: string, id: string) {
  const q = await orm.public.VendorQuotation.where({ id, requisitionId })
    .forUpdate()
    .first();
  if (!q) return fail("Quotation tidak ditemukan.", "NOT_FOUND");
  if (!q.isCurrent)
    return fail("Hanya revisi terkini yang dapat diproses.", "CONFLICT");
  return q;
}

export async function updateDraftQuotation(
  companyId: string,
  userId: string,
  requisitionId: string,
  quotationId: string,
  input: QuotationInput,
) {
  await locked(companyId, requisitionId, async (orm, header) => {
    await assertOpen(orm, header);
    const q = await currentQuotation(orm, requisitionId, quotationId);
    if (q.status !== "DRAFT")
      fail("Hanya quotation DRAFT yang dapat diedit. Buat revisi.");
    const built = await buildQuotation(orm, companyId, header, input);
    await orm.public.VendorQuotation.where({ id: q.id }).updateFirst(
      built.header,
    );
    // Baris draft belum pernah direferensikan comparison/PO; aman diganti.
    const old = await orm.public.VendorQuotationLine.where({
      vendorQuotationId: q.id,
    }).all();
    for (const line of old)
      await orm.public.VendorQuotationLine.where({ id: line.id }).deleteFirst();
    for (const line of built.lines)
      await orm.public.VendorQuotationLine.create({
        vendorQuotationId: q.id,
        ...line,
      });
    await audit(
      orm,
      userId,
      requisitionId,
      "QUOTATION_UPDATED",
      `${q.quotationNumber} diubah.`,
      totalsForAudit(built),
    );
  });
}

export async function submitQuotation(
  companyId: string,
  userId: string,
  requisitionId: string,
  quotationId: string,
) {
  await locked(companyId, requisitionId, async (orm, header) => {
    await assertOpen(orm, header);
    const q = await currentQuotation(orm, requisitionId, quotationId);
    if (q.status !== "DRAFT") fail("Quotation sudah difinalkan.", "CONFLICT");
    await orm.public.VendorQuotation.where({ id: q.id }).updateFirst({
      status: "SUBMITTED",
    });
    await audit(
      orm,
      userId,
      requisitionId,
      "QUOTATION_SUBMITTED",
      `${q.quotationNumber} difinalkan.`,
    );
  });
}

/** Menyalin revisi terkini menjadi Draft revisi baru. Revisi lama tidak diubah nilainya. */
export async function reviseQuotation(
  companyId: string,
  userId: string,
  requisitionId: string,
  quotationId: string,
) {
  return locked(companyId, requisitionId, async (orm, header) => {
    await assertOpen(orm, header);
    const q = await currentQuotation(orm, requisitionId, quotationId);
    if (q.status !== "SUBMITTED")
      fail("Revisi hanya dibuat dari quotation SUBMITTED.");
    const lines = await orm.public.VendorQuotationLine.where({
      vendorQuotationId: q.id,
    }).all();
    await orm.public.VendorQuotation.where({ id: q.id }).updateFirst({
      isCurrent: false,
    });
    const revisionNumber = q.revisionNumber + 1;
    const created = await orm.public.VendorQuotation.create({
      companyId,
      requisitionId,
      vendorId: q.vendorId,
      quotationNumber: `${q.quotationNumber.replace(/-R\d+$/, "")}-R${revisionNumber}`,
      vendorReference: q.vendorReference,
      revisionNumber,
      isCurrent: true,
      status: "DRAFT",
      quotationDate: today() as never,
      validUntil: q.validUntil,
      currencyId: q.currencyId,
      exchangeRate: q.exchangeRate,
      exchangeRateDate: q.exchangeRateDate,
      subtotal: q.subtotal,
      discountTotal: q.discountTotal,
      taxTotal: q.taxTotal,
      grandTotal: q.grandTotal,
      paymentTermId: q.paymentTermId,
      deliveryDays: q.deliveryDays,
      description: q.description,
      supersedesQuotationId: q.id,
    });
    for (const {
      id: _id,
      createdAt: _createdAt,
      vendorQuotationId: _quotation,
      ...line
    } of lines)
      await orm.public.VendorQuotationLine.create({
        vendorQuotationId: created.id,
        ...line,
      });
    await audit(
      orm,
      userId,
      requisitionId,
      "QUOTATION_REVISED",
      `${created.quotationNumber} dibuat dari ${q.quotationNumber}.`,
    );
    return created.id;
  });
}

// ---------------------------------------------------------------- eligibility & comparison
type ReqLine = Awaited<ReturnType<typeof activeLines>>[number];

async function evaluate(
  orm: Orm,
  companyId: string,
  requisitionId: string,
  prqLines: ReqLine[],
) {
  const quotations = await orm.public.VendorQuotation.where({
    requisitionId,
    companyId,
    isCurrent: true,
  }).all();
  const invites = await orm.public.PurchaseRequisitionBiddingVendor.where({
    requisitionId,
  }).all();
  const vendors = await orm.public.Vendor.where({ companyId }).all();
  const results = [];
  for (const q of quotations) {
    const lines = await orm.public.VendorQuotationLine.where({
      vendorQuotationId: q.id,
    }).all();
    const vendor = vendors.find((v) => v.id === q.vendorId);
    const reasons: string[] = [];
    if (q.status !== "SUBMITTED")
      reasons.push(`Status quotation ${q.status}, belum final.`);
    if (!vendor?.isActive) reasons.push("Vendor tidak aktif.");
    if (invites.find((i) => i.vendorId === q.vendorId)?.status === "CANCELLED")
      reasons.push("Vendor dikeluarkan dari bidding.");
    if (q.validUntil && day(q.validUntil)! < today())
      reasons.push("Quotation sudah kedaluwarsa.");
    const rate = num(q.exchangeRate);
    if (!rate.gt(0)) reasons.push("Exchange rate tidak valid.");
    let amount = num(0),
      discount = num(0),
      tax = num(0);
    const byLine = prqLines.map((req) => {
      const line = lines.find((l) => l.requisitionLineId === req.id);
      if (!line) {
        reasons.push(`Baris ${req.lineNumber} tidak ditawarkan.`);
        return null;
      }
      const offered = num(line.quantity),
        requested = num(req.quantity);
      if (offered.lt(requested))
        reasons.push(
          `Baris ${req.lineNumber}: quantity ${offered} kurang dari ${requested}.`,
        );
      if (line.uomId !== req.uomId)
        reasons.push(`Baris ${req.lineNumber}: UOM berbeda.`);
      if (!num(line.unitPrice).gt(0))
        reasons.push(`Baris ${req.lineNumber}: harga tidak valid.`);
      const covered = BigNumber.min(offered, requested);
      // Nilai dihitung atas quantity yang diminta agar perbandingan setara.
      const lineDiscount = prorate(num(line.discountAmount), covered, offered);
      const lineTax = prorate(num(line.taxAmount), covered, offered);
      const total = dec(covered.times(num(line.unitPrice)))
        .minus(lineDiscount)
        .plus(lineTax);
      amount = amount.plus(total);
      discount = discount.plus(lineDiscount);
      tax = tax.plus(lineTax);
      return {
        line,
        total,
        normalized: dec(total.times(rate)),
        normalizedUnit: dec(num(line.unitPrice).times(rate)),
      };
    });
    results.push({
      quotation: q,
      vendorName: vendor?.vendorName ?? "—",
      byLine,
      reasons,
      eligible: reasons.length === 0 && prqLines.length > 0,
      amount,
      discount,
      tax,
      normalized: dec(amount.times(rate)),
    });
  }
  return results.sort((a, b) => a.vendorName.localeCompare(b.vendorName));
}

// ---------------------------------------------------------------- award
export async function createAward(
  companyId: string,
  userId: string,
  requisitionId: string,
  quotationId: string,
  remarks: string,
) {
  return locked(companyId, requisitionId, async (orm, header) => {
    assertBidding(header);
    if (header.status !== "APPROVED")
      fail("Award hanya dapat dibuat pada PRQ APPROVED.");
    if (!header.biddingClosedAt)
      fail("Tutup bidding sebelum memilih pemenang.");
    if (await activeAward(orm, requisitionId))
      fail("PRQ sudah memiliki Award aktif.", "CONFLICT");
    if (!remarks.trim()) fail("Catatan keputusan wajib diisi.");
    const prqLines = await activeLines(orm, requisitionId);
    const results = await evaluate(orm, companyId, requisitionId, prqLines);
    const winner = results.find((r) => r.quotation.id === quotationId);
    if (!winner)
      return fail(
        "Quotation pemenang harus revisi terkini pada PRQ ini.",
        "CONFLICT",
      );
    if (!winner.eligible)
      fail(`Quotation tidak eligible: ${winner.reasons.join(" ")}`);
    const q = winner.quotation;
    const award = await orm.public.PurchaseRequisitionAward.create({
      requisitionId,
      activeRequisitionId: requisitionId,
      vendorQuotationId: q.id,
      vendorId: q.vendorId,
      awardedAt: new Date(),
      awardedById: userId,
      currencyId: q.currencyId,
      exchangeRate: q.exchangeRate,
      subtotal: dec(winner.amount.plus(winner.discount).minus(winner.tax)),
      discountTotal: dec(winner.discount),
      taxTotal: dec(winner.tax),
      grandTotal: dec(winner.amount),
      remarks: remarks.trim(),
      status: "DRAFT",
    });

    // Snapshot hasil comparison untuk audit.
    const all = await orm.public.QuotationComparison.where({ companyId }).all();
    const comparison = await orm.public.QuotationComparison.create({
      companyId,
      requisitionId,
      comparisonNumber: nextNumber(
        `QC-${new Date().getUTCFullYear()}-`,
        all.map((c) => c.comparisonNumber),
      ),
      comparisonDate: today() as never,
      description: remarks.trim(),
      status: "COMPLETED",
    });
    let lineNumber = 1;
    for (const result of results.filter((r) => r.eligible))
      for (const [index, row] of result.byLine.entries()) {
        if (!row) continue;
        await orm.public.QuotationComparisonLine.create({
          comparisonId: comparison.id,
          requisitionLineId: prqLines[index]!.id,
          vendorQuotationLineId: row.line.id,
          lineNumber: lineNumber++,
          evaluatedUnitPrice: row.normalizedUnit,
          evaluatedAmount: row.normalized,
          isSelected: result.quotation.id === q.id,
        });
      }
    await audit(
      orm,
      userId,
      requisitionId,
      "AWARD_CREATED",
      `Pemenang: ${winner.vendorName} (${q.quotationNumber}). ${remarks.trim()}`,
      {
        awardId: award.id,
        comparisonId: comparison.id,
        evaluation: results.map((r) => ({
          quotation: r.quotation.quotationNumber,
          eligible: r.eligible,
          reasons: r.reasons,
          normalized: text(r.normalized),
        })),
      },
    );
    return award.id;
  });
}

const awardAdapter: ApprovalDocumentAdapter = {
  async load(tx, input) {
    const orm = (tx as { orm: Orm }).orm.public;
    const award = await orm.PurchaseRequisitionAward.where({
      id: input.documentId,
      status: "DRAFT",
    }).first();
    if (!award) return null;
    const requisition = await orm.PurchaseRequisition.where({
      id: award.requisitionId,
      companyId: input.companyId,
    }).first();
    if (!requisition) return null;
    const vendor = await orm.Vendor.where({ id: award.vendorId }).first();
    const lines = await activeLines((tx as { orm: Orm }).orm, requisition.id);
    return {
      companyId: requisition.companyId,
      fields: {
        requisitionNumber: requisition.requisitionNumber,
        costCenterId: requisition.costCenterId,
        vendorId: award.vendorId,
        vendorCode: vendor?.vendorCode,
        currencyId: award.currencyId,
        grandTotal: Number(award.grandTotal),
        estimatedAmount: Number(
          num(award.grandTotal).times(num(award.exchangeRate)),
        ),
        lineCount: lines.length,
      },
    };
  },
};

export async function submitAward(
  companyId: string,
  userId: string,
  requisitionId: string,
) {
  const header = await findHeader(db.orm, companyId, requisitionId);
  const award = await activeAward(db.orm, header.id);
  if (!award || award.status !== "DRAFT")
    return fail("Tidak ada Award DRAFT yang dapat disubmit.", "CONFLICT");
  const result = await submitForApproval({
    companyId,
    actorUserId: userId,
    documentType: AWARD_TYPE,
    documentId: award.id,
    adapter: awardAdapter,
  });
  if (!result.success && result.status !== "CONFLICT")
    return fail(result.message, result.status);
  await locked(companyId, requisitionId, async (orm) => {
    const current = await orm.public.PurchaseRequisitionAward.where({
      id: award.id,
    })
      .forUpdate()
      .first();
    if (!current || current.status !== "DRAFT") return;
    const approved =
      result.success &&
      (result.status === "NOT_REQUIRED" || result.status === "APPROVED");
    await orm.public.PurchaseRequisitionAward.where({
      id: award.id,
    }).updateFirst({
      status: approved ? "APPROVED" : "PENDING_APPROVAL",
      submittedAt: new Date(),
      approvedAt: approved ? new Date() : null,
    });
    await audit(
      orm,
      userId,
      requisitionId,
      "AWARD_SUBMITTED",
      approved
        ? "Award disetujui (tanpa approval wajib)."
        : "Award diajukan untuk approval.",
    );
  });
  return result.success && result.status === "NOT_REQUIRED"
    ? "Award disetujui tanpa approval wajib."
    : "Award berhasil disubmit.";
}

/** Menyamakan status Award dengan cycle Approval Engine terakhir (idempotent). */
export async function syncAwardApprovalOutcome(
  companyId: string,
  awardId: string,
) {
  const award = await p.PurchaseRequisitionAward.where({ id: awardId }).first();
  if (
    !award ||
    (award.status !== "DRAFT" && award.status !== "PENDING_APPROVAL")
  )
    return;
  if (
    !(await p.PurchaseRequisition.where({
      id: award.requisitionId,
      companyId,
    }).first())
  )
    return;
  const cycles = await p.ApprovalCycle.where({
    companyId,
    documentType: AWARD_TYPE,
    documentId: awardId,
  }).all();
  const latest = cycles.sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
  if (!latest) return;
  const next =
    latest.status === "APPROVED"
      ? {
          status: "APPROVED" as const,
          approvedAt: latest.completedAt ?? new Date(),
        }
      : latest.status === "REJECTED"
        ? { status: "REJECTED" as const, activeRequisitionId: null }
        : latest.status === "RETURNED"
          ? { status: "DRAFT" as const }
          : latest.status === "PENDING"
            ? { status: "PENDING_APPROVAL" as const }
            : null;
  if (!next || next.status === award.status) return;
  await p.PurchaseRequisitionAward.where({
    id: awardId,
    status: award.status,
  }).updateFirst(next);
}

export async function cancelAward(
  companyId: string,
  userId: string,
  requisitionId: string,
  reason: string,
) {
  if (!reason.trim()) fail("Alasan pembatalan Award wajib diisi.");
  await locked(companyId, requisitionId, async (orm) => {
    const award = await activeAward(orm, requisitionId);
    if (!award) return fail("Tidak ada Award aktif.", "NOT_FOUND");
    if (
      await orm.public.ApprovalCycle.where({
        companyId,
        documentType: AWARD_TYPE,
        documentId: award.id,
        status: "PENDING",
      }).first()
    )
      fail("Award masih dalam proses approval.", "CONFLICT");
    const orders = await orm.public.PurchaseOrder.where({
      awardId: award.id,
    }).all();
    if (orders.some((o) => o.status !== "CANCELLED"))
      fail("Award sudah memiliki PO dan tidak dapat dibatalkan.", "CONFLICT");
    await orm.public.PurchaseRequisitionAward.where({
      id: award.id,
    }).updateFirst({
      status: "CANCELLED",
      activeRequisitionId: null,
      cancelledAt: new Date(),
      cancelledById: userId,
      cancelReason: reason.trim(),
    });
    await audit(orm, userId, requisitionId, "AWARD_CANCELLED", reason.trim(), {
      awardId: award.id,
    });
  });
}

// ---------------------------------------------------------------- PO from award
type AwardRow = NonNullable<Awaited<ReturnType<typeof activeAward>>>;

async function awardBalance(orm: Orm, award: AwardRow) {
  const prqLines = await activeLines(orm, award.requisitionId);
  const quoted = await orm.public.VendorQuotationLine.where({
    vendorQuotationId: award.vendorQuotationId,
  }).all();
  const orders = (
    await orm.public.PurchaseOrder.where({ awardId: award.id }).all()
  ).filter((o) => o.status !== "CANCELLED");
  const poLines = orders.length
    ? await orm.public.PurchaseOrderLine.where((l) =>
        l.purchaseOrderId.in(orders.map((o) => o.id)),
      ).all()
    : [];
  return prqLines.map((req) => {
    const source =
      quoted.find((l) => l.requisitionLineId === req.id) ??
      fail("Baris quotation pemenang tidak lengkap.", "CONFLICT");
    const used = poLines.filter(
      (l) => l.requisitionLineId === req.id && l.status !== "CANCELLED",
    );
    const sumOf = (key: "quantity" | "discountAmount" | "taxAmount") =>
      used.reduce((s, l) => s.plus(num(l[key])), num(0));
    const awarded = num(req.quantity),
      ordered = sumOf("quantity");
    return {
      req,
      source,
      awarded,
      ordered,
      remaining: awarded.minus(ordered),
      usedDiscount: sumOf("discountAmount"),
      usedTax: sumOf("taxAmount"),
    };
  });
}

export type OrderInput = {
  orderDate: string;
  expectedDate: string;
  idempotencyKey: string;
  lines: { requisitionLineId: string; quantity: string }[];
};

export async function createOrderFromAward(
  companyId: string,
  userId: string,
  requisitionId: string,
  input: OrderInput,
) {
  const orderDate = parseDate(input.orderDate, "Order Date");
  const expectedDate = input.expectedDate
    ? parseDate(input.expectedDate, "Expected Date")
    : null;
  if (expectedDate && expectedDate < orderDate)
    fail("Expected Date tidak boleh sebelum Order Date.");
  if (!input.idempotencyKey)
    fail("Kunci transaksi PO tidak ada. Muat ulang halaman.");
  return locked(companyId, requisitionId, async (orm, header) => {
    const award = await activeAward(orm, requisitionId);
    if (!award || award.status !== "APPROVED")
      return fail("PO hanya dapat dibuat dari Award APPROVED.", "CONFLICT");
    const key = `${award.id}:${input.idempotencyKey}`;
    const duplicate = await orm.public.PurchaseOrder.where({
      idempotencyKey: key,
    }).first();
    if (duplicate) return duplicate.orderNumber;

    const balance = await awardBalance(orm, award);
    const picked = input.lines.filter(
      (l) =>
        l.quantity.trim() !== "" && !num(l.quantity.replace(",", ".")).isZero(),
    );
    if (!picked.length) fail("Isi quantity minimal pada satu baris.");
    if (new Set(picked.map((l) => l.requisitionLineId)).size !== picked.length)
      fail("Baris PO ganda.");

    let subtotal = num(0),
      discountTotal = num(0),
      taxTotal = num(0);
    const lines = picked.map((item, index) => {
      const row =
        balance.find((b) => b.req.id === item.requisitionLineId) ??
        fail("Baris tidak termasuk Award.");
      const quantity = parseAmount(
        item.quantity,
        `Quantity baris ${row.req.lineNumber}`,
        true,
      );
      if (quantity.gt(row.remaining))
        fail(
          `Quantity baris ${row.req.lineNumber} melebihi sisa Award (${row.remaining.toString()}).`,
          "CONFLICT",
        );
      const offered = num(row.source.quantity);
      const last = quantity.eq(row.remaining);
      // PO terakhir mengambil sisa pembulatan agar total PO = total Award.
      const discount = last
        ? prorate(num(row.source.discountAmount), row.awarded, offered).minus(
            row.usedDiscount,
          )
        : prorate(num(row.source.discountAmount), quantity, offered);
      const tax = last
        ? prorate(num(row.source.taxAmount), row.awarded, offered).minus(
            row.usedTax,
          )
        : prorate(num(row.source.taxAmount), quantity, offered);
      const gross = dec(quantity.times(num(row.source.unitPrice)));
      subtotal = subtotal.plus(gross);
      discountTotal = discountTotal.plus(discount);
      taxTotal = taxTotal.plus(tax);
      return {
        lineNumber: index + 1,
        requisitionLineId: row.req.id,
        quotationLineId: row.source.id,
        inventoryItemId: row.req.inventoryItemId,
        description: row.req.description,
        uomId: row.req.uomId,
        quantity: dec(quantity),
        unitPrice: row.source.unitPrice,
        discountAmount: dec(discount),
        taxAmount: dec(tax),
        lineTotal: dec(gross.minus(discount).plus(tax)),
        requiredDate: row.req.requiredDate,
        branchId: row.req.branchId,
        warehouseId: row.req.warehouseId,
      };
    });

    const all = await orm.public.PurchaseOrder.where({ companyId }).all();
    const orderNumber = nextNumber(
      `PO-${new Date().getUTCFullYear()}-`,
      all.map((o) => o.orderNumber),
    );
    const quotation = await orm.public.VendorQuotation.where({
      id: award.vendorQuotationId,
    }).first();
    const order = await orm.public.PurchaseOrder.create({
      companyId,
      vendorId: award.vendorId,
      awardId: award.id,
      idempotencyKey: key,
      costCenterId: header.costCenterId,
      paymentTermId: quotation?.paymentTermId ?? null,
      orderNumber,
      orderDate: orderDate as never,
      expectedDate: expectedDate as never,
      currencyId: award.currencyId,
      exchangeRate: award.exchangeRate,
      subtotal: dec(subtotal),
      discountTotal: dec(discountTotal),
      taxTotal: dec(taxTotal),
      grandTotal: dec(subtotal.minus(discountTotal).plus(taxTotal)),
      status: "DRAFT",
    });
    for (const line of lines)
      await orm.public.PurchaseOrderLine.create({
        purchaseOrderId: order.id,
        ...line,
      });

    const after = await awardBalance(orm, award);
    await orm.public.PurchaseRequisition.where({
      id: requisitionId,
    }).updateFirst({
      status: after.every((b) => !b.remaining.gt(0))
        ? "CONVERTED"
        : "PARTIALLY_CONVERTED",
    });
    await audit(
      orm,
      userId,
      requisitionId,
      "PO_CREATED",
      `${orderNumber} dibuat dari Award.`,
      { orderId: order.id, awardId: award.id },
    );
    return orderNumber;
  });
}

// ---------------------------------------------------------------- read model
/** Data tab bidding; hanya bagian yang diizinkan permission yang dikirim ke browser. */

export async function getBiddingData(
  companyId: string,
  requisitionId: string,
  access: { view: boolean; comparison: boolean },
) {
  const orm = db.orm;
  const header = await findHeader(orm, companyId, requisitionId);
  const awards = (
    await p.PurchaseRequisitionAward.where({ requisitionId }).all()
  ).sort((a, b) => b.awardedAt.getTime() - a.awardedAt.getTime());

  for (const a of awards) {
    if (a.activeRequisitionId) await syncAwardApprovalOutcome(companyId, a.id);
  }

  const [
    prqLines,
    invites,
    quotations,
    vendors,
    currencies,
    terms,
    uoms,
    users,
    orders,
    logs,
    award,
  ] = await Promise.all([
    activeLines(orm, requisitionId),
    p.PurchaseRequisitionBiddingVendor.where({ requisitionId }).all(),
    p.VendorQuotation.where({ requisitionId, companyId }).all(),
    p.Vendor.where({ companyId }).all(),
    p.Currency.where({}).all(),
    p.PaymentTerm.where({ companyId }).all(),
    p.UnitOfMeasure.where({}).all(),
    p.AppUser.where({}).all(),
    awards.length
      ? p.PurchaseOrder.where((o) =>
          o.awardId.in(awards.map((a) => a.id)),
        ).all()
      : Promise.resolve([]),
    p.AuditLog.where({
      module: "procurement.bidding",
      entityName: "PurchaseRequisition",
      entityId: requisitionId,
    }).all(),
    activeAward(orm, requisitionId),
  ]);

  const quotationLines = quotations.length
    ? await p.VendorQuotationLine.where((l) =>
        l.vendorQuotationId.in(quotations.map((q) => q.id)),
      ).all()
    : [];

  const vendorName = (id: string) =>
    vendors.find((v) => v.id === id)?.vendorName ?? "—";
  const currencyCode = (id: string) =>
    currencies.find((c) => c.id === id)?.currencyCode ?? "—";

  const evaluation = access.comparison
    ? await evaluate(orm, companyId, requisitionId, prqLines)
    : [];
  const balance = access.view && award ? await awardBalance(orm, award) : [];

  const phase =
    header.status === "CANCELLED"
      ? "CANCELLED"
      : !BIDDABLE.includes(header.status)
        ? "DRAFT"
        : award?.status === "APPROVED"
          ? "AWARDED"
          : award?.status === "PENDING_APPROVAL"
            ? "PENDING_AWARD_APPROVAL"
            : header.biddingClosedAt
              ? "QUOTATION_EVALUATION"
              : invites.some((i) => i.status !== "CANCELLED")
                ? "BIDDING_OPEN"
                : "PREPARING_BIDDING";

  return {
    phase,
    prqCurrency: currencyCode(header.currencyId),
    prqCurrencyId: header.currencyId,
    biddable:
      header.sourcingMethod === "BIDDING" && BIDDABLE.includes(header.status),
    closed: Boolean(header.biddingClosedAt),
    lines: prqLines.map((l) => ({
      id: l.id,
      lineNumber: l.lineNumber,
      description: l.description,
      quantity: num(l.quantity).toString(),
      uom: String(uoms.find((u) => u.id === l.uomId)?.uomCode ?? "—"),
    })),
    vendorOptions: vendors
      .filter((v) => v.isActive)
      .map((v) => ({ id: v.id, label: `${v.vendorCode} - ${v.vendorName}` })),
    currencies: currencies
      .filter((c) => c.isActive)
      .map((c) => ({ id: c.id, label: String(c.currencyCode) })),
    paymentTerms: terms.map((t) => ({
      id: t.id,
      label: `${t.termCode} - ${t.termName}`,
    })),
    vendors: !access.view
      ? []
      : invites.map((i) => ({
          id: i.id,
          vendorId: i.vendorId,
          name: vendorName(i.vendorId),
          status: String(i.status),
          invitedAt: day(i.invitedAt),
          respondedAt: day(i.respondedAt),
          remarks: i.remarks ?? "",
          hasQuotation: quotations.some((q) => q.vendorId === i.vendorId),
        })),
    quotations: !access.view
      ? []
      : quotations
          .map((q) => ({
            id: q.id,
            vendorId: q.vendorId,
            vendorName: vendorName(q.vendorId),
            number: q.quotationNumber,
            vendorReference: q.vendorReference ?? "",
            revision: q.revisionNumber,
            isCurrent: q.isCurrent,
            status: String(q.status),
            quotationDate: day(q.quotationDate)!,
            validUntil: day(q.validUntil) ?? "",
            currencyId: q.currencyId,
            currency: currencyCode(q.currencyId),
            exchangeRate: num(q.exchangeRate).toString(),
            paymentTermId: q.paymentTermId ?? "",
            deliveryDays: q.deliveryDays == null ? "" : String(q.deliveryDays),
            description: q.description ?? "",
            subtotal: String(q.subtotal),
            discountTotal: String(q.discountTotal),
            taxTotal: String(q.taxTotal),
            grandTotal: String(q.grandTotal),
            lines: quotationLines
              .filter((l) => l.vendorQuotationId === q.id)
              .map((l) => ({
                requisitionLineId: l.requisitionLineId,
                quantity: num(l.quantity).toString(),
                unitPrice: num(l.unitPrice).toString(),
                discountAmount: num(l.discountAmount).toString(),
                taxAmount: num(l.taxAmount).toString(),
                lineTotal: String(l.lineTotal),
                deliveryDate: day(l.deliveryDate) ?? "",
                remarks: l.remarks ?? "",
              })),
          }))
          .sort(
            (a, b) =>
              a.vendorName.localeCompare(b.vendorName) ||
              b.revision - a.revision,
          ),
    comparison: evaluation.map((r) => ({
      quotationId: r.quotation.id,
      vendorName: r.vendorName,
      number: r.quotation.quotationNumber,
      revision: r.quotation.revisionNumber,
      currency: currencyCode(r.quotation.currencyId),
      exchangeRate: num(r.quotation.exchangeRate).toString(),
      deliveryDays: r.quotation.deliveryDays,
      paymentTerm:
        terms.find((t) => t.id === r.quotation.paymentTermId)?.termName ?? "—",
      validUntil: day(r.quotation.validUntil) ?? "—",
      eligible: r.eligible,
      reasons: r.reasons,
      discount: text(r.discount),
      tax: text(r.tax),
      amount: text(r.amount),
      normalized: text(r.normalized),
      lines: r.byLine.map(
        (x) =>
          x && {
            unitPrice: String(x.line.unitPrice),
            quantity: num(x.line.quantity).toString(),
            total: text(x.total),
            normalized: text(x.normalized),
          },
      ),
    })),
    awards: !access.view
      ? []
      : awards.map((a) => {
          const q = quotations.find((x) => x.id === a.vendorQuotationId);
          return {
            id: a.id,
            requisitionId: a.requisitionId,
            vendorQuotationId: a.vendorQuotationId,
            vendorId: a.vendorId,
            currencyId: a.currencyId,
            vendorName: vendorName(a.vendorId),
            quotationNumber: q?.quotationNumber ?? "—",
            revision: q?.revisionNumber ?? 0,
            currency: currencyCode(a.currencyId),
            exchangeRate: num(a.exchangeRate).toString(),
            subtotal: String(a.subtotal),
            discountTotal: String(a.discountTotal),
            taxTotal: String(a.taxTotal),
            grandTotal: String(a.grandTotal),
            status: String(a.status),
            awardedAt: day(a.awardedAt),
            awardedBy:
              users.find((u) => u.id === a.awardedById)?.fullName ?? "—",
            remarks: a.remarks ?? "",
            cancelReason: a.cancelReason ?? "",
            active: Boolean(a.activeRequisitionId),
          };
        }),
    balance: balance.map((b) => {
      const src = b.source as {
        id?: string;
        unitPrice?: unknown;
        discountAmount?: unknown;
        taxAmount?: unknown;
        deliveryDate?: Date | string | null;
      };
      return {
        requisitionLineId: b.req.id,
        quotationLineId: src?.id ?? null,
        inventoryItemId: b.req.inventoryItemId ?? null,
        branchId: b.req.branchId,
        warehouseId: b.req.warehouseId,
        uomId: b.req.uomId,
        lineNumber: b.req.lineNumber,
        description: b.req.description,
        awarded: b.awarded.toString(),
        ordered: b.ordered.toString(),
        remaining: b.remaining.toString(),
        unitPrice: String(src?.unitPrice ?? "0"),
        discountAmount: String(src?.discountAmount ?? "0"),
        taxAmount: String(src?.taxAmount ?? "0"),
        requiredDate: day(src?.deliveryDate) ?? day(b.req.requiredDate) ?? null,
        accountId: null,
        taxCodeId: null,
        shipToAddress: null,
      };
    }),
    orders: !access.view
      ? []
      : orders.map((o) => ({
          id: o.id,
          number: o.orderNumber,
          date: day(o.orderDate),
          vendorName: vendorName(o.vendorId),
          currency: currencyCode(o.currencyId),
          grandTotal: String(o.grandTotal),
          status: String(o.status),
        })),
    activity: !access.view
      ? []
      : logs
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((l) => ({
            id: l.id,
            action: String(l.action),
            description: l.description ?? "",
            at: l.createdAt.toISOString(),
            user: users.find((u) => u.id === l.userId)?.fullName ?? "System",
          })),
  };
}
export type BiddingData = Awaited<ReturnType<typeof getBiddingData>>;
