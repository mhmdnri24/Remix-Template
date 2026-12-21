import { ListOrdered } from "lucide-react";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";
import { Select } from "~/components/horizon-ui-kit";

export function ApprovalStepForm({ step }: { step?: any }) {
  return <Panel>
    <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3"><ListOrdered size={17} className="text-[#0070f2]"/><h3 className="text-sm font-semibold text-[#1d2d3e]">{step ? "Edit Approval Step" : "Add Approval Step"}</h3></div>
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <input type="hidden" name="intent" value="step-save"/><input type="hidden" name="stepId" value={step?.id ?? ""}/>
      <div><Label htmlFor="stepNumber">Step Number *</Label><Input id="stepNumber" name="stepNumber" type="number" min={1} required defaultValue={step?.stepNumber ?? 1}/></div>
      <div><Label htmlFor="stepName">Step Name *</Label><Input id="stepName" name="name" required maxLength={150} placeholder="e.g. Department Approval" defaultValue={step?.name ?? ""}/></div>
      <div><Label htmlFor="approvalMode">Approval Mode *</Label><Select id="approvalMode" name="approvalMode" defaultValue={step?.approvalMode ?? "ANY"}><option value="ANY">Any approver</option><option value="ALL">All approvers</option></Select></div>
      <div className="md:col-span-2"><Label htmlFor="stepDescription">Description</Label><Input id="stepDescription" name="description" defaultValue={step?.description ?? ""} placeholder="Optional description"/></div>
      <div><Label htmlFor="skipIfNoMatchingRule">Skip if no matching rule</Label><Select id="skipIfNoMatchingRule" name="skipIfNoMatchingRule" defaultValue={String(step?.skipIfNoMatchingRule ?? false)}><option value="false">No</option><option value="true">Yes</option></Select></div>
      <div><Label htmlFor="stepIsActive">Status</Label><Select id="stepIsActive" name="isActive" defaultValue={String(step?.isActive ?? true)}><option value="true">Active</option><option value="false">Inactive</option></Select></div>
    </div>
    <div className="mt-4 flex justify-end"><button type="submit" className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2]">Save Step</button></div>
  </Panel>;
}
