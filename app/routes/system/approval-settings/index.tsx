import { useLoaderData, useNavigate } from "react-router";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import { Input, Select } from "~/components/horizon-ui-kit/components/Field";
import { requirePermission } from "~/.server/session";

import { getApprovalSettings } from "./approval-setting.server";
import { ApprovalSettingGrid } from "./components/ApprovalSettingGrid";
import type { ApprovalSettingListData } from "./types/approval-setting.types";

export async function loader({
  request,
}: {
  request: Request;
}): Promise<ApprovalSettingListData> {
  const user = await requirePermission(
    request,
    "system.approval_settings:view",
  );

  if (!user.companyId) {
    return {
      rows: [],
      totalCount: 0,
      search: "",
      requireFilter: "all",
      companyExists: false,
    };
  }

  const url = new URL(request.url);
  const search = url.searchParams.get("q") ?? "";
  const requireFilter = url.searchParams.get("require") ?? "all";
  const rows = await getApprovalSettings(user.companyId, search, requireFilter);

  return {
    rows,
    totalCount: rows.length,
    search,
    requireFilter,
    companyExists: true,
  };
}

export function meta() {
  return [{ title: "Approval Settings | System" }];
}

export default function ApprovalSettingsRoute() {
  const data = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  const editRow = (row: (typeof data.rows)[number]) => {
    if (row.settingId) {
      navigate(`/system/approval-settings/edit/${row.settingId}`);
    } else {
      navigate(
        `/system/approval-settings/edit/new?documentType=${encodeURIComponent(
          row.documentType,
        )}`,
      );
    }
  };

  return (
    <div className="hz-root space-y-5">
      <div>
        <Breadcrumb
          items={[
            { label: "Home", to: "/" },
            { label: "System" },
            { label: "Approval Settings" },
          ]}
        />
        <div className="mt-2">
          <h1 className="text-3xl font-bold">Approval Settings</h1>
          <p className="mt-1 text-[#556b82]">
            Configure which Document Types require approval and select their
            Approval Map.
          </p>
        </div>
      </div>

      {!data.companyExists ? (
        <div className="rounded-lg border border-[#e5e8eb] bg-white p-5 text-sm">
          Active company information is not available in your session.
        </div>
      ) : (
        <>
          <form method="get" className="flex flex-wrap items-end gap-3">
            <div className="w-full max-w-sm">
              <label
                htmlFor="q"
                className="mb-1 block text-xs font-semibold text-[#556b82]"
              >
                Search
              </label>
              <Input
                id="q"
                name="q"
                defaultValue={data.search}
                placeholder="Search Document Type or Approval Map"
              />
            </div>
            <div className="w-full max-w-[220px]">
              <label
                htmlFor="require"
                className="mb-1 block text-xs font-semibold text-[#556b82]"
              >
                Require Approval
              </label>
              <Select
                id="require"
                name="require"
                defaultValue={data.requireFilter}
              >
                <option value="all">All</option>
                <option value="enabled">Enabled</option>
                <option value="disabled">Disabled</option>
                <option value="unconfigured">Not Configured</option>
              </Select>
            </div>
            <button
              type="submit"
              className="rounded-md border border-[#c6cdd3] bg-white px-4 py-2 text-sm font-semibold text-[#1d2d3e] hover:bg-[#f8fafc]"
            >
              Search
            </button>
          </form>

          <div className="h-[50vh] min-h-[400px]">
            <ApprovalSettingGrid
              rows={data.rows}
              totalCount={data.totalCount}
              onEdit={editRow}
              onRefresh={() => navigate(".", { replace: true })}
            />
          </div>
        </>
      )}
    </div>
  );
}
