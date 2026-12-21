import { db } from "../../../../src/prisma/db";
import type { VendorFieldErrors, VendorOptions } from "./types/vendor.types";

const p = db.orm.public;

/** Akun yang boleh jadi Default AP Account: posting, bukan header, Liability. */
function isApAccountEligible(account: {
  isPosting: boolean;
  isHeader: boolean;
  accountType: string;
}) {
  return (
    account.isPosting && !account.isHeader && account.accountType === "LIABILITY"
  );
}

/** Data untuk dropdown Payment Term, Currency, dan Default AP Account. */
export async function loadVendorOptions(
  companyId: string,
): Promise<VendorOptions> {
  const [paymentTerms, currencies, accounts] = await Promise.all([
    p.PaymentTerm.where({ companyId }).all(),
    p.Currency.where({}).all(),
    p.ChartOfAccount.where({ companyId }).all(),
  ]);

  return {
    paymentTerms: paymentTerms.map((row) => ({
      id: row.id,
      termCode: row.termCode,
      termName: row.termName,
      isActive: row.isActive,
    })),
    currencies: currencies.map((row) => ({
      id: row.id,
      currencyCode: row.currencyCode,
      currencyName: row.currencyName,
      isActive: row.isActive,
    })),
    accounts: accounts.filter(isApAccountEligible).map((row) => ({
      id: row.id,
      accountCode: row.accountCode,
      accountName: row.accountName,
      isActive: row.isActive,
    })),
  };
}

type RelationInput = {
  paymentTermId: string | null;
  currencyId: string | null;
  defaultApAccountId: string | null;
};

/**
 * Validasi relasi di server.
 * `current` (opsional, untuk edit): nilai yang tidak berubah dilewati,
 * supaya referensi lama yang sudah nonaktif tidak membuat edit gagal.
 */
export async function validateVendorRelations(
  companyId: string,
  input: RelationInput,
  current?: RelationInput,
): Promise<VendorFieldErrors> {
  const errors: VendorFieldErrors = {};

  if (input.paymentTermId && input.paymentTermId !== current?.paymentTermId) {
    const term = await p.PaymentTerm.where({
      id: input.paymentTermId,
      companyId,
    }).first();

    if (!term) errors.paymentTermId = ["Selected payment term was not found."];
  }

  if (input.currencyId && input.currencyId !== current?.currencyId) {
    const currency = await p.Currency.where({ id: input.currencyId }).first();

    if (!currency) errors.currencyId = ["Selected currency was not found."];
  }

  if (
    input.defaultApAccountId &&
    input.defaultApAccountId !== current?.defaultApAccountId
  ) {
    const account = await p.ChartOfAccount.where({
      id: input.defaultApAccountId,
      companyId,
    }).first();

    if (!account) {
      errors.defaultApAccountId = ["Selected account was not found."];
    } else if (!isApAccountEligible(account)) {
      errors.defaultApAccountId = [
        "Account must be a posting Liability account.",
      ];
    }
  }

  return errors;
}