import {z} from 'zod';
const text=(max:number)=>z.string().trim().max(max).transform(v=>v||null);
export const mapSchema=z.object({code:z.string().trim().toUpperCase().min(1).max(40),name:z.string().trim().min(1).max(200),documentType:z.string().min(1),description:text(500),returnTarget:z.string().min(1),isActive:z.enum(['true','false']).transform(v=>v==='true')});
export const stepSchema=z.object({stepNumber:z.coerce.number().int().positive(),name:z.string().trim().min(1).max(150),description:text(500),approvalMode:z.enum(['ANY','ALL']),skipIfNoMatchingRule:z.enum(['true','false']).transform(v=>v==='true'),isActive:z.enum(['true','false']).transform(v=>v==='true')});
export const ruleSchema=z.object({name:z.string().trim().min(1).max(150),priority:z.coerce.number().int().positive(),isDefault:z.enum(['true','false']).transform(v=>v==='true'),isActive:z.enum(['true','false']).transform(v=>v==='true')});
export const conditionSchema=z.object({fieldCode:z.string().trim().min(1).max(150),operator:z.string().min(1),value:z.string(),valueTo:z.string()});
export const approverSchema=z.object({approverType:z.enum(['USER','WORKGROUP']),userId:z.string(),workgroupId:z.string(),workgroupMode:z.enum(['ANY_MEMBER','ALL_MEMBERS'])}).superRefine((v,c)=>{if(v.approverType==='USER'&&!v.userId)c.addIssue({code:'custom',path:['userId'],message:'Select a user.'});if(v.approverType==='WORKGROUP'&&!v.workgroupId)c.addIssue({code:'custom',path:['workgroupId'],message:'Select a workgroup.'})});
export const readForm=(fd:FormData)=>Object.fromEntries([...fd.entries()].map(([k,v])=>[k,String(v)]));
