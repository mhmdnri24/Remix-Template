
import { z } from "zod";

export const branchSchema = z.object({
  branchCode: z
    .string()
    .trim()
    .min(1, "Branch Code is required")
    .max(30, "Maximum 30 characters"),

  branchName: z
    .string()
    .trim()
    .min(1, "Branch Name is required")
    .max(150, "Maximum 150 characters"),

  address: z
    .string()
    .trim()
    .max(255, "Maximum 255 characters")
    .default(""),

  phone: z
    .string()
    .trim()
    .max(30, "Maximum 30 characters")
    .default(""),

  email: z
    .string()
    .trim()
    .max(150, "Maximum 150 characters")
    .refine(
      (value) => value === "" || z.email().safeParse(value).success,
      "Invalid email address",
    )
    .default(""),

  isActive: z
    .enum(["true", "false"])
    .transform((value) => value === "true"),
});

export type BranchSchema = z.infer<typeof branchSchema>;
