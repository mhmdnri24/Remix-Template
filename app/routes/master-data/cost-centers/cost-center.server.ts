import { db } from "../../../../src/prisma/db";
import type {
  CostCenterFieldErrors,
  CostCenterOptions,
} from "./types/cost-center.types";

const p = db.orm.public;

/** Dropdown branch hanya menampilkan branch milik company aktif. */
export async function loadCostCenterOptions(
  companyId: string,
): Promise<CostCenterOptions> {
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

/** Validasi branch agar cost center tidak terhubung ke company lain. */
export async function validateCostCenterRelations(
  companyId: string,
  branchId: string | null,
  currentBranchId?: string | null,
): Promise<CostCenterFieldErrors> {
  const errors: CostCenterFieldErrors = {};

  if (branchId && branchId !== currentBranchId) {
    const branch = await p.Branch.where({ id: branchId, companyId }).first();
    if (!branch) errors.branchId = ["Selected branch was not found."];
  }

  return errors;
}
