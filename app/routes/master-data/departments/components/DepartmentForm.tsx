import { Form, Link } from "react-router";
import { Save, Building } from "lucide-react";

import { Button, Select } from "~/components/horizon-ui-kit";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";

import { FieldError } from "./FieldError";
import type {
  BranchOption,
  DepartmentFieldErrors,
} from "../types/department.types";

type Props = {
  formId: string;
  branches: BranchOption[];
  isSubmitting: boolean;
  errors?: DepartmentFieldErrors;
  defaultValues?: {
    departmentCode: string;
    departmentName: string;
    branchId: string | null;
    isActive: boolean;
  };
};

export function DepartmentForm({
  formId,
  branches,
  isSubmitting,
  errors,
  defaultValues,
}: Props) {
  return (
    <Form id={formId} method="post" className="space-y-4" noValidate>
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <Building size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            General Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="departmentCode">Department Code *</Label>
            <Input
              id="departmentCode"
              name="departmentCode"
              placeholder="Enter department code"
              maxLength={30}
              defaultValue={defaultValues?.departmentCode ?? ""}
              aria-invalid={Boolean(errors?.departmentCode)}
              aria-describedby={
                errors?.departmentCode ? "departmentCode-error" : undefined
              }
              className={errors?.departmentCode ? "field-err" : undefined}
            />
            <FieldError
              id="departmentCode-error"
              errors={errors?.departmentCode}
            />
          </div>

          <div>
            <Label htmlFor="departmentName">Department Name *</Label>
            <Input
              id="departmentName"
              name="departmentName"
              placeholder="Enter department name"
              maxLength={150}
              defaultValue={defaultValues?.departmentName ?? ""}
              aria-invalid={Boolean(errors?.departmentName)}
              aria-describedby={
                errors?.departmentName ? "departmentName-error" : undefined
              }
              className={errors?.departmentName ? "field-err" : undefined}
            />
            <FieldError
              id="departmentName-error"
              errors={errors?.departmentName}
            />
          </div>

          <div>
            <Label htmlFor="branchId">Branch</Label>
            <Select
              id="branchId"
              name="branchId"
              defaultValue={defaultValues?.branchId ?? ""}
              aria-invalid={Boolean(errors?.branchId)}
              aria-describedby={errors?.branchId ? "branchId-error" : undefined}
            >
              <option value="">All Branches (Company-wide)</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.branchCode} - {branch.branchName}
                </option>
              ))}
            </Select>
            <FieldError id="branchId-error" errors={errors?.branchId} />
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

      <div className="flex justify-end gap-2">
        <Link to="/master-data/departments">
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