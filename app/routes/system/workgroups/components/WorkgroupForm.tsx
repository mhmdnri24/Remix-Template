import { Form, Link } from "react-router";
import { Save, Users } from "lucide-react";
import { Button, Select } from "~/components/horizon-ui-kit";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";
import { FieldError } from "./FieldError";
import type { WorkgroupDefaults, WorkgroupFieldErrors } from "../types/workgroup.types";
type Props={formId:string;isSubmitting:boolean;errors?:WorkgroupFieldErrors;defaultValues?:WorkgroupDefaults};
export function WorkgroupForm({formId,isSubmitting,errors,defaultValues}:Props){
 return <Form id={formId} method="post" className="space-y-4" noValidate>
  <Panel>
   <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3"><Users size={17} className="text-[#0070f2]"/><h2 className="text-sm font-semibold text-[#1d2d3e]">General Information</h2></div>
   <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
    <div><Label htmlFor="code">Workgroup Code *</Label><Input id="code" name="code" maxLength={50} placeholder="Enter workgroup code" defaultValue={defaultValues?.code??""} aria-invalid={Boolean(errors?.code)} className={errors?.code?"field-err":undefined}/><FieldError id="code-error" errors={errors?.code}/></div>
    <div><Label htmlFor="name">Workgroup Name *</Label><Input id="name" name="name" maxLength={150} placeholder="Enter workgroup name" defaultValue={defaultValues?.name??""} aria-invalid={Boolean(errors?.name)} className={errors?.name?"field-err":undefined}/><FieldError id="name-error" errors={errors?.name}/></div>
    <div className="md:col-span-2"><Label htmlFor="description">Description</Label><Input id="description" name="description" maxLength={2000} defaultValue={defaultValues?.description??""}/><FieldError id="description-error" errors={errors?.description}/></div>
    <div><Label htmlFor="isActive">Status *</Label><Select id="isActive" name="isActive" defaultValue={String(defaultValues?.isActive??true)}><option value="true">Active</option><option value="false">Inactive</option></Select><FieldError id="isActive-error" errors={errors?.isActive}/></div>
   </div>
  </Panel>
  <div className="flex justify-end gap-2"><Link to="/system/workgroups"><Button type="button">Cancel</Button></Link><button type="submit" form={formId} disabled={isSubmitting} className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2] disabled:opacity-50"><Save size={15} className="mr-2 inline"/>{isSubmitting?"Saving...":"Save"}</button></div>
 </Form>;
}
