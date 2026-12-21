import { Form } from "react-router";
import { GitMerge, Save } from "lucide-react";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";
import { Select } from "~/components/horizon-ui-kit";
export function ApprovalRuleForm({ stepId, priority = 1 }: { stepId: string; priority?: number }) {
  return <Form method="post"><Panel>
    <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3"><GitMerge size={17} className="text-[#0070f2]"/><h3 className="text-sm font-semibold text-[#1d2d3e]">Add Approval Rule</h3></div>
    <input type="hidden" name="intent" value="rule-save"/><input type="hidden" name="stepId" value={stepId}/>
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <div className="md:col-span-2"><Label htmlFor={`rule-name-${stepId}`}>Rule Name *</Label><Input id={`rule-name-${stepId}`} name="name" required maxLength={150} placeholder="Enter rule name"/></div>
      <div><Label htmlFor={`rule-priority-${stepId}`}>Priority *</Label><Input id={`rule-priority-${stepId}`} name="priority" type="number" min={1} defaultValue={priority} required/></div>
      <div><Label htmlFor={`rule-default-${stepId}`}>Rule Type</Label><Select id={`rule-default-${stepId}`} name="isDefault" defaultValue="false"><option value="false">Conditional</option><option value="true">Default rule</option></Select></div>
      <input type="hidden" name="isActive" value="true"/>
    </div>
    <div className="mt-4 flex justify-end"><button type="submit" className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2]"><Save size={14} className="mr-2 inline"/>Add Rule</button></div>
  </Panel></Form>;
}
