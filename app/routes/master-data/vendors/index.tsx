import { useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData, useNavigate } from "react-router";
import { z } from "zod";

import { Breadcrumb } from "~/components/horizon-ui-kit";
import {
  Dialog,
  ToastContainer,
} from "~/components/horizon-ui-kit/components/Overlay";
import { db } from "../../../../src/prisma/db";
import { VendorGrid } from "./components/VendorGrid";
import type { VendorRow } from "./types/vendor.types";

const p = db.orm.public;

// ============================================================
// LOADER
// ============================================================

export async function loader() {
  const company = await p.Company.where({}).first();

  if (!company) {
    return {
      rows: [] as VendorRow[],
      totalCount: 0,
      company: null,
    };
  }

  const [vendors, paymentTerms, currencies, accounts] = await Promise.all([
    p.Vendor.where({ companyId: company.id }).all(),
    p.PaymentTerm.where({ companyId: company.id }).all(),
    p.Currency.where({}).all(),
    p.ChartOfAccount.where({ companyId: company.id }).all(),
  ]);

  const termById = new Map(paymentTerms.map((row) => [row.id, row]));
  const currencyById = new Map(currencies.map((row) => [row.id, row]));
  const accountById = new Map(accounts.map((row) => [row.id, row]));

  const rows: VendorRow[] = vendors.map((vendor) => {
    const term = vendor.paymentTermId
      ? termById.get(vendor.paymentTermId)
      : null;
    const currency = vendor.currencyId
      ? currencyById.get(vendor.currencyId)
      : null;
    const account = vendor.defaultApAccountId
      ? accountById.get(vendor.defaultApAccountId)
      : null;

    return {
      id: vendor.id,
      vendorCode: vendor.vendorCode,
      vendorName: vendor.vendorName,
      taxNumber: vendor.taxNumber ?? null,
      email: vendor.email ?? null,
      phone: vendor.phone ?? null,
      paymentTermLabel: term ? `${term.termCode} - ${term.termName}` : null,
      currencyCode: currency?.currencyCode ?? null,
      apAccountLabel: account
        ? `${account.accountCode} - ${account.accountName}`
        : null,
      isTaxable: vendor.isTaxable,
      isActive: vendor.isActive,
    };
  });

  return {
    rows,
    totalCount: rows.length,
    company,
  };
}

// ============================================================
// ACTION (DELETE)
// ============================================================

const deleteSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "No vendor selected."),
});

/**
 * Mengembalikan daftar transaksi yang masih memakai vendor ini.
 * Kosong = aman dihapus.
 */
async function findVendorUsage(vendorId: string): Promise<string[]> {
  const checks: Array<[string, Promise<unknown>]> = [
    ["AP Bills", p.ApBill.where({ vendorId }).first()],
    ["Vendor Payments", p.VendorPayment.where({ vendorId }).first()],
  ];

  const results = await Promise.all(checks.map(([, query]) => query));

  return checks
    .filter((_, index) => Boolean(results[index]))
    .map(([label]) => label);
}

export async function action({ request }: { request: Request }) {
  const formData = await request.formData();
  const intent = String(formData.get("intent") ?? "");

  if (intent !== "delete") {
    return { success: false, message: "Unknown action." };
  }

  const parsed = deleteSchema.safeParse({
    ids: formData.getAll("ids").map(String),
  });

  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid request.",
    };
  }

  const company = await p.Company.where({}).first();

  if (!company) {
    return { success: false, message: "Company has not been configured." };
  }

  let deleted = 0;
  const blocked: string[] = [];

  for (const id of parsed.data.ids) {
    const vendor = await p.Vendor.where({
      id,
      companyId: company.id,
    }).first();

    if (!vendor) continue;

    const usage = await findVendorUsage(id);

    if (usage.length > 0) {
      blocked.push(`${vendor.vendorCode} (used by ${usage.join(", ")})`);
      continue;
    }

    // Lokasi dan kontak adalah data milik vendor: ikut dihapus
    const [locations, contacts] = await Promise.all([
      p.VendorLocation.where({ vendorId: id }).all(),
      p.VendorContact.where({ vendorId: id }).all(),
    ]);

    for (const location of locations) {
      await p.VendorLocation.where({ id: location.id }).deleteFirst();
    }

    for (const contact of contacts) {
      await p.VendorContact.where({ id: contact.id }).deleteFirst();
    }

    await p.Vendor.where({ id, companyId: company.id }).deleteFirst();

    deleted += 1;
  }

  if (deleted === 0 && blocked.length === 0) {
    return { success: false, message: "Vendor not found." };
  }

  if (deleted === 0) {
    return {
      success: false,
      message: `Cannot delete: ${blocked.join("; ")}. Set the vendor to Inactive instead.`,
    };
  }

  const deletedText =
    deleted === 1
      ? "Vendor successfully deleted."
      : `${deleted} vendors successfully deleted.`;

  return {
    success: true,
    message:
      blocked.length > 0
        ? `${deletedText} Skipped: ${blocked.join("; ")}.`
        : deletedText,
  };
}

