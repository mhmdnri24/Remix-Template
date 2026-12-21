export type DepartmentRow = {
  id: string;
  departmentCode: string;
  departmentName: string;
  branchId: string | null;
  branchName: string | null;
  isActive: boolean;
};

export type BranchOption = {
  id: string;
  branchCode: string;
  branchName: string;
};

export type DepartmentFieldErrors = Partial<
  Record<
    "departmentCode" | "departmentName" | "branchId" | "isActive",
    string[]
  >
>;

export type DepartmentActionData = {
  success: boolean;
  message: string;
  fieldErrors?: DepartmentFieldErrors;
};