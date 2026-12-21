import { z } from "zod";

const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} cannot exceed ${max} characters.`)
    .transform((value) => value || null);

const yesNo = (label: string) =>
  z
    .enum(["true", "false"], { error: `${label} is required.` })
    .transform((value) => value === "true");

export const vendorSchema = z.object({
  vendorCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Vendor Code is required.")
    .max(40, "Vendor Code cannot exceed 40 characters."),

  vendorName: z
    .string()
    .trim()
    .min(1, "Vendor Name is required.")
    .max(200, "Vendor Name cannot exceed 200 characters."),

  taxNumber: optionalText("Tax Number", 50),

  email: z
    .string()
    .trim()
    .max(150, "Email cannot exceed 150 characters.")
    .refine(
      (value) => value === "" || z.email().safeParse(value).success,
      "Invalid email address.",
    )
    .transform((value) => value || null),

  phone: optionalText("Phone", 30),

  // "" = tidak diisi (disimpan NULL)
  paymentTermId: z
    .string()
    .trim()
    .transform((value) => value || null),
  currencyId: z
    .string()
    .trim()
    .transform((value) => value || null),
  defaultApAccountId: z
    .string()
    .trim()
    .transform((value) => value || null),

  isTaxable: yesNo("Taxable"),
  isActive: yesNo("Status"),
});

export type VendorSchema = z.infer<typeof vendorSchema>;

export function parseVendorForm(formData: FormData) {
  const read = (name: string, fallback = "") =>
    String(formData.get(name) ?? fallback);

  return vendorSchema.safeParse({
    vendorCode: read("vendorCode"),
    vendorName: read("vendorName"),
    taxNumber: read("taxNumber"),
    email: read("email"),
    phone: read("phone"),
    paymentTermId: read("paymentTermId"),
    currencyId: read("currencyId"),
    defaultApAccountId: read("defaultApAccountId"),
    isTaxable: read("isTaxable", "false"),
    isActive: read("isActive", "true"),
  });
}