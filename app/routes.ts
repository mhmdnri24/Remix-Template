import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes";

export default [
  // Public
  route("login", "routes/_auth/login.tsx"),
  route("logout", "routes/_auth/logout.tsx"),

  // Protected: semua route di dalam layout ini wajib login
  layout("routes/protected.tsx", [
    index("routes/home/index.tsx"),

    route("dashboard", "routes/dashboard.tsx"),
    route("my-work/approvals", "routes/my-work/approvals/index.tsx"),
    route(
      "my-work/approval-history",
      "routes/my-work/approval-history/index.tsx",
    ),
    route(
      "procurement/purchase-requests",
      "routes/procurement/purchase-requests/index.tsx",
    ),
    route(
      "procurement/purchase-requests/new",
      "routes/procurement/purchase-requests/new/index.tsx",
    ),
    route(
      "procurement/purchase-requests/:id/edit",
      "routes/procurement/purchase-requests/edit/$id.tsx",
    ),
    route(
      "procurement/purchase-requests/:id",
      "routes/procurement/purchase-requests/$id.tsx",
    ),

    route("master-data/company", "routes/master-data/company/index.tsx"),
    route("master-data/branches", "routes/master-data/branch/index.tsx"),

    route("master-data/branch/new", "routes/master-data/branch/new/index.tsx"),
    route("master-data/branch/:id", "routes/master-data/branch/edit/$id.tsx"),

    route(
      "master-data/departments",
      "routes/master-data/departments/index.tsx",
    ),
    route(
      "master-data/departments/new",
      "routes/master-data/departments/new/index.tsx",
    ),
    route(
      "master-data/departments/:id",
      "routes/master-data/departments/edit/$id.tsx",
    ),

    route("master-data/warehouses", "routes/master-data/warehouses/index.tsx"),
    route(
      "master-data/warehouses/new",
      "routes/master-data/warehouses/new/index.tsx",
    ),
    route(
      "master-data/warehouses/:id",
      "routes/master-data/warehouses/edit/$id.tsx",
    ),

    route(
      "master-data/item-classes",
      "routes/master-data/item-classes/index.tsx",
    ),
    route(
      "master-data/item-classes/new",
      "routes/master-data/item-classes/new/index.tsx",
    ),
    route(
      "master-data/item-classes/:id",
      "routes/master-data/item-classes/edit/$id.tsx",
    ),

    route("master-data/items", "routes/master-data/items/index.tsx"),
    route("master-data/items/new", "routes/master-data/items/new/index.tsx"),
    route("master-data/items/:id", "routes/master-data/items/edit/$id.tsx"),

    route(
      "master-data/cost-centers",
      "routes/master-data/cost-centers/index.tsx",
    ),
    route(
      "master-data/cost-centers/new",
      "routes/master-data/cost-centers/new/index.tsx",
    ),
    route(
      "master-data/cost-centers/:id",
      "routes/master-data/cost-centers/edit/$id.tsx",
    ),

    route(
      "master-data/item-categories",
      "routes/master-data/item-categories/index.tsx",
    ),
    route(
      "master-data/item-categories/new",
      "routes/master-data/item-categories/new/index.tsx",
    ),
    route(
      "master-data/item-categories/:id",
      "routes/master-data/item-categories/edit/$id.tsx",
    ),

    route(
      "master-data/item-account-mapping",
      "routes/master-data/item-account-mapping/index.tsx",
    ),
    route(
      "master-data/item-account-mapping/new",
      "routes/master-data/item-account-mapping/new/index.tsx",
    ),
    route(
      "master-data/item-account-mapping/:id",
      "routes/master-data/item-account-mapping/edit/$id.tsx",
    ),

    route(
      "accounting/fiscal-years",
      "routes/accounting/fiscal-years/index.tsx",
    ),
    route(
      "accounting/fiscal-years/new",
      "routes/accounting/fiscal-years/new/index.tsx",
    ),
    route(
      "accounting/fiscal-years/:id",
      "routes/accounting/fiscal-years/edit/$id.tsx",
    ),

    route(
      "system/approval-workflows",
      "routes/system/approval-workflows/index.tsx",
    ),
    route(
      "system/approval-workflows/new",
      "routes/system/approval-workflows/new/index.tsx",
    ),
    route(
      "system/approval-workflows/edit/:id",
      "routes/system/approval-workflows/edit/$id.tsx",
    ),
    route(
      "system/approval-workflows/:id",
      "routes/system/approval-workflows/detail/$id.tsx",
    ),

    route("system/workgroups", "routes/system/workgroups/index.tsx"),
    route("system/workgroups/new", "routes/system/workgroups/new/index.tsx"),
    route("system/workgroups/:id", "routes/system/workgroups/edit/$id.tsx"),

    route(
      "system/approval-settings",
      "routes/system/approval-settings/index.tsx",
    ),

    route(
      "system/approval-settings/edit/:id",
      "routes/system/approval-settings/edit/$id.tsx",
    ),

    route("system/user-rbac", "routes/system/user-rbac/index.tsx"),

    route(
      "procurement/purchase-orders",
      "routes/procurement/purchase-orders/index.tsx",
    ),
    route(
      "procurement/purchase-orders/new",
      "routes/procurement/purchase-orders/new/index.tsx",
    ),
    route(
      "procurement/purchase-orders/:id",
      "routes/procurement/purchase-orders/$id.tsx",
    ),
    route(
      "procurement/purchase-orders/:id/edit",
      "routes/procurement/purchase-orders/edit/$id.tsx",
    ),

    route(
      "procurement/purchase-requisitions",
      "routes/procurement/purchase-requisitions/index.tsx",
    ),

    route(
      "procurement/purchase-requisitions/new",
      "routes/procurement/purchase-requisitions/new/index.tsx",
    ),

    route(
      "procurement/purchase-requisitions/:id",
      "routes/procurement/purchase-requisitions/$id.tsx",
    ),

    route(
      "procurement/purchase-requisitions/:id/edit",
      "routes/procurement/purchase-requisitions/edit/$id.tsx",
    ),

    // Di dalam layout procurement / app routes:
    route(
      "procurement/purchase-receipts",
      "routes/procurement/purchase-receipts/index.tsx",
    ),
    route(
      "procurement/purchase-receipts/new",
      "routes/procurement/purchase-receipts/new/index.tsx",
    ),
    route(
      "procurement/purchase-receipts/edit/:id",
      "routes/procurement/purchase-receipts/edit/$id.tsx",
    ),
    route(
      "procurement/purchase-receipts/:id",
      "routes/procurement/purchase-receipts/$id.tsx",
    ),

    route(
      "procurement/purchase-returns",
      "routes/procurement/purchase-returns/index.tsx",
    ),
    route(
      "procurement/purchase-returns/new",
      "routes/procurement/purchase-returns/new/index.tsx",
    ),
    route(
      "procurement/purchase-returns/:id",
      "routes/procurement/purchase-returns/$id.tsx",
    ),
    route(
      "procurement/purchase-returns/edit/:id",
      "routes/procurement/purchase-returns/edit/$id.tsx",
    ),



     route(
      "ap/vendor-invoices",
      "routes/accounts-payable/vendor-invoices/index.tsx",
    ),
    route(
      "ap/vendor-invoices/new",
      "routes/accounts-payable/vendor-invoices/new/index.tsx",
    ),
    route(
      "ap/vendor-invoices/:id",
      "routes/accounts-payable/vendor-invoices/$id.tsx",
    ),
    route(
      "ap/vendor-invoices/edit/:id",
      "routes/accounts-payable/vendor-invoices/edit/$id.tsx",
    ), 
    route("set-theme", "routes/set-theme.ts"),

    route("ui-kit", "routes/ui-kit.tsx"),
  ]),
] satisfies RouteConfig;
