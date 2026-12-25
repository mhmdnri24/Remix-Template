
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
  // ============================================================
  // DASHBOARD
  // ============================================================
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

  // ============================================================
  // MASTER DATA
  // ============================================================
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
    menuCode: "master-cost-centers",
    menuName: "Cost Centers",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/cost-centers",
    icon: "chart-pie",
    sortOrder: 4,
    permissionCodes: ["master.cost_centers:view"],
  },
  {
    menuCode: "master-warehouses",
    menuName: "Warehouses",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/warehouses",
    icon: "warehouse",
    sortOrder: 5,
    permissionCodes: ["master.warehouses:view"],
  },
  {
    menuCode: "master-item-classes",
    menuName: "Item Classes",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/item-classes",
    icon: "layers",
    sortOrder: 6,
    permissionCodes: ["master.item_classes:view"],
  },
  {
    menuCode: "master-item-categories",
    menuName: "Item Categories",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/item-categories",
    icon: "tags",
    sortOrder: 7,
    permissionCodes: ["master.item_categories:view"],
  },
  {
    menuCode: "master-items",
    menuName: "Inventory Items",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/items",
    icon: "package",
    sortOrder: 8,
    permissionCodes: ["master.items:view"],
  },
  {
    menuCode: "master-item-account-mapping",
    menuName: "Item Account Mapping",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/item-account-mapping",
    icon: "list-checks",
    sortOrder: 9,
    permissionCodes: ["master.item_account_mapping:view"],
  },
  {
    menuCode: "master-uom",
    menuName: "Units of Measure",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/uom",
    icon: "ruler",
    sortOrder: 10,
    permissionCodes: ["master.uom:view"],
  },
  {
    menuCode: "master-currencies",
    menuName: "Currencies",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/currencies",
    icon: "coins",
    sortOrder: 11,
    permissionCodes: ["master.currencies:view"],
  },
  {
    menuCode: "master-exchange-rates",
    menuName: "Exchange Rates",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/exchange-rates",
    icon: "arrow-left-right",
    sortOrder: 12,
    permissionCodes: ["master.exchange_rates:view"],
  },
  {
    menuCode: "master-vendors",
    menuName: "Vendors",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/vendors",
    icon: "truck",
    sortOrder: 13,
    permissionCodes: ["master.vendors:view"],
  },
  {
    menuCode: "master-customers",
    menuName: "Customers",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/customers",
    icon: "users",
    sortOrder: 14,
    permissionCodes: ["master.customers:view"],
  },
  {
    menuCode: "master-accounts",
    menuName: "Chart of Accounts",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/accounts",
    icon: "book-open",
    sortOrder: 15,
    permissionCodes: ["master.accounts:view"],
  },
  {
    menuCode: "master-payment-terms",
    menuName: "Payment Terms",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/payment-terms",
    icon: "calendar-clock",
    sortOrder: 16,
    permissionCodes: ["master.payment_terms:view"],
  },
  {
    menuCode: "master-tax",
    menuName: "Tax Configuration",
    menuType: "GROUP",
    parentCode: "master-data",
    icon: "receipt",
    sortOrder: 17,
  },


  {
    menuCode: "master-tax-categories",
    menuName: "Tax Categories",
    menuType: "PAGE",
    parentCode: "master-tax",
    routePath: "/master-data/tax-categories",
    icon: "folder",
    sortOrder: 1,
    permissionCodes: ["master.tax_categories:view"],
  },
  {
    menuCode: "master-tax-codes",
    menuName: "Tax Codes",
    menuType: "PAGE",
    parentCode: "master-tax",
    routePath: "/master-data/tax-codes",
    icon: "receipt-text",
    sortOrder: 2,
    permissionCodes: ["master.tax_codes:view"],
  },
  {
    menuCode: "master-bank-accounts",
    menuName: "Bank Accounts",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/bank-accounts",
    icon: "landmark",
    sortOrder: 18,
    permissionCodes: ["master.bank_accounts:view"],
  },
  {
    menuCode: "master-payment-methods",
    menuName: "Payment Methods",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/payment-methods",
    icon: "credit-card",
    sortOrder: 19,
    permissionCodes: ["master.payment_methods:view"],
  },
  {
    menuCode: "master-shipping-methods",
    menuName: "Shipping Methods",
    menuType: "PAGE",
    parentCode: "master-data",
    routePath: "/master-data/shipping-methods",
    icon: "truck",
    sortOrder: 20,
    permissionCodes: ["master.shipping_methods:view"],
  },

  // ============================================================
  // INVENTORY
  // ============================================================
  {
    menuCode: "inventory",
    menuName: "Inventory",
    menuType: "GROUP",
    parentCode: null,
    icon: "boxes",
    sortOrder: 3,
  },
  {
    menuCode: "inventory-overview",
    menuName: "Inventory Overview",
    menuType: "PAGE",
    parentCode: "inventory",
    routePath: "/inventory/overview",
    icon: "layout-dashboard",
    sortOrder: 1,
    permissionCodes: ["inventory.overview:view"],
  },
  {
    menuCode: "inventory-receipts",
    menuName: "Inventory Receipts",
    menuType: "PAGE",
    parentCode: "inventory",
    routePath: "/inventory/receipts",
    icon: "package-plus",
    sortOrder: 2,
    permissionCodes: ["inventory.receipts:view"],
  },
  {
    menuCode: "inventory-issues",
    menuName: "Inventory Issues",
    menuType: "PAGE",
    parentCode: "inventory",
    routePath: "/inventory/issues",
    icon: "package-minus",
    sortOrder: 3,
    permissionCodes: ["inventory.issues:view"],
  },
  {
    menuCode: "inventory-transfers",
    menuName: "Inventory Transfers",
    menuType: "PAGE",
    parentCode: "inventory",
    routePath: "/inventory/transfers",
    icon: "arrow-left-right",
    sortOrder: 4,
    permissionCodes: ["inventory.transfers:view"],
  },
  {
    menuCode: "inventory-adjustments",
    menuName: "Inventory Adjustments",
    menuType: "PAGE",
    parentCode: "inventory",
    routePath: "/inventory/adjustments",
    icon: "sliders-horizontal",
    sortOrder: 5,
    permissionCodes: ["inventory.adjustments:view"],
  },
  {
    menuCode: "inventory-stock-count",
    menuName: "Physical Inventory",
    menuType: "PAGE",
    parentCode: "inventory",
    routePath: "/inventory/stock-count",
    icon: "clipboard-check",
    sortOrder: 6,
    permissionCodes: ["inventory.stock_count:view"],
  },
  {
    menuCode: "inventory-inquiries",
    menuName: "Inventory Inquiries",
    menuType: "GROUP",
    parentCode: "inventory",
    icon: "search",
    sortOrder: 7,
  },
  {
    menuCode: "inventory-on-hand",
    menuName: "Inventory On-Hand",
    menuType: "PAGE",
    parentCode: "inventory-inquiries",
    routePath: "/inventory/inquiries/on-hand",
    icon: "boxes",
    sortOrder: 1,
    permissionCodes: ["inventory.on_hand:view"],
  },
  {
    menuCode: "inventory-transaction-history",
    menuName: "Transaction History",
    menuType: "PAGE",
    parentCode: "inventory-inquiries",
    routePath: "/inventory/inquiries/transactions",
    icon: "history",
    sortOrder: 2,
    permissionCodes: ["inventory.transactions:view"],
  },
  {
    menuCode: "inventory-stock-card",
    menuName: "Stock Card",
    menuType: "PAGE",
    parentCode: "inventory-inquiries",
    routePath: "/inventory/inquiries/stock-card",
    icon: "clipboard-list",
    sortOrder: 3,
    permissionCodes: ["inventory.stock_card:view"],
  },

  // ============================================================
  // PROCUREMENT
  // ============================================================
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
    menuCode: "purchase-requisitions",
    menuName: "Purchase Requisitions",
    menuType: "PAGE",
    parentCode: "procurement",
    routePath: "/procurement/purchase-requisitions",
    icon: "file-plus",
    sortOrder: 2,
    permissionCodes: ["procurement.purchase_requisitions:view"],
  },


  // {
  //   menuCode: "purchase-quotations",
  //   menuName: "Request for Quotation",
  //   menuType: "PAGE",
  //   parentCode: "procurement",
  //   routePath: "/procurement/quotations",
  //   icon: "file-search",
  //   sortOrder: 3,
  //   permissionCodes: ["procurement.quotations:view"],
  // },
  {
    menuCode: "purchase-orders",
    menuName: "Purchase Orders",
    menuType: "PAGE",
    parentCode: "procurement",
    routePath: "/procurement/purchase-orders",
    icon: "clipboard-list",
    sortOrder: 4,
    permissionCodes: ["procurement.purchase_orders:view"],
  },
 {
  menuCode: "purchase-receipts",
  menuName: "Purchase Receipts",
  menuType: "PAGE",
  parentCode: "procurement",
  routePath: "/procurement/purchase-receipts",
  icon: "package-check",
  sortOrder: 5,
  permissionCodes: ["procurement.purchase_receipts:view"],
},
 {
  menuCode: "purchase-returns",
  menuName: "Purchase Returns",
  menuType: "PAGE",
  parentCode: "procurement",
  routePath: "/procurement/purchase-returns",
  icon: "package-check",
  sortOrder: 6,
  permissionCodes: ["procurement.purchase_returns:view"],
},
  {
    menuCode: "procurement-inquiries",
    menuName: "Procurement Inquiries",
    menuType: "GROUP",
    parentCode: "procurement",
    icon: "search",
    sortOrder: 7,
  },
  {
    menuCode: "procurement-order-inquiry",
    menuName: "Purchase Order Inquiry",
    menuType: "PAGE",
    parentCode: "procurement-inquiries",
    routePath: "/procurement/inquiries/purchase-orders",
    icon: "clipboard-list",
    sortOrder: 8,
    permissionCodes: ["procurement.order_inquiry:view"],
  },
  {
    menuCode: "procurement-receipt-inquiry",
    menuName: "Receipt Inquiry",
    menuType: "PAGE",
    parentCode: "procurement-inquiries",
    routePath: "/procurement/inquiries/receipts",
    icon: "package-check",
    sortOrder: 9,
    permissionCodes: ["procurement.receipt_inquiry:view"],
  },


