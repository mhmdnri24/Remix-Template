import { z } from "zod";

export const approvalDecisionSchema = z.object({
  taskId: z.string().min(1, "Approval task is required."),
  decision: z.enum(["APPROVE", "REJECT", "RETURN"]),
  comments: z.string().optional().default(""),
});
export type ApprovalDecisionForm = z.infer<typeof approvalDecisionSchema>;
