export type NavTab = {
  label: string;
  to: string;
  end?: boolean;
  separatorAfter?: boolean;
};

export const NAV_TABS: NavTab[] = [
  { label: "My Home", to: "/", end: true, separatorAfter: true },
  { label: "Finance", to: "/finance" },
  { label: "Manufacturing and Supply Chain", to: "/manufacturing" },
  { label: "Procurement", to: "/procurement" },
  { label: "Project Management", to: "/project-management" },
  { label: "Sales", to: "/sales" },
  { label: "Master Data", to: "/master-data" },
  { label: "Settings", to: "/settings" },
  { label: "Reports", to: "/reports" },
  { label: "Other", to: "/other" },
];