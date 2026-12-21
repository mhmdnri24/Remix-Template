
import "dotenv/config";
import { db } from "../src/prisma/db.js";

type MenuDefinition = {
  menuCode: string;
  menuName: string;
  menuType: "GROUP" | "PAGE" | "EXTERNAL";
  parentCode: string | null;
  routePath?: string | null;
  icon?: string | null;
  sortOrder: number;
  permissionCodes?: string[];
};

const menus: MenuDefinition[] = [
  // Dashboard
  {
    menuCode: "dashboard",
    menuName: "Dashboard",
    menuType: "PAGE",
    parentCode: null,
    routePath: "/dashboard",
    icon: "layout-dashboard",
    sortOrder: 1,
    permissionCodes: ["dashboard:view"],
  },

  // Master Data
  {
    menuCode: "master-data",
    menuName: "Master Data",
    menuType: "GROUP",
    parentCode: null,
    icon: "database",
    sortOrder: 2,
  },
  {
    menuCode: "master-company",
    menuName: "Company",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/company",
    icon: "building-2",
    sortOrder: 1,
    permissionCodes: ["master.company:view"],
  },
  {
    menuCode: "master-branches",
    menuName: "Branches",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/branches",
    icon: "git-branch",
    sortOrder: 2,
    permissionCodes: ["master.branches:view"],
  },
  {
    menuCode: "master-departments",
    menuName: "Departments",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/departments",
    icon: "network",
    sortOrder: 3,
    permissionCodes: ["master.departments:view"],
  },
  {
    menuCode: "master-warehouses",
    menuName: "Warehouses",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/warehouses",
    icon: "warehouse",
    sortOrder: 4,
    permissionCodes: ["master.warehouses:view"],
  },
  {
    menuCode: "master-item-classes",
    menuName: "Item Classes",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/item-classes",
    icon: "layers",
    sortOrder: 5,
    permissionCodes: ["master.item_classes:view"],
  },
  {
    menuCode: "master-items",
    menuName: "Inventory Items",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/items",
    icon: "package",
    sortOrder: 6,
    permissionCodes: ["master.items:view"],
  },
  {
    menuCode: "master-vendors",
    menuName: "Vendors",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/vendors",
    icon: "truck",
    sortOrder: 7,
    permissionCodes: ["master.vendors:view"],
  },
  {
    menuCode: "master-customers",
    menuName: "Customers",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/customers",
    icon: "users",
    sortOrder: 8,
    permissionCodes: ["master.customers:view"],
  },
  {
    menuCode: "master-accounts",
    menuName: "Chart of Accounts",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/accounts",
    icon: "book-open",
    sortOrder: 9,
    permissionCodes: ["master.accounts:view"],
  },

  // Inventory
  {
    menuCode: "inventory",
    menuName: "Inventory",
    menuType: "PAGE",
    parentCode: null,
    routePath: "/inventory",
    icon: "boxes",
    sortOrder: 3,
    permissionCodes: ["inventory:view"],
  },

  // Procurement
  {
    menuCode: "procurement",
    menuName: "Procurement",
    menuType: "GROUP",
    parentCode: null,
    icon: "shopping-cart",
    sortOrder: 4,
  },
  {
    menuCode: "purchase-requests",
    menuName: "Purchase Requests",
    menuType: "PAGE",
    parentCode: "procurement",
    routePath: "/procurement/purchase-requests",
    icon: "file-plus",
    sortOrder: 1,
    permissionCodes: ["procurement.purchase_requests:view"],
  },
  {
    menuCode: "purchase-orders",
    menuName: "Purchase Orders",
    menuType: "PAGE",
    parentCode: "procurement",
    routePath: "/procurement/purchase-orders",
    icon: "clipboard-list",
    sortOrder: 2,
    permissionCodes: ["procurement.purchase_orders:view"],
  },
  {
    menuCode: "purchase-receipts",
    menuName: "Purchase Receipts",
    menuType: "PAGE",
    parentCode: "procurement",
    routePath: "/procurement/receipts",
    icon: "package-check",
    sortOrder: 3,
    permissionCodes: ["procurement.receipts:view"],
  },

  // Sales
  {
    menuCode: "sales",
    menuName: "Sales",
    menuType: "GROUP",
    parentCode: null,
    icon: "shopping-bag",
    sortOrder: 5,
  },
  {
    menuCode: "sales-orders",
    menuName: "Sales Orders",
    menuType: "PAGE",
    parentCode: "sales",
    routePath: "/sales/orders",
    icon: "file-text",
    sortOrder: 1,
    permissionCodes: ["sales.orders:view"],
  },
  {
    menuCode: "sales-shipments",
    menuName: "Shipments",
    menuType: "PAGE",
    parentCode: "sales",
    routePath: "/sales/shipments",
    icon: "truck",
    sortOrder: 2,
    permissionCodes: ["sales.shipments:view"],
  },

  // Accounts Payable
  {
    menuCode: "accounts-payable",
    menuName: "Accounts Payable",
    menuType: "GROUP",
    parentCode: null,
    icon: "wallet",
    sortOrder: 6,
  },
  {
    menuCode: "ap-bills",
    menuName: "Bills",
    menuType: "PAGE",
    parentCode: "accounts-payable",
    routePath: "/ap/bills",
    icon: "receipt",
    sortOrder: 1,
    permissionCodes: ["ap.bills:view"],
  },
  {
    menuCode: "ap-payments",
    menuName: "Payments",
    menuType: "PAGE",
    parentCode: "accounts-payable",
    routePath: "/ap/payments",
    icon: "banknote",
    sortOrder: 2,
    permissionCodes: ["ap.payments:view"],
  },

  // Accounts Receivable
  {
    menuCode: "accounts-receivable",
    menuName: "Accounts Receivable",
    menuType: "GROUP",
    parentCode: null,
    icon: "wallet-cards",
    sortOrder: 7,
  },
  {
    menuCode: "ar-invoices",
    menuName: "Invoices",
    menuType: "PAGE",
    parentCode: "accounts-receivable",
    routePath: "/ar/invoices",
    icon: "file-text",
    sortOrder: 1,
    permissionCodes: ["ar.invoices:view"],
  },
  {
    menuCode: "ar-receipts",
    menuName: "Receipts",
    menuType: "PAGE",
    parentCode: "accounts-receivable",
    routePath: "/ar/receipts",
    icon: "receipt",
    sortOrder: 2,
    permissionCodes: ["ar.receipts:view"],
  },

  // Accounting
{
  menuCode: "accounting",
  menuName: "Accounting",
  menuType: "GROUP",
  parentCode: null,
  icon: "calculator",
  sortOrder: 8,
},
{
  menuCode: "accounting-general-ledger",
  menuName: "General Ledger",
  menuType: "GROUP",
  parentCode: "accounting",
  icon: "book-open",
  sortOrder: 1,
},
{
  menuCode: "accounting-journals",
  menuName: "Journal Entries",
  menuType: "PAGE",
  parentCode: "accounting-general-ledger",
  routePath: "/accounting/journals",
  icon: "book",
  sortOrder: 1,
  permissionCodes: ["accounting.journals:view"],
},
{
  menuCode: "accounting-gl",
  menuName: "General Ledger Inquiry",
  menuType: "PAGE",
  parentCode: "accounting-general-ledger",
  routePath: "/accounting/general-ledger",
  icon: "list",
  sortOrder: 2,
  permissionCodes: ["accounting.gl:view"],
},
{
  menuCode: "accounting-fiscal-years",
  menuName: "Fiscal Years",
  menuType: "PAGE",
  parentCode: "accounting",
  routePath: "/accounting/fiscal-years",
  icon: "calendar-days",
  sortOrder: 2,
  permissionCodes: ["accounting.fiscal_years:view"],
},
{
  menuCode: "accounting-periods",
  menuName: "Accounting Periods",
  menuType: "PAGE",
  parentCode: "accounting",
  routePath: "/accounting/periods",
  icon: "calendar",
  sortOrder: 3,
  permissionCodes: ["accounting.periods:view"],
},
{
  menuCode: "accounting-account-determination",
  menuName: "Account Determination",
  menuType: "PAGE",
  parentCode: "accounting",
  routePath: "/accounting/account-determination",
  icon: "settings-2",
  sortOrder: 4,
  permissionCodes: ["accounting.account_determination:view"],
},
{
  menuCode: "accounting-reports",
  menuName: "Financial Reports",
  menuType: "PAGE",
  parentCode: "accounting",
  routePath: "/accounting/reports",
  icon: "chart-no-axes-combined",
  sortOrder: 5,
  permissionCodes: ["accounting.reports:view"],
},

  // Manufacturing
  {
    menuCode: "manufacturing",
    menuName: "Manufacturing",
    menuType: "GROUP",
    parentCode: null,
    icon: "factory",
    sortOrder: 9,
  },
  {
    menuCode: "manufacturing-bom",
    menuName: "Bills of Material",
    menuType: "PAGE",
    parentCode: "manufacturing",
    routePath: "/manufacturing/bom",
    icon: "list-tree",
    sortOrder: 1,
    permissionCodes: ["manufacturing.bom:view"],
  },
  {
    menuCode: "manufacturing-production",
    menuName: "Production",
    menuType: "PAGE",
    parentCode: "manufacturing",
    routePath: "/manufacturing/production",
    icon: "factory",
    sortOrder: 2,
    permissionCodes: ["manufacturing.production:view"],
  },

  // System
  {
    menuCode: "system",
    menuName: "System",
    menuType: "GROUP",
    parentCode: null,
    icon: "settings",
    sortOrder: 10,
  },
  {
    menuCode: "system-users",
    menuName: "Users",
    menuType: "PAGE",
    parentCode: "system",
    routePath: "/system/users",
    icon: "user-round",
    sortOrder: 1,
    permissionCodes: ["system.users:view"],
  },
  {
    menuCode: "system-roles",
    menuName: "Roles",
    menuType: "PAGE",
    parentCode: "system",
    routePath: "/system/roles",
    icon: "shield-check",
    sortOrder: 2,
    permissionCodes: ["system.roles:view"],
  },
  {
    menuCode: "system-permissions",
    menuName: "Permissions",
    menuType: "PAGE",
    parentCode: "system",
    routePath: "/system/permissions",
    icon: "key-round",
    sortOrder: 3,
    permissionCodes: ["system.permissions:view"],
  },
];

