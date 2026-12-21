export type CostCenterRow = {
  id: string;
  costCenterCode: string;
  costCenterName: string;
  branchLabel: string | null;
  description: string | null;
  isActive: boolean;
};

export type BranchOption = {
  id: string;
  branchCode: string;
  branchName: string;
  isActive: boolean;
};

export type CostCenterOptions = {
  branches: BranchOption[];
};

export type CostCenterFormDefaults = {
  costCenterCode: string;
  costCenterName: string;
  branchId: string | null;
  description: string | null;
  isActive: boolean;
};

export type CostCenterFieldErrors = Partial<
  Record<"costCenterCode" | "costCenterName" | "branchId" | "description" | "isActive", string[]>
>;

export type CostCenterActionData = {
  success: boolean;
  message: string;
  fieldErrors?: CostCenterFieldErrors;
};
