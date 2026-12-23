/** Intent bidding → permission + pemanggilan service. Hanya dipakai di server. */
import * as bidding from "../../../.server/procurement/bidding.server";

const R = "procurement.purchase_requisitions";
type Ctx = { companyId: string; userId: string; id: string; form: FormData };
const s = (ctx: Ctx, key: string) => String(ctx.form.get(key) ?? "");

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
