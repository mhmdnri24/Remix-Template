import { db } from "../../../../src/prisma/db";
import type {
  AccountOption,
  ItemAccountMappingFieldErrors,
  ItemAccountMappingOptions,
  ItemClassOption,
} from "./types/item-account-mapping.types";

const p = db.orm.public;

export async function loadItemAccountMappingOptions(
  companyId: string,
): Promise<ItemAccountMappingOptions> {
  const [itemClasses, accounts] = await Promise.all([
    p.ItemClass.where({}).all(),
    p.ChartOfAccount.where({ companyId }).all(),
  ]);

  return {
    itemClasses: itemClasses.map((row): ItemClassOption => ({
      id: row.id,
      classCode: row.classCode,
      className: row.className,
      isActive: row.isActive,
    })),
    accounts: accounts.map((row): AccountOption => ({
      id: row.id,
      accountCode: row.accountCode,
      accountName: row.accountName,
      isActive: row.isActive,
      isPosting: row.isPosting,
      isHeader: row.isHeader,
    })),
  };
}

export async function validateItemAccountMappingRelations(
  companyId: string,
  input: { itemClassId: string; accountId: string },
  current?: { itemClassId: string; accountId: string },
): Promise<ItemAccountMappingFieldErrors> {
  const errors: ItemAccountMappingFieldErrors = {};

  if (input.itemClassId !== current?.itemClassId) {
    const itemClass = await p.ItemClass.where({ id: input.itemClassId }).first();
    if (!itemClass) errors.itemClassId = ["Selected Item Class was not found."];
    else if (!itemClass.isActive) errors.itemClassId = ["Selected Item Class is inactive."];
  }

  if (input.accountId !== current?.accountId) {
    const account = await p.ChartOfAccount.where({
      id: input.accountId,
      companyId,
    }).first();

    if (!account) errors.accountId = ["Selected account was not found."];
    else if (!account.isActive || !account.isPosting || account.isHeader) {
      errors.accountId = ["Account must be active, posting, and not a header account."];
    }
  }

  return errors;
}
