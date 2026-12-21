import { Form, Link } from "react-router";
import { Building2, Save } from "lucide-react";

import { Button, Select } from "~/components/horizon-ui-kit";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";

import { FieldError } from "./FieldError";
import type {
  CostCenterFieldErrors,
  CostCenterFormDefaults,
  CostCenterOptions,
} from "../types/cost-center.types";

type Props = {
  formId: string;
  options: CostCenterOptions;
  isSubmitting: boolean;
  errors?: CostCenterFieldErrors;
  defaultValues?: CostCenterFormDefaults;
};

const inactiveSuffix = (isActive: boolean) => (isActive ? "" : " (Inactive)");

export function CostCenterForm({
  formId,
  options,
  isSubmitting,
  errors,
  defaultValues,
}: Props) {
  const branches = options.branches.filter(
    (row) => row.isActive || row.id === defaultValues?.branchId,
  );

  return (
    <Form id={formId} method="post" className="space-y-4" noValidate>
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <Building2 size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            General Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="costCenterCode">Cost Center Code *</Label>
            <Input
              id="costCenterCode"
              name="costCenterCode"
              placeholder="e.g. CC-FIN"
              maxLength={40}
              defaultValue={defaultValues?.costCenterCode ?? ""}
              aria-invalid={Boolean(errors?.costCenterCode)}
              aria-describedby={errors?.costCenterCode ? "costCenterCode-error" : undefined}
              className={errors?.costCenterCode ? "field-err" : undefined}
            />
            <FieldError id="costCenterCode-error" errors={errors?.costCenterCode} />
          </div>

          <div>
            <Label htmlFor="costCenterName">Cost Center Name *</Label>
            <Input
              id="costCenterName"
              name="costCenterName"
              placeholder="Enter cost center name"
              maxLength={150}
              defaultValue={defaultValues?.costCenterName ?? ""}
              aria-invalid={Boolean(errors?.costCenterName)}
              aria-describedby={errors?.costCenterName ? "costCenterName-error" : undefined}
              className={errors?.costCenterName ? "field-err" : undefined}
            />
            <FieldError id="costCenterName-error" errors={errors?.costCenterName} />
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
              <option value="">All Branches / Company-wide</option>
              {branches.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.branchCode} - {row.branchName}{inactiveSuffix(row.isActive)}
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

          <div className="md:col-span-2">
            <Label htmlFor="description">Description</Label>
            <textarea
              id="description"
              name="description"
              rows={3}
              maxLength={2000}
              defaultValue={defaultValues?.description ?? ""}
              aria-invalid={Boolean(errors?.description)}
              aria-describedby={errors?.description ? "description-error" : undefined}
              className={`hz-input min-h-[88px] w-full resize-y${errors?.description ? " field-err" : ""}`}
              placeholder="Enter description (optional)"
            />
            <FieldError id="description-error" errors={errors?.description} />
          </div>
        </div>
      </Panel>

      <div className="flex justify-end gap-2">
        <Link to="/master-data/cost-centers">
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
