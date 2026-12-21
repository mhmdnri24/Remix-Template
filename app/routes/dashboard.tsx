
import { Calendar } from "lucide-react";
import { Breadcrumb } from "~/components/horizon-ui-kit";
import {
  Panel,
  DataTable,
  Badge,
  ProgressBar,
  Icon,
} from "~/components/horizon-ui-kit";

import type { TableRow } from "~/components/horizon-ui-kit/components/DataTable";

export function meta() {
  return [{ title: "Dashboard" }];
}

const transactions: TableRow[] = [
  {
    id: "1",
    docNo: "INV-2026-00128",
    customer: "PT Sumber Makmur",
    date: "2026-12-21",
    amount: "Rp 45.500.000",
    status: "Received",
  },
  {
    id: "2",
    docNo: "INV-2026-00127",
    customer: "PT Global Teknologi",
    date: "2026-12-20",
    amount: "Rp 12.750.000",
    status: "Pending",
  },
  {
    id: "3",
    docNo: "INV-2026-00126",
    customer: "CV Mitra Teknik",
    date: "2026-12-19",
    amount: "Rp 8.250.000",
    status: "Overdue",
  },
  {
    id: "4",
    docNo: "INV-2026-00125",
    customer: "PT Indo Material",
    date: "2026-12-18",
    amount: "Rp 32.000.000",
    status: "Received",
  },
];

const activities = [
  {
    id: 1,
    icon: "add",
    title: "Purchase Order Created",
    description: "PO-2026-00128 created by Admin",
    time: "10 minutes ago",
    tone: "info",
  },
  {
    id: 2,
    icon: "ok",
    title: "Invoice Payment Received",
    description: "INV-2026-00124 marked as paid",
    time: "45 minutes ago",
    tone: "ok",
  },
  {
    id: 3,
    icon: "info",
    title: "New Vendor Registered",
    description: "PT Mitra Industri added",
    time: "2 hours ago",
    tone: "info",
  },
  {
    id: 4,
    icon: "warn",
    title: "Low Stock Alert",
    description: "Raw Material RM-001 below minimum stock",
    time: "3 hours ago",
    tone: "warn",
  },
] as const;

const summary = [
  {
    title: "Total Revenue",
    value: "Rp 1,25 M",
    change: "+12.5%",
    description: "vs last month",
    icon: "info",
    positive: true,
  },
  {
    title: "Total Expenses",
    value: "Rp 485 Jt",
    change: "+8.2%",
    description: "vs last month",
    icon: "warn",
    positive: false,
  },
  {
    title: "Purchase Orders",
    value: "128",
    change: "+6.4%",
    description: "vs last month",
    icon: "add",
    positive: true,
  },
  {
    title: "Pending Invoices",
    value: "24",
    change: "-3.2%",
    description: "vs last month",
    icon: "search",
    positive: true,
  },
] as const;

const monthlyData = [
  { month: "Jul", revenue: 55, expenses: 30 },
  { month: "Aug", revenue: 68, expenses: 35 },
  { month: "Sep", revenue: 60, expenses: 38 },
  { month: "Oct", revenue: 78, expenses: 42 },
  { month: "Nov", revenue: 72, expenses: 36 },
  { month: "Dec", revenue: 95, expenses: 45 },
];

