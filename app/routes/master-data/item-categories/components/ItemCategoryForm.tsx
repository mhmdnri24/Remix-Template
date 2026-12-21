import { Form, Link } from "react-router";
import { FolderTree, Save } from "lucide-react";
import { Button, Select } from "~/components/horizon-ui-kit";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";
import { FieldError } from "./FieldError";
import type { ItemCategoryFieldErrors, ItemCategoryFormDefaults, ItemCategoryOptions } from "../types/item-category.types";

type Props = { formId: string; options: ItemCategoryOptions; isSubmitting: boolean; errors?: ItemCategoryFieldErrors; defaultValues?: ItemCategoryFormDefaults };

export function ItemCategoryForm({ formId, options, isSubmitting, errors, defaultValues }: Props) {
  const categories = options.categories.filter((row) => row.isActive || row.id === defaultValues?.parentId);
  const label = (row: (typeof categories)[number]) => `${row.categoryCode} - ${row.categoryName}${row.isActive ? "" : " (Inactive)"}`;
  return (
    <Form id={formId} method="post" className="space-y-4" noValidate>
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <FolderTree size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">General Information</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="categoryCode">Category Code *</Label>
            <Input id="categoryCode" name="categoryCode" placeholder="e.g. RAW-MATERIAL" maxLength={40} defaultValue={defaultValues?.categoryCode ?? ""} aria-invalid={Boolean(errors?.categoryCode)} />
            <FieldError id="categoryCode-error" errors={errors?.categoryCode} />
          </div>
          <div>
            <Label htmlFor="categoryName">Category Name *</Label>
            <Input id="categoryName" name="categoryName" placeholder="Enter category name" maxLength={150} defaultValue={defaultValues?.categoryName ?? ""} aria-invalid={Boolean(errors?.categoryName)} />
            <FieldError id="categoryName-error" errors={errors?.categoryName} />
          </div>
          <div>
            <Label htmlFor="parentId">Parent Category</Label>
            <Select id="parentId" name="parentId" defaultValue={defaultValues?.parentId ?? ""} aria-invalid={Boolean(errors?.parentId)}>
              <option value="">No Parent (Root Category)</option>
              {categories.map((row) => <option key={row.id} value={row.id}>{label(row)}</option>)}
            </Select>
            <FieldError id="parentId-error" errors={errors?.parentId} />
          </div>
          <div>
            <Label htmlFor="isActive">Status *</Label>
            <Select id="isActive" name="isActive" defaultValue={String(defaultValues?.isActive ?? true)} aria-invalid={Boolean(errors?.isActive)}>
              <option value="true">Active</option><option value="false">Inactive</option>
            </Select>
            <FieldError id="isActive-error" errors={errors?.isActive} />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="description">Description</Label>
            <textarea id="description" name="description" rows={3} maxLength={2000} defaultValue={defaultValues?.description ?? ""} aria-invalid={Boolean(errors?.description)} className={`hz-input min-h-[88px] w-full resize-y${errors?.description ? " field-err" : ""}`} placeholder="Enter description (optional)" />
            <FieldError id="description-error" errors={errors?.description} />
          </div>
        </div>
      </Panel>
      <div className="flex justify-end gap-2">
        <Link to="/master-data/item-categories"><Button type="button">Cancel</Button></Link>
        <button type="submit" form={formId} disabled={isSubmitting} className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2] disabled:opacity-50"><Save size={15} className="mr-2 inline" />{isSubmitting ? "Saving..." : "Save"}</button>
      </div>
    </Form>
  );
}
