import { z } from "zod";
import { DOCUMENT_TYPES } from "./types/approval-setting.types";

const yesNo = z
  .enum(["true", "false"], { error: "Require Approval is required." })
  .transform((value) => value === "true");

export const approvalSettingSchema = z
  .object({
    documentType: z.enum(DOCUMENT_TYPES, {
      error: "Please select a valid Document Type.",
    }),
    requireApproval: yesNo,
    approvalMapId: z
      .string()
      .trim()
      .transform((value) => value || null),
  })
  .superRefine((value, ctx) => {
    if (value.requireApproval && !value.approvalMapId) {
      ctx.addIssue({
        code: "custom",
        path: ["approvalMapId"],
        message: "Approval Map is required when approval is enabled.",
      });
    }
  });

export type ApprovalSettingSchema = z.infer<typeof approvalSettingSchema>;

export function parseApprovalSettingForm(formData: FormData) {
  return approvalSettingSchema.safeParse({
    documentType: String(formData.get("documentType") ?? ""),
    requireApproval: String(formData.get("requireApproval") ?? "false"),
    approvalMapId: String(formData.get("approvalMapId") ?? ""),
  });
}
