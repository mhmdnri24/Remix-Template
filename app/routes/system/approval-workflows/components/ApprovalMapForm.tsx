import { Form, Link } from "react-router";
import { GitBranch, FileText, Save } from "lucide-react";
import { Button, Select } from "~/components/horizon-ui-kit";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";
import type { FieldErrors } from "../types/approval-workflow.types";
import { FieldError } from "./FieldError";
import { DOCUMENT_TYPES } from "../types/approval-workflow.types";

export function ApprovalMapForm({ value, errors, submitting, formId = "approval-map-form" }: { value?: any; errors?: FieldErrors; submitting?: boolean; formId?: string }) {
  return (
    <Form id={formId} method="post" className="space-y-4" noValidate>
      <Panel>
        <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
          <GitBranch size={17} className="text-[#0070f2]" />
          <h2 className="text-sm font-semibold text-[#1d2d3e]">General Information</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="code">Map Code *</Label>
            <Input id="code" name="code" placeholder="Enter approval map code" maxLength={40} required defaultValue={value?.code ?? ""} aria-invalid={Boolean(errors?.code)} aria-describedby={errors?.code ? "code-error" : undefined} className={errors?.code ? "field-err" : undefined} />
            <FieldError id="code-error" errors={errors?.code} />
          </div>
          <div>
            <Label htmlFor="name">Map Name *</Label>
            <Input id="name" name="name" placeholder="Enter approval map name" maxLength={200} required defaultValue={value?.name ?? ""} aria-invalid={Boolean(errors?.name)} aria-describedby={errors?.name ? "name-error" : undefined} className={errors?.name ? "field-err" : undefined} />
            <FieldError id="name-error" errors={errors?.name} />
          </div>
          <div>
            <Label htmlFor="documentType">Document Type *</Label>
            <Select id="documentType" name="documentType" defaultValue={value?.documentType ?? DOCUMENT_TYPES[0]} aria-invalid={Boolean(errors?.documentType)} aria-describedby={errors?.documentType ? "documentType-error" : undefined}>
              {DOCUMENT_TYPES.map((item) => <option key={item} value={item}>{item.replaceAll("_", " ")}</option>)}
            </Select>
            <FieldError id="documentType-error" errors={errors?.documentType} />
          </div>
          <div>
            <Label htmlFor="returnTarget">Return Target *</Label>
            <Select id="returnTarget" name="returnTarget" defaultValue={value?.returnTarget ?? "SUBMITTER"} aria-invalid={Boolean(errors?.returnTarget)} aria-describedby={errors?.returnTarget ? "returnTarget-error" : undefined}>
              <option value="SUBMITTER">Submitter</option>
              <option value="PREVIOUS_STEP_APPROVER">Previous Step Approver</option>
            </Select>
            <FieldError id="returnTarget-error" errors={errors?.returnTarget} />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="description">Description</Label>
            <textarea id="description" name="description" rows={3} maxLength={1000} defaultValue={value?.description ?? ""} placeholder="Describe the purpose of this approval map" className="mt-1 min-h-[88px] w-full rounded-md border border-[#c6cdd3] bg-white px-3 py-2 text-sm text-[#1d2d3e] outline-none transition focus:border-[#0070f2] focus:ring-2 focus:ring-[#0070f2]/15" aria-invalid={Boolean(errors?.description)} />
            <FieldError id="description-error" errors={errors?.description} />
          </div>
          <div>
            <Label htmlFor="isActive">Status *</Label>
            <Select id="isActive" name="isActive" defaultValue={String(value?.isActive ?? true)} aria-invalid={Boolean(errors?.isActive)}>
              <option value="true">Active</option><option value="false">Inactive</option>
            </Select>
            <FieldError id="isActive-error" errors={errors?.isActive} />
          </div>
        </div>
      </Panel>
      <div className="flex justify-end gap-2">
        <Link to="/system/approval-workflows"><Button type="button">Cancel</Button></Link>
        <button type="submit" form={formId} disabled={Boolean(submitting)} className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2] disabled:cursor-not-allowed disabled:opacity-50">
          <Save size={15} className="mr-2 inline" />{submitting ? "Saving..." : "Save"}
        </button>
      </div>
    </Form>
  );
}
