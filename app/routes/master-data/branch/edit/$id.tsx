import { useEffect, useRef } from "react";
import { Form, Link, useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb, Select } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { Button } from "~/components/horizon-ui-kit/components/Button";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";
import { Panel } from "~/components/horizon-ui-kit/components/Containers";

import { db } from "../../../../../src/prisma/db";
import { Save } from "lucide-react";

type RouteLoaderArgs = { params: { id: string } };
type RouteActionArgs = { request: Request; params: { id: string } };
type BranchRecord = {
  branchCode: string;
  branchName: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  isActive: boolean;
};
type EditBranchProps = { loaderData: { branch: BranchRecord } };

const p = db.orm.public;

const branchSchema = z.object({
  branchCode: z.string().trim().min(1, "Branch code is required.").max(30),
  branchName: z.string().trim().min(1, "Branch name is required.").max(150),
  address: z
    .string()
    .trim()
    .transform((value) => value || null),
  phone: z
    .string()
    .trim()
    .max(30)
    .transform((value) => value || null),
  email: z
    .string()
    .trim()
    .max(150)
    .refine(
      (value) => !value || z.email().safeParse(value).success,
      "Invalid email address.",
    )
    .transform((value) => value || null),
  isActive: z.enum(["true", "false"]).transform((value) => value === "true"),
});

export async function loader({ params }: RouteLoaderArgs) {
  const company = await p.Company.where({}).first();

  if (!company) {
    throw new Response("Company not found.", { status: 404 });
  }

  const branch = await p.Branch.where({
    id: params.id,
    companyId: company.id,
  }).first();

  if (!branch) {
    throw new Response("Branch not found.", { status: 404 });
  }

  return { branch };
}

export async function action({ request, params }: RouteActionArgs) {
  const company = await p.Company.where({}).first();

  if (!company) {
    return {
      success: false,
      message: "Company configuration not found.",
    };
  }

  const formData = await request.formData();
  const parsed = branchSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid form data.",
    };
  }

  const { branchCode, branchName, address, phone, email, isActive } =
    parsed.data;

  const currentBranch = await p.Branch.where({
    id: params.id,
    companyId: company.id,
  }).first();

  if (!currentBranch) {
    return {
      success: false,
      message: "Branch not found.",
    };
  }

  const duplicateBranch = await p.Branch.where({
    companyId: company.id,
    branchCode,
  }).first();

  if (duplicateBranch && duplicateBranch.id !== params.id) {
    return {
      success: false,
      message: "Branch code already exists.",
    };
  }

  await p.Branch.where({
    id: params.id,
    companyId: company.id,
  }).updateFirst({
    branchCode,
    branchName,
    address,
    phone,
    email,
    isActive,
  });

  return {
    success: true,
    message: "Branch successfully updated.",
  };
}

export function meta() {
  return [{ title: "Edit Branch | Master Data" }];
}

export default function EditBranchRoute({ loaderData }: EditBranchProps) {
  const { branch } = loaderData;
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();

  const toastShown = useRef(false);
  const isSubmitting = navigation.state === "submitting";

  useEffect(() => {
    if (!actionData) return;

    if (toastShown.current) return;

    toastShown.current = true;

    // Toast implementation mengikuti pola Company Master.
    // Sesuaikan pemanggilan method dengan API ToastContainer
    // yang sudah digunakan pada halaman Company.
  }, [actionData]);

  useEffect(() => {
    if (navigation.state === "idle") {
      toastShown.current = false;
    }
  }, [navigation.state]);

  return (
    <div className="hz-root space-y-6">
      <ToastContainer
        messages={actionData ? [{ id: 1, text: actionData.message }] : []}
      />

      <Breadcrumb
        items={[
          { label: "Master Data", to: "#" },
          { label: "Branch", to: "/master-data/branches" },
          { label: "Edit Branch" },
        ]}
      />

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Edit Branch</h1>
          <p className="mt-1 text-sm text-slate-500">
            Update branch information.
          </p>
        </div>
      </div>

      <Form method="post" className="space-y-6">
        <Panel>
          <div className="space-y-4">
            <h2 className="text-base font-semibold">General Information</h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="branchCode">Branch Code</Label>
                <Input
                  id="branchCode"
                  name="branchCode"
                  defaultValue={branch.branchCode}

                  maxLength={30}
                />
              </div>

              <div>
                <Label htmlFor="branchName">Branch Name</Label>
                <Input
                  id="branchName"
                  name="branchName"
                  defaultValue={branch.branchName}

                  maxLength={150}
                />
              </div>

              <div>
                <Label htmlFor="isActive">Status</Label>

                <Select
                  id="isActive"
                  name="isActive"
                  defaultValue={String(branch.isActive)}
                  required
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </Select>
              </div>
            </div>
          </div>
        </Panel>

        <Panel>
          <div className="space-y-4">
            <h2 className="text-base font-semibold">Address Information</h2>

            <div>
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                name="address"
                placeholder="Enter branch address"
                defaultValue={branch?.address ?? ""}
              />
            </div>
          </div>
        </Panel>

        <Panel>
          <div className="space-y-4">
            <h2 className="text-base font-semibold">Contact Information</h2>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input
                  id="phone"
                  name="phone"
                  defaultValue={branch.phone ?? ""}
                  maxLength={30}
                />
              </div>

              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  defaultValue={branch.email ?? ""}
                  maxLength={150}
                />
              </div>
            </div>
          </div>
        </Panel>

        <div className="flex justify-end gap-3">
          <Link to="/master-data/branches">
            <Button type="button">Cancel</Button>
          </Link>

          <button
            type="submit"

            disabled={isSubmitting}
            className="rounded-md bg-[#0070f2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0057d2] disabled:opacity-50"
          >
            <Save size={15} className="mr-2 inline" />
            {isSubmitting ? "Saving..." : "Save"}
          </button>
        </div>
      </Form>
    </div>
  );
}
