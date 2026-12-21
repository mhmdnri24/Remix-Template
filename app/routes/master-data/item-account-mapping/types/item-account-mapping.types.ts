export const ACCOUNT_ROLES = [
  "INVENTORY_ASSET",
  "PURCHASE_EXPENSE",
  "COGS",
  "INVENTORY_ADJUSTMENT",
  "PURCHASE_PRICE_VARIANCE",
  "ACCRUED_RECEIPT",
  "SALES_REVENUE",
  "FREIGHT_EXPENSE",
  "WIP",
  "FINISHED_GOODS",
  "AP_CONTROL",
  "AR_CONTROL",
  "CASH",
  "BANK",
  "INPUT_TAX",
  "OUTPUT_TAX",
  "INVENTORY_CLEARING",
  "RETAINED_EARNINGS",
  "EXCHANGE_GAIN_LOSS",
] as const;

export type AccountRole = (typeof ACCOUNT_ROLES)[number];

export type ItemClassAccountMappingRow = {
  id: string;
  itemClassId: string;
  itemClassCode: string;
  itemClassName: string;
  accountRole: AccountRole;
  accountId: string;
  accountCode: string;
  accountName: string;
};

export type ItemClassOption = {
  id: string;
  classCode: string;
  className: string;
  isActive: boolean;
};

export type AccountOption = {
  id: string;
  accountCode: string;
  accountName: string;
  isActive: boolean;
  isPosting: boolean;
  isHeader: boolean;
};

export type ItemAccountMappingOptions = {
  itemClasses: ItemClassOption[];
  accounts: AccountOption[];
};

export type ItemAccountMappingDefaults = {
  itemClassId: string;
  accountRole: AccountRole;
  accountId: string;
};

export type ItemAccountMappingFieldErrors = Partial<
  Record<"itemClassId" | "accountRole" | "accountId", string[]>
>;

export type ItemAccountMappingActionData = {
  success: boolean;
  message: string;
  fieldErrors?: ItemAccountMappingFieldErrors;
};