async function seedMenu() {
  const Menu = db.orm.public.Menu;
  const Permission = db.orm.public.Permission;
  const MenuPermission = db.orm.public.MenuPermission;

  const menuIds = new Map<string, string>();

  console.log("Starting menu seeder...");

  // Parent menus are declared before their children.
  for (const item of menus) {
    const parentId = item.parentCode
      ? menuIds.get(item.parentCode)
      : null;

    if (item.parentCode && !parentId) {
      throw new Error(
        `Parent menu "${item.parentCode}" not found for "${item.menuCode}".`,
      );
    }

    const existing = await Menu
      .where({ menuCode: item.menuCode })
      .first();

    const menuData = {
      parentId,
      menuName: item.menuName,
      menuType: item.menuType,
      routePath: item.routePath ?? null,
      externalUrl: null,
      icon: item.icon ?? null,
      description: null,
      sortOrder: item.sortOrder,
      permissionMode: "ANY" as const,
      isVisible: true,
      isActive: true,
      openInNewTab: false,
    };

    let menu;

    if (existing) {
      await Menu
        .where({ menuCode: item.menuCode })
        .updateFirst(menuData);

      menu = await Menu
        .where({ menuCode: item.menuCode })
        .first();

      console.log(`Updated menu: ${item.menuName}`);
    } else {
      menu = await Menu.create({
        menuCode: item.menuCode,
        ...menuData,
      });

      console.log(`Created menu: ${item.menuName}`);
    }

    if (!menu) {
      throw new Error(`Failed to save menu "${item.menuCode}".`);
    }

    menuIds.set(item.menuCode, menu.id);
  }

  // Link PAGE menus to their permissions.
  for (const item of menus) {
    if (!item.permissionCodes?.length) continue;

    const menuId = menuIds.get(item.menuCode);

    if (!menuId) {
      throw new Error(`Menu "${item.menuCode}" was not created.`);
    }

    for (const permissionCode of item.permissionCodes) {
      const permission = await Permission
        .where({ permissionCode })
        .first();

      if (!permission) {
        throw new Error(
          `Permission "${permissionCode}" does not exist. Run the RBAC seeder first.`,
        );
      }

      const existingLink = await MenuPermission
        .where({
          menuId,
          permissionId: permission.id,
        })
        .first();

      if (!existingLink) {
        await MenuPermission.create({
          menuId,
          permissionId: permission.id,
        });

        console.log(
          `Linked ${item.menuCode} -> ${permissionCode}`,
        );
      }
    }
  }

  console.log("Menu seeder completed successfully.");
}

try {
  await seedMenu();
} catch (error) {
  console.error("Menu seeder failed:", error);
  process.exitCode = 1;
} finally {
  await db.close();
}
