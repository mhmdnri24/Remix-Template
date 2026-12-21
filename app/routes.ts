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

    route("master-data/vendors", "routes/master-data/vendors/index.tsx"),
route("master-data/vendors/new", "routes/master-data/vendors/new/index.tsx"),
route("master-data/vendors/:id", "routes/master-data/vendors/edit/$id.tsx"),

    route("ui-kit", "routes/ui-kit.tsx"),
    // route("finance", "routes/finance.tsx"),
    // route("procurement", "routes/procurement.tsx"),
  ]),
] satisfies RouteConfig;