{
  menuCode: "purchase-request-classes",
  menuName: "Purchase Request Classes",
  menuType: "PAGE",
  parentCode: "procurement",
  routePath: "/procurement/purchase-request-classes",
  icon: "tags",
  sortOrder: 10,
  permissionCodes: [
    "procurement.purchase_request_classes:view",
  ],
},

  // ============================================================
  // SALES
  // ============================================================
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
  {
    menuCode: "sales-invoices",
    menuName: "Sales Invoices",
    menuType: "PAGE",
    parentCode: "sales",
    routePath: "/sales/invoices",
    icon: "file-text",
    sortOrder: 3,
    permissionCodes: ["sales.invoices:view"],
  },
  {
    menuCode: "sales-inquiries",
    menuName: "Sales Inquiries",
    menuType: "GROUP",
    parentCode: "sales",
    icon: "search",
    sortOrder: 4,
  },
  {
    menuCode: "sales-order-inquiry",
    menuName: "Sales Order Inquiry",
    menuType: "PAGE",
    parentCode: "sales-inquiries",
    routePath: "/sales/inquiries/orders",
    icon: "clipboard-list",
    sortOrder: 1,
    permissionCodes: ["sales.order_inquiry:view"],
  },
  {
    menuCode: "sales-shipment-inquiry",
    menuName: "Shipment Inquiry",
    menuType: "PAGE",
    parentCode: "sales-inquiries",
    routePath: "/sales/inquiries/shipments",
    icon: "truck",
    sortOrder: 2,
    permissionCodes: ["sales.shipment_inquiry:view"],
  },

  // ============================================================
  // ACCOUNTS PAYABLE
  // ============================================================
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

  {
    menuCode: "ap-vendor-invoices",
    menuName: "Vendor Invoices",
    menuType: "PAGE",
    parentCode: "accounts-payable",
    routePath: "/ap/vendor-invoices",
    icon: "file-text",
    sortOrder: 3,
    permissionCodes: ["ap.vendor_invoices:view"],
  },

  // ============================================================
  // ACCOUNTS RECEIVABLE
  // ============================================================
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

  // ============================================================
  // CASH MANAGEMENT
  // ============================================================
  {
    menuCode: "cash-management",
    menuName: "Cash Management",
    menuType: "GROUP",
    parentCode: null,
    icon: "landmark",
    sortOrder: 8,
  },
  {
    menuCode: "cash-transactions",
    menuName: "Cash Transactions",
    menuType: "PAGE",
    parentCode: "cash-management",
    routePath: "/cash-management/transactions",
    icon: "wallet",
    sortOrder: 1,
    permissionCodes: ["cash.transactions:view"],
  },
  {
    menuCode: "cash-bank-statements",
    menuName: "Bank Statements",
    menuType: "PAGE",
    parentCode: "cash-management",
    routePath: "/cash-management/bank-statements",
    icon: "file-spreadsheet",
    sortOrder: 2,
    permissionCodes: ["cash.bank_statements:view"],
  },
  {
    menuCode: "cash-bank-reconciliation",
    menuName: "Bank Reconciliation",
    menuType: "PAGE",
    parentCode: "cash-management",
    routePath: "/cash-management/reconciliation",
    icon: "scale",
    sortOrder: 3,
    permissionCodes: ["cash.reconciliation:view"],
  },

  // ============================================================
  // ACCOUNTING
  // ============================================================
  {
    menuCode: "accounting",
    menuName: "Accounting",
    menuType: "GROUP",
    parentCode: null,
    icon: "calculator",
    sortOrder: 9,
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
  {
    menuCode: "accounting-trial-balance",
    menuName: "Trial Balance",
    menuType: "PAGE",
    parentCode: "accounting",
    routePath: "/accounting/trial-balance",
    icon: "scale",
    sortOrder: 6,
    permissionCodes: ["accounting.trial_balance:view"],
  },
  {
    menuCode: "accounting-account-inquiry",
    menuName: "Account Inquiry",
    menuType: "PAGE",
    parentCode: "accounting",
    routePath: "/accounting/account-inquiry",
    icon: "search",
    sortOrder: 7,
    permissionCodes: ["accounting.account_inquiry:view"],
  },
  {
    menuCode: "accounting-period-close",
    menuName: "Period Closing",
    menuType: "PAGE",
    parentCode: "accounting",
    routePath: "/accounting/period-closing",
    icon: "calendar-check",
    sortOrder: 8,
    permissionCodes: ["accounting.period_closing:view"],
  },
  {
    menuCode: "accounting-currency-revaluation",
    menuName: "Currency Revaluation",
    menuType: "PAGE",
    parentCode: "accounting",
    routePath: "/accounting/currency-revaluation",
    icon: "refresh-cw",
    sortOrder: 9,
    permissionCodes: ["accounting.currency_revaluation:view"],
  },

  // ============================================================
  // MANUFACTURING
  // ============================================================
  {
    menuCode: "manufacturing",
    menuName: "Manufacturing",
    menuType: "GROUP",
    parentCode: null,
    icon: "factory",
    sortOrder: 10,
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
  {
    menuCode: "manufacturing-routings",
    menuName: "Production Routings",
    menuType: "PAGE",
    parentCode: "manufacturing",
    routePath: "/manufacturing/routings",
    icon: "workflow",
    sortOrder: 3,
    permissionCodes: ["manufacturing.routings:view"],
  },
  {
    menuCode: "manufacturing-material-issues",
    menuName: "Material Issues",
    menuType: "PAGE",
    parentCode: "manufacturing",
    routePath: "/manufacturing/material-issues",
    icon: "package-minus",
    sortOrder: 4,
    permissionCodes: ["manufacturing.material_issues:view"],
  },
  {
    menuCode: "manufacturing-completions",
    menuName: "Production Completions",
    menuType: "PAGE",
    parentCode: "manufacturing",
    routePath: "/manufacturing/completions",
    icon: "package-check",
    sortOrder: 5,
    permissionCodes: ["manufacturing.completions:view"],
  },

  // ============================================================
// MY WORK
// ============================================================
{
  menuCode: "my-work",
  menuName: "My Work",
  menuType: "GROUP",
  parentCode: null,
  icon: "briefcase-business",
  sortOrder: 11,
},
{
  menuCode: "my-approvals",
  menuName: "My Approvals",
  menuType: "PAGE",
  parentCode: "my-work",
  routePath: "/my-work/approvals",
  icon: "inbox",
  sortOrder: 1,
  permissionCodes: ["workflow.my_approvals:view"],
},
{
  menuCode: "approval-history",
  menuName: "Approval History",
  menuType: "PAGE",
  parentCode: "my-work",
  routePath: "/my-work/approval-history",
  icon: "history",
  sortOrder: 2,
  permissionCodes: ["workflow.approval_history:view"],
},

  // ============================================================
  // SYSTEM
  // ============================================================
  {
    menuCode: "system",
    menuName: "System",
    menuType: "GROUP",
    parentCode: null,
    icon: "settings",
    sortOrder: 11,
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
  {
    menuCode: "system-user-roles",
    menuName: "User Role Assignment",
    menuType: "PAGE",
    parentCode: "system",
    routePath: "/system/user-roles",
    icon: "users-round",
    sortOrder: 4,
    permissionCodes: ["system.user_roles:view"],
  },
  {
  menuCode: "system-workgroups",
  menuName: "Workgroups",
  menuType: "PAGE",
  parentCode: "system",
  routePath: "/system/workgroups",
  icon: "users-round",
  sortOrder: 5,
  permissionCodes: ["system.workgroups:view"],
},
  {
    menuCode: "system-numbering",
    menuName: "Document Numbering",
    menuType: "PAGE",
    parentCode: "system",
    routePath: "/system/numbering",
    icon: "hash",
    sortOrder: 5,
    permissionCodes: ["system.numbering:view"],
  },
  {
    menuCode: "system-approval-workflows",
    menuName: "Approval Workflows",
    menuType: "PAGE",
    parentCode: "system",
    routePath: "/system/approval-workflows",
    icon: "workflow",
    sortOrder: 6,
    permissionCodes: ["system.approval_workflows:view"],
  },
  
  {
  menuCode: "system-approval-settings",
  menuName: "Approval Settings",
  menuType: "PAGE",
  parentCode: "system",
  routePath: "/system/approval-settings",
  icon: "settings-2",
  sortOrder: 7,
  permissionCodes: ["system.approval_settings:view"],
},
  {
    menuCode: "system-preferences",
    menuName: "ERP Preferences",
    menuType: "PAGE",
    parentCode: "system",
    routePath: "/system/preferences",
    icon: "settings-2",
    sortOrder: 8,
    permissionCodes: ["system.preferences:view"],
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
