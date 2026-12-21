import { z } from "zod";
import { ACCOUNT_ROLES } from "./types/item-account-mapping.types";

export const itemAccountMappingSchema = z.object({
  itemClassId: z.string().trim().min(1, "Item Class is required."),
  accountRole: z.enum(ACCOUNT_ROLES, { error: "Account Role is required." }),
  accountId: z.string().trim().min(1, "Chart of Account is required."),
});

export type ItemAccountMappingSchema = z.infer<typeof itemAccountMappingSchema>;

export function parseItemAccountMappingForm(formData: FormData) {
  return itemAccountMappingSchema.safeParse({
    itemClassId: String(formData.get("itemClassId") ?? ""),
    accountRole: String(formData.get("accountRole") ?? ""),
    accountId: String(formData.get("accountId") ?? ""),
  });
}
