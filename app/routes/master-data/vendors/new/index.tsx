import { useEffect, useRef, useState } from "react";
import { redirect, useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";

import type { Route } from "./+types/index";
import { db } from "../../../../../src/prisma/db";
import { VendorForm } from "../components/VendorForm";
import { parseVendorForm } from "../vendor.schema";
import { loadVendorOptions, validateVendorRelations } from "../vendor.server";
import type { VendorActionData } from "../types/vendor.types";

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader() {
  const company = await p.Company.where({}).first();

  if (!company) {
    return { companyExists: false, options: null };
  }

  return {
    companyExists: true,
    options: await loadVendorOptions(company.id),
  };
}

// ============================================================
// ACTION
// ============================================================

export async function action({
  request,
}: Route.ActionArgs): Promise<VendorActionData | Response> {
  const formData = await request.formData();
  const parsed = parseVendorForm(formData);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const company = await p.Company.where({}).first();

  if (!company) {
    return { success: false, message: "Company has not been configured." };
  }

  const data = parsed.data;

  const fieldErrors = await validateVendorRelations(company.id, {
    paymentTermId: data.paymentTermId,
    currencyId: data.currencyId,
    defaultApAccountId: data.defaultApAccountId,
  });

  // Vendor Code unik per company
  const existing = await p.Vendor.where({
    companyId: company.id,
    vendorCode: data.vendorCode,
  }).first();

  if (existing) {
    fieldErrors.vendorCode = [`Vendor Code "${data.vendorCode}" already exists.`];
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  await p.Vendor.create({
    companyId: company.id,
    vendorCode: data.vendorCode,
    vendorName: data.vendorName,
    taxNumber: data.taxNumber,
    email: data.email,
    phone: data.phone,
    paymentTermId: data.paymentTermId,
    currencyId: data.currencyId,
    defaultApAccountId: data.defaultApAccountId,
    isTaxable: data.isTaxable,
    isActive: data.isActive,
  });

  return redirect("/master-data/vendors");
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Create Vendor | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

export default function VendorNewRoute({ loaderData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>() as
    | VendorActionData
    | undefined;

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastActionDataRef = useRef<VendorActionData | undefined>(undefined);

  const isSubmitting = navigation.state === "submitting";

  useEffect(() => {
    if (!actionData || lastActionDataRef.current === actionData) return;

    lastActionDataRef.current = actionData;

    const id = Date.now();
    setToasts((previous) => [...previous, { id, text: actionData.message }]);

    const timeout = setTimeout(() => {
      setToasts((previous) => previous.filter((toast) => toast.id !== id));
    }, 2400);

    return () => clearTimeout(timeout);
  }, [actionData]);

  const breadcrumb = (
    <Breadcrumb
      items={[
        { label: "Home", to: "/" },
        { label: "Master Data" },
        { label: "Vendors", to: "/master-data/vendors" },
        { label: "Create" },
      ]}
    />
  );

  if (!loaderData.companyExists || !loaderData.options) {
    return (
      <div className="hz-root space-y-4">
        {breadcrumb}

        <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm">
          Company information has not been configured.
        </div>
      </div>
    );
  }

  return (
    <div className="hz-root space-y-6">
      <div>
        {breadcrumb}

        <div className="mt-2">
          <h1 className="text-3xl font-bold">Create Vendor</h1>
          <p className="mt-1 text-[#556b82]">Create a new vendor.</p>
        </div>
      </div>

      <VendorForm
        formId="vendor-form"
        options={loaderData.options}
        isSubmitting={isSubmitting}
        errors={actionData?.fieldErrors}
      />

      <ToastContainer messages={toasts} />
    </div>
  );
}