export type VendorRow = {
  id: string;
  vendorCode: string;
  vendorName: string;
  taxNumber: string | null;
  email: string | null;
  phone: string | null;
  paymentTermLabel: string | null;
  currencyCode: string | null;
  apAccountLabel: string | null;
  isTaxable: boolean;
  isActive: boolean;
};

export type PaymentTermOption = {
  id: string;
  termCode: string;
  termName: string;
  isActive: boolean;
};

export type CurrencyOption = {
  id: string;
  currencyCode: string;
  currencyName: string;
  isActive: boolean;
};

export type AccountOption = {
  id: string;
  accountCode: string;
  accountName: string;
  isActive: boolean;
};

export type VendorOptions = {
  paymentTerms: PaymentTermOption[];
  currencies: CurrencyOption[];
  accounts: AccountOption[];
};

export type VendorFormDefaults = {
  vendorCode: string;
  vendorName: string;
  taxNumber: string | null;
  email: string | null;
  phone: string | null;
  paymentTermId: string | null;
  currencyId: string | null;
  defaultApAccountId: string | null;
  isTaxable: boolean;
  isActive: boolean;
};

export type VendorFieldErrors = Partial<
  Record<
    | "vendorCode"
    | "vendorName"
    | "taxNumber"
    | "email"
    | "phone"
    | "paymentTermId"
    | "currencyId"
    | "defaultApAccountId"
    | "isTaxable"
    | "isActive",
    string[]
  >
>;

export type VendorActionData = {
  success: boolean;
  message: string;
  fieldErrors?: VendorFieldErrors;
};