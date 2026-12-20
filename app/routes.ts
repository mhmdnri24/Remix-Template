import {
  type RouteConfig,
  index,
  layout,
  route,
} from "@react-router/dev/routes";

export default [
  // Public
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.tsx"),

  // Protected: semua route di dalam layout ini wajib login
  layout("routes/protected.tsx", [
    index("routes/home/index.tsx"),
    route("ui-kit","routes/ui-kit.tsx"),
    // route("finance", "routes/finance.tsx"),
    // route("procurement", "routes/procurement.tsx"),
  ]),
] satisfies RouteConfig;