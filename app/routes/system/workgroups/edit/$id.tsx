import {useEffect,useRef,useState} from "react";
import {useActionData,useNavigation} from "react-router";
import {z} from "zod";
import {Breadcrumb} from "~/components/horizon-ui-kit";
import {ToastContainer} from "~/components/horizon-ui-kit/components/Overlay";
import {db} from "../../../../../src/prisma/db";
import {WorkgroupForm} from "../components/WorkgroupForm";
import {parseWorkgroupForm} from "../workgroup.schema";
import {getWorkgroup,updateWorkgroup} from "../workgroup.server";
import type {WorkgroupActionData,WorkgroupDefaults} from "../types/workgroup.types";
type Args={params:{id:string}};
const p=db.orm.public;
export async function loader({params}:Args){const company=await p.Company.where({}).first();if(!company)throw new Response("Company not found.",{status:404});const row=await getWorkgroup(company.id,params.id);if(!row)throw new Response("Workgroup not found.",{status:404});const defaults:WorkgroupDefaults={code:row.code,name:row.name,description:row.description??null,isActive:row.isActive};return {workgroup:defaults};}
export async function action({request,params}:Args&{request:Request}):Promise<WorkgroupActionData>{const company=await p.Company.where({}).first();if(!company)return {success:false,message:"Company configuration not found."};const parsed=parseWorkgroupForm(await request.formData());if(!parsed.success)return {success:false,message:"Please fix the highlighted fields.",fieldErrors:z.flattenError(parsed.error).fieldErrors};const result=await updateWorkgroup(company.id,params.id,parsed.data);if(result.notFound)return {success:false,message:"Workgroup not found."};if(Object.keys(result.fieldErrors).length)return {success:false,message:"Please fix the highlighted fields.",fieldErrors:result.fieldErrors};return {success:true,message:"Workgroup successfully updated."};}
export function meta(){return [{title:"Edit Workgroup | System"}]}
type Toast={id:number;text:string};
export default function EditWorkgroupRoute({loaderData}:{loaderData:Awaited<ReturnType<typeof loader>>}){const nav=useNavigation();const actionData=useActionData<typeof action>() as WorkgroupActionData|undefined;const [toasts,setToasts]=useState<Toast[]>([]);const last=useRef<unknown>();useEffect(()=>{if(!actionData||last.current===actionData)return;last.current=actionData;const id=Date.now();setToasts(v=>[...v,{id,text:actionData.message}]);const t=setTimeout(()=>setToasts(v=>v.filter(x=>x.id!==id)),2400);return()=>clearTimeout(t)},[actionData]);return <div className="hz-root space-y-6"><div><Breadcrumb items={[{label:"Home",to:"/"},{label:"System"},{label:"Workgroups",to:"/system/workgroups"},{label:"Edit"}]}/><div className="mt-2"><h1 className="text-3xl font-bold">Edit Workgroup</h1><p className="mt-1 text-[#556b82]">Update workgroup information.</p></div></div><WorkgroupForm formId="workgroup-edit-form" defaultValues={loaderData.workgroup} isSubmitting={nav.state==="submitting"} errors={actionData?.fieldErrors}/><ToastContainer messages={toasts}/></div>}
