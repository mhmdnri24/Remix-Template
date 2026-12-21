import { z } from "zod";
const yesNo = z.enum(["true","false"], { error:"Status is required." }).transform(v=>v==="true");
export const workgroupSchema = z.object({
 code:z.string().trim().toUpperCase().min(1,"Workgroup Code is required.").max(50,"Workgroup Code cannot exceed 50 characters."),
 name:z.string().trim().min(1,"Workgroup Name is required.").max(150,"Workgroup Name cannot exceed 150 characters."),
 description:z.string().trim().max(2000,"Description cannot exceed 2000 characters.").transform(v=>v||null),
 isActive:yesNo,
});
export function parseWorkgroupForm(formData:FormData) {
 return workgroupSchema.safeParse({code:String(formData.get("code")??""),name:String(formData.get("name")??""),description:String(formData.get("description")??""),isActive:String(formData.get("isActive")??"true")});
}
