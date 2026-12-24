
import "dotenv/config";
import { db } from "../src/prisma/db";
import { BigNumber } from "@prisma/orm-postgres/runtime";

// ============================================================
// CONFIGURATION
// Ganti data ini sesuai perusahaan Anda.
// ============================================================

const CONFIG = {
  company: {
    companyCode: "DEMO",
    companyName: "PT Example Indonesia",
    legalName: "PT Example Indonesia",
    taxNumber: null as string | null,
  },

  branch: {
    branchCode: "HO",
    branchName: "Head Office",
    address: "Jakarta, Indonesia",
    phone: null as string | null,
    email: null as string | null,
  },

  effectiveDate: "2026-01-01T00:00:00.000Z",
};

// ============================================================
// HELPERS
// ============================================================

const p = db.orm.public;

function decimal(value: string | number) {
  return new BigNumber(String(value));
}

async function seed() {
  console.log("Starting ERP master data seeder...");

  // ==========================================================
  // 1. CURRENCY
  // ==========================================================

  console.log("Seeding currencies...");

  const currencies = [
    { currencyCode: "IDR", currencyName: "Indonesian Rupiah", symbol: "Rp", decimalPlaces: 0 },
    { currencyCode: "USD", currencyName: "US Dollar", symbol: "$", decimalPlaces: 2 },
    { currencyCode: "SGD", currencyName: "Singapore Dollar", symbol: "S$", decimalPlaces: 2 },
    { currencyCode: "EUR", currencyName: "Euro", symbol: "€", decimalPlaces: 2 },
  ];

  const currencyMap = new Map<string, string>();

  for (const item of currencies) {
    const result = await p.Currency.upsert({
      create: item,
      update: {
        currencyName: item.currencyName,
        symbol: item.symbol,
        decimalPlaces: item.decimalPlaces,
        isActive: true,
      },
      conflictOn: { currencyCode: item.currencyCode },
    });

    currencyMap.set(item.currencyCode, result.id);
  }

  const idrId = currencyMap.get("IDR")!;
  const usdId = currencyMap.get("USD")!;

  // ==========================================================
  // 2. COMPANY
  // ==========================================================

  console.log("Seeding company...");

  const company = await p.Company.upsert({
    create: {
      ...CONFIG.company,
      baseCurrencyId: idrId,
    },
    update: {
      companyName: CONFIG.company.companyName,
      legalName: CONFIG.company.legalName,
      baseCurrencyId: idrId,
      isActive: true,
    },
    conflictOn: {
      companyCode: CONFIG.company.companyCode,
    },
  });

  const companyId = company.id;


    // ==========================================================
  // PURCHASE REQUEST CLASSES
  // ==========================================================

  console.log("Seeding purchase request classes...");

  const purchaseRequestClassSeeds = [
    {
      code: "STANDARD",
      name: "Standard Purchase Request",
      description: "General purpose purchase request.",
      allowMultipleVendors: true,
      restrictRequestedItems: false,
      hideVendorInformation: false,
      hideInventoryItems: false,
    },
    {
      code: "INVENTORY",
      name: "Inventory Purchase Request",
      description: "Purchase request for inventory and stock items.",
      allowMultipleVendors: true,
      restrictRequestedItems: true,
      hideVendorInformation: false,
      hideInventoryItems: false,
    },
    {
      code: "SERVICE",
      name: "Service Purchase Request",
      description: "Purchase request for services and non-inventory requirements.",
      allowMultipleVendors: true,
      restrictRequestedItems: false,
      hideVendorInformation: false,
      hideInventoryItems: true,
    },
  ];

  for (const item of purchaseRequestClassSeeds) {
    await p.PurchaseRequestClass.upsert({
      create: {
        companyId,
        code: item.code,
        name: item.name,
        description: item.description,
        allowMultipleVendors: item.allowMultipleVendors,
        restrictRequestedItems: item.restrictRequestedItems,
        hideVendorInformation: item.hideVendorInformation,
        hideInventoryItems: item.hideInventoryItems,
      },
      update: {
        name: item.name,
        description: item.description,
        allowMultipleVendors: item.allowMultipleVendors,
        restrictRequestedItems: item.restrictRequestedItems,
        hideVendorInformation: item.hideVendorInformation,
        hideInventoryItems: item.hideInventoryItems,
        isActive: true,
      },
      conflictOn: {
        companyId,
        code: item.code,
      },
    });
  }

  console.log(
    `Purchase request classes seeded: ${purchaseRequestClassSeeds.length}`,
  );
  
  // ==========================================================
  // 3. EXCHANGE RATE
  // ==========================================================

  console.log("Seeding exchange rates...");

  await p.ExchangeRate.upsert({
    create: {
      fromCurrencyId: usdId,
      toCurrencyId: idrId,
      effectiveDate: CONFIG.effectiveDate,
      exchangeRate: decimal(16000),
    },
    update: {
      exchangeRate: decimal(16000),
    },
    conflictOn: {
      fromCurrencyId: usdId,
      toCurrencyId: idrId,
      effectiveDate: CONFIG.effectiveDate,
    },
  });

  // ==========================================================
  // 4. BRANCH
  // ==========================================================

  console.log("Seeding branch...");

  const branch = await p.Branch.upsert({
    create: {
      companyId,
      ...CONFIG.branch,
    },
    update: {
      branchName: CONFIG.branch.branchName,
      address: CONFIG.branch.address,
      isActive: true,
    },
    conflictOn: {
      companyId,
      branchCode: CONFIG.branch.branchCode,
    },
  });

  const branchId = branch.id;

  // ==========================================================
  // 5. DEPARTMENT
  // ==========================================================

  console.log("Seeding departments...");

  const departments = [
    ["FIN", "Finance"],
    ["ACC", "Accounting"],
    ["PUR", "Purchasing"],
    ["WH", "Warehouse"],
    ["PRD", "Production"],
    ["SAL", "Sales"],
    ["HR", "Human Resources"],
    ["IT", "Information Technology"],
  ];

  for (const [departmentCode, departmentName] of departments) {
    await p.Department.upsert({
      create: {
        companyId,
        branchId,
        departmentCode,
        departmentName,
      },
      update: {
        departmentName,
        isActive: true,
      },
      conflictOn: {
        companyId,
        departmentCode,
      },
    });
  }

  // ==========================================================
  // 6. COST CENTER
  // ==========================================================

  console.log("Seeding cost centers...");

  const costCenters = [
    ["CC-FIN", "Finance"],
    ["CC-PUR", "Purchasing"],
    ["CC-WH", "Warehouse"],
    ["CC-PRD", "Production"],
    ["CC-SAL", "Sales"],
    ["CC-ADM", "Administration"],
  ];

  for (const [costCenterCode, costCenterName] of costCenters) {
    await p.CostCenter.upsert({
      create: {
        companyId,
        branchId,
        costCenterCode,
        costCenterName,
      },
      update: {
        costCenterName,
        isActive: true,
      },
      conflictOn: {
        companyId,
        costCenterCode,
      },
    });
  }

  // ==========================================================
  // 7. CHART OF ACCOUNTS
  // ==========================================================

  console.log("Seeding chart of accounts...");

  type AccountSeed = {
    code: string;
    name: string;
    type: "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";
    balance: "DEBIT" | "CREDIT";
    header: boolean;
    posting: boolean;
    parent?: string;
  };

  const accounts: AccountSeed[] = [
    { code: "1000", name: "ASSETS", type: "ASSET", balance: "DEBIT", header: true, posting: false },
    { code: "1100", name: "Current Assets", type: "ASSET", balance: "DEBIT", header: true, posting: false, parent: "1000" },
    { code: "1110", name: "Cash", type: "ASSET", balance: "DEBIT", header: true, posting: false, parent: "1100" },
    { code: "1111", name: "Petty Cash", type: "ASSET", balance: "DEBIT", header: false, posting: true, parent: "1110" },
    { code: "1112", name: "Bank", type: "ASSET", balance: "DEBIT", header: false, posting: true, parent: "1110" },
    { code: "1200", name: "Accounts Receivable", type: "ASSET", balance: "DEBIT", header: false, posting: true, parent: "1100" },
    { code: "1300", name: "Inventory", type: "ASSET", balance: "DEBIT", header: false, posting: true, parent: "1100" },
    {
  code: "1310",
  name: "Work in Process",
  type: "ASSET",
  balance: "DEBIT",
  header: false,
  posting: true,
  parent: "1100",
},
{
  code: "1320",
  name: "Finished Goods",
  type: "ASSET",
  balance: "DEBIT",
  header: false,
  posting: true,
  parent: "1100",
},

    { code: "1400", name: "Input Tax", type: "ASSET", balance: "DEBIT", header: false, posting: true, parent: "1100" },
    

    { code: "2000", name: "LIABILITIES", type: "LIABILITY", balance: "CREDIT", header: true, posting: false },
    { code: "2100", name: "Current Liabilities", type: "LIABILITY", balance: "CREDIT", header: true, posting: false, parent: "2000" },
    { code: "2101", name: "Accounts Payable", type: "LIABILITY", balance: "CREDIT", header: false, posting: true, parent: "2100" },
    { code: "2102", name: "Accrued Receipt", type: "LIABILITY", balance: "CREDIT", header: false, posting: true, parent: "2100" },
    { code: "2103", name: "Output Tax", type: "LIABILITY", balance: "CREDIT", header: false, posting: true, parent: "2100" },
    {
  code: "2104",
  name: "Inventory Clearing",
  type: "LIABILITY",
  balance: "CREDIT",
  header: false,
  posting: true,
  parent: "2100",
},

    { code: "3000", name: "EQUITY", type: "EQUITY", balance: "CREDIT", header: true, posting: false },
    { code: "3100", name: "Owner Capital", type: "EQUITY", balance: "CREDIT", header: false, posting: true, parent: "3000" },
    { code: "3200", name: "Retained Earnings", type: "EQUITY", balance: "CREDIT", header: false, posting: true, parent: "3000" },

    { code: "4000", name: "REVENUE", type: "REVENUE", balance: "CREDIT", header: true, posting: false },
    { code: "4100", name: "Sales Revenue", type: "REVENUE", balance: "CREDIT", header: false, posting: true, parent: "4000" },
    { code: "4200", name: "Other Revenue", type: "REVENUE", balance: "CREDIT", header: false, posting: true, parent: "4000" },

    { code: "5000", name: "EXPENSES", type: "EXPENSE", balance: "DEBIT", header: true, posting: false },
    { code: "5100", name: "Purchase Expense", type: "EXPENSE", balance: "DEBIT", header: false, posting: true, parent: "5000" },
    { code: "5200", name: "Cost of Goods Sold", type: "EXPENSE", balance: "DEBIT", header: false, posting: true, parent: "5000" },
    { code: "5300", name: "Inventory Adjustment", type: "EXPENSE", balance: "DEBIT", header: false, posting: true, parent: "5000" },
    { code: "5400", name: "Purchase Price Variance", type: "EXPENSE", balance: "DEBIT", header: false, posting: true, parent: "5000" },
    { code: "5500", name: "Freight Expense", type: "EXPENSE", balance: "DEBIT", header: false, posting: true, parent: "5000" },
    { code: "5600", name: "Operating Expense", type: "EXPENSE", balance: "DEBIT", header: false, posting: true, parent: "5000" },
    {
  code: "5800",
  name: "Exchange Gain/Loss",
  type: "EXPENSE",
  balance: "DEBIT",
  header: false,
  posting: true,
  parent: "5000",
},
    
  ];

  const accountMap = new Map<string, string>();

  // Parent accounts are inserted before their children.
  for (const account of accounts) {
    const parentAccountId = account.parent
      ? accountMap.get(account.parent)
      : undefined;

    if (account.parent && !parentAccountId) {
      throw new Error(`Parent COA ${account.parent} not found for ${account.code}`);
    }

    const result = await p.ChartOfAccount.upsert({
      create: {
        companyId,
        accountCode: account.code,
        accountName: account.name,
        accountType: account.type,
        normalBalance: account.balance,
        isHeader: account.header,
        isPosting: account.posting,
        ...(parentAccountId ? { parentAccountId } : {}),
      },
      update: {
        accountName: account.name,
        accountType: account.type,
        normalBalance: account.balance,
        isHeader: account.header,
        isPosting: account.posting,
        ...(parentAccountId ? { parentAccountId } : {}),
        isActive: true,
      },
      conflictOn: {
        companyId,
        accountCode: account.code,
      },
    });

    accountMap.set(account.code, result.id);
  }


  // ==========================================================
  // 8. FISCAL YEAR & ACCOUNTING PERIODS
  // ==========================================================

  console.log("Seeding fiscal year and accounting periods...");

  const fiscalYearValue = new Date(CONFIG.effectiveDate).getUTCFullYear();
  const fiscalYearCode = String(fiscalYearValue);

  const fiscalYearStart = new Date(
    Date.UTC(fiscalYearValue, 0, 1),
  ).toISOString();

  const fiscalYearEnd = new Date(
    Date.UTC(fiscalYearValue, 11, 31),
  ).toISOString();

  const fiscalYear = await p.FiscalYear.upsert({
    create: {
      companyId,
      yearCode: fiscalYearCode,
      yearName: `Fiscal Year ${fiscalYearValue}`,
      startDate: fiscalYearStart,
      endDate: fiscalYearEnd,
      status: "OPEN",
      isActive: true,
    },
    update: {
      yearName: `Fiscal Year ${fiscalYearValue}`,
      startDate: fiscalYearStart,
      endDate: fiscalYearEnd,
      isActive: true,
      // Status tidak diubah agar status tahun yang sudah
      // ditutup tidak terbuka kembali saat seeder dijalankan.
    },
    conflictOn: {
      companyId,
      yearCode: fiscalYearCode,
    },
  });

  const periodNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  for (let month = 1; month <= 12; month++) {
    const monthCode = String(month).padStart(2, "0");

    const startDate = new Date(
      Date.UTC(fiscalYearValue, month - 1, 1),
    ).toISOString();

    const endDate = new Date(
      Date.UTC(fiscalYearValue, month, 0),
    ).toISOString();

    await p.AccountingPeriod.upsert({
      create: {
        fiscalYearId: fiscalYear.id,
        periodNumber: month,
        periodCode: `${fiscalYearCode}-${monthCode}`,
        periodName: periodNames[month - 1],
        startDate,
        endDate,
        status: month === 1 ? "OPEN" : "FUTURE",
      },
      update: {
        periodName: periodNames[month - 1],
        startDate,
        endDate,
        // Jangan mengubah status periode yang sudah ada.
      },
      conflictOn: {
        fiscalYearId: fiscalYear.id,
        periodNumber: month,
      },
    });
  }

  console.log("Fiscal year:", fiscalYearCode);


  // ==========================================================
  // ACCOUNT DETERMINATION
  // ==========================================================

  console.log("Seeding account determination rules...");

  const accountDeterminationSeeds = [
    {
      event: "GOODS_RECEIPT" as const,
      description: "Goods receipt from purchase order",
      roles: [
        ["INVENTORY_ASSET", "1300"],
        ["ACCRUED_RECEIPT", "2102"],
      ] as const,
    },
    {
      event: "AP_INVOICE" as const,
      description: "Accounts payable invoice",
      roles: [
        ["ACCRUED_RECEIPT", "2102"],
        ["INPUT_TAX", "1400"],
        ["AP_CONTROL", "2101"],
      ] as const,
    },
    {
      event: "INVENTORY_ISSUE" as const,
      description: "Inventory issue to expense",
      roles: [
        ["INVENTORY_ASSET", "1300"],
        ["PURCHASE_EXPENSE", "5100"],
      ] as const,
    },
    {
      event: "INVENTORY_RECEIPT" as const,
      description: "Inventory receipt from adjustment or other source",
      roles: [
        ["INVENTORY_ASSET", "1300"],
        ["INVENTORY_CLEARING", "2104"],
      ] as const,
    },
    {
      event: "INVENTORY_ADJUSTMENT" as const,
      description: "Inventory quantity and value adjustment",
      roles: [
        ["INVENTORY_ASSET", "1300"],
        ["INVENTORY_ADJUSTMENT", "5300"],
      ] as const,
    },
    {
      event: "PRODUCTION_ISSUE" as const,
      description: "Raw material issue to production",
      roles: [
        ["INVENTORY_ASSET", "1300"],
        ["WIP", "1310"],
      ] as const,
    },
    {
      event: "PRODUCTION_COMPLETION" as const,
      description: "Production completion to finished goods",
      roles: [
        ["WIP", "1310"],
        ["FINISHED_GOODS", "1320"],
      ] as const,
    },
    {
      event: "SALES_INVOICE" as const,
      description: "Sales invoice posting",
      roles: [
        ["AR_CONTROL", "1200"],
        ["SALES_REVENUE", "4100"],
        ["OUTPUT_TAX", "2103"],
      ] as const,
    },
    {
      event: "SALES_SHIPMENT" as const,
      description: "Inventory shipment and cost of goods sold",
      roles: [
        ["INVENTORY_ASSET", "1300"],
        ["COGS", "5200"],
      ] as const,
    },
    {
      event: "VENDOR_PAYMENT" as const,
      description: "Vendor payment through bank",
      roles: [
        ["AP_CONTROL", "2101"],
        ["BANK", "1112"],
      ] as const,
    },
    {
      event: "CUSTOMER_RECEIPT" as const,
      description: "Customer receipt through bank",
      roles: [
        ["AR_CONTROL", "1200"],
        ["BANK", "1112"],
      ] as const,
    },
    {
      event: "EXCHANGE_DIFFERENCE" as const,
      description: "Foreign currency exchange difference",
      roles: [
        ["EXCHANGE_GAIN_LOSS", "5800"],
      ] as const,
    },
  ];

  for (const item of accountDeterminationSeeds) {
    // Rule ini berlaku untuk seluruh company.
    // Tidak dibatasi branch, warehouse, item class, atau item.
   const existingRule = await p.AccountDeterminationRule.where({
  companyId,
  event: item.event,
  branchId: null,
  warehouseId: null,
  itemClassId: null,
  inventoryItemId: null,
}).first();

const rule = existingRule ?? await p.AccountDeterminationRule.create({
  companyId,
  event: item.event,
  priority: 100,
  description: item.description,
  isActive: true,
});

    for (const [accountRole, accountCode] of item.roles) {
      const accountId = accountMap.get(accountCode);

      if (!accountId) {
        throw new Error(
          `Account ${accountCode} not found for ${item.event}`,
        );
      }

      await p.AccountDeterminationLine.upsert({
        create: {
          ruleId: rule.id,
          accountRole,
          accountId,
          description: `${accountRole} - ${accountCode}`,
        },
        update: {
          accountId,
          description: `${accountRole} - ${accountCode}`,
        },
        conflictOn: {
          ruleId: rule.id,
          accountRole,
        },
      });
    }
  }

  console.log("Account determination completed.");


  // ==========================================================
  // 8. WAREHOUSE & LOCATIONS
  // ==========================================================

  console.log("Seeding warehouses...");

  const warehouseSeeds = [
    {
      code: "WH-MAIN",
      name: "Main Warehouse",
      type: "GENERAL" as const,
    },
    {
      code: "WH-RM",
      name: "Raw Material Warehouse",
      type: "RAW_MATERIAL" as const,
    },
    {
      code: "WH-FG",
      name: "Finished Goods Warehouse",
      type: "FINISHED_GOODS" as const,
    },
  ];

  const warehouseMap = new Map<string, string>();

  for (const item of warehouseSeeds) {
    const warehouse = await p.Warehouse.upsert({
      create: {
        branchId,
        warehouseCode: item.code,
        warehouseName: item.name,
        warehouseType: item.type,
      },
      update: {
        warehouseName: item.name,
        warehouseType: item.type,
        isActive: true,
      },
      conflictOn: {
        branchId,
        warehouseCode: item.code,
      },
    });

    warehouseMap.set(item.code, warehouse.id);

    const locations = [
      { code: "MAIN", name: "Main Storage", type: "STORAGE" as const, isDefault: true },
      { code: "RECEIVING", name: "Receiving Area", type: "RECEIVING" as const, isDefault: false },
      { code: "SHIPPING", name: "Shipping Area", type: "SHIPPING" as const, isDefault: false },
      { code: "QC", name: "Quality Control", type: "QC" as const, isDefault: false },
      { code: "DAMAGED", name: "Damaged Goods", type: "DAMAGED" as const, isDefault: false },
    ];

    for (const location of locations) {
      await p.WarehouseLocation.upsert({
        create: {
          warehouseId: warehouse.id,
          locationCode: location.code,
          locationName: location.name,
          locationType: location.type,
          isDefault: location.isDefault,
        },
        update: {
          locationName: location.name,
          locationType: location.type,
          isDefault: location.isDefault,
          isActive: true,
        },
        conflictOn: {
          warehouseId: warehouse.id,
          locationCode: location.code,
        },
      });
    }
  }

  // ==========================================================
  // 9. UNIT OF MEASURE
  // ==========================================================

  console.log("Seeding units of measure...");

  const uoms = [
    ["PCS", "Pieces", 0],
    ["SET", "Set", 0],
    ["BOX", "Box", 0],
    ["PACK", "Pack", 0],
    ["KG", "Kilogram", 3],
    ["G", "Gram", 2],
    ["TON", "Metric Ton", 3],
    ["L", "Liter", 3],
    ["ML", "Milliliter", 2],
    ["M", "Meter", 3],
    ["CM", "Centimeter", 2],
    ["ROLL", "Roll", 0],
  ] as const;

  const uomMap = new Map<string, string>();

  for (const [uomCode, uomName, decimalPlaces] of uoms) {
    const result = await p.UnitOfMeasure.upsert({
      create: { uomCode, uomName, decimalPlaces },
      update: { uomName, decimalPlaces, isActive: true },
      conflictOn: { uomCode },
    });

    uomMap.set(uomCode, result.id);
  }

  // ==========================================================
  // 10. ITEM CATEGORY
  // ==========================================================

  console.log("Seeding item categories...");

  const categorySeeds = [
    ["RAW", "Raw Materials"],
    ["WIP", "Work In Process"],
    ["FG", "Finished Goods"],
    ["SPARE", "Spare Parts"],
    ["CONSUMABLE", "Consumables"],
    ["SERVICE", "Services"],
  ];

  const categoryMap = new Map<string, string>();

  for (const [categoryCode, categoryName] of categorySeeds) {
    const result = await p.ItemCategory.upsert({
      create: { categoryCode, categoryName },
      update: { categoryName, isActive: true },
      conflictOn: { categoryCode },
    });

    categoryMap.set(categoryCode, result.id);
  }

  // ==========================================================
  // 11. ITEM CLASS
  // ==========================================================

  console.log("Seeding item classes...");

  const itemClassSeeds = [
    {
      code: "STOCK-RM",
      name: "Stock - Raw Material",
      itemType: "STOCK" as const,
      valuationMethod: "AVERAGE" as const,
      trackingMethod: "NONE" as const,
      isPurchasable: true,
      isSellable: false,
    },
    {
      code: "STOCK-FG",
      name: "Stock - Finished Goods",
      itemType: "STOCK" as const,
      valuationMethod: "AVERAGE" as const,
      trackingMethod: "NONE" as const,
      isPurchasable: false,
      isSellable: true,
    },
    {
      code: "STOCK-SPARE",
      name: "Stock - Spare Parts",
      itemType: "STOCK" as const,
      valuationMethod: "AVERAGE" as const,
      trackingMethod: "NONE" as const,
      isPurchasable: true,
      isSellable: true,
    },
    {
      code: "NON-STOCK",
      name: "Non Stock Item",
      itemType: "NON_STOCK" as const,
      valuationMethod: "AVERAGE" as const,
      trackingMethod: "NONE" as const,
      isPurchasable: true,
      isSellable: false,
    },
    {
      code: "SERVICE",
      name: "Service",
      itemType: "SERVICE" as const,
      valuationMethod: "STANDARD" as const,
      trackingMethod: "NONE" as const,
      isPurchasable: true,
      isSellable: true,
    },
  ];

  const itemClassMap = new Map<string, string>();

  for (const item of itemClassSeeds) {
    const result = await p.ItemClass.upsert({
      create: {
        classCode: item.code,
        className: item.name,
        itemType: item.itemType,
        valuationMethod: item.valuationMethod,
        trackingMethod: item.trackingMethod,
        isPurchasable: item.isPurchasable,
        isSellable: item.isSellable,
      },
      update: {
        className: item.name,
        itemType: item.itemType,
        valuationMethod: item.valuationMethod,
        trackingMethod: item.trackingMethod,
        isPurchasable: item.isPurchasable,
        isSellable: item.isSellable,
        isActive: true,
      },
      conflictOn: { classCode: item.code },
    });

    itemClassMap.set(item.code, result.id);
  }

  // ==========================================================
// 12. ITEM CLASS ACCOUNT MAPPING
// ==========================================================

console.log("Seeding item class account mappings...");

const accountRoles = [
  ["INVENTORY_ASSET", "1300"],
  ["PURCHASE_EXPENSE", "5100"],
  ["COGS", "5200"],
  ["INVENTORY_ADJUSTMENT", "5300"],
  ["PURCHASE_PRICE_VARIANCE", "5400"],
  ["ACCRUED_RECEIPT", "2102"],
  ["SALES_REVENUE", "4100"],
  ["FREIGHT_EXPENSE", "5500"],
] as const;

for (const [, classId] of itemClassMap) {
  for (const [accountRole, accountCode] of accountRoles) {
    const accountId = accountMap.get(accountCode);

    if (!accountId) {
      throw new Error(`Account ${accountCode} not found.`);
    }

    await p.ItemClassAccountMapping.upsert({
      create: {
        companyId,
        itemClassId: classId,
        accountRole,
        accountId,
      },
      update: {
        accountId,
      },
      conflictOn: {
        companyId,
        itemClassId: classId,
        accountRole,
      },
    });
  }
}


  

  // ==========================================================
  // 13. INVENTORY ITEMS
  // ==========================================================

  console.log("Seeding inventory items...");

  const itemSeeds = [
    {
      code: "RM-STEEL-001",
      name: "Steel Plate",
      description: "Raw material steel plate",
      classCode: "STOCK-RM",
      categoryCode: "RAW",
      uomCode: "KG",
      manufacturer: "Generic",
      brand: "Generic",
    },
    {
      code: "RM-ALU-001",
      name: "Aluminium Sheet",
      description: "Raw material aluminium sheet",
      classCode: "STOCK-RM",
      categoryCode: "RAW",
      uomCode: "KG",
      manufacturer: "Generic",
      brand: "Generic",
    },
    {
      code: "FG-PROD-001",
      name: "Finished Product A",
      description: "Manufactured finished product",
      classCode: "STOCK-FG",
      categoryCode: "FG",
      uomCode: "PCS",
      manufacturer: "Internal",
      brand: "Example",
    },
    {
      code: "SP-BEARING-001",
      name: "Ball Bearing",
      description: "Machine spare part",
      classCode: "STOCK-SPARE",
      categoryCode: "SPARE",
      uomCode: "PCS",
      manufacturer: "Generic",
      brand: "Generic",
    },
    {
      code: "NS-OFFICE-001",
      name: "Office Supplies",
      description: "Non stock office supplies",
      classCode: "NON-STOCK",
      categoryCode: "CONSUMABLE",
      uomCode: "BOX",
      manufacturer: null,
      brand: null,
    },
    {
      code: "SRV-MAINT-001",
      name: "Maintenance Service",
      description: "Maintenance service item",
      classCode: "SERVICE",
      categoryCode: "SERVICE",
      uomCode: "SET",
      manufacturer: null,
      brand: null,
    },
  ];

  const itemMap = new Map<string, string>();

  for (const item of itemSeeds) {
    const result = await p.InventoryItem.upsert({
      create: {
        itemCode: item.code,
        itemName: item.name,
        description: item.description,
        itemClassId: itemClassMap.get(item.classCode)!,
        categoryId: categoryMap.get(item.categoryCode)!,
        baseUomId: uomMap.get(item.uomCode)!,
        manufacturer: item.manufacturer,
        brand: item.brand,
      },
      update: {
        itemName: item.name,
        description: item.description,
        itemClassId: itemClassMap.get(item.classCode)!,
        categoryId: categoryMap.get(item.categoryCode)!,
        baseUomId: uomMap.get(item.uomCode)!,
        manufacturer: item.manufacturer,
        brand: item.brand,
        isActive: true,
      },
      conflictOn: { itemCode: item.code },
    });

    itemMap.set(item.code, result.id);
  }

  // ==========================================================
  // 14. ITEM UOM CONVERSION
  // ==========================================================

  console.log("Seeding item UOM conversions...");

  const conversions = [
    { itemCode: "RM-STEEL-001", uomCode: "TON", rate: "1000", purchase: true, sales: false },
    { itemCode: "RM-ALU-001", uomCode: "TON", rate: "1000", purchase: true, sales: false },
    { itemCode: "FG-PROD-001", uomCode: "BOX", rate: "12", purchase: false, sales: true },
    { itemCode: "SP-BEARING-001", uomCode: "BOX", rate: "10", purchase: true, sales: true },
  ];

  for (const item of conversions) {
    const inventoryItemId = itemMap.get(item.itemCode)!;
    const uomId = uomMap.get(item.uomCode)!;

    await p.ItemUomConversion.upsert({
      create: {
        inventoryItemId,
        uomId,
        conversionRate: decimal(item.rate),
        isPurchaseUom: item.purchase,
        isSalesUom: item.sales,
      },
      update: {
        conversionRate: decimal(item.rate),
        isPurchaseUom: item.purchase,
        isSalesUom: item.sales,
        isActive: true,
      },
      conflictOn: {
        inventoryItemId,
        uomId,
      },
    });
  }

  // ==========================================================
  // 15. ITEM WAREHOUSE & COST BALANCE
  // ==========================================================

  console.log("Seeding item warehouses and cost balances...");

  const itemWarehouseSeeds = [
    { itemCode: "RM-STEEL-001", warehouses: ["WH-MAIN", "WH-RM"] },
    { itemCode: "RM-ALU-001", warehouses: ["WH-MAIN", "WH-RM"] },
    { itemCode: "FG-PROD-001", warehouses: ["WH-MAIN", "WH-FG"] },
    { itemCode: "SP-BEARING-001", warehouses: ["WH-MAIN"] },
  ];

  for (const item of itemWarehouseSeeds) {
    const inventoryItemId = itemMap.get(item.itemCode)!;

    for (const warehouseCode of item.warehouses) {
      const warehouseId = warehouseMap.get(warehouseCode)!;

      const defaultLocation = await p.WarehouseLocation.where({
        warehouseId,
        locationCode: "MAIN",
      }).firstOrThrow();

      await p.ItemWarehouse.upsert({
        create: {
          inventoryItemId,
          warehouseId,
          defaultLocationId: defaultLocation.id,
          safetyStock: decimal(0),
          reorderPoint: decimal(0),
        },
        update: {
          defaultLocationId: defaultLocation.id,
          isActive: true,
        },
        conflictOn: {
          inventoryItemId,
          warehouseId,
        },
      });

      await p.InventoryCostBalance.upsert({
        create: {
          inventoryItemId,
          warehouseId,
          quantityOnHand: decimal(0),
          inventoryValue: decimal(0),
          averageCost: decimal(0),
        },
        update: {
          // Jangan reset saldo persediaan ketika seeder dijalankan ulang.
        },
        conflictOn: {
          inventoryItemId,
          warehouseId,
        },
      });
    }
  }

  // ==========================================================
  // 16. ITEM ACCOUNT OVERRIDE
  // ==========================================================

  console.log("Seeding item account overrides...");

  // Tidak ada override contoh.
  // Item menggunakan default account mapping dari Item Class.
  // Override dapat ditambahkan per item bila diperlukan.

  // ==========================================================
  // 17. PAYMENT TERMS
  // ==========================================================

  console.log("Seeding payment terms...");

  const paymentTerms = [
    { code: "COD", name: "Cash on Delivery", dueDays: 0 },
    { code: "NET15", name: "Net 15 Days", dueDays: 15 },
    { code: "NET30", name: "Net 30 Days", dueDays: 30 },
    { code: "NET45", name: "Net 45 Days", dueDays: 45 },
    { code: "NET60", name: "Net 60 Days", dueDays: 60 },
  ];

  const paymentTermMap = new Map<string, string>();

  for (const item of paymentTerms) {
    const result = await p.PaymentTerm.upsert({
      create: {
        companyId,
        termCode: item.code,
        termName: item.name,
        dueDays: item.dueDays,
      },
      update: {
        termName: item.name,
        dueDays: item.dueDays,
        isActive: true,
      },
      conflictOn: {
        companyId,
        termCode: item.code,
      },
    });

    paymentTermMap.set(item.code, result.id);
  }

  // ==========================================================
  // 18. TAX CATEGORY & TAX CODE
  // ==========================================================

  console.log("Seeding tax configuration...");

  const taxCategory = await p.TaxCategory.upsert({
    create: {
      companyId,
      categoryCode: "VAT",
      categoryName: "Value Added Tax",
      description: "VAT / PPN",
    },
    update: {
      categoryName: "Value Added Tax",
      isActive: true,
    },
    conflictOn: {
      companyId,
      categoryCode: "VAT",
    },
  });

  await p.TaxCode.upsert({
    create: {
      taxCategoryId: taxCategory.id,
      taxCode: "PPN-11",
      taxName: "PPN 11% - Demo",
      taxType: "BOTH",
      taxRate: decimal(11),
      effectiveFrom: "2022-04-01T00:00:00.000Z",
    },
    update: {
      taxName: "PPN 11% - Demo",
      taxRate: decimal(11),
      isActive: true,
    },
    conflictOn: {
      taxCategoryId: taxCategory.id,
      taxCode: "PPN-11",
      effectiveFrom: "2022-04-01T00:00:00.000Z",
    },
  });

  // ==========================================================
  // 19. PAYMENT METHODS
  // ==========================================================

  console.log("Seeding payment methods...");

  const paymentMethods = [
    ["CASH", "Cash"],
    ["BANK", "Bank Transfer"],
    ["GIRO", "Cheque / Giro"],
    ["CARD", "Credit / Debit Card"],
  ];

  for (const [methodCode, methodName] of paymentMethods) {
    await p.PaymentMethod.upsert({
      create: {
        companyId,
        methodCode,
        methodName,
      },
      update: {
        methodName,
        isActive: true,
      },
      conflictOn: {
        companyId,
        methodCode,
      },
    });
  }

  // ==========================================================
  // 20. SHIPPING METHODS
  // ==========================================================

  console.log("Seeding shipping methods...");

  const shippingMethods = [
    ["PICKUP", "Customer Pickup"],
    ["DELIVERY", "Company Delivery"],
    ["COURIER", "Third Party Courier"],
    ["FREIGHT", "Freight Forwarder"],
  ];

  for (const [methodCode, methodName] of shippingMethods) {
    await p.ShippingMethod.upsert({
      create: {
        companyId,
        methodCode,
        methodName,
      },
      update: {
        methodName,
        isActive: true,
      },
      conflictOn: {
        companyId,
        methodCode,
      },
    });
  }

  // ==========================================================
  // 21. VENDOR
  // ==========================================================

  console.log("Seeding vendors...");

  const vendorSeeds = [
    {
      code: "V001",
      name: "PT Supplier Baja Indonesia",
      email: "sales@supplier-baja.example",
      phone: "0210000001",
      paymentTerm: "NET30",
    },
    {
      code: "V002",
      name: "PT Aluminium Nusantara",
      email: "sales@aluminium.example",
      phone: "0210000002",
      paymentTerm: "NET30",
    },
    {
      code: "V003",
      name: "PT Industrial Spareparts",
      email: "sales@spareparts.example",
      phone: "0210000003",
      paymentTerm: "NET15",
    },
  ];

  for (const item of vendorSeeds) {
    const vendor = await p.Vendor.upsert({
      create: {
        companyId,
        vendorCode: item.code,
        vendorName: item.name,
        email: item.email,
        phone: item.phone,
        paymentTermId: paymentTermMap.get(item.paymentTerm)!,
        currencyId: idrId,
        defaultApAccountId: accountMap.get("2101")!,
        isTaxable: true,
      },
      update: {
        vendorName: item.name,
        email: item.email,
        phone: item.phone,
        paymentTermId: paymentTermMap.get(item.paymentTerm)!,
        currencyId: idrId,
        defaultApAccountId: accountMap.get("2101")!,
        isActive: true,
      },
      conflictOn: {
        companyId,
        vendorCode: item.code,
      },
    });

    await p.VendorLocation.upsert({
      create: {
        vendorId: vendor.id,
        locationCode: "MAIN",
        locationName: "Main Office",
        address: "Jakarta, Indonesia",
        city: "Jakarta",
        province: "DKI Jakarta",
        countryCode: "ID",
        isDefault: true,
      },
      update: {
        locationName: "Main Office",
        isDefault: true,
        isActive: true,
      },
      conflictOn: {
        vendorId: vendor.id,
        locationCode: "MAIN",
      },
    });

    const existingContact = await p.VendorContact.where({
      vendorId: vendor.id,
      contactName: "Sales Department",
    }).first();

    if (!existingContact) {
      await p.VendorContact.create({
        vendorId: vendor.id,
        contactName: "Sales Department",
        email: item.email,
        phone: item.phone,
        position: "Sales",
        isPrimary: true,
      });
    }
  }

  // ==========================================================
  // 22. CUSTOMER
  // ==========================================================

  console.log("Seeding customers...");

  const customerSeeds = [
    {
      code: "C001",
      name: "PT Customer Manufaktur",
      email: "purchasing@customer.example",
      phone: "0211000001",
      paymentTerm: "NET30",
    },
    {
      code: "C002",
      name: "PT Distributor Indonesia",
      email: "purchasing@distributor.example",
      phone: "0211000002",
      paymentTerm: "NET15",
    },
  ];

  for (const item of customerSeeds) {
    const customer = await p.Customer.upsert({
      create: {
        companyId,
        customerCode: item.code,
        customerName: item.name,
        email: item.email,
        phone: item.phone,
        paymentTermId: paymentTermMap.get(item.paymentTerm)!,
        currencyId: idrId,
        defaultArAccountId: accountMap.get("1200")!,
        isTaxable: true,
      },
      update: {
        customerName: item.name,
        email: item.email,
        phone: item.phone,
        paymentTermId: paymentTermMap.get(item.paymentTerm)!,
        currencyId: idrId,
        defaultArAccountId: accountMap.get("1200")!,
        isActive: true,
      },
      conflictOn: {
        companyId,
        customerCode: item.code,
      },
    });

    await p.CustomerLocation.upsert({
      create: {
        customerId: customer.id,
        locationCode: "MAIN",
        locationName: "Main Office",
        address: "Jakarta, Indonesia",
        city: "Jakarta",
        province: "DKI Jakarta",
        countryCode: "ID",
        isDefault: true,
      },
      update: {
        locationName: "Main Office",
        isDefault: true,
        isActive: true,
      },
      conflictOn: {
        customerId: customer.id,
        locationCode: "MAIN",
      },
    });

    const existingContact = await p.CustomerContact.where({
      customerId: customer.id,
      contactName: "Purchasing Department",
    }).first();

    if (!existingContact) {
      await p.CustomerContact.create({
        customerId: customer.id,
        contactName: "Purchasing Department",
        email: item.email,
        phone: item.phone,
        position: "Purchasing",
        isPrimary: true,
      });
    }
  }

  // ==========================================================
  // 23. BANK ACCOUNT
  // ==========================================================

  console.log("Seeding bank accounts...");

  await p.BankAccount.upsert({
    create: {
      companyId,
      accountId: accountMap.get("1112")!,
      currencyId: idrId,
      bankName: "Example Bank",
      accountName: CONFIG.company.companyName,
      accountNumber: "0000000000",
      branchName: "Jakarta",
    },
    update: {
      bankName: "Example Bank",
      accountName: CONFIG.company.companyName,
      branchName: "Jakarta",
      isActive: true,
    },
    conflictOn: {
      companyId,
      accountNumber: "0000000000",
    },
  });

  // ==========================================================
  // 24. NUMBERING SEQUENCES
  // ==========================================================

  console.log("Seeding numbering sequences...");

  const numberingSeeds = [
    ["PR", "Purchase Request", "PR-"],
    ["PO", "Purchase Order", "PO-"],
    ["RC", "Purchase Receipt", "RC-"],
    ["AP", "AP Bill", "AP-"],
    ["PAY", "AP Payment", "PAY-"],
    ["SO", "Sales Order", "SO-"],
    ["SI", "Sales Invoice", "SI-"],
    ["AR", "AR Receipt", "AR-"],
    ["TR", "Inventory Transfer", "TR-"],
    ["ADJ", "Inventory Adjustment", "ADJ-"],
    ["MO", "Manufacturing Order", "MO-"],
    ["GL", "General Ledger Journal", "GL-"],
  ];

  for (const [sequenceCode, sequenceName, prefix] of numberingSeeds) {
    await p.NumberingSequence.upsert({
      create: {
        companyId,
        sequenceCode,
        sequenceName,
        prefix,
        nextNumber: 1n,
        paddingLength: 5,
        resetYearly: true,
      },
      update: {
        sequenceName,
        prefix,
        paddingLength: 5,
        resetYearly: true,
        isActive: true,
      },
      conflictOn: {
        companyId,
        sequenceCode,
      },
    });
  }

  console.log("======================================");
  console.log("ERP MASTER DATA SEED COMPLETED");
  console.log("Company:", company.companyName);
  console.log("Company ID:", companyId);
  console.log("Branch:", branch.branchName);
  console.log("======================================");
}

seed()
  .catch((error) => {
    console.error("ERP seeder failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });
