import { Form, Link } from "react-router";
import { CalendarDays, Save } from "lucide-react";
import { Button } from "~/components/horizon-ui-kit";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";
import { Select } from "~/components/horizon-ui-kit";
import { FieldError } from "./FieldError";
import type { FiscalYearFieldErrors, FiscalYearFormDefaults } from "../types/fiscal-year.types";

type Props = { formId: string; isSubmitting: boolean; errors?: FiscalYearFieldErrors; defaultValues?: FiscalYearFormDefaults; };
export function FiscalYearForm({ formId, isSubmitting, errors, defaultValues }: Props) {
  return <Form id={formId} method="post" className="space-y-4" noValidate>
    <Panel>
      <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3"><CalendarDays size={17} className="text-[#0070f2]"/><h2 className="text-sm font-semibold text-[#1d2d3e]">Fiscal Year Information</h2></div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div><Label htmlFor="yearCode">Fiscal Year Code *</Label><Input id="yearCode" name="yearCode" maxLength={30} placeholder="FY2026" defaultValue={defaultValues?.yearCode ?? ""} aria-invalid={Boolean(errors?.yearCode)} className={errors?.yearCode ? "field-err" : undefined}/><FieldError id="yearCode-error" errors={errors?.yearCode}/></div>
        <div><Label htmlFor="yearName">Fiscal Year Name *</Label><Input id="yearName" name="yearName" maxLength={150} placeholder="Fiscal Year 2026" defaultValue={defaultValues?.yearName ?? ""} aria-invalid={Boolean(errors?.yearName)} className={errors?.yearName ? "field-err" : undefined}/><FieldError id="yearName-error" errors={errors?.yearName}/></div>
        <div><Label htmlFor="startDate">Start Date *</Label><Input id="startDate" name="startDate" type="date" defaultValue={defaultValues?.startDate ?? ""} aria-invalid={Boolean(errors?.startDate)}/><FieldError id="startDate-error" errors={errors?.startDate}/></div>
        <div><Label htmlFor="endDate">End Date *</Label><Input id="endDate" name="endDate" type="date" defaultValue={defaultValues?.endDate ?? ""} aria-invalid={Boolean(errors?.endDate)}/><FieldError id="endDate-error" errors={errors?.endDate}/></div>
        <div><Label htmlFor="status">Status *</Label><Select id="status" name="status" defaultValue={defaultValues?.status ?? "OPEN"}><option value="OPEN">Open</option><option value="CLOSED">Closed</option></Select><FieldError errors={errors?.status}/></div>
        <div><Label htmlFor="isActive">Record Status *</Label><Select id="isActive" name="isActive" defaultValue={String(defaultValues?.isActive ?? true)}><option value="true">Active</option><option value="false">Inactive</option></Select><FieldError errors={errors?.isActive}/></div>
      </div>
      <p className="mt-3 text-xs text-[#667085]">Periods are generated separately after the fiscal year has been saved.</p>
    </Panel>
    <div className="flex justify-end gap-2"><Link to="/accounting/fiscal-years"><Button type="button">Cancel</Button></Link><button type="submit" form={formId} disabled={isSubmitting} className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2] disabled:opacity-50"><Save size={15} className="mr-2 inline"/>{isSubmitting ? "Saving..." : "Save"}</button></div>
  </Form>;
}
