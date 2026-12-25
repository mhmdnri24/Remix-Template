import { db } from "../../../../src/prisma/db";
import type {
  FiscalYearFieldErrors,
  FiscalYearOptions,
} from "./types/fiscal-year.types";

const p = db.orm.public;

export async function loadFiscalYearOptions(
  companyId: string,
): Promise<FiscalYearOptions> {
  const branches = await p.Branch.where({ companyId }).all();
  return {
    branches: branches.map((row) => ({
      id: row.id,
      branchCode: row.branchCode,
      branchName: row.branchName,
      isActive: row.isActive,
    })),
  };
}

export async function validateFiscalYearRelations(
  companyId: string,
  branchId: string | null,
  currentBranchId?: string | null,
): Promise<FiscalYearFieldErrors> {
  const errors: FiscalYearFieldErrors = {};
  if (branchId && branchId !== currentBranchId) {
    const branch = await p.Branch.where({ id: branchId, companyId }).first();
    if (!branch)
      errors.branchId = ["Selected branch was not found in this company."];
  }
  return errors;
}

export function toDateInput(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}
