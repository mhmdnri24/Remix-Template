export type FiscalYearRow = {
  id: string; yearCode: string; yearName: string; startDate: string; endDate: string;
  numberOfPeriods: number; status: "OPEN" | "CLOSED"; isActive: boolean; createdAt: string;
};
export type AccountingPeriodRow = {
  id: string; fiscalYearId: string; periodNumber: number; periodCode: string; periodName: string;
  startDate: string; endDate: string; status: "FUTURE" | "OPEN" | "CLOSED" | "LOCKED";
};
export type BranchOption = { id: string; branchCode: string; branchName: string; isActive: boolean };
export type FiscalYearOptions = { branches: BranchOption[] };
export type FiscalYearFormDefaults = {
  yearCode: string; yearName: string; startDate: string; endDate: string;
  status: "OPEN" | "CLOSED"; isActive: boolean; branchId: string | null;
};
export type FiscalYearFieldErrors = Partial<Record<"yearCode" | "yearName" | "startDate" | "endDate" | "status" | "isActive" | "branchId" | "periodCode" | "periodName", string[]>>;
export type FiscalYearActionData = { success: boolean; message: string; fieldErrors?: FiscalYearFieldErrors };
