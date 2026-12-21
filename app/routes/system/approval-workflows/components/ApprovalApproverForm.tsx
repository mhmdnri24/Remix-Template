import { Form } from "react-router";
import { UserPlus, Users } from "lucide-react";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Label } from "~/components/horizon-ui-kit/components/Field";
import { Select } from "~/components/horizon-ui-kit";
export function ApprovalApproverForm({ stepId, ruleId, users, workgroups }: { stepId: string; ruleId: string; users: any[]; workgroups: any[] }) {
  return <Form method="post"><Panel>
    <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3"><UserPlus size={17} className="text-[#0070f2]"/><h3 className="text-sm font-semibold text-[#1d2d3e]">Add Approver</h3></div>
    <input type="hidden" name="intent" value="approver-add"/><input type="hidden" name="stepId" value={stepId}/><input type="hidden" name="ruleId" value={ruleId}/>
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <div><Label htmlFor={`approver-type-${ruleId}`}>Approver Type *</Label><Select id={`approver-type-${ruleId}`} name="approverType"><option value="USER">User</option><option value="WORKGROUP">Workgroup</option></Select></div>
      <div><Label htmlFor={`approver-user-${ruleId}`}>User</Label><Select id={`approver-user-${ruleId}`} name="userId"><option value="">Select user</option>{users.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</Select></div>
      <div><Label htmlFor={`approver-workgroup-${ruleId}`}>Workgroup</Label><Select id={`approver-workgroup-${ruleId}`} name="workgroupId"><option value="">Select workgroup</option>{workgroups.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}</Select></div>
      <div><Label htmlFor={`workgroup-mode-${ruleId}`}>Workgroup Approval Mode</Label><Select id={`workgroup-mode-${ruleId}`} name="workgroupMode"><option value="ANY_MEMBER">Any member</option><option value="ALL_MEMBERS">All members</option></Select></div>
    </div>
    <p className="mt-3 flex items-center gap-1 text-xs text-[#556b82]"><Users size={13}/> Select either a user or a workgroup according to the approver type.</p>
    <div className="mt-4 flex justify-end"><button type="submit" className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2]"><UserPlus size={14} className="mr-2 inline"/>Add Approver</button></div>
  </Panel></Form>;
}
