import { Form, Link } from "react-router";
import { Layers3, Save } from "lucide-react";
import { Button, Label, Panel, Select } from "~/components/horizon-ui-kit";
import { ACCOUNT_ROLES, type ItemAccountMappingActionData, type ItemAccountMappingDefaults, type ItemAccountMappingOptions } from "../types/item-account-mapping.types";
import { FieldError } from "./FieldError";

type Props = {
  formId: string;
  options: ItemAccountMappingOptions;
  isSubmitting: boolean;
  errors?: ItemAccountMappingActionData["fieldErrors"];
  defaultValues?: ItemAccountMappingDefaults;
};

const roleLabel = (role: string) => role.replaceAll("_", " ");

export function ItemAccountMappingForm({ formId, options, isSubmitting, errors, defaultValues }: Props) {
  const itemClasses = options.itemClasses.filter((row) => row.isActive || row.id === defaultValues?.itemClassId);
  const accounts = options.accounts.filter((row) => (row.isActive && row.isPosting && !row.isHeader) || row.id === defaultValues?.accountId);

  return (
    <Form id={formId} method="post" className="space-y-4" noValidate>
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <Layers3 size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">Item Class Mapping</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="itemClassId">Item Class *</Label>
            <Select id="itemClassId" name="itemClassId" defaultValue={defaultValues?.itemClassId ?? ""} aria-invalid={Boolean(errors?.itemClassId)}>
              <option value="">Select Item Class</option>
              {itemClasses.map((row) => <option key={row.id} value={row.id}>{row.classCode} - {row.className}{row.isActive ? "" : " (Inactive)"}</option>)}
            </Select>
            <FieldError id="itemClassId-error" errors={errors?.itemClassId} />
          </div>
          <div>
            <Label htmlFor="accountRole">Account Role *</Label>
            <Select id="accountRole" name="accountRole" defaultValue={defaultValues?.accountRole ?? ""} aria-invalid={Boolean(errors?.accountRole)}>
              <option value="">Select Account Role</option>
              {ACCOUNT_ROLES.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}
            </Select>
            <FieldError id="accountRole-error" errors={errors?.accountRole} />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="accountId">Chart of Account *</Label>
            <Select id="accountId" name="accountId" defaultValue={defaultValues?.accountId ?? ""} aria-invalid={Boolean(errors?.accountId)}>
              <option value="">Select Chart of Account</option>
              {accounts.map((row) => <option key={row.id} value={row.id}>{row.accountCode} - {row.accountName}{row.isActive ? "" : " (Inactive)"}</option>)}
            </Select>
            <FieldError id="accountId-error" errors={errors?.accountId} />
            <p className="mt-1 text-xs text-[#667085]">Hanya akun aktif, posting, dan bukan header yang dapat dipilih.</p>
          </div>
        </div>
      </Panel>
      <div className="flex justify-end gap-2">
        <Link to="/master-data/item-account-mapping"><Button type="button">Cancel</Button></Link>
        <button type="submit" form={formId} disabled={isSubmitting} className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2] disabled:opacity-50">
          <Save size={15} className="mr-2 inline" />{isSubmitting ? "Saving..." : "Save"}
        </button>
      </div>
    </Form>
  );
}
