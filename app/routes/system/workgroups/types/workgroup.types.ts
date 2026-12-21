export type WorkgroupRow = { id:string; code:string; name:string; description:string|null; memberCount:number; isActive:boolean; createdAt:string };
export type WorkgroupDefaults = { code:string; name:string; description:string|null; isActive:boolean };
export type WorkgroupFieldErrors = Partial<Record<"code"|"name"|"description"|"isActive", string[]>>;
export type WorkgroupActionData = { success:boolean; message:string; fieldErrors?:WorkgroupFieldErrors };
export type WorkgroupMemberRow = { id:string; userCompanyId:string; fullName:string; email:string; username:string|null; isActive:boolean };
export type AvailableUser = { id:string; fullName:string; email:string; username:string|null };
