import { Form, Link } from "react-router";
import { Save, Warehouse as WarehouseIcon } from "lucide-react";

import { Button, Select } from "~/components/horizon-ui-kit";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import {
  Input,
  Label,
  Textarea,
} from "~/components/horizon-ui-kit/components/Field";

import { FieldError } from "./FieldError";
import {
  WAREHOUSE_TYPES,
  WAREHOUSE_TYPE_LABELS,
  type BranchOption,
  type WarehouseFieldErrors,
  type WarehouseType,
} from "../types/warehouse.types";

type Props = {
  formId: string;
  mode: "create" | "edit";
  branches: BranchOption[];
  isSubmitting: boolean;
  errors?: WarehouseFieldErrors;
  defaultValues?: {
    branchId: string;
    warehouseCode: string;
    warehouseName: string;
    warehouseType: WarehouseType;
    description: string | null;
    isActive: boolean;
  };
};

export function WarehouseForm({
  formId,
  mode,
  branches,
  isSubmitting,
  errors,
  defaultValues,
}: Props) {
  const isEdit = mode === "edit";

  return (
    <Form id={formId} method="post" className="space-y-4" noValidate>
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <WarehouseIcon size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            General Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="branchId">Branch *</Label>
            <Select
              id="branchId"
              name="branchId"
              defaultValue={defaultValues?.branchId ?? ""}
              disabled={isEdit}
              aria-invalid={Boolean(errors?.branchId)}
              aria-describedby={errors?.branchId ? "branchId-error" : undefined}
            >
              {!isEdit && <option value="">Select branch</option>}
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.branchCode} - {branch.branchName}
                </option>
              ))}
            </Select>
            {isEdit && (
              <p className="hint">Branch cannot be changed after creation.</p>
            )}
            <FieldError id="branchId-error" errors={errors?.branchId} />
          </div>

          <div>
            <Label htmlFor="warehouseType">Warehouse Type *</Label>
            <Select
              id="warehouseType"
              name="warehouseType"
              defaultValue={defaultValues?.warehouseType ?? "GENERAL"}
              aria-invalid={Boolean(errors?.warehouseType)}
              aria-describedby={
                errors?.warehouseType ? "warehouseType-error" : undefined
              }
            >
              {WAREHOUSE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {WAREHOUSE_TYPE_LABELS[type]}
                </option>
              ))}
            </Select>
            <FieldError
              id="warehouseType-error"
              errors={errors?.warehouseType}
            />
          </div>

          <div>
            <Label htmlFor="warehouseCode">Warehouse Code *</Label>
            <Input
              id="warehouseCode"
              name="warehouseCode"
              placeholder="Enter warehouse code"
              maxLength={30}
              defaultValue={defaultValues?.warehouseCode ?? ""}
              aria-invalid={Boolean(errors?.warehouseCode)}
              aria-describedby={
                errors?.warehouseCode ? "warehouseCode-error" : undefined
              }
              className={errors?.warehouseCode ? "field-err" : undefined}
            />
            <FieldError
              id="warehouseCode-error"
              errors={errors?.warehouseCode}
            />
          </div>

          <div>
            <Label htmlFor="warehouseName">Warehouse Name *</Label>
            <Input
              id="warehouseName"
              name="warehouseName"
              placeholder="Enter warehouse name"
              maxLength={150}
              defaultValue={defaultValues?.warehouseName ?? ""}
              aria-invalid={Boolean(errors?.warehouseName)}
              aria-describedby={
                errors?.warehouseName ? "warehouseName-error" : undefined
              }
              className={errors?.warehouseName ? "field-err" : undefined}
            />
            <FieldError
              id="warehouseName-error"
              errors={errors?.warehouseName}
            />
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
            <Textarea
              id="description"
              name="description"
              placeholder="Enter description"
              maxLength={500}
              defaultValue={defaultValues?.description ?? ""}
              aria-invalid={Boolean(errors?.description)}
              aria-describedby={
                errors?.description ? "description-error" : undefined
              }
              className={errors?.description ? "field-err" : undefined}
            />
            <FieldError id="description-error" errors={errors?.description} />
          </div>
        </div>
      </Panel>

      <div className="flex justify-end gap-2">
        <Link to="/master-data/warehouses">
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