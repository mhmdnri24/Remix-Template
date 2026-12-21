
import { z } from "zod";

export const companySchema = z.object({
  companyCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Company Code is required.")
    .max(30, "Maximum 30 characters."),

  companyName: z
    .string()
    .trim()
    .min(1, "Company Name is required.")
    .max(150, "Maximum 150 characters."),

  legalName: z
    .string()
    .trim()
    .max(200, "Maximum 200 characters."),

  taxNumber: z
    .string()
    .trim()
    .max(50, "Maximum 50 characters."),

  baseCurrencyId: z
    .string()
    .min(1, "Base Currency is required."),

  isActive: z
    .enum(["true", "false"])
    .transform((value) => value === "true"),
});

export type CompanySchema = z.infer<typeof companySchema>;
