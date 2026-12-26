export const DOCUMENT_TYPES = [
  'PURCHASE_REQUEST',
  'PURCHASE_REQUISITION',
  'REQUEST_FOR_QUOTATION',
  'VENDOR_QUOTATION',
  'QUOTATION_COMPARISON',
  'PURCHASE_ORDER',
  'PURCHASE_RECEIPT',
  'PURCHASE_RETURN',
  'PURCHASE_ORDER_AMENDMENT',
  'PURCHASE_REQUISITION_AWARD',
  'AP_BILL',
] as const;

export const OPERATORS = [
  'EQUALS',
  'NOT_EQUALS',
  'GREATER_THAN',
  'GREATER_THAN_OR_EQUAL',
  'LESS_THAN',
  'LESS_THAN_OR_EQUAL',
  'IN',
  'NOT_IN',
  'CONTAINS',
  'IS_EMPTY',
  'IS_NOT_EMPTY',
  'BETWEEN',
] as const;

export type ApprovalMapRow={id:string;code:string;name:string;documentType:string;version:number;isActive:boolean;stepCount:number;ruleCount:number};
export type FieldErrors=Record<string,string[]|undefined>;
export type ActionResult={success:boolean;message:string;fieldErrors?:FieldErrors};
export type SelectOption={value:string;label:string};
export type ApprovalMapData={id:string;code:string;name:string;documentType:string;description:string|null;version:number;isActive:boolean;returnTarget:string;steps:Array<{id:string;stepNumber:number;name:string;description:string|null;approvalMode:string;skipIfNoMatchingRule:boolean;isActive:boolean;rules:Array<{id:string;name:string;priority:number;isDefault:boolean;isActive:boolean;conditions:Array<{id:string;fieldCode:string;operator:string;value:unknown;valueTo:unknown}>;approvers:Array<{id:string;approverType:string;userId:string|null;workgroupId:string|null;workgroupMode:string;label:string}>}>}>};