// ============================================================
// META
// ============================================================

export function meta() {
  return [{ title: "Vendors | Master Data" }];
}

// ============================================================
// COMPONENT
// ============================================================

type ToastMessage = { id: number; text: string };

export default function VendorsRoute() {
  const navigate = useNavigate();
  const { rows, totalCount, company } = useLoaderData<typeof loader>();

  const fetcher = useFetcher<typeof action>();
  const isDeleting = fetcher.state !== "idle";

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingDelete, setPendingDelete] = useState<VendorRow[]>([]);
  const [gridKey, setGridKey] = useState(0);

  const dialogOpen = pendingDelete.length > 0;
  const lastDataRef = useRef<typeof fetcher.data>(undefined);

  useEffect(() => {
    const data = fetcher.data;

    if (!data || lastDataRef.current === data) return;
    lastDataRef.current = data;

    setPendingDelete([]);

    // remount grid supaya seleksi checkbox ter-reset
    setGridKey((key) => key + 1);

    const id = Date.now();
    setToasts((previous) => [...previous, { id, text: data.message }]);

    // pesan "blocked" lebih panjang, beri waktu baca lebih lama
    const timeout = setTimeout(
      () => {
        setToasts((previous) => previous.filter((toast) => toast.id !== id));
      },
      data.success ? 2400 : 5000,
    );

    return () => clearTimeout(timeout);
  }, [fetcher.data]);

  const confirmDelete = () => {
    if (isDeleting || pendingDelete.length === 0) return;

    const formData = new FormData();
    formData.set("intent", "delete");
    pendingDelete.forEach((row) => formData.append("ids", row.id));

    fetcher.submit(formData, { method: "post" });
  };

  const previewRows = pendingDelete.slice(0, 5);
  const remaining = pendingDelete.length - previewRows.length;

  return (
    <div className="hz-root space-y-6">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "Master Data" },
            { label: "Vendors" },
          ]}
        />

        <h1 className="mt-2 text-3xl font-bold">Vendors</h1>

        <p className="mt-1 text-[#556b82]">
          Maintain your suppliers and their default payment and accounting
          settings.
        </p>
      </div>

      {!company ? (
        <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm text-[#556b82]">
          Company information has not been configured. Please configure Company
          Master first.
        </div>
      ) : (
        <div className="h-[50vh] min-h-[400px]">
          <VendorGrid
            key={gridKey}
            rows={rows}
            totalCount={totalCount}
            onCreate={() => navigate("/master-data/vendors/new")}
            onEdit={(row) => navigate(`/master-data/vendors/${row.id}`)}
            onDelete={(selected) => setPendingDelete(selected)}
            onRefresh={() => navigate(".", { replace: true })}
          />
        </div>
      )}

      <Dialog
        open={dialogOpen}
        title="Delete Vendor"
        onClose={() => {
          if (!isDeleting) setPendingDelete([]);
        }}
        onConfirm={confirmDelete}
      >
        <div className="space-y-3">
          <p>
            {pendingDelete.length === 1
              ? "Are you sure you want to delete this vendor?"
              : `Are you sure you want to delete ${pendingDelete.length} vendors?`}
          </p>

          <ul className="list-disc space-y-1 pl-5 text-sm text-[#556b82]">
            {previewRows.map((row) => (
              <li key={row.id}>
                <b className="text-[#1d2d3e]">{row.vendorCode}</b> -{" "}
                {row.vendorName}
              </li>
            ))}
            {remaining > 0 && <li>and {remaining} more...</li>}
          </ul>

          <p className="text-sm text-[#556b82]">
            Vendor locations and contacts will also be deleted.
          </p>

          <p className="text-sm text-[#aa0808]">
            {isDeleting ? "Deleting..." : "This action cannot be undone."}
          </p>
        </div>
      </Dialog>

      <ToastContainer messages={toasts} />
    </div>
  );
}