import { z } from "zod";

const requiredDate = (label: string) => z.string().trim().min(1, `${label} is required.`).refine((value) => !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime()), `Invalid ${label.toLowerCase()}.`).transform((value) => new Date(`${value}T00:00:00.000Z`));

export const fiscalYearSchema = z.object({
  yearCode: z.string().trim().toUpperCase().min(1, "Fiscal Year Code is required.").max(30, "Fiscal Year Code cannot exceed 30 characters."),
  yearName: z.string().trim().min(1, "Fiscal Year Name is required.").max(150, "Fiscal Year Name cannot exceed 150 characters."),
  startDate: requiredDate("Start Date"),
  endDate: requiredDate("End Date"),
  status: z.enum(["OPEN", "CLOSED"]),
  isActive: z.enum(["true", "false"]).transform((value) => value === "true"),
}).refine((value) => value.endDate >= value.startDate, { path: ["endDate"], message: "End Date must be on or after Start Date." });

export type FiscalYearSchema = z.infer<typeof fiscalYearSchema>;

export function parseFiscalYearForm(formData: FormData) {
  const read = (name: string, fallback = "") => String(formData.get(name) ?? fallback);
  return fiscalYearSchema.safeParse({
    yearCode: read("yearCode"), yearName: read("yearName"),
    startDate: read("startDate"), endDate: read("endDate"),
    status: read("status", "OPEN"), isActive: read("isActive", "true"),
  });
}

export const accountingPeriodSchema = z.object({
  id: z.string().min(1),
  periodCode: z.string().trim().min(1, "Period Code is required.").max(40),
  periodName: z.string().trim().min(1, "Period Name is required.").max(150),
  startDate: requiredDate("Start Date"),
  endDate: requiredDate("End Date"),
  status: z.enum(["FUTURE", "OPEN", "CLOSED", "LOCKED"]),
}).refine((value) => value.endDate >= value.startDate, { path: ["endDate"], message: "End Date must be on or after Start Date." });
