/** Intent bidding → permission + pemanggilan service. Hanya dipakai di server. */
import * as bidding from "../../../.server/procurement/bidding.server";

const R = "procurement.purchase_requisitions";
type Ctx = { companyId: string; userId: string; id: string; form: FormData };
const s = (ctx: Ctx, key: string) => String(ctx.form.get(key) ?? "");

import { BigNumber } from "bignumber.js";
import { db } from "../../../../src/prisma/db";
import { assertLocation } from "../../../.server/procurement/location.server";
import { PurchaseRequestError } from "../../../.server/procurement/errors";

export type CreateOrderFromAwardPayload = {
  awardId: string;
  vendorId: string;
  currencyId: string;
  exchangeRate?: string;
  buyerId?: string | null;
  costCenterId?: string | null;
  paymentTermId?: string | null;
  shippingMethodId?: string | null;
  vendorReferenceNumber?: string | null;
  orderDate: string;
  expectedDate?: string | null;
  freightAmount?: string;
  description?: string | null;
  idempotencyKey?: string | null;
  lines: Array<{
    requisitionLineId: string;
    quotationLineId?: string | null;
    inventoryItemId?: string | null;
    branchId: string;
    warehouseId: string;
    uomId: string;
    description: string;
    quantity: string;
    unitPrice: string;
    discountAmount?: string;
    taxAmount?: string;
    requiredDate?: string | null;
    accountId?: string | null;
    taxCodeId?: string | null;
    shipToAddress?: string | null;
  }>;
};

export async function createPurchaseOrderFromAward(
  companyId: string,
  actorUserId: string,
  requisitionId: string,
  payload: CreateOrderFromAwardPayload,
) {
  return db.transaction(async (tx) => {
    const orm = tx.orm as unknown as typeof db.orm;
    const q = orm.public;

    if (payload.idempotencyKey) {
      const existing = await q.PurchaseOrder.where({
        companyId,
        idempotencyKey: payload.idempotencyKey,
      }).first();
      if (existing) return existing.id;
    }

    const award = await q.PurchaseRequisitionAward.where({
      id: payload.awardId,
      requisitionId,
    }).first();
    if (!award || award.status !== "APPROVED") {
      throw new PurchaseRequestError("Award tidak valid atau belum APPROVED.");
    }

    const currency = await q.Currency.where({ id: payload.currencyId }).first();
    if (!currency) throw new PurchaseRequestError("Currency tidak valid.");

    const dp = await q.PurchaseRequisitionDirectPurchase.where({ requisitionId }).first();
    const scale = currency.decimalPlaces ?? 2;
    const round = (v: BigNumber) => v.decimalPlaces(scale, BigNumber.ROUND_HALF_UP);

    let subtotal = new BigNumber(0);
    let discountTotal = new BigNumber(0);
    let taxTotal = new BigNumber(0);

    const computedLines = payload.lines.map((line, idx) => {
      const qty = new BigNumber(String(line.quantity).replace(",", "."));
      if (qty.lte(0)) {
        throw new PurchaseRequestError(`Quantity baris ${idx + 1} harus > 0.`);
      }
      const price = new BigNumber(String(line.unitPrice).replace(",", "."));
      const disc = round(new BigNumber(String(line.discountAmount ?? 0).replace(",", ".")));
      const tax = round(new BigNumber(String(line.taxAmount ?? 0).replace(",", ".")));
      const gross = round(qty.times(price));
      const lineTotal = round(gross.minus(disc).plus(tax));

      subtotal = subtotal.plus(gross);
      discountTotal = discountTotal.plus(disc);
      taxTotal = taxTotal.plus(tax);

      return { ...line, lineNumber: idx + 1, qty, price, disc, tax, lineTotal };
    });

    const freightAmount = round(
      new BigNumber(String(payload.freightAmount ?? 0).replace(",", ".")),
    );
    const grandTotal = round(subtotal.minus(discountTotal).plus(taxTotal).plus(freightAmount));

    const existingOrders = await q.PurchaseOrder.where({ companyId }).all();
    const prefix = `PO-${new Date().getUTCFullYear()}-`;
    const max = existingOrders.reduce((n, row) => {
      const val = row.orderNumber.startsWith(prefix)
        ? Number(row.orderNumber.slice(prefix.length))
        : 0;
      return Number.isSafeInteger(val) ? Math.max(n, val) : n;
    }, 0);

    const po = await q.PurchaseOrder.create({
      companyId,
      vendorId: award.vendorId,
      awardId: award.id,
      directPurchaseId: null,
      idempotencyKey: payload.idempotencyKey || null,
      vendorReferenceNumber: payload.vendorReferenceNumber || null,
      costCenterId: payload.costCenterId || null,
      paymentTermId: payload.paymentTermId || null,
      shippingMethodId: payload.shippingMethodId || null,
      orderNumber: `${prefix}${String(max + 1).padStart(5, "0")}`,
      orderDate: payload.orderDate as never,
      expectedDate: (payload.expectedDate || null) as never,
      currencyId: currency.id,
      exchangeRate: new BigNumber(String(payload.exchangeRate ?? award.exchangeRate ?? 1)),
      subtotal: round(subtotal),
      discountTotal: round(discountTotal),
      taxTotal: round(taxTotal),
      freightAmount,
      grandTotal,
      description: payload.description || null,
      buyerId: payload.buyerId || actorUserId,
      status: "DRAFT",
      revisionNumber: 0,
    });

    for (const line of computedLines) {
      await assertLocation(orm, companyId, line, `baris ${line.lineNumber}`, line.inventoryItemId);
      await q.PurchaseOrderLine.create({
        purchaseOrderId: po.id,
        lineNumber: line.lineNumber,
        requisitionLineId: line.requisitionLineId,
        quotationLineId: line.quotationLineId || null,
        directPurchaseLineId: dp ? null : null,
        inventoryItemId: line.inventoryItemId || null,
        description: line.description,
        quantity: line.qty,
        receivedQuantity: new BigNumber(0),
        returnedQuantity: new BigNumber(0),
        uomId: line.uomId,
        unitPrice: line.price,
        discountAmount: line.disc,
        taxAmount: line.tax,
        lineTotal: line.lineTotal,
        requiredDate: (line.requiredDate || null) as never,
        accountId: line.accountId || null,
        taxCodeId: line.taxCodeId || null,
        status: "OPEN",
        branchId: line.branchId,
        warehouseId: line.warehouseId,
        shipToAddress: line.shipToAddress || null,
      });
    }

    return po.id;
  });
}

