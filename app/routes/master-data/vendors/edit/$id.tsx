import { useEffect, useRef, useState } from "react";
import { useActionData, useNavigation } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";

import { db } from "../../../../../src/prisma/db";
import { VendorForm } from "../components/VendorForm";
import { parseVendorForm } from "../vendor.schema";
import { loadVendorOptions, validateVendorRelations } from "../vendor.server";
import type {
  VendorActionData,
  VendorFormDefaults,
} from "../types/vendor.types";

type RouteLoaderArgs = { params: { id: string } };
type RouteActionArgs = { request: Request; params: { id: string } };

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader({ params }: RouteLoaderArgs) {
  const company = await p.Company.where({}).first();

  if (!company) {
    throw new Response("Company not found.", { status: 404 });
  }

  const vendor = await p.Vendor.where({
    id: params.id,
    companyId: company.id,
  }).first();

  if (!vendor) {
    throw new Response("Vendor not found.", { status: 404 });
  }

  const options = await loadVendorOptions(company.id);

  const defaults: VendorFormDefaults = {
    vendorCode: vendor.vendorCode,
    vendorName: vendor.vendorName,
    taxNumber: vendor.taxNumber ?? null,
    email: vendor.email ?? null,
    phone: vendor.phone ?? null,
    paymentTermId: vendor.paymentTermId ?? null,
    currencyId: vendor.currencyId ?? null,
    defaultApAccountId: vendor.defaultApAccountId ?? null,
    isTaxable: vendor.isTaxable,
    isActive: vendor.isActive,
  };

  return { vendor: defaults, options };
}

// ============================================================
// ACTION
// ============================================================

export async function action({
  request,
  params,
}: RouteActionArgs): Promise<VendorActionData> {
  const company = await p.Company.where({}).first();

  if (!company) {
    return { success: false, message: "Company configuration not found." };
  }

  const formData = await request.formData();
  const parsed = parseVendorForm(formData);

  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const current = await p.Vendor.where({
    id: params.id,
    companyId: company.id,
  }).first();

  if (!current) {
    return { success: false, message: "Vendor not found." };
  }

  const data = parsed.data;

  // Nilai yang tidak berubah dilewati, supaya referensi lama
  // yang sudah nonaktif tidak membuat edit gagal
  const fieldErrors = await validateVendorRelations(
    company.id,
    {
      paymentTermId: data.paymentTermId,
      currencyId: data.currencyId,
      defaultApAccountId: data.defaultApAccountId,
    },
    {
      paymentTermId: current.paymentTermId ?? null,
      currencyId: current.currencyId ?? null,
      defaultApAccountId: current.defaultApAccountId ?? null,
    },
  );

  const duplicate = await p.Vendor.where({
    companyId: company.id,
    vendorCode: data.vendorCode,
  }).first();

  if (duplicate && duplicate.id !== params.id) {
    fieldErrors.vendorCode = [`Vendor Code "${data.vendorCode}" already exists.`];
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  await p.Vendor.where({
    id: params.id,
    companyId: company.id,
  }).updateFirst({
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

  return { success: true, message: "Vendor successfully updated." };
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Edit Vendor | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

type EditProps = { loaderData: Awaited<ReturnType<typeof loader>> };

export default function EditVendorRoute({ loaderData }: EditProps) {
  const { vendor, options } = loaderData;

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

  return (
    <div className="hz-root space-y-6">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Master Data" },
            { label: "Vendors", to: "/master-data/vendors" },
            { label: "Edit" },
          ]}
        />

        <div className="mt-2">
          <h1 className="text-3xl font-bold">Edit Vendor</h1>
          <p className="mt-1 text-[#556b82]">Update vendor information.</p>
        </div>
      </div>

      <VendorForm
        formId="vendor-edit-form"
        options={options}
        isSubmitting={isSubmitting}
        errors={actionData?.fieldErrors}
        defaultValues={vendor}
      />

      <ToastContainer messages={toasts} />
    </div>
  );
}