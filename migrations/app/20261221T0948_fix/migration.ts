#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0c483e3d6f1381f1acd6fa2f6266f88f7048142790a65d8d620baa3d535df6f7/contract';
import endContract from '../../snapshots/0c483e3d6f1381f1acd6fa2f6266f88f7048142790a65d8d620baa3d535df6f7/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/69f947be3e28b74b55037fe549b0255338f727bfe0c7bb743818ef6289e290c2/contract';
import startContract from '../../snapshots/69f947be3e28b74b55037fe549b0255338f727bfe0c7bb743818ef6289e290c2/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      ...this.renameTable({
        schema: 'public',
        table: 'quotation_comparison_lines',
        to: 'QuotationComparisonLine',
      }),
      ...this.renameColumn({
        schema: 'public',
        table: 'QuotationComparisonLine',
        column: 'evaluationRemarks',
        to: 'remarks',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'BankReconciliationMatch',
        constraint: 'BankReconciliationMatch_reconciliationId_statementLineId_cashTr',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'JournalEntry',
        constraint: 'JournalEntry_sourceModule_sourceType_sourceId_key',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'BankReconciliationMatch',
        index: 'BankReconciliationMatch_cashTransactionId_idx_5fa0efe1',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'BankReconciliationMatch',
        index: 'BankReconciliationMatch_statementLineId_idx_750342a1',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'QuotationComparisonLine',
        index: 'quotation_comparison_lines_requisitionLineId_idx_94fa5fd3',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'QuotationComparisonLine',
        index: 'quotation_comparison_lines_vendorQuotationLineId_idx_9028d8c6',
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBillLine',
        column: col('taxCodeId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBillLine',
        column: col('taxRate', 'numeric(8,4)', {
          notNull: true,
          default: lit('0.0000'),
          codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 8, scale: 4 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ArInvoiceLine',
        column: col('taxCodeId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ArInvoiceLine',
        column: col('taxRate', 'numeric(8,4)', {
          notNull: true,
          default: lit('0.0000'),
          codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 8, scale: 4 } },
        }),
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'JournalEntry',
        column: 'createdById',
        type: 'uuid',
      }),
      this.addUnique({
        schema: 'public',
        table: 'BankReconciliationMatch',
        constraint: 'BankReconciliationMatch_cashTransactionId_key',
        columns: ['cashTransactionId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'BankReconciliationMatch',
        constraint: 'BankReconciliationMatch_statementLineId_key',
        columns: ['statementLineId'],
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'InventoryCostTransaction',
        constraint: 'InventoryCostTransaction_sourceType_check_4ea2db1f',
        expression: sql`"sourceType" IN ('PURCHASE_RECEIPT', 'PURCHASE_RETURN', 'INVENTORY_ISSUE', 'INVENTORY_RECEIPT', 'INVENTORY_ADJUSTMENT', 'INVENTORY_TRANSFER', 'STOCK_OPNAME', 'PRODUCTION_ORDER')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'InventoryCostTransaction',
        constraint: 'InventoryCostTransaction_transactionType_check_3e21c6ad',
        expression: sql`"transactionType" IN ('RECEIPT', 'ISSUE', 'ADJUSTMENT', 'TRANSFER_IN', 'TRANSFER_OUT', 'PRODUCTION_ISSUE', 'PRODUCTION_COMPLETION', 'PURCHASE_RETURN')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'JournalEntry',
        constraint: 'JournalEntry_companyId_sourceModule_sourceType_sourceId_key',
        columns: ['companyId', 'sourceModule', 'sourceType', 'sourceId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'QuotationComparisonLine',
        constraint: 'qcl_comparison_line_uq',
        columns: ['comparisonId', 'lineNumber'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBillLine',
        index: 'ApBillLine_taxAccountId_idx_9ce45d95',
        columns: ['taxAccountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBillLine',
        index: 'ApBillLine_taxCodeId_idx_5c262fd4',
        columns: ['taxCodeId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ArInvoiceLine',
        index: 'ArInvoiceLine_taxAccountId_idx_9ce45d95',
        columns: ['taxAccountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ArInvoiceLine',
        index: 'ArInvoiceLine_taxCodeId_idx_5c262fd4',
        columns: ['taxCodeId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryCostTransaction',
        index: 'ict_source_idx',
        columns: ['companyId', 'sourceType', 'sourceId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntry',
        index: 'JournalEntry_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntry',
        index: 'JournalEntry_postedById_idx_fa804b55',
        columns: ['postedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'QuotationComparisonLine',
        index: 'qcl_comparison_req_idx',
        columns: ['comparisonId', 'requisitionLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'QuotationComparisonLine',
        index: 'qcl_req_line_idx',
        columns: ['requisitionLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'QuotationComparisonLine',
        index: 'qcl_vendor_quote_idx',
        columns: ['vendorQuotationLineId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBillLine',
        foreignKey: {
          name: 'ApBillLine_taxAccountId_fkey',
          columns: ['taxAccountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBillLine',
        foreignKey: {
          name: 'ApBillLine_taxCodeId_fkey',
          columns: ['taxCodeId'],
          references: { schema: 'public', table: 'tax_codes', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ArInvoiceLine',
        foreignKey: {
          name: 'ArInvoiceLine_taxAccountId_fkey',
          columns: ['taxAccountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ArInvoiceLine',
        foreignKey: {
          name: 'ArInvoiceLine_taxCodeId_fkey',
          columns: ['taxCodeId'],
          references: { schema: 'public', table: 'tax_codes', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'JournalEntry',
        foreignKey: {
          name: 'JournalEntry_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'JournalEntry',
        foreignKey: {
          name: 'JournalEntry_postedById_fkey',
          columns: ['postedById'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
