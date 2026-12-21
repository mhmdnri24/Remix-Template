
import { useEffect, useRef, useState } from "react";
import {
  Form,
  useActionData,
  useNavigation,
} from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import CompanyPage from "./components/company-page";

import type { Route } from "./+types/index";
import { db } from "../../../../src/prisma/db";

const p = db.orm.public;

// ============================================================
// ZOD SCHEMA
// ============================================================

const companySchema = z.object({
  companyCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, "Company Code is required.")
    .max(30, "Company Code cannot exceed 30 characters."),

  companyName: z
    .string()
    .trim()
    .min(1, "Company Name is required.")
    .max(150, "Company Name cannot exceed 150 characters."),

  legalName: z
    .string()
    .trim()
    .max(200, "Legal Name cannot exceed 200 characters.")
    .transform((value) => value || null),

  taxNumber: z
    .string()
    .trim()
    .max(50, "Tax Number cannot exceed 50 characters.")
    .transform((value) => value || null),

  baseCurrencyId: z
    .string()
    .trim()
    .min(1, "Base Currency is required."),

  isActive: z
    .enum(["true", "false"])
    .transform((value) => value === "true"),
});

// ============================================================
// LOADER
// ============================================================

export async function loader() {
  const company = await p.Company.where({}).first();
  const currencies = await p.Currency.where({}).all();

  return { company, currencies };
}

// ============================================================
// ACTION
// ============================================================

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();

  const parsed = companySchema.safeParse({
    companyCode: String(formData.get("companyCode") ?? ""),
    companyName: String(formData.get("companyName") ?? ""),
    legalName: String(formData.get("legalName") ?? ""),
    taxNumber: String(formData.get("taxNumber") ?? ""),
    baseCurrencyId: String(formData.get("baseCurrencyId") ?? ""),
    isActive: String(formData.get("isActive") ?? "true"),
  });

  // Zod validation
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid company data.",
    };
  }

  const {
    companyCode,
    companyName,
    legalName,
    taxNumber,
    baseCurrencyId,
    isActive,
  } = parsed.data;

  // Check existing company
  const existingCompany = await p.Company.where({}).first();

  // Company Code tidak boleh berubah setelah initial setup
  if (
    existingCompany &&
    existingCompany.companyCode !== companyCode
  ) {
    return {
      success: false,
      message: "Company Code cannot be changed after initial setup.",
    };
  }

  // Validate currency
  const currency = await p.Currency.where({
    id: baseCurrencyId,
  }).first();

  if (!currency) {
    return {
      success: false,
      message: "Base currency not found.",
    };
  }

  // Upsert company
  await p.Company.upsert({
    create: {
      companyCode,
      companyName,
      legalName,
      taxNumber,
      baseCurrencyId,
      isActive,
    },
    update: {
      companyName,
      legalName,
      taxNumber,
      baseCurrencyId,
      isActive,
    },
    conflictOn: {
      companyCode,
    },
  });

  return {
    success: true,
    message: "Company successfully saved.",
  };
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Company | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = {
  id: number;
  text: string;
};

export default function CompanyRoute({
  loaderData,
}: Route.ComponentProps) {
  const navigation = useNavigation();
  const actionData = useActionData<typeof action>();

  const { company, currencies } = loaderData;

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isSubmitting = navigation.state === "submitting";

  // Prevent the same action response from creating duplicate toasts.
  const lastActionDataRef = useRef<typeof actionData>(undefined);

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
      setToasts((previous) =>
        previous.filter((toast) => toast.id !== id),
      );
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
            { label: "Company" },
          ]}
        />

        <h1 className="text-3xl font-bold mt-2">
          Company
        </h1>

        <p className="text-[#556b82] mt-1">
          Maintain your company's legal identity and financial settings.
        </p>
      </div>

      <CompanyPage
        company={{
          companyCode: company?.companyCode ?? "",
          companyName: company?.companyName ?? "",
          legalName: company?.legalName ?? "",
          taxNumber: company?.taxNumber ?? "",
          baseCurrencyId: company?.baseCurrencyId ?? "",
          isActive: company?.isActive ?? true,
        }}
        currencies={currencies}
        isSubmitting={isSubmitting}
      />

      <ToastContainer messages={toasts} />
    </div>
  );
}
