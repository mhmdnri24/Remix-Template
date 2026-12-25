import { useEffect, useRef, useState } from "react";
import {
  Form,
  redirect,
  useActionData,
  useLoaderData,
  useNavigation,
} from "react-router";
import { z } from "zod";
import { Breadcrumb, Button, Select } from "~/components/horizon-ui-kit";
import { ToastContainer } from "~/components/horizon-ui-kit/components/Overlay";
import { Input, Label } from "~/components/horizon-ui-kit/components/Field";
import { db } from "../../../../../src/prisma/db";
import { FiscalYearForm } from "../components/FiscalYearForm";
import { FieldError } from "../components/FieldError";
import {
  accountingPeriodSchema,
  parseFiscalYearForm,
} from "../fiscal-year.schema";
import { toDateInput } from "../fiscal-year.server";
import type {
  AccountingPeriodRow,
  FiscalYearActionData,
  FiscalYearFormDefaults,
} from "../types/fiscal-year.types";
const p = db.orm.public;
export async function loader({ params }: { params: { id?: string } }) {
  const company = await p.Company.where({}).first();
  if (!company) throw new Response("Company not configured", { status: 404 });
  const fiscalYear = await p.FiscalYear.where({
    id: params.id!,
    companyId: company.id,
  }).first();
  if (!fiscalYear) throw new Response("Fiscal Year not found", { status: 404 });
  const periods = await p.AccountingPeriod.where({
    fiscalYearId: fiscalYear.id,
  }).all();
  const defaults: FiscalYearFormDefaults = {
    yearCode: fiscalYear.yearCode,
    yearName: fiscalYear.yearName,
    startDate: toDateInput(fiscalYear.startDate),
    endDate: toDateInput(fiscalYear.endDate),
    status: fiscalYear.status,
    isActive: fiscalYear.isActive,
    branchId: fiscalYear.branchId ?? null,
  };
  const periodRows: AccountingPeriodRow[] = periods
    .sort((a, b) => a.periodNumber - b.periodNumber)
    .map((row) => ({
      id: row.id,
      fiscalYearId: row.fiscalYearId,
      periodNumber: row.periodNumber,
      periodCode: row.periodCode,
      periodName: row.periodName,
      startDate: toDateInput(row.startDate),
      endDate: toDateInput(row.endDate),
      status: row.status,
    }));
  return { defaults, periods: periodRows, fiscalYearId: fiscalYear.id };
}
export async function action({
  request,
  params,
}: {
  request: Request;
  params: { id?: string };
}): Promise<FiscalYearActionData | Response> {
  const fd = await request.formData();
  const intent = String(fd.get("intent") ?? "save");
  const company = await p.Company.where({}).first();
  if (!company)
    return { success: false, message: "Company has not been configured." };
  const current = await p.FiscalYear.where({
    id: params.id!,
    companyId: company.id,
  }).first();
  if (!current) return { success: false, message: "Fiscal Year not found." };
  if (intent === "generate-periods") {
    const existing = await p.AccountingPeriod.where({
      fiscalYearId: current.id,
    }).all();
    if (existing.length)
      return {
        success: false,
        message:
          "Accounting periods already exist. Generation was skipped to prevent duplicates.",
      };
    const start = new Date(toDateInput(current.startDate) + "T00:00:00.000Z");
    const end = new Date(toDateInput(current.endDate) + "T00:00:00.000Z");
    const periods: Array<{
      periodNumber: number;
      periodCode: string;
      periodName: string;
      startDate: string;
      endDate: string;
      status: "FUTURE";
    }> = [];
    let cursor = new Date(start);
    let number = 1;
    while (cursor <= end && number <= 120) {
      const nextMonth = new Date(
        Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1),
      );
      const periodEnd = new Date(
        Math.min(end.getTime(), nextMonth.getTime() - 86400000),
      );
      const month = cursor.toLocaleString("en-US", {
        month: "short",
        timeZone: "UTC",
      });
      periods.push({
        periodNumber: number,
        periodCode: `${current.yearCode}-${String(number).padStart(2, "0")}`,
        periodName: `${month} ${cursor.getUTCFullYear()}`,
        startDate: toDateInput(cursor),
        endDate: toDateInput(periodEnd),
        status: "FUTURE",
      });
      cursor = new Date(periodEnd.getTime() + 86400000);
      number++;
    }
    for (const period of periods)
      await p.AccountingPeriod.create({
        companyId: company.id,
        fiscalYearId: current.id,
        ...period,
      });
    return {
      success: true,
      message: `${periods.length} accounting period(s) generated.`,
    };
  }
  if (intent === "update-period") {
    const parsedPeriod = accountingPeriodSchema.safeParse({
      id: String(fd.get("periodId") ?? ""),
      periodCode: String(fd.get("periodCode") ?? ""),
      periodName: String(fd.get("periodName") ?? ""),
      startDate: String(fd.get("periodStartDate") ?? ""),
      endDate: String(fd.get("periodEndDate") ?? ""),
      status: String(fd.get("periodStatus") ?? ""),
    });
    if (!parsedPeriod.success)
      return {
        success: false,
        message:
          parsedPeriod.error.issues[0]?.message ?? "Invalid period data.",
      };
    const data = parsedPeriod.data;
    const period = await p.AccountingPeriod.where({
      id: data.id,
      fiscalYearId: current.id,
    }).first();
    if (!period)
      return { success: false, message: "Accounting period not found." };
    const duplicateCode = await p.AccountingPeriod.where({
      fiscalYearId: current.id,
      periodCode: data.periodCode,
    }).first();
    if (duplicateCode && duplicateCode.id !== period.id)
      return {
        success: false,
        message: "Period Code already exists in this Fiscal Year.",
      };
    await p.AccountingPeriod.where({
      id: period.id,
      fiscalYearId: current.id,
    }).updateFirst({
      periodCode: data.periodCode,
      periodName: data.periodName,
      startDate: toDateInput(data.startDate),
      endDate: toDateInput(data.endDate),
      status: data.status,
    });
    return {
      success: true,
      message: "Accounting period successfully updated.",
    };
  }
  const parsed = parseFiscalYearForm(fd);
  if (!parsed.success)
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  const data = parsed.data;
  const duplicate = await p.FiscalYear.where({
    companyId: company.id,
    yearCode: data.yearCode,
  }).first();
  const errors: Record<string, string[]> = {};
  if (duplicate && duplicate.id !== current.id)
    errors.yearCode = [`Fiscal Year Code "${data.yearCode}" already exists.`];
  if (Object.keys(errors).length)
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      fieldErrors: errors,
    };
  await p.FiscalYear.where({
    id: current.id,
    companyId: company.id,
  }).updateFirst({
    yearCode: data.yearCode,
    yearName: data.yearName,
    startDate: toDateInput(data.startDate),
    endDate: toDateInput(data.endDate),
    status: data.status,
    isActive: data.isActive,
  });
  return { success: true, message: "Fiscal Year successfully updated." };
}
export function meta() {
  return [{ title: "Edit Fiscal Year | Accounting" }];
}
type ToastMessage = { id: number; text: string };
export default function FiscalYearEditRoute() {
  const { defaults, periods, fiscalYearId } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>() as
    FiscalYearActionData | undefined;
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const lastRef = useRef<typeof actionData>(undefined);
  useEffect(() => {
    if (!actionData || lastRef.current === actionData) return;
    lastRef.current = actionData;
    const id = Date.now();
    setToasts((prev) => [...prev, { id, text: actionData.message }]);
    const timeout = setTimeout(
      () => setToasts((prev) => prev.filter((t) => t.id !== id)),
      actionData.success ? 2400 : 5000,
    );
    return () => clearTimeout(timeout);
  }, [actionData]);
  return (
    <div className="hz-root space-y-6">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Accounting" },
            { label: "Fiscal Years & Periods", to: "/accounting/fiscal-years" },
            { label: "Edit" },
          ]}
        />
        <h1 className="mt-2 text-3xl font-bold">Edit Fiscal Year</h1>
        <p className="mt-1 text-[#556b82]">
          Update fiscal year information and manage its accounting periods.
        </p>
      </div>
      <FiscalYearForm
        formId="fiscal-year-edit-form"
        isSubmitting={isSubmitting}
        errors={actionData?.fieldErrors}
        defaultValues={defaults}
      />
      <section className="rounded-lg border border-[#e5e8eb] bg-white p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1d2d3e]">
              Accounting Periods ({periods.length})
            </h2>
            <p className="mt-1 text-xs text-[#667085]">
              Periods are generated as monthly date ranges clipped to the fiscal
              year boundaries.
            </p>
          </div>
          <Form method="post">
            <input type="hidden" name="intent" value="generate-periods" />
            <button
              type="submit"
              disabled={isSubmitting || periods.length > 0}
              className="rounded-md bg-[#0070f2] px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Generate Periods
            </button>
          </Form>
        </div>
        {periods.length === 0 ? (
          <div className="rounded-md border border-dashed border-[#d5dadd] p-8 text-center text-sm text-[#667085]">
            No accounting periods yet. Click Generate Periods to create them.
          </div>
        ) : (
          <div className="space-y-3">
            {periods.map((period) => (
              <Form
                method="post"
                key={period.id}
                className="grid grid-cols-1 items-end gap-3 rounded-md border border-[#e5e8eb] p-3 md:grid-cols-6"
              >
                <input type="hidden" name="intent" value="update-period" />
                <input type="hidden" name="periodId" value={period.id} />
                <div>
                  <Label htmlFor={`code-${period.id}`}>Period Code</Label>
                  <Input
                    id={`code-${period.id}`}
                    name="periodCode"
                    defaultValue={period.periodCode}
                  />
                </div>
                <div>
                  <Label htmlFor={`name-${period.id}`}>Period Name</Label>
                  <Input
                    id={`name-${period.id}`}
                    name="periodName"
                    defaultValue={period.periodName}
                  />
                </div>
                <div>
                  <Label htmlFor={`start-${period.id}`}>Start Date</Label>
                  <Input
                    id={`start-${period.id}`}
                    name="periodStartDate"
                    type="date"
                    defaultValue={period.startDate}
                  />
                </div>
                <div>
                  <Label htmlFor={`end-${period.id}`}>End Date</Label>
                  <Input
                    id={`end-${period.id}`}
                    name="periodEndDate"
                    type="date"
                    defaultValue={period.endDate}
                  />
                </div>
                <div>
                  <Label htmlFor={`status-${period.id}`}>Status</Label>
                  <Select
                    id={`status-${period.id}`}
                    name="periodStatus"
                    defaultValue={period.status}
                  >
                    <option value="FUTURE">Future</option>
                    <option value="OPEN">Open</option>
                    <option value="CLOSED">Closed</option>
                    <option value="LOCKED">Locked</option>
                  </Select>
                </div>
                <div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full rounded-md border border-[#0070f2] px-3 py-2 text-sm font-semibold text-[#0070f2] disabled:opacity-50"
                  >
                    Save Period
                  </button>
                </div>
                <div className="text-xs text-[#667085] md:col-span-6">
                  Period {period.periodNumber}
                </div>
              </Form>
            ))}
          </div>
        )}
      </section>
      <ToastContainer messages={toasts} />
    </div>
  );
}
