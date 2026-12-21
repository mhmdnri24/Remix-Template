import { Form, Link } from "react-router";
import { Save, Layers, SlidersHorizontal } from "lucide-react";

import { Button, Select } from "~/components/horizon-ui-kit";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import {
  Input,
  Label,
  Textarea,
} from "~/components/horizon-ui-kit/components/Field";

import { FieldError } from "./FieldError";
import {
  ITEM_TYPES,
  ITEM_TYPE_LABELS,
  TRACKING_METHODS,
  TRACKING_METHOD_LABELS,
  VALUATION_METHODS,
  VALUATION_METHOD_LABELS,
  type ItemClassFieldErrors,
  type ItemType,
  type TrackingMethod,
  type ValuationMethod,
} from "../types/item-class.types";

type Props = {
  formId: string;
  isSubmitting: boolean;
  errors?: ItemClassFieldErrors;
  /** true = Item Type, Valuation, Tracking dikunci (class sudah dipakai item) */
  lockClassification?: boolean;
  defaultValues?: {
    classCode: string;
    className: string;
    itemType: ItemType;
    valuationMethod: ValuationMethod;
    trackingMethod: TrackingMethod;
    isPurchasable: boolean;
    isSellable: boolean;
    description: string | null;
    isActive: boolean;
  };
};

export function ItemClassForm({
  formId,
  isSubmitting,
  errors,
  lockClassification = false,
  defaultValues,
}: Props) {
  const itemType = defaultValues?.itemType ?? "STOCK";
  const valuationMethod = defaultValues?.valuationMethod ?? "AVERAGE";
  const trackingMethod = defaultValues?.trackingMethod ?? "NONE";

  return (
    <Form id={formId} method="post" className="space-y-4" noValidate>
      {/* General Information */}
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <Layers size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            General Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="classCode">Class Code *</Label>
            <Input
              id="classCode"
              name="classCode"
              placeholder="Enter class code"
              maxLength={40}
              defaultValue={defaultValues?.classCode ?? ""}
              aria-invalid={Boolean(errors?.classCode)}
              aria-describedby={errors?.classCode ? "classCode-error" : undefined}
              className={errors?.classCode ? "field-err" : undefined}
            />
            <FieldError id="classCode-error" errors={errors?.classCode} />
          </div>

          <div>
            <Label htmlFor="className">Class Name *</Label>
            <Input
              id="className"
              name="className"
              placeholder="Enter class name"
              maxLength={150}
              defaultValue={defaultValues?.className ?? ""}
              aria-invalid={Boolean(errors?.className)}
              aria-describedby={errors?.className ? "className-error" : undefined}
              className={errors?.className ? "field-err" : undefined}
            />
            <FieldError id="className-error" errors={errors?.className} />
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

      {/* Classification */}
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <SlidersHorizontal size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Item Configuration
          </h2>
        </div>

        {lockClassification && (
          <p className="mb-4 rounded-md border border-[#fcdc6f] bg-[#fff8d6] px-3 py-2 text-sm text-[#b95100]">
            Item Type, Valuation Method and Tracking Method cannot be changed
            because this class is already used by items.
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="itemType">Item Type *</Label>
            <Select
              id="itemType"
              name={lockClassification ? undefined : "itemType"}
              defaultValue={itemType}
              disabled={lockClassification}
              aria-invalid={Boolean(errors?.itemType)}
              aria-describedby={errors?.itemType ? "itemType-error" : undefined}
            >
              {ITEM_TYPES.map((value) => (
                <option key={value} value={value}>
                  {ITEM_TYPE_LABELS[value]}
                </option>
              ))}
            </Select>
            {lockClassification && (
              <input type="hidden" name="itemType" value={itemType} />
            )}
            <FieldError id="itemType-error" errors={errors?.itemType} />
          </div>

          <div>
            <Label htmlFor="valuationMethod">Valuation Method *</Label>
            <Select
              id="valuationMethod"
              name={lockClassification ? undefined : "valuationMethod"}
              defaultValue={valuationMethod}
              disabled={lockClassification}
              aria-invalid={Boolean(errors?.valuationMethod)}
              aria-describedby={
                errors?.valuationMethod ? "valuationMethod-error" : undefined
              }
            >
              {VALUATION_METHODS.map((value) => (
                <option key={value} value={value}>
                  {VALUATION_METHOD_LABELS[value]}
                </option>
              ))}
            </Select>
            {lockClassification && (
              <input
                type="hidden"
                name="valuationMethod"
                value={valuationMethod}
              />
            )}
            <FieldError
              id="valuationMethod-error"
              errors={errors?.valuationMethod}
            />
          </div>

          <div>
            <Label htmlFor="trackingMethod">Tracking Method *</Label>
            <Select
              id="trackingMethod"
              name={lockClassification ? undefined : "trackingMethod"}
              defaultValue={trackingMethod}
              disabled={lockClassification}
              aria-invalid={Boolean(errors?.trackingMethod)}
              aria-describedby={
                errors?.trackingMethod ? "trackingMethod-error" : undefined
              }
            >
              {TRACKING_METHODS.map((value) => (
                <option key={value} value={value}>
                  {TRACKING_METHOD_LABELS[value]}
                </option>
              ))}
            </Select>
            {lockClassification && (
              <input
                type="hidden"
                name="trackingMethod"
                value={trackingMethod}
              />
            )}
            <FieldError
              id="trackingMethod-error"
              errors={errors?.trackingMethod}
            />
          </div>

          <div className="hidden md:block" />

          <div>
            <Label htmlFor="isPurchasable">Purchasable *</Label>
            <Select
              id="isPurchasable"
              name="isPurchasable"
              defaultValue={String(defaultValues?.isPurchasable ?? true)}
              aria-invalid={Boolean(errors?.isPurchasable)}
              aria-describedby={
                errors?.isPurchasable ? "isPurchasable-error" : undefined
              }
            >
              <option value="true">Yes</option>
              <option value="false">No</option>
            </Select>
            <FieldError
              id="isPurchasable-error"
              errors={errors?.isPurchasable}
            />
          </div>

          <div>
            <Label htmlFor="isSellable">Sellable *</Label>
            <Select
              id="isSellable"
              name="isSellable"
              defaultValue={String(defaultValues?.isSellable ?? false)}
              aria-invalid={Boolean(errors?.isSellable)}
              aria-describedby={
                errors?.isSellable ? "isSellable-error" : undefined
              }
            >
              <option value="true">Yes</option>
              <option value="false">No</option>
            </Select>
            <FieldError id="isSellable-error" errors={errors?.isSellable} />
          </div>
        </div>
      </Panel>

      <div className="flex justify-end gap-2">
        <Link to="/master-data/item-classes">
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