import {useEffect,useRef,useState} from "react";
import {useFetcher,useLoaderData,useNavigate} from "react-router";
import {z} from "zod";
import {Breadcrumb} from "~/components/horizon-ui-kit";
import {Dialog,ToastContainer} from "~/components/horizon-ui-kit/components/Overlay";
import {Input} from "~/components/horizon-ui-kit/components/Field";
import {db} from "../../../../src/prisma/db";
import {WorkgroupGrid} from "./components/WorkgroupGrid";
import {getWorkgroups,getWorkgroupMembers,getAvailableUsers,addWorkgroupMember,removeWorkgroupMember,deleteWorkgroup} from "./workgroup.server";
import type {WorkgroupRow,WorkgroupMemberRow,AvailableUser} from "./types/workgroup.types";
const p=db.orm.public;
export async function loader({request}:{request:Request}) {
 const company=await p.Company.where({}).first();
 if(!company)return {rows:[] as WorkgroupRow[],companyExists:false,search:"",members:[] as WorkgroupMemberRow[],available:[] as AvailableUser[],selectedId:""};
 const url=new URL(request.url); const search=url.searchParams.get("q")??""; const selectedId=url.searchParams.get("members")??""; const userSearch=url.searchParams.get("userQ")??"";
 const rows=await getWorkgroups(company.id,search);
 const members=selectedId?(await getWorkgroupMembers(company.id,selectedId)??[]):[];
 const available=selectedId?await getAvailableUsers(company.id,selectedId,userSearch):[];
 return {rows,companyExists:true,search,members,available,selectedId,userSearch};
}
const schema=z.object({ids:z.array(z.string().min(1)).min(1)});
export async function action({request}:{request:Request}) {
 const fd=await request.formData(); const intent=String(fd.get("intent")??""); const company=await p.Company.where({}).first();
 if(!company)return {success:false,message:"Company has not been configured."};
 if(intent==="delete"){const parsed=schema.safeParse({ids:fd.getAll("ids").map(String)});if(!parsed.success)return {success:false,message:"No Workgroup selected."};let count=0;const errors=[];for(const id of parsed.data.ids){const r=await deleteWorkgroup(company.id,id);if(r.success)count++;else errors.push(r.message)}return {success:count>0,message:errors.length?errors.join(" "):`${count} Workgroup(s) deleted.`};}
 const workgroupId=String(fd.get("workgroupId")??"");
 if(intent==="add-member")return addWorkgroupMember(company.id,workgroupId,String(fd.get("userCompanyId")??""));
 if(intent==="remove-member")return removeWorkgroupMember(company.id,workgroupId,String(fd.get("memberId")??""));
 return {success:false,message:"Unknown action."};
}
type Toast={id:number;text:string};
export default function WorkgroupsRoute(){
 const data=useLoaderData<typeof loader>();const navigate=useNavigate();const fetcher=useFetcher<typeof action>();
 const [pending,setPending]=useState<WorkgroupRow[]>([]);const [toasts,setToasts]=useState<Toast[]>([]);const last=useRef<unknown>(undefined);
 const [userQ,setUserQ]=useState(data.userSearch??"");
 useEffect(()=>{if(!fetcher.data||last.current===fetcher.data)return;last.current=fetcher.data;const id=Date.now();setToasts(v=>[...v,{id,text:fetcher.data!.message}]);const t=setTimeout(()=>setToasts(v=>v.filter(x=>x.id!==id)),2400);if(fetcher.data.success)navigate(".",{replace:true});return()=>clearTimeout(t)},[fetcher.data,navigate]);
 const deleting=fetcher.state!=="idle";
 const confirm=()=>{const fd=new FormData();fd.set("intent","delete");pending.forEach(r=>fd.append("ids",r.id));fetcher.submit(fd,{method:"post"});setPending([])};
 return <div className="hz-root space-y-5"><div><Breadcrumb items={[{label:"Home",to:"/"},{label:"System"},{label:"Workgroups"}]}/><div className="mt-2"><h1 className="text-3xl font-bold">Workgroups</h1><p className="mt-1 text-[#556b82]">Manage workgroups and their members.</p></div></div>
 {!data.companyExists?<div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm">Company information has not been configured.</div>:<>
 <form method="get" className="flex gap-2"><Input name="q" defaultValue={data.search} placeholder="Search code or workgroup name" className="max-w-sm"/><button className="rounded-md border px-4 text-sm">Search</button></form>
 <div className="h-[50vh] min-h-[400px]"><WorkgroupGrid rows={data.rows} totalCount={data.rows.length} onCreate={()=>navigate("/system/workgroups/new")} onEdit={r=>navigate(`/system/workgroups/edit/${r.id}`)} onDelete={setPending} onMembers={r=>navigate(`?members=${r.id}`)} onRefresh={()=>navigate(".",{replace:true})}/></div>
 {data.selectedId&&<section className="rounded-lg border border-[#e5e8eb] bg-white p-4 space-y-3"><div className="flex items-center justify-between"><h2 className="font-semibold">Workgroup Members</h2><button className="text-sm text-[#0070f2]" onClick={()=>navigate("/system/workgroups")}>Close</button></div>
 <form method="get" className="flex gap-2"><input type="hidden" name="members" value={data.selectedId}/><Input name="userQ" value={userQ} onChange={e=>setUserQ(e.target.value)} placeholder="Search available users"/><button className="rounded-md border px-3 text-sm">Search</button></form>
 <div className="grid gap-4 md:grid-cols-2"><div><h3 className="mb-2 text-sm font-semibold">Current Members ({data.members.length})</h3>{data.members.map(m=><div key={m.id} className="flex items-center justify-between border-b py-2 text-sm"><span>{m.fullName} · {m.email}</span><fetcher.Form method="post"><input type="hidden" name="intent" value="remove-member"/><input type="hidden" name="workgroupId" value={data.selectedId}/><input type="hidden" name="memberId" value={m.id}/><button className="text-[#aa0808]">Remove</button></fetcher.Form></div>)}{!data.members.length&&<p className="text-sm text-[#667085]">No members.</p>}</div>
 <div><h3 className="mb-2 text-sm font-semibold">Add Members</h3>{data.available.map(u=><div key={u.id} className="flex items-center justify-between border-b py-2 text-sm"><span>{u.fullName} · {u.email}</span><fetcher.Form method="post"><input type="hidden" name="intent" value="add-member"/><input type="hidden" name="workgroupId" value={data.selectedId}/><input type="hidden" name="userCompanyId" value={u.id}/><button className="text-[#0070f2]">Add</button></fetcher.Form></div>)}{!data.available.length&&<p className="text-sm text-[#667085]">No available users found.</p>}</div></div></section>}
 </>}
 <Dialog open={pending.length>0} title="Delete Workgroup" onClose={()=>{if(!deleting)setPending([])}} onConfirm={confirm}><p>Are you sure you want to delete {pending.length} Workgroup(s)?</p><ul className="list-disc pl-5 text-sm">{pending.map(r=><li key={r.id}>{r.code} - {r.name}</li>)}</ul><p className="mt-2 text-sm text-[#aa0808]">Deletion is blocked while members or approval references exist.</p></Dialog><ToastContainer messages={toasts}/></div>;
}
