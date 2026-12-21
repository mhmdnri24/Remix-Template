import { Form } from "react-router";
import { ListFilter, Plus } from "lucide-react";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";
import { Select } from "~/components/horizon-ui-kit";
const operators = ['EQUALS','NOT_EQUALS','GREATER_THAN','GREATER_THAN_OR_EQUAL','LESS_THAN','LESS_THAN_OR_EQUAL','IN','NOT_IN','CONTAINS','IS_EMPTY','IS_NOT_EMPTY','BETWEEN'];
export function ApprovalConditionForm({ stepId, ruleId }: { stepId: string; ruleId: string }) {
  return <Form method="post"><Panel>
    <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3"><ListFilter size={17} className="text-[#0070f2]"/><h3 className="text-sm font-semibold text-[#1d2d3e]">Add Rule Condition</h3></div>
    <input type="hidden" name="intent" value="condition-save"/><input type="hidden" name="stepId" value={stepId}/><input type="hidden" name="ruleId" value={ruleId}/>
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div><Label htmlFor={`field-${ruleId}`}>Field Code *</Label><Input id={`field-${ruleId}`} name="fieldCode" required placeholder="e.g. document.amount"/></div>
      <div><Label htmlFor={`operator-${ruleId}`}>Operator *</Label><Select id={`operator-${ruleId}`} name="operator">{operators.map(x=><option key={x} value={x}>{x.replaceAll('_',' ')}</option>)}</Select></div>
      <div><Label htmlFor={`value-${ruleId}`}>Value</Label><Input id={`value-${ruleId}`} name="value" placeholder="Comparison value"/></div>
      <div><Label htmlFor={`value-to-${ruleId}`}>Value To</Label><Input id={`value-to-${ruleId}`} name="valueTo" placeholder="For BETWEEN operator"/></div>
    </div>
    <div className="mt-4 flex justify-end"><button type="submit" className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2]"><Plus size={14} className="mr-2 inline"/>Add Condition</button></div>
  </Panel></Form>;
}
