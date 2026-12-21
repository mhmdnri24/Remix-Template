import { useEffect, useRef, useState } from "react";
import { Form, Link, useActionData, useNavigation } from "react-router";
import { z } from "zod";
import { ArrowLeft, Save, Building2, MapPin, Contact } from "lucide-react";

import { Breadcrumb, Button, Select } from "~/components/horizon-ui-kit";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";

import type { Route } from "./+types/index";
import { db } from "../../../../../src/prisma/db";

const p = db.orm.public;

// ============================================================
// ZOD SCHEMA
// ============================================================

const branchSchema = z.object({
  branchCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Branch Code is required.")
    .max(30, "Branch Code cannot exceed 30 characters."),

  branchName: z
    .string()
    .trim()
    .min(1, "Branch Name is required.")
    .max(150, "Branch Name cannot exceed 150 characters."),

  address: z
    .string()
    .trim()
    .transform((value) => value || null),

  phone: z
    .string()
    .trim()
    .max(30, "Phone cannot exceed 30 characters.")
    .transform((value) => value || null),

  email: z
    .string()
    .trim()
    .max(150, "Email cannot exceed 150 characters.")
    .refine(
      (value) => value === "" || z.email().safeParse(value).success,
      "Invalid email address.",
    )
    .transform((value) => value || null),

  isActive: z.enum(["true", "false"]).transform((value) => value === "true"),
});

// ============================================================
// LOADER
// ============================================================

export async function loader() {
  const company = await p.Company.where({}).first();

  return {
    companyExists: Boolean(company),
  };
}

// ============================================================
// ACTION
// ============================================================

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();

  const parsed = branchSchema.safeParse({
    branchCode: String(formData.get("branchCode") ?? ""),
    branchName: String(formData.get("branchName") ?? ""),
    address: String(formData.get("address") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    isActive: String(formData.get("isActive") ?? "true"),
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid branch data.",
    };
  }

  const { branchCode, branchName, address, phone, email, isActive } =
    parsed.data;

  // Get Company
  const company = await p.Company.where({}).first();

  if (!company) {
    return {
      success: false,
      message: "Company has not been configured.",
    };
  }

  // Check duplicate Branch Code within Company
  const existingBranch = await p.Branch.where({
    companyId: company.id,
    branchCode,
  }).first();

  if (existingBranch) {
    return {
      success: false,
      message: `Branch Code "${branchCode}" already exists.`,
    };
  }

  // Create Branch
  await p.Branch.create({
    companyId: company.id,
    branchCode,
    branchName,
    address,
    phone,
    email,
    isActive,
  });

  return {
    success: true,
    message: "Branch successfully created.",
  };
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Create Branch | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = {
  id: number;
  text: string;
};

export default function BranchNewRoute({ loaderData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>();

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const lastActionDataRef = useRef<typeof actionData>(undefined);

  const isSubmitting = navigation.state === "submitting";

  useEffect(() => {
    if (!actionData || lastActionDataRef.current === actionData) {
      return;
    }

    lastActionDataRef.current = actionData;

    const id = Date.now();

    setToasts((previous) => [
      ...previous,
      {
        id,
        text: actionData.message,
      },
    ]);

    const timeout = setTimeout(() => {
      setToasts((previous) => previous.filter((toast) => toast.id !== id));
    }, 2400);

    return () => clearTimeout(timeout);
  }, [actionData]);

  if (!loaderData.companyExists) {
    return (
      <div className="hz-root space-y-4">
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Master Data" },
            { label: "Branch", to: "/master-data/branches" },
            { label: "Create" },
          ]}
        />

        <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm">
          Company information has not been configured.
        </div>
      </div>
    );
  }

  return (
    <div className="hz-root space-y-6">
      {/* Header */}
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Master Data" },
            { label: "Branch", to: "/master-data/branches" },
            { label: "Create" },
          ]}
        />

        <div className="mt-2 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Create Branch</h1>
            <p className="mt-1 text-[#556b82]">Create a new company branch.</p>
          </div>
        </div>
      </div>

      <Form id="branch-form" method="post" className="space-y-4">
        {/* General Information */}
        <Panel>
          <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
            <Building2 size={17} className="text-[#0070f2]" />
            <h2 className="text-sm font-semibold text-[#1d2d3e]">
              General Information
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="branchCode">Branch Code *</Label>
              <Input
                id="branchCode"
                name="branchCode"
                placeholder="Enter branch code"
              />
            </div>

            <div>
              <Label htmlFor="branchName">Branch Name *</Label>
              <Input
                id="branchName"
                name="branchName"
                placeholder="Enter branch name"
              />
            </div>

            <div>
              <Label htmlFor="isActive">Status *</Label>

              <Select name="baseCurrencyId" defaultValue={"true"} required>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </Select>
            </div>
          </div>
        </Panel>

        {/* Address */}
        <Panel>
          <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
            <MapPin size={17} className="text-[#0070f2]" />
            <h2 className="text-sm font-semibold text-[#1d2d3e]">
              Address Information
            </h2>
          </div>

          <div>
            <Label htmlFor="address">Address</Label>
            <Input
              id="address"
              name="address"
              placeholder="Enter branch address"
            />
          </div>
        </Panel>

        {/* Contact */}
        <Panel>
          <div className="mb-4 flex items-center gap-2 border-b border-[#e5e8eb] pb-3">
            <Contact size={17} className="text-[#0070f2]" />
            <h2 className="text-sm font-semibold text-[#1d2d3e]">
              Contact Information
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" name="phone" placeholder="+62 ..." />
            </div>

            <div>
              <Label htmlFor="email">Email Address</Label>
              <Input id="email" name="email" placeholder="branch@company.com" />
            </div>
          </div>
        </Panel>
        <div className="flex justify-end gap-2">
          <Link to="/master-data/branches">
            <Button type="button">Cancel</Button>
          </Link>

          <button
            type="submit"
            form="branch-form"
            disabled={isSubmitting}
            className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2] disabled:opacity-50"
          >
            <Save size={15} className="mr-2 inline" />
            {isSubmitting ? "Saving..." : "Save"}
          </button>
        </div>
      </Form>

      <ToastContainer messages={toasts} />
    </div>
  );
}
