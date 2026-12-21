import { Form, Link } from "react-router";
import { Save, Truck, Contact, Landmark } from "lucide-react";

import { Button, Select } from "~/components/horizon-ui-kit";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";

import { FieldError } from "./FieldError";
import type {
  VendorFieldErrors,
  VendorFormDefaults,
  VendorOptions,
} from "../types/vendor.types";

type Props = {
  formId: string;
  options: VendorOptions;
  isSubmitting: boolean;
  errors?: VendorFieldErrors;
  defaultValues?: VendorFormDefaults;
};

const inactiveSuffix = (isActive: boolean) => (isActive ? "" : " (Inactive)");

export function VendorForm({
  formId,
  options,
  isSubmitting,
  errors,
  defaultValues,
}: Props) {
  // Tampilkan yang aktif, atau yang sedang dipakai vendor ini
  const paymentTerms = options.paymentTerms.filter(
    (row) => row.isActive || row.id === defaultValues?.paymentTermId,
  );
  const currencies = options.currencies.filter(
    (row) => row.isActive || row.id === defaultValues?.currencyId,
  );
  const accounts = options.accounts.filter(
    (row) => row.isActive || row.id === defaultValues?.defaultApAccountId,
  );

  return (
    <Form id={formId} method="post" className="space-y-4" noValidate>
      {/* General Information */}
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <Truck size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            General Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="vendorCode">Vendor Code *</Label>
            <Input
              id="vendorCode"
              name="vendorCode"
              placeholder="Enter vendor code"
              maxLength={40}
              defaultValue={defaultValues?.vendorCode ?? ""}
              aria-invalid={Boolean(errors?.vendorCode)}
              aria-describedby={
                errors?.vendorCode ? "vendorCode-error" : undefined
              }
              className={errors?.vendorCode ? "field-err" : undefined}
            />
            <FieldError id="vendorCode-error" errors={errors?.vendorCode} />
          </div>

          <div>
            <Label htmlFor="vendorName">Vendor Name *</Label>
            <Input
              id="vendorName"
              name="vendorName"
              placeholder="Enter vendor name"
              maxLength={200}
              defaultValue={defaultValues?.vendorName ?? ""}
              aria-invalid={Boolean(errors?.vendorName)}
              aria-describedby={
                errors?.vendorName ? "vendorName-error" : undefined
              }
              className={errors?.vendorName ? "field-err" : undefined}
            />
            <FieldError id="vendorName-error" errors={errors?.vendorName} />
          </div>

          <div>
            <Label htmlFor="taxNumber">Tax Number (NPWP)</Label>
            <Input
              id="taxNumber"
              name="taxNumber"
              placeholder="Enter tax number"
              maxLength={50}
              defaultValue={defaultValues?.taxNumber ?? ""}
              aria-invalid={Boolean(errors?.taxNumber)}
              aria-describedby={
                errors?.taxNumber ? "taxNumber-error" : undefined
              }
              className={errors?.taxNumber ? "field-err" : undefined}
            />
            <FieldError id="taxNumber-error" errors={errors?.taxNumber} />
          </div>

          <div>
            <Label htmlFor="isTaxable">Taxable *</Label>
            <Select
              id="isTaxable"
              name="isTaxable"
              defaultValue={String(defaultValues?.isTaxable ?? false)}
              aria-invalid={Boolean(errors?.isTaxable)}
              aria-describedby={
                errors?.isTaxable ? "isTaxable-error" : undefined
              }
            >
              <option value="true">Yes</option>
              <option value="false">No</option>
            </Select>
            <FieldError id="isTaxable-error" errors={errors?.isTaxable} />
          </div>

          <div>
            <Label htmlFor="isActive">Status *</Label>
            <Select
              id="isActive"
              name="isActive"
              defaultValue={String(defaultValues?.isActive ?? true)}
              aria-invalid={Boolean(errors?.isActive)}
              aria-describedby={errors?.isActive ? "isActive-error" : undefined}
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Select>
            <FieldError id="isActive-error" errors={errors?.isActive} />
          </div>
        </div>
      </Panel>

      {/* Contact */}
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <Contact size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Contact Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              name="email"
              placeholder="vendor@company.com"
              maxLength={150}
              defaultValue={defaultValues?.email ?? ""}
              aria-invalid={Boolean(errors?.email)}
              aria-describedby={errors?.email ? "email-error" : undefined}
              className={errors?.email ? "field-err" : undefined}
            />
            <FieldError id="email-error" errors={errors?.email} />
          </div>

          <div>
            <Label htmlFor="phone">Phone Number</Label>
            <Input
              id="phone"
              name="phone"
              placeholder="+62 ..."
              maxLength={30}
              defaultValue={defaultValues?.phone ?? ""}
              aria-invalid={Boolean(errors?.phone)}
              aria-describedby={errors?.phone ? "phone-error" : undefined}
              className={errors?.phone ? "field-err" : undefined}
            />
            <FieldError id="phone-error" errors={errors?.phone} />
          </div>
        </div>
      </Panel>

      {/* Accounting Defaults */}
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <Landmark size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Accounting Defaults
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <Label htmlFor="paymentTermId">Payment Term</Label>
            <Select
              id="paymentTermId"
              name="paymentTermId"
              defaultValue={defaultValues?.paymentTermId ?? ""}
              aria-invalid={Boolean(errors?.paymentTermId)}
              aria-describedby={
                errors?.paymentTermId ? "paymentTermId-error" : undefined
              }
            >
              <option value="">No default</option>
              {paymentTerms.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.termCode} - {row.termName}
                  {inactiveSuffix(row.isActive)}
                </option>
              ))}
            </Select>
            <FieldError
              id="paymentTermId-error"
              errors={errors?.paymentTermId}
            />
          </div>

          <div>
            <Label htmlFor="currencyId">Currency</Label>
            <Select
              id="currencyId"
              name="currencyId"
              defaultValue={defaultValues?.currencyId ?? ""}
              aria-invalid={Boolean(errors?.currencyId)}
              aria-describedby={
                errors?.currencyId ? "currencyId-error" : undefined
              }
            >
              <option value="">Use company base currency</option>
              {currencies.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.currencyCode} - {row.currencyName}
                  {inactiveSuffix(row.isActive)}
                </option>
              ))}
            </Select>
            <FieldError id="currencyId-error" errors={errors?.currencyId} />
          </div>

          <div>
            <Label htmlFor="defaultApAccountId">Default AP Account</Label>
            <Select
              id="defaultApAccountId"
              name="defaultApAccountId"
              defaultValue={defaultValues?.defaultApAccountId ?? ""}
              aria-invalid={Boolean(errors?.defaultApAccountId)}
              aria-describedby={
                errors?.defaultApAccountId
                  ? "defaultApAccountId-error"
                  : undefined
              }
            >
              <option value="">Use account determination rule</option>
              {accounts.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.accountCode} - {row.accountName}
                  {inactiveSuffix(row.isActive)}
                </option>
              ))}
            </Select>
            <FieldError
              id="defaultApAccountId-error"
              errors={errors?.defaultApAccountId}
            />
          </div>
        </div>
      </Panel>

      <div className="flex justify-end gap-2">
        <Link to="/master-data/vendors">
          <Button type="button">Cancel</Button>
        </Link>

        <button
          type="submit"
          form={formId}
          disabled={isSubmitting}
          className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2] disabled:opacity-50"
        >
          <Save size={15} className="mr-2 inline" />
          {isSubmitting ? "Saving..." : "Save"}
        </button>
      </div>
    </Form>
  );
}