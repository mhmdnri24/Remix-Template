import { useState } from "react";
import { Form, Link } from "react-router";
import { Save, Package, Tags, SlidersHorizontal, Info } from "lucide-react";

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
  type ItemFieldErrors,
  type ItemFormDefaults,
  type ItemOptions,
} from "../types/item.types";

type Props = {
  formId: string;
  options: ItemOptions;
  isSubmitting: boolean;
  errors?: ItemFieldErrors;
  /** true = Item Class, Base UoM, Item Type, Valuation, Tracking dikunci */
  lockStructure?: boolean;
  defaultValues?: ItemFormDefaults;
};

const inactiveSuffix = (isActive: boolean) => (isActive ? "" : " (Inactive)");

export function ItemForm({
  formId,
  options,
  isSubmitting,
  errors,
  lockStructure = false,
  defaultValues,
}: Props) {
  const [classId, setClassId] = useState(defaultValues?.itemClassId ?? "");

  const selectedClass = options.classes.find((row) => row.id === classId);

  const defaultLabel = (value: string | undefined) =>
    `Use class default${value ? ` (${value})` : ""}`;

  // Tampilkan yang aktif, atau yang sedang dipakai item ini
  const visibleClasses = options.classes.filter(
    (row) => row.isActive || row.id === defaultValues?.itemClassId,
  );
  const visibleCategories = options.categories.filter(
    (row) => row.isActive || row.id === defaultValues?.categoryId,
  );
  const visibleUoms = options.uoms.filter(
    (row) => row.isActive || row.id === defaultValues?.baseUomId,
  );

  const lockedOverrides = {
    itemTypeOverride: defaultValues?.itemTypeOverride ?? "",
    valuationMethodOverride: defaultValues?.valuationMethodOverride ?? "",
    trackingMethodOverride: defaultValues?.trackingMethodOverride ?? "",
  };

  const yesNoDefault = (
    value: boolean | null | undefined,
  ): "" | "true" | "false" => (value == null ? "" : value ? "true" : "false");

  return (
    <Form id={formId} method="post" className="space-y-4" noValidate>
      {/* General Information */}
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <Package size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            General Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="itemCode">Item Code *</Label>
            <Input
              id="itemCode"
              name="itemCode"
              placeholder="Enter item code"
              maxLength={60}
              defaultValue={defaultValues?.itemCode ?? ""}
              aria-invalid={Boolean(errors?.itemCode)}
              aria-describedby={errors?.itemCode ? "itemCode-error" : undefined}
              className={errors?.itemCode ? "field-err" : undefined}
            />
            <FieldError id="itemCode-error" errors={errors?.itemCode} />
          </div>

          <div>
            <Label htmlFor="itemName">Item Name *</Label>
            <Input
              id="itemName"
              name="itemName"
              placeholder="Enter item name"
              maxLength={200}
              defaultValue={defaultValues?.itemName ?? ""}
              aria-invalid={Boolean(errors?.itemName)}
              aria-describedby={errors?.itemName ? "itemName-error" : undefined}
              className={errors?.itemName ? "field-err" : undefined}
            />
            <FieldError id="itemName-error" errors={errors?.itemName} />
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
          <Tags size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Classification
          </h2>
        </div>

        {lockStructure && (
          <p className="mb-4 flex items-start gap-2 rounded-md border border-[#fcdc6f] bg-[#fff8d6] px-3 py-2 text-sm text-[#b95100]">
            <Info size={16} className="mt-0.5 flex-none" />
            <span>
              Item Class, Base UoM, Item Type, Valuation Method and Tracking
              Method cannot be changed because this item already has stock or
              cost transactions.
            </span>
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <Label htmlFor="itemClassId">Item Class *</Label>
            <Select
              id="itemClassId"
              name={lockStructure ? undefined : "itemClassId"}
              value={classId}
              onChange={(event) => setClassId(event.target.value)}
              disabled={lockStructure}
              aria-invalid={Boolean(errors?.itemClassId)}
              aria-describedby={
                errors?.itemClassId ? "itemClassId-error" : undefined
              }
            >
              <option value="">Select item class</option>
              {visibleClasses.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.classCode} - {row.className}
                  {inactiveSuffix(row.isActive)}
                </option>
              ))}
            </Select>
            {lockStructure && (
              <input type="hidden" name="itemClassId" value={classId} />
            )}
            <FieldError id="itemClassId-error" errors={errors?.itemClassId} />
          </div>

          <div>
            <Label htmlFor="categoryId">Category</Label>
            <Select
              id="categoryId"
              name="categoryId"
              defaultValue={defaultValues?.categoryId ?? ""}
              aria-invalid={Boolean(errors?.categoryId)}
              aria-describedby={
                errors?.categoryId ? "categoryId-error" : undefined
              }
            >
              <option value="">No category</option>
              {visibleCategories.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.categoryCode} - {row.categoryName}
                  {inactiveSuffix(row.isActive)}
                </option>
              ))}
            </Select>
            <FieldError id="categoryId-error" errors={errors?.categoryId} />
          </div>

          <div>
            <Label htmlFor="baseUomId">Base UoM *</Label>
            <Select
              id="baseUomId"
              name={lockStructure ? undefined : "baseUomId"}
              defaultValue={defaultValues?.baseUomId ?? ""}
              disabled={lockStructure}
              aria-invalid={Boolean(errors?.baseUomId)}
              aria-describedby={
                errors?.baseUomId ? "baseUomId-error" : undefined
              }
            >
              <option value="">Select base UoM</option>
              {visibleUoms.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.uomCode} - {row.uomName}
                  {inactiveSuffix(row.isActive)}
                </option>
              ))}
            </Select>
            {lockStructure && (
              <input
                type="hidden"
                name="baseUomId"
                value={defaultValues?.baseUomId ?? ""}
              />
            )}
            <FieldError id="baseUomId-error" errors={errors?.baseUomId} />
          </div>
        </div>
      </Panel>

      {/* Configuration Override */}
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <SlidersHorizontal size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Configuration Override
          </h2>
        </div>

        <p className="mb-4 text-sm text-[#556b82]">
          Leave as "Use class default" to follow the configuration of the
          selected Item Class.
        </p>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <Label htmlFor="itemTypeOverride">Item Type</Label>
            <Select
              id="itemTypeOverride"
              name={lockStructure ? undefined : "itemTypeOverride"}
              defaultValue={lockedOverrides.itemTypeOverride}
              disabled={lockStructure}
              aria-invalid={Boolean(errors?.itemTypeOverride)}
              aria-describedby={
                errors?.itemTypeOverride ? "itemTypeOverride-error" : undefined
              }
            >
              <option value="">
                {defaultLabel(
                  selectedClass && ITEM_TYPE_LABELS[selectedClass.itemType],
                )}
              </option>
              {ITEM_TYPES.map((value) => (
                <option key={value} value={value}>
                  {ITEM_TYPE_LABELS[value]}
                </option>
              ))}
            </Select>
            {lockStructure && (
              <input
                type="hidden"
                name="itemTypeOverride"
                value={lockedOverrides.itemTypeOverride}
              />
            )}
            <FieldError
              id="itemTypeOverride-error"
              errors={errors?.itemTypeOverride}
            />
          </div>

          <div>
            <Label htmlFor="valuationMethodOverride">Valuation Method</Label>
            <Select
              id="valuationMethodOverride"
              name={lockStructure ? undefined : "valuationMethodOverride"}
              defaultValue={lockedOverrides.valuationMethodOverride}
              disabled={lockStructure}
              aria-invalid={Boolean(errors?.valuationMethodOverride)}
              aria-describedby={
                errors?.valuationMethodOverride
                  ? "valuationMethodOverride-error"
                  : undefined
              }
            >
              <option value="">
                {defaultLabel(
                  selectedClass &&
                    VALUATION_METHOD_LABELS[selectedClass.valuationMethod],
                )}
              </option>
              {VALUATION_METHODS.map((value) => (
                <option key={value} value={value}>
                  {VALUATION_METHOD_LABELS[value]}
                </option>
              ))}
            </Select>
            {lockStructure && (
              <input
                type="hidden"
                name="valuationMethodOverride"
                value={lockedOverrides.valuationMethodOverride}
              />
            )}
            <FieldError
              id="valuationMethodOverride-error"
              errors={errors?.valuationMethodOverride}
            />
          </div>

          <div>
            <Label htmlFor="trackingMethodOverride">Tracking Method</Label>
            <Select
              id="trackingMethodOverride"
              name={lockStructure ? undefined : "trackingMethodOverride"}
              defaultValue={lockedOverrides.trackingMethodOverride}
              disabled={lockStructure}
              aria-invalid={Boolean(errors?.trackingMethodOverride)}
              aria-describedby={
                errors?.trackingMethodOverride
                  ? "trackingMethodOverride-error"
                  : undefined
              }
            >
              <option value="">
                {defaultLabel(
                  selectedClass &&
                    TRACKING_METHOD_LABELS[selectedClass.trackingMethod],
                )}
              </option>
              {TRACKING_METHODS.map((value) => (
                <option key={value} value={value}>
                  {TRACKING_METHOD_LABELS[value]}
                </option>
              ))}
            </Select>
            {lockStructure && (
              <input
                type="hidden"
                name="trackingMethodOverride"
                value={lockedOverrides.trackingMethodOverride}
              />
            )}
            <FieldError
              id="trackingMethodOverride-error"
              errors={errors?.trackingMethodOverride}
            />
          </div>

          <div>
            <Label htmlFor="isPurchasableOverride">Purchasable</Label>
            <Select
              id="isPurchasableOverride"
              name="isPurchasableOverride"
              defaultValue={yesNoDefault(defaultValues?.isPurchasableOverride)}
              aria-invalid={Boolean(errors?.isPurchasableOverride)}
              aria-describedby={
                errors?.isPurchasableOverride
                  ? "isPurchasableOverride-error"
                  : undefined
              }
            >
              <option value="">
                {defaultLabel(
                  selectedClass
                    ? selectedClass.isPurchasable
                      ? "Yes"
                      : "No"
                    : undefined,
                )}
              </option>
              <option value="true">Yes</option>
              <option value="false">No</option>
            </Select>
            <FieldError
              id="isPurchasableOverride-error"
              errors={errors?.isPurchasableOverride}
            />
          </div>

          <div>
            <Label htmlFor="isSellableOverride">Sellable</Label>
            <Select
              id="isSellableOverride"
              name="isSellableOverride"
              defaultValue={yesNoDefault(defaultValues?.isSellableOverride)}
              aria-invalid={Boolean(errors?.isSellableOverride)}
              aria-describedby={
                errors?.isSellableOverride
                  ? "isSellableOverride-error"
                  : undefined
              }
            >
              <option value="">
                {defaultLabel(
                  selectedClass
                    ? selectedClass.isSellable
                      ? "Yes"
                      : "No"
                    : undefined,
                )}
              </option>
              <option value="true">Yes</option>
              <option value="false">No</option>
            </Select>
            <FieldError
              id="isSellableOverride-error"
              errors={errors?.isSellableOverride}
            />
          </div>
        </div>
      </Panel>

      {/* Additional Information */}
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <Info size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">
            Additional Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <Label htmlFor="manufacturer">Manufacturer</Label>
            <Input
              id="manufacturer"
              name="manufacturer"
              placeholder="Enter manufacturer"
              maxLength={150}
              defaultValue={defaultValues?.manufacturer ?? ""}
              aria-invalid={Boolean(errors?.manufacturer)}
              aria-describedby={
                errors?.manufacturer ? "manufacturer-error" : undefined
              }
              className={errors?.manufacturer ? "field-err" : undefined}
            />
            <FieldError id="manufacturer-error" errors={errors?.manufacturer} />
          </div>

          <div>
            <Label htmlFor="brand">Brand</Label>
            <Input
              id="brand"
              name="brand"
              placeholder="Enter brand"
              maxLength={100}
              defaultValue={defaultValues?.brand ?? ""}
              aria-invalid={Boolean(errors?.brand)}
              aria-describedby={errors?.brand ? "brand-error" : undefined}
              className={errors?.brand ? "field-err" : undefined}
            />
            <FieldError id="brand-error" errors={errors?.brand} />
          </div>

          <div>
            <Label htmlFor="barcode">Barcode</Label>
            <Input
              id="barcode"
              name="barcode"
              placeholder="Enter barcode"
              maxLength={100}
              defaultValue={defaultValues?.barcode ?? ""}
              aria-invalid={Boolean(errors?.barcode)}
              aria-describedby={errors?.barcode ? "barcode-error" : undefined}
              className={errors?.barcode ? "field-err" : undefined}
            />
            <FieldError id="barcode-error" errors={errors?.barcode} />
          </div>
        </div>
      </Panel>

      <div className="flex justify-end gap-2">
        <Link to="/master-data/items">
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