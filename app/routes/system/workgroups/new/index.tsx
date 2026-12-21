import {useEffect,useRef,useState} from "react";
import {redirect,useActionData,useNavigation} from "react-router";
import {z} from "zod";
import {Breadcrumb} from "~/components/horizon-ui-kit";
import {ToastContainer} from "~/components/horizon-ui-kit/components/Overlay";
import type {Route} from "./+types/index";
import {db} from "../../../../../src/prisma/db";
import {WorkgroupForm} from "../components/WorkgroupForm";
import {parseWorkgroupForm} from "../workgroup.schema";
import {createWorkgroup} from "../workgroup.server";
import type {WorkgroupActionData} from "../types/workgroup.types";
const p=db.orm.public;
export async function action({request}:Route.ActionArgs):Promise<WorkgroupActionData|Response>{
 const parsed=parseWorkgroupForm(await request.formData());if(!parsed.success)return {success:false,message:"Please fix the highlighted fields.",fieldErrors:z.flattenError(parsed.error).fieldErrors};
 const company=await p.Company.where({}).first();if(!company)return {success:false,message:"Company has not been configured."};
 const result=await createWorkgroup(company.id,parsed.data);if(Object.keys(result.fieldErrors).length)return {success:false,message:"Please fix the highlighted fields.",fieldErrors:result.fieldErrors};
 return redirect("/system/workgroups");
}
export function meta(){return [{title:"Create Workgroup | System"}]}
type Toast={id:number;text:string};
export default function NewWorkgroupRoute(){const nav=useNavigation();const actionData=useActionData<typeof action>() as WorkgroupActionData|undefined;const [toasts,setToasts]=useState<Toast[]>([]);const last=useRef<unknown>();useEffect(()=>{if(!actionData||last.current===actionData)return;last.current=actionData;const id=Date.now();setToasts(v=>[...v,{id,text:actionData.message}]);const t=setTimeout(()=>setToasts(v=>v.filter(x=>x.id!==id)),2400);return()=>clearTimeout(t)},[actionData]);return <div className="hz-root space-y-6"><div><Breadcrumb items={[{label:"Home",to:"/"},{label:"System"},{label:"Workgroups",to:"/system/workgroups"},{label:"Create"}]}/><div className="mt-2"><h1 className="text-3xl font-bold">Create Workgroup</h1><p className="mt-1 text-[#556b82]">Create a new workgroup.</p></div></div><WorkgroupForm formId="workgroup-form" isSubmitting={nav.state==="submitting"} errors={actionData?.fieldErrors}/><ToastContainer messages={toasts}/></div>}
