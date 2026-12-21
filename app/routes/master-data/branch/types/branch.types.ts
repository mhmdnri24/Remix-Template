
export type BranchRow = {
  id: string;
  branchCode: string;
  branchName: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  isActive: boolean;
};

export type BranchFormData = {
  branchCode: string;
  branchName: string;
  address: string;
  phone: string;
  email: string;
  isActive: boolean;
};
