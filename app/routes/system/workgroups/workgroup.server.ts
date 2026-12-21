import { db } from "../../../../src/prisma/db";
import type { WorkgroupFieldErrors } from "./types/workgroup.types";
const p=db.orm.public;

export async function getWorkgroups(companyId:string, search="") {
 const all=await p.Workgroup.where({companyId}).all();
 const q=search.trim().toLowerCase();
 const filtered=q?all.filter(x=>x.code.toLowerCase().includes(q)||x.name.toLowerCase().includes(q)):all;
 return Promise.all(filtered.map(async x=>({id:x.id,code:x.code,name:x.name,description:x.description??null,isActive:x.isActive,createdAt:x.createdAt.toISOString(),memberCount:(await p.WorkgroupMember.where({workgroupId:x.id}).all()).length})));
}
export async function getWorkgroup(companyId:string,id:string) {
 return p.Workgroup.where({id,companyId}).first();
}
export async function createWorkgroup(companyId:string,data:{code:string;name:string;description:string|null;isActive:boolean}) {
 const exists=await p.Workgroup.where({companyId,code:data.code}).first();
 if(exists) return {fieldErrors:{code:[`Workgroup Code "${data.code}" already exists.`]} as WorkgroupFieldErrors};
 await p.Workgroup.create({companyId,...data});
 return {fieldErrors:{} as WorkgroupFieldErrors};
}
export async function updateWorkgroup(companyId:string,id:string,data:{code:string;name:string;description:string|null;isActive:boolean}) {
 const current=await getWorkgroup(companyId,id);
 if(!current) return {notFound:true,fieldErrors:{} as WorkgroupFieldErrors};
 const duplicate=await p.Workgroup.where({companyId,code:data.code}).first();
 const fieldErrors:WorkgroupFieldErrors={};
 if(duplicate&&duplicate.id!==id) fieldErrors.code=[`Workgroup Code "${data.code}" already exists.`];
 if(Object.keys(fieldErrors).length) return {fieldErrors};
 await p.Workgroup.where({id,companyId}).updateFirst(data);
 return {fieldErrors};
}
export async function deleteWorkgroup(companyId:string,id:string) {
 const row=await getWorkgroup(companyId,id);
 if(!row) return {success:false,message:"Workgroup not found."};
 const members=await p.WorkgroupMember.where({workgroupId:id}).all();
 if(members.length) return {success:false,message:"Workgroup masih memiliki anggota. Hapus seluruh anggota terlebih dahulu."};
 const approver=await p.ApprovalRuleApprover.where({workgroupId:id}).first();
 if(approver) return {success:false,message:"Workgroup masih digunakan oleh Approval Rule dan tidak dapat dihapus."};
 const tasks=await p.ApprovalTask.where({assignedWorkgroupId:id}).first();
 if(tasks) return {success:false,message:"Workgroup masih digunakan oleh Approval Task dan tidak dapat dihapus."};
 await p.Workgroup.where({id,companyId}).deleteFirst();
 return {success:true,message:"Workgroup successfully deleted."};
}
export async function getWorkgroupMembers(companyId:string,workgroupId:string) {
 const group=await getWorkgroup(companyId,workgroupId);
 if(!group) return null;
 const links=await p.WorkgroupMember.where({workgroupId}).all();
 const rows=[];
 for(const link of links) {
  const uc=await p.UserCompany.where({id:link.userCompanyId,companyId}).first();
  if(!uc) continue;
  const user=await p.AppUser.where({id:uc.userId}).first();
  if(user) rows.push({id:link.id,userCompanyId:uc.id,fullName:user.fullName,email:user.email,username:user.username??null,isActive:link.isActive});
 }
 return rows;
}
export async function getAvailableUsers(companyId:string,workgroupId:string,search="") {
 const links=await p.WorkgroupMember.where({workgroupId}).all();
 const linked=new Set(links.map(x=>x.userCompanyId));
 const companies=await p.UserCompany.where({companyId,isActive:true}).all();
 const q=search.trim().toLowerCase(); const rows=[];
 for(const uc of companies) {
  if(linked.has(uc.id)) continue;
  const user=await p.AppUser.where({id:uc.userId}).first();
  if(user&&(!q||user.fullName.toLowerCase().includes(q)||user.email.toLowerCase().includes(q)||(user.username??"").toLowerCase().includes(q)))
   rows.push({id:uc.id,fullName:user.fullName,email:user.email,username:user.username??null});
 }
 return rows;
}
export async function addWorkgroupMember(companyId:string,workgroupId:string,userCompanyId:string) {
 const group=await getWorkgroup(companyId,workgroupId);
 if(!group) return {success:false,message:"Workgroup not found."};
 const uc=await p.UserCompany.where({id:userCompanyId,companyId,isActive:true}).first();
 if(!uc) return {success:false,message:"User is not available in the active company."};
 const duplicate=await p.WorkgroupMember.where({workgroupId,userCompanyId}).first();
 if(duplicate) return {success:false,message:"User is already a member of this Workgroup."};
 await p.WorkgroupMember.create({workgroupId,userCompanyId,isActive:true});
 return {success:true,message:"Member added successfully."};
}
export async function removeWorkgroupMember(companyId:string,workgroupId:string,memberId:string) {
 const group=await getWorkgroup(companyId,workgroupId);
 if(!group) return {success:false,message:"Workgroup not found."};
 const member=await p.WorkgroupMember.where({id:memberId,workgroupId}).first();
 if(!member) return {success:false,message:"Member not found."};
 const uc=await p.UserCompany.where({id:member.userCompanyId,companyId}).first();
 if(!uc) return {success:false,message:"Member is outside the active company."};
 await p.WorkgroupMember.where({id:memberId,workgroupId}).deleteFirst();
 return {success:true,message:"Member removed successfully."};
}