function payload<T>(ctx: Ctx): T {
  try {
    return JSON.parse(s(ctx, "payload")) as T;
  } catch {
    throw new Error("Format data tidak valid.");
  }
}

export const biddingActions: Record<
  string,
  { permission: string; run: (ctx: Ctx) => Promise<string> }
> = {
  addVendor: {
    permission: `${R}:manage_bidding`,
    run: async (c) => {
      await bidding.addBiddingVendor(
        c.companyId,
        c.userId,
        c.id,
        s(c, "vendorId"),
        s(c, "remarks"),
      );
      return "Vendor ditambahkan.";
    },
  },
  participation: {
    permission: `${R}:manage_bidding`,
    run: async (c) => {
      await bidding.updateParticipation(
        c.companyId,
        c.userId,
        c.id,
        s(c, "biddingVendorId"),
        s(c, "status"),
      );
      return "Status partisipasi diperbarui.";
    },
  },
  closeBidding: {
    permission: `${R}:manage_bidding`,
    run: async (c) => {
      await bidding.setBiddingClosed(c.companyId, c.userId, c.id, true);
      return "Bidding ditutup.";
    },
  },
  reopenBidding: {
    permission: `${R}:manage_bidding`,
    run: async (c) => {
      await bidding.setBiddingClosed(c.companyId, c.userId, c.id, false);
      return "Bidding dibuka kembali.";
    },
  },
  createQuotation: {
    permission: `${R}:create_quotation`,
    run: async (c) => {
      await bidding.createQuotation(
        c.companyId,
        c.userId,
        c.id,
        payload<bidding.QuotationInput>(c),
      );
      return "Quotation disimpan sebagai Draft.";
    },
  },
  updateQuotation: {
    permission: `${R}:edit_quotation`,
    run: async (c) => {
      await bidding.updateDraftQuotation(
        c.companyId,
        c.userId,
        c.id,
        s(c, "quotationId"),
        payload<bidding.QuotationInput>(c),
      );
      return "Draft quotation diperbarui.";
    },
  },
  submitQuotation: {
    permission: `${R}:edit_quotation`,
    run: async (c) => {
      await bidding.submitQuotation(
        c.companyId,
        c.userId,
        c.id,
        s(c, "quotationId"),
      );
      return "Quotation difinalkan.";
    },
  },
  reviseQuotation: {
    permission: `${R}:revise_quotation`,
    run: async (c) => {
      await bidding.reviseQuotation(
        c.companyId,
        c.userId,
        c.id,
        s(c, "quotationId"),
      );
      return "Draft revisi dibuat. Edit lalu Submit.";
    },
  },
  createAward: {
    permission: `${R}:select_award`,
    run: async (c) => {
      await bidding.createAward(
        c.companyId,
        c.userId,
        c.id,
        s(c, "quotationId"),
        s(c, "remarks"),
      );
      return "Award dibuat (Draft). Lanjutkan Submit Award.";
    },
  },
  submitAward: {
    permission: `${R}:submit_award`,
    run: (c) => bidding.submitAward(c.companyId, c.userId, c.id),
  },
  cancelAward: {
    permission: `${R}:cancel_award`,
    run: async (c) => {
      await bidding.cancelAward(c.companyId, c.userId, c.id, s(c, "reason"));
      return "Award dibatalkan.";
    },
  },
  createOrder: {
    permission: "procurement.purchase_orders:create",
    run: async (c) =>
      `${await bidding.createOrderFromAward(c.companyId, c.userId, c.id, payload<bidding.OrderInput>(c))} berhasil dibuat.`,
  },
};