export default function DashboardRoute() {
  return (
    <div className="hz-root space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Breadcrumb
            items={[
              { label: "Home", to: "/" },
            ]}
          />

          <h1 className="mt-2 text-3xl font-bold">
            Dashboard
          </h1>

          <p className="mt-1 text-[#556b82]">
            Welcome admin, good afternoon.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-[#d9e0e7] bg-white px-3 py-2 text-sm text-[#556b82]">
          <Calendar />
          December 21, 2026
        </div>
      </div>

      {/* Summary */}
      <section>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summary.map((item) => (
            <Panel key={item.title}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-[#556b82]">
                    {item.title}
                  </p>

                  <h2 className="mt-3 text-2xl font-bold text-[#1d2d3e]">
                    {item.value}
                  </h2>
                </div>

                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#ebf5ff] text-[#0070f2]">
                  <Icon name={item.icon} />
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs">
                <span
                  className={
                    item.positive
                      ? "font-semibold text-[#188918]"
                      : "font-semibold text-[#bb0000]"
                  }
                >
                  {item.change}
                </span>

                <span className="text-[#8296a8]">
                  {item.description}
                </span>
              </div>
            </Panel>
          ))}
        </div>
      </section>

      {/* Financial Overview */}
      <section>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <Panel title="Financial Overview">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#556b82]">
                  Revenue and expenses overview
                </p>

                <Badge tone="info">Last 6 Months</Badge>
              </div>

              <div className="mt-6 flex items-center gap-5 text-xs text-[#556b82]">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#0070f2]" />
                  Revenue
                </div>

                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#e9730c]" />
                  Expenses
                </div>
              </div>

              <div className="mt-6 flex h-52 items-end justify-between gap-3 border-b border-l border-[#d9e0e7] px-3">
                {monthlyData.map((item) => (
                  <div
                    key={item.month}
                    className="flex h-full flex-1 flex-col items-center justify-end"
                  >
                    <div className="flex h-full w-full items-end justify-center gap-1">
                      <div
                        className="w-4 max-w-full rounded-t-sm bg-[#0070f2]"
                        style={{ height: `${item.revenue}%` }}
                      />

                      <div
                        className="w-4 max-w-full rounded-t-sm bg-[#e9730c]"
                        style={{ height: `${item.expenses}%` }}
                      />
                    </div>

                    <span className="mt-2 -mb-6 text-xs text-[#8296a8]">
                      {item.month}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-10 grid grid-cols-3 gap-3 border-t border-[#e5eaf0] pt-4">
                <div>
                  <p className="text-xs text-[#556b82]">
                    Total Revenue
                  </p>
                  <p className="mt-1 font-bold text-[#1d2d3e]">
                    Rp 1,25 M
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#556b82]">
                    Total Expenses
                  </p>
                  <p className="mt-1 font-bold text-[#1d2d3e]">
                    Rp 485 Jt
                  </p>
                </div>

                <div>
                  <p className="text-xs text-[#556b82]">
                    Net Profit
                  </p>
                  <p className="mt-1 font-bold text-[#188918]">
                    Rp 765 Jt
                  </p>
                </div>
              </div>
            </Panel>
          </div>

          {/* Activities */}
          <Panel title="Recent Activities">
            <p className="mb-5 text-sm text-[#556b82]">
              Latest business activities
            </p>

            <div className="space-y-5">
              {activities.map((activity) => (
                <div key={activity.id} className="flex gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ebf5ff] text-[#0070f2]">
                    <Icon name={activity.icon} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1d2d3e]">
                      {activity.title}
                    </p>

                    <p className="mt-1 text-xs text-[#556b82]">
                      {activity.description}
                    </p>

                    <p className="mt-2 text-xs text-[#8296a8]">
                      {activity.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </section>

      {/* Business Statistics */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-[#1d2d3e]">
          Business Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Panel>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#556b82]">
                  Total Vendors
                </p>
                <p className="mt-2 text-2xl font-bold">86</p>
                <p className="mt-1 text-xs text-[#8296a8]">
                  Registered vendors
                </p>
              </div>
              <div className="text-[#0070f2]">
                <Icon name="info" />
              </div>
            </div>
          </Panel>

          <Panel>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#556b82]">
                  Inventory Items
                </p>
                <p className="mt-2 text-2xl font-bold">1,248</p>
                <p className="mt-1 text-xs text-[#8296a8]">
                  Total registered items
                </p>
              </div>
              <div className="text-[#0070f2]">
                <Icon name="search" />
              </div>
            </div>
          </Panel>

          <Panel>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-[#556b82]">
                  Active Purchase Orders
                </p>
                <p className="mt-2 text-2xl font-bold">32</p>
                <p className="mt-1 text-xs text-[#8296a8]">
                  Orders in progress
                </p>
              </div>
              <div className="text-[#0070f2]">
                <Icon name="add" />
              </div>
            </div>
          </Panel>
        </div>
      </section>

      {/* Procurement Status */}
      <section>
        <Panel title="Procurement Status">
          <p className="mb-5 text-sm text-[#556b82]">
            Current purchase order progress
          </p>

          <div className="space-y-5">
            <div>
              <div className="mb-2 flex justify-between text-sm">
                <span>Completed</span>
                <span className="font-semibold">68%</span>
              </div>
              <ProgressBar value={68} />
            </div>

            <div>
              <div className="mb-2 flex justify-between text-sm">
                <span>On Delivery</span>
                <span className="font-semibold">45%</span>
              </div>
              <ProgressBar value={45} />
            </div>

            <div>
              <div className="mb-2 flex justify-between text-sm">
                <span>Waiting Approval</span>
                <span className="font-semibold">25%</span>
              </div>
              <ProgressBar value={25} />
            </div>
          </div>
        </Panel>
      </section>

      {/* Recent Transactions */}
      <section>
        <DataTable
          title="Recent Transactions"
          rows={transactions}
        />
      </section>
    </div>
  );
}
