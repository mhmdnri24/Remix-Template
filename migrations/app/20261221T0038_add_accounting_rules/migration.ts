#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0e2f412fd6c9f72751aaa53f0d1550abed378bd2a3fd862441322e08e024c5ed/contract';
import startContract from '../../snapshots/0e2f412fd6c9f72751aaa53f0d1550abed378bd2a3fd862441322e08e024c5ed/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/cf3c44601d4df4ea661fa097bcd9d7260784244f498eb6a6454f6b1baacb7377/contract';
import endContract from '../../snapshots/cf3c44601d4df4ea661fa097bcd9d7260784244f498eb6a6454f6b1baacb7377/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  placeholder,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';

const typedEndContract = contractFromJson<End>(endContract);

const { sql: db } = postgres({
  contract: typedEndContract,
});

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'item_class_account_mappings',
        constraint: 'item_class_account_mappings_itemClassId_accountRole_key',
      }),
      this.dropCheckConstraint({
        schema: 'public',
        table: 'item_account_overrides',
        constraint: 'item_account_overrides_accountRole_check_a52ab9d7',
      }),
      this.dropCheckConstraint({
        schema: 'public',
        table: 'item_class_account_mappings',
        constraint: 'item_class_account_mappings_accountRole_check_a52ab9d7',
      }),
      this.createTable({
        schema: 'public',
        table: 'AccountDeterminationLine',
        columns: [
          col('accountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('accountRole', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('ruleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'AccountDeterminationLine_accountRole_check_a720dad9',
            sql`"accountRole" IN ('INVENTORY_ASSET', 'PURCHASE_EXPENSE', 'COGS', 'INVENTORY_ADJUSTMENT', 'PURCHASE_PRICE_VARIANCE', 'ACCRUED_RECEIPT', 'SALES_REVENUE', 'FREIGHT_EXPENSE', 'WIP', 'FINISHED_GOODS', 'AP_CONTROL', 'AR_CONTROL', 'CASH', 'BANK', 'INPUT_TAX', 'OUTPUT_TAX', 'INVENTORY_CLEARING', 'RETAINED_EARNINGS', 'EXCHANGE_GAIN_LOSS')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'AccountDeterminationRule',
        columns: [
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('event', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('itemClassId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('priority', 'int4', {
            notNull: true,
            default: lit(100),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('warehouseId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'AccountDeterminationRule_event_check_1f7b14ae',
            sql`"event" IN ('GOODS_RECEIPT', 'AP_INVOICE', 'INVENTORY_ISSUE', 'INVENTORY_RECEIPT', 'INVENTORY_ADJUSTMENT', 'INVENTORY_TRANSFER', 'PRODUCTION_ISSUE', 'PRODUCTION_COMPLETION', 'SALES_INVOICE', 'SALES_SHIPMENT', 'VENDOR_PAYMENT', 'CUSTOMER_RECEIPT', 'BANK_CHARGE', 'BANK_INTEREST', 'EXCHANGE_DIFFERENCE')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'AccountingPeriod',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('endDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('fiscalYearId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('periodCode', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('periodName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('periodNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('startDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('FUTURE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'AccountingPeriod_status_check_a09ea2a3',
            sql`"status" IN ('FUTURE', 'OPEN', 'CLOSED', 'LOCKED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ApBill',
        columns: [
          col('billDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('billNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currencyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('discountTotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('dueDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('exchangeRate', 'numeric', {
            notNull: true,
            default: lit('1'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('grandTotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('journalEntryId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('outstandingAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('paidAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('postedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('postedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('subtotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('taxTotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('vendorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('vendorInvoiceNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ApBill_status_check_fc14dd42',
            sql`"status" IN ('DRAFT', 'POSTED', 'PARTIALLY_PAID', 'PAID', 'VOIDED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ApBillLine',
        columns: [
          col('accountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('apBillId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('lineTotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('quantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('sourceId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('sourceType', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('subtotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('taxAccountId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('taxAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('unitCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ArInvoice',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currencyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('customerId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('customerInvoiceReference', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('discountTotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('dueDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('exchangeRate', 'numeric', {
            notNull: true,
            default: lit('1'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('grandTotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('invoiceDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('invoiceNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('journalEntryId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('outstandingAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('postedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('postedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('receivedAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('subtotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('taxTotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ArInvoice_status_check_fc14dd42',
            sql`"status" IN ('DRAFT', 'POSTED', 'PARTIALLY_PAID', 'PAID', 'VOIDED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ArInvoiceLine',
        columns: [
          col('arInvoiceId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('lineTotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('quantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('revenueAccountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('subtotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('taxAccountId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('taxAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('unitPrice', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'BankReconciliation',
        columns: [
          col('bankStatementId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('bookBalance', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('differenceAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('reconciliationDate', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('reconciliationNumber', 'text', {
            notNull: true,
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('statementBalance', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'BankReconciliation_status_check_3f6be8bc',
            sql`"status" IN ('DRAFT', 'RECONCILED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'BankReconciliationMatch',
        columns: [
          col('cashTransactionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('matchedAmount', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('reconciliationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('statementLineId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'BankStatement',
        columns: [
          col('bankAccountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('closingBalance', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('endDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('openingBalance', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('startDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('statementDate', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('statementNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'BankStatementLine',
        columns: [
          col('bankStatementId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('creditAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('debitAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isReconciled', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('referenceNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('runningBalance', 'numeric', { codecRef: { codecId: 'pg/numeric-bignumber@1' } }),
          col('transactionDate', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'CashTransaction',
        columns: [
          col('accountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('bankAccountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('creditAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('currencyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('debitAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('exchangeRate', 'numeric', {
            notNull: true,
            default: lit('1'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('journalEntryId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('referenceNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('transactionDate', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('transactionNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('transactionType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'CashTransaction_transactionType_check_ca761378',
            sql`"transactionType" IN ('BANK_DEPOSIT', 'BANK_WITHDRAWAL', 'BANK_TRANSFER', 'BANK_CHARGE', 'BANK_INTEREST', 'OTHER_RECEIPT', 'OTHER_PAYMENT')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'CustomerReceipt',
        columns: [
          col('appliedAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('bankAccountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currencyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('customerId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('exchangeRate', 'numeric', {
            notNull: true,
            default: lit('1'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('journalEntryId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('postedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('postedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('receiptAmount', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('receiptDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('receiptNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('referenceNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('unappliedAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'CustomerReceipt_status_check_643e33ba',
            sql`"status" IN ('DRAFT', 'POSTED', 'VOIDED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'CustomerReceiptApplication',
        columns: [
          col('appliedAmount', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('arInvoiceId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('customerReceiptId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'FiscalYear',
        columns: [
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('endDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('startDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('OPEN'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('yearCode', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('yearName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('FiscalYear_status_check_32214e16', sql`"status" IN ('OPEN', 'CLOSED')`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'GlAccountPeriodBalance',
        columns: [
          col('accountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('accountingPeriodId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('endingCredit', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('endingDebit', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('openingCredit', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('openingDebit', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('periodCredit', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('periodDebit', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'InventoryCostTransaction',
        columns: [
          col('averageCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('balanceQuantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('balanceValue', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantityIn', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('quantityOut', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('sourceId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('sourceLineId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('sourceType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('totalCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('transactionDate', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('transactionType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('unitCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('warehouseId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'JournalEntry',
        columns: [
          col('accountingPeriodId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('fiscalYearId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('journalDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('journalNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('postedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('postedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('postingDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('reversalOfId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('reversalReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('sourceId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('sourceModule', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('sourceType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('totalCredit', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('totalDebit', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'JournalEntry_sourceModule_check_e2913174',
            sql`"sourceModule" IN ('GENERAL_LEDGER', 'PURCHASING', 'INVENTORY', 'PRODUCTION', 'SALES', 'ACCOUNTS_PAYABLE', 'ACCOUNTS_RECEIVABLE', 'CASH_MANAGEMENT')`,
          ),
          checkExpression(
            'JournalEntry_status_check_1dc17cb2',
            sql`"status" IN ('DRAFT', 'POSTED', 'REVERSED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'JournalEntryLine',
        columns: [
          col('accountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('baseCreditAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('baseDebitAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('costCenterId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('creditAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('currencyId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('debitAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('exchangeRate', 'numeric', {
            notNull: true,
            default: lit('1'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('journalEntryId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'VendorPayment',
        columns: [
          col('appliedAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('bankAccountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currencyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('exchangeRate', 'numeric', {
            notNull: true,
            default: lit('1'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('journalEntryId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('paymentAmount', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('paymentDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('paymentNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('postedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('postedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('referenceNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('unappliedAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('vendorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'VendorPayment_status_check_643e33ba',
            sql`"status" IN ('DRAFT', 'POSTED', 'VOIDED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'VendorPaymentApplication',
        columns: [
          col('apBillId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('appliedAmount', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('vendorPaymentId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'item_class_account_mappings',
        column: col('companyId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.dataTransform(typedEndContract, 'backfill-item_class_account_mappings-companyId', {
        backfillsColumn: {
          schema: 'public',
          table: 'item_class_account_mappings',
          column: 'companyId',
        },
        check: () =>
  db.public.item_class_account_mappings
    .select('id')
    .where((f, fns) => fns.eq(f.companyId, null))
    .limit(1),

run: () =>
  db.public.item_class_account_mappings
    .update({
      companyId: 'c9c3884f-d7ff-412b-a23f-3020972260cd',
    })
    .where((f, fns) => fns.eq(f.companyId, null)),
      }),
      this.setNotNull({
        schema: 'public',
        table: 'item_class_account_mappings',
        column: 'companyId',
      }),
      this.addUnique({
        schema: 'public',
        table: 'AccountDeterminationLine',
        constraint: 'AccountDeterminationLine_ruleId_accountRole_key',
        columns: ['ruleId', 'accountRole'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'AccountingPeriod',
        constraint: 'AccountingPeriod_fiscalYearId_periodCode_key',
        columns: ['fiscalYearId', 'periodCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'AccountingPeriod',
        constraint: 'AccountingPeriod_fiscalYearId_periodNumber_key',
        columns: ['fiscalYearId', 'periodNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ApBill',
        constraint: 'ApBill_companyId_billNumber_key',
        columns: ['companyId', 'billNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ApBill',
        constraint: 'ApBill_companyId_vendorId_vendorInvoiceNumber_key',
        columns: ['companyId', 'vendorId', 'vendorInvoiceNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ApBillLine',
        constraint: 'ApBillLine_apBillId_lineNumber_key',
        columns: ['apBillId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ArInvoice',
        constraint: 'ArInvoice_companyId_invoiceNumber_key',
        columns: ['companyId', 'invoiceNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ArInvoiceLine',
        constraint: 'ArInvoiceLine_arInvoiceId_lineNumber_key',
        columns: ['arInvoiceId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'BankReconciliation',
        constraint: 'BankReconciliation_companyId_reconciliationNumber_key',
        columns: ['companyId', 'reconciliationNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'BankReconciliationMatch',
        constraint: 'BankReconciliationMatch_reconciliationId_statementLineId_cashTr',
        columns: ['reconciliationId', 'statementLineId', 'cashTransactionId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'BankStatement',
        constraint: 'BankStatement_companyId_bankAccountId_statementNumber_key',
        columns: ['companyId', 'bankAccountId', 'statementNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'BankStatementLine',
        constraint: 'BankStatementLine_bankStatementId_lineNumber_key',
        columns: ['bankStatementId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CashTransaction',
        constraint: 'CashTransaction_companyId_transactionNumber_key',
        columns: ['companyId', 'transactionNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CustomerReceipt',
        constraint: 'CustomerReceipt_companyId_receiptNumber_key',
        columns: ['companyId', 'receiptNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'CustomerReceiptApplication',
        constraint: 'CustomerReceiptApplication_customerReceiptId_arInvoiceId_key',
        columns: ['customerReceiptId', 'arInvoiceId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'FiscalYear',
        constraint: 'FiscalYear_companyId_yearCode_key',
        columns: ['companyId', 'yearCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'GlAccountPeriodBalance',
        constraint: 'GlAccountPeriodBalance_companyId_accountingPeriodId_accountId_k',
        columns: ['companyId', 'accountingPeriodId', 'accountId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'InventoryCostTransaction',
        constraint: 'InventoryCostTransaction_companyId_sourceType_sourceId_sourceLi',
        columns: ['companyId', 'sourceType', 'sourceId', 'sourceLineId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'JournalEntry',
        constraint: 'JournalEntry_companyId_journalNumber_key',
        columns: ['companyId', 'journalNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'JournalEntry',
        constraint: 'JournalEntry_sourceModule_sourceType_sourceId_key',
        columns: ['sourceModule', 'sourceType', 'sourceId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'JournalEntryLine',
        constraint: 'JournalEntryLine_journalEntryId_lineNumber_key',
        columns: ['journalEntryId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'VendorPayment',
        constraint: 'VendorPayment_companyId_paymentNumber_key',
        columns: ['companyId', 'paymentNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'VendorPaymentApplication',
        constraint: 'VendorPaymentApplication_vendorPaymentId_apBillId_key',
        columns: ['vendorPaymentId', 'apBillId'],
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'item_account_overrides',
        constraint: 'item_account_overrides_accountRole_check_a720dad9',
        expression: sql`"accountRole" IN ('INVENTORY_ASSET', 'PURCHASE_EXPENSE', 'COGS', 'INVENTORY_ADJUSTMENT', 'PURCHASE_PRICE_VARIANCE', 'ACCRUED_RECEIPT', 'SALES_REVENUE', 'FREIGHT_EXPENSE', 'WIP', 'FINISHED_GOODS', 'AP_CONTROL', 'AR_CONTROL', 'CASH', 'BANK', 'INPUT_TAX', 'OUTPUT_TAX', 'INVENTORY_CLEARING', 'RETAINED_EARNINGS', 'EXCHANGE_GAIN_LOSS')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'item_class_account_mappings',
        constraint: 'item_class_account_mappings_accountRole_check_a720dad9',
        expression: sql`"accountRole" IN ('INVENTORY_ASSET', 'PURCHASE_EXPENSE', 'COGS', 'INVENTORY_ADJUSTMENT', 'PURCHASE_PRICE_VARIANCE', 'ACCRUED_RECEIPT', 'SALES_REVENUE', 'FREIGHT_EXPENSE', 'WIP', 'FINISHED_GOODS', 'AP_CONTROL', 'AR_CONTROL', 'CASH', 'BANK', 'INPUT_TAX', 'OUTPUT_TAX', 'INVENTORY_CLEARING', 'RETAINED_EARNINGS', 'EXCHANGE_GAIN_LOSS')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'item_class_account_mappings',
        constraint: 'item_class_account_mappings_companyId_itemClassId_accountRole_k',
        columns: ['companyId', 'itemClassId', 'accountRole'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountDeterminationLine',
        index: 'AccountDeterminationLine_accountId_idx_cbfb3085',
        columns: ['accountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountDeterminationLine',
        index: 'AccountDeterminationLine_ruleId_idx_05e770f7',
        columns: ['ruleId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountDeterminationRule',
        index: 'AccountDeterminationRule_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountDeterminationRule',
        index: 'AccountDeterminationRule_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountDeterminationRule',
        index: 'AccountDeterminationRule_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountDeterminationRule',
        index: 'AccountDeterminationRule_itemClassId_idx_5c8807bc',
        columns: ['itemClassId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountDeterminationRule',
        index: 'AccountDeterminationRule_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountDeterminationRule',
        index: 'adr_event_idx',
        columns: ['companyId', 'event', 'isActive', 'priority'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountDeterminationRule',
        index: 'adr_item_idx',
        columns: ['companyId', 'inventoryItemId', 'itemClassId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountDeterminationRule',
        index: 'adr_location_idx',
        columns: ['companyId', 'branchId', 'warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountingPeriod',
        index: 'AccountingPeriod_fiscalYearId_idx_cce55202',
        columns: ['fiscalYearId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountingPeriod',
        index: 'AccountingPeriod_startDate_endDate_status_idx_8671bf40',
        columns: ['startDate', 'endDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBill',
        index: 'ApBill_companyId_dueDate_status_idx_7bf36a96',
        columns: ['companyId', 'dueDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBill',
        index: 'ApBill_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBill',
        index: 'ApBill_companyId_vendorId_billDate_idx_01b97247',
        columns: ['companyId', 'vendorId', 'billDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBill',
        index: 'ApBill_journalEntryId_idx_9f65b209',
        columns: ['journalEntryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBill',
        index: 'ApBill_vendorId_idx_95bbe6fd',
        columns: ['vendorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBillLine',
        index: 'ApBillLine_accountId_idx_cbfb3085',
        columns: ['accountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBillLine',
        index: 'ApBillLine_apBillId_idx_8647122e',
        columns: ['apBillId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ArInvoice',
        index: 'ArInvoice_companyId_customerId_invoiceDate_idx_a798b9f9',
        columns: ['companyId', 'customerId', 'invoiceDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ArInvoice',
        index: 'ArInvoice_companyId_dueDate_status_idx_7bf36a96',
        columns: ['companyId', 'dueDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ArInvoice',
        index: 'ArInvoice_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ArInvoice',
        index: 'ArInvoice_customerId_idx_b2a8a46c',
        columns: ['customerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ArInvoice',
        index: 'ArInvoice_journalEntryId_idx_9f65b209',
        columns: ['journalEntryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ArInvoiceLine',
        index: 'ArInvoiceLine_arInvoiceId_idx_7801b24e',
        columns: ['arInvoiceId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ArInvoiceLine',
        index: 'ArInvoiceLine_revenueAccountId_idx_c391c524',
        columns: ['revenueAccountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BankReconciliation',
        index: 'BankReconciliation_bankStatementId_idx_b4d529f7',
        columns: ['bankStatementId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BankReconciliation',
        index: 'BankReconciliation_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BankReconciliation',
        index: 'br_date_status_idx',
        columns: ['companyId', 'reconciliationDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BankReconciliationMatch',
        index: 'BankReconciliationMatch_cashTransactionId_idx_5fa0efe1',
        columns: ['cashTransactionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BankReconciliationMatch',
        index: 'BankReconciliationMatch_reconciliationId_idx_6358eb38',
        columns: ['reconciliationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BankReconciliationMatch',
        index: 'BankReconciliationMatch_statementLineId_idx_750342a1',
        columns: ['statementLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BankStatement',
        index: 'BankStatement_bankAccountId_idx_868f7205',
        columns: ['bankAccountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BankStatement',
        index: 'BankStatement_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'BankStatementLine',
        index: 'BankStatementLine_bankStatementId_idx_b4d529f7',
        columns: ['bankStatementId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CashTransaction',
        index: 'CashTransaction_accountId_idx_cbfb3085',
        columns: ['accountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CashTransaction',
        index: 'CashTransaction_bankAccountId_idx_868f7205',
        columns: ['bankAccountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CashTransaction',
        index: 'CashTransaction_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CashTransaction',
        index: 'CashTransaction_journalEntryId_idx_9f65b209',
        columns: ['journalEntryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CashTransaction',
        index: 'ct_bank_date_idx',
        columns: ['companyId', 'bankAccountId', 'transactionDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CustomerReceipt',
        index: 'CustomerReceipt_bankAccountId_idx_868f7205',
        columns: ['bankAccountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CustomerReceipt',
        index: 'CustomerReceipt_companyId_customerId_receiptDate_idx_5806bcc1',
        columns: ['companyId', 'customerId', 'receiptDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CustomerReceipt',
        index: 'CustomerReceipt_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CustomerReceipt',
        index: 'CustomerReceipt_customerId_idx_b2a8a46c',
        columns: ['customerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CustomerReceipt',
        index: 'CustomerReceipt_journalEntryId_idx_9f65b209',
        columns: ['journalEntryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CustomerReceiptApplication',
        index: 'CustomerReceiptApplication_arInvoiceId_idx_7801b24e',
        columns: ['arInvoiceId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'CustomerReceiptApplication',
        index: 'CustomerReceiptApplication_customerReceiptId_idx_ce3821d9',
        columns: ['customerReceiptId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'FiscalYear',
        index: 'FiscalYear_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'FiscalYear',
        index: 'FiscalYear_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'FiscalYear',
        index: 'FiscalYear_companyId_startDate_endDate_idx_914d66c9',
        columns: ['companyId', 'startDate', 'endDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'GlAccountPeriodBalance',
        index: 'GlAccountPeriodBalance_accountId_idx_cbfb3085',
        columns: ['accountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'GlAccountPeriodBalance',
        index: 'GlAccountPeriodBalance_accountingPeriodId_idx_e2ec7086',
        columns: ['accountingPeriodId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'GlAccountPeriodBalance',
        index: 'GlAccountPeriodBalance_companyId_accountId_idx_cb696014',
        columns: ['companyId', 'accountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'GlAccountPeriodBalance',
        index: 'GlAccountPeriodBalance_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryCostTransaction',
        index: 'InventoryCostTransaction_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryCostTransaction',
        index: 'InventoryCostTransaction_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryCostTransaction',
        index: 'ict_item_warehouse_date_idx',
        columns: ['companyId', 'inventoryItemId', 'warehouseId', 'transactionDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntry',
        index: 'JournalEntry_accountingPeriodId_idx_e2ec7086',
        columns: ['accountingPeriodId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntry',
        index: 'JournalEntry_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntry',
        index: 'JournalEntry_companyId_accountingPeriodId_status_idx_087ef9a5',
        columns: ['companyId', 'accountingPeriodId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntry',
        index: 'JournalEntry_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntry',
        index: 'JournalEntry_companyId_journalDate_idx_c53216c1',
        columns: ['companyId', 'journalDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntry',
        index: 'JournalEntry_fiscalYearId_idx_cce55202',
        columns: ['fiscalYearId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntry',
        index: 'JournalEntry_reversalOfId_idx_2072c01c',
        columns: ['reversalOfId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntryLine',
        index: 'JournalEntryLine_accountId_idx_cbfb3085',
        columns: ['accountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntryLine',
        index: 'JournalEntryLine_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntryLine',
        index: 'JournalEntryLine_costCenterId_idx_a7546a54',
        columns: ['costCenterId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntryLine',
        index: 'JournalEntryLine_currencyId_idx_807c74e9',
        columns: ['currencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'JournalEntryLine',
        index: 'JournalEntryLine_journalEntryId_idx_9f65b209',
        columns: ['journalEntryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VendorPayment',
        index: 'VendorPayment_bankAccountId_idx_868f7205',
        columns: ['bankAccountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VendorPayment',
        index: 'VendorPayment_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VendorPayment',
        index: 'VendorPayment_companyId_vendorId_paymentDate_idx_284d0745',
        columns: ['companyId', 'vendorId', 'paymentDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VendorPayment',
        index: 'VendorPayment_journalEntryId_idx_9f65b209',
        columns: ['journalEntryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VendorPayment',
        index: 'VendorPayment_vendorId_idx_95bbe6fd',
        columns: ['vendorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VendorPaymentApplication',
        index: 'VendorPaymentApplication_apBillId_idx_8647122e',
        columns: ['apBillId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'VendorPaymentApplication',
        index: 'VendorPaymentApplication_vendorPaymentId_idx_7a7983bd',
        columns: ['vendorPaymentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'item_class_account_mappings',
        index: 'item_class_account_mappings_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AccountDeterminationLine',
        foreignKey: {
          name: 'AccountDeterminationLine_accountId_fkey',
          columns: ['accountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AccountDeterminationLine',
        foreignKey: {
          name: 'AccountDeterminationLine_ruleId_fkey',
          columns: ['ruleId'],
          references: { schema: 'public', table: 'AccountDeterminationRule', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AccountDeterminationRule',
        foreignKey: {
          name: 'AccountDeterminationRule_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AccountDeterminationRule',
        foreignKey: {
          name: 'AccountDeterminationRule_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AccountDeterminationRule',
        foreignKey: {
          name: 'AccountDeterminationRule_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AccountDeterminationRule',
        foreignKey: {
          name: 'AccountDeterminationRule_itemClassId_fkey',
          columns: ['itemClassId'],
          references: { schema: 'public', table: 'item_classes', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AccountDeterminationRule',
        foreignKey: {
          name: 'AccountDeterminationRule_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AccountingPeriod',
        foreignKey: {
          name: 'AccountingPeriod_fiscalYearId_fkey',
          columns: ['fiscalYearId'],
          references: { schema: 'public', table: 'FiscalYear', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBill',
        foreignKey: {
          name: 'ApBill_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBill',
        foreignKey: {
          name: 'ApBill_journalEntryId_fkey',
          columns: ['journalEntryId'],
          references: { schema: 'public', table: 'JournalEntry', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBill',
        foreignKey: {
          name: 'ApBill_vendorId_fkey',
          columns: ['vendorId'],
          references: { schema: 'public', table: 'vendors', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBillLine',
        foreignKey: {
          name: 'ApBillLine_accountId_fkey',
          columns: ['accountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBillLine',
        foreignKey: {
          name: 'ApBillLine_apBillId_fkey',
          columns: ['apBillId'],
          references: { schema: 'public', table: 'ApBill', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ArInvoice',
        foreignKey: {
          name: 'ArInvoice_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ArInvoice',
        foreignKey: {
          name: 'ArInvoice_customerId_fkey',
          columns: ['customerId'],
          references: { schema: 'public', table: 'customers', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ArInvoice',
        foreignKey: {
          name: 'ArInvoice_journalEntryId_fkey',
          columns: ['journalEntryId'],
          references: { schema: 'public', table: 'JournalEntry', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ArInvoiceLine',
        foreignKey: {
          name: 'ArInvoiceLine_arInvoiceId_fkey',
          columns: ['arInvoiceId'],
          references: { schema: 'public', table: 'ArInvoice', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ArInvoiceLine',
        foreignKey: {
          name: 'ArInvoiceLine_revenueAccountId_fkey',
          columns: ['revenueAccountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BankReconciliation',
        foreignKey: {
          name: 'BankReconciliation_bankStatementId_fkey',
          columns: ['bankStatementId'],
          references: { schema: 'public', table: 'BankStatement', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BankReconciliation',
        foreignKey: {
          name: 'BankReconciliation_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BankReconciliationMatch',
        foreignKey: {
          name: 'BankReconciliationMatch_cashTransactionId_fkey',
          columns: ['cashTransactionId'],
          references: { schema: 'public', table: 'CashTransaction', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BankReconciliationMatch',
        foreignKey: {
          name: 'BankReconciliationMatch_reconciliationId_fkey',
          columns: ['reconciliationId'],
          references: { schema: 'public', table: 'BankReconciliation', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BankReconciliationMatch',
        foreignKey: {
          name: 'BankReconciliationMatch_statementLineId_fkey',
          columns: ['statementLineId'],
          references: { schema: 'public', table: 'BankStatementLine', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BankStatement',
        foreignKey: {
          name: 'BankStatement_bankAccountId_fkey',
          columns: ['bankAccountId'],
          references: { schema: 'public', table: 'bank_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BankStatement',
        foreignKey: {
          name: 'BankStatement_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'BankStatementLine',
        foreignKey: {
          name: 'BankStatementLine_bankStatementId_fkey',
          columns: ['bankStatementId'],
          references: { schema: 'public', table: 'BankStatement', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CashTransaction',
        foreignKey: {
          name: 'CashTransaction_accountId_fkey',
          columns: ['accountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CashTransaction',
        foreignKey: {
          name: 'CashTransaction_bankAccountId_fkey',
          columns: ['bankAccountId'],
          references: { schema: 'public', table: 'bank_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CashTransaction',
        foreignKey: {
          name: 'CashTransaction_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CashTransaction',
        foreignKey: {
          name: 'CashTransaction_journalEntryId_fkey',
          columns: ['journalEntryId'],
          references: { schema: 'public', table: 'JournalEntry', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CustomerReceipt',
        foreignKey: {
          name: 'CustomerReceipt_bankAccountId_fkey',
          columns: ['bankAccountId'],
          references: { schema: 'public', table: 'bank_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CustomerReceipt',
        foreignKey: {
          name: 'CustomerReceipt_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CustomerReceipt',
        foreignKey: {
          name: 'CustomerReceipt_customerId_fkey',
          columns: ['customerId'],
          references: { schema: 'public', table: 'customers', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CustomerReceipt',
        foreignKey: {
          name: 'CustomerReceipt_journalEntryId_fkey',
          columns: ['journalEntryId'],
          references: { schema: 'public', table: 'JournalEntry', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CustomerReceiptApplication',
        foreignKey: {
          name: 'CustomerReceiptApplication_arInvoiceId_fkey',
          columns: ['arInvoiceId'],
          references: { schema: 'public', table: 'ArInvoice', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'CustomerReceiptApplication',
        foreignKey: {
          name: 'CustomerReceiptApplication_customerReceiptId_fkey',
          columns: ['customerReceiptId'],
          references: { schema: 'public', table: 'CustomerReceipt', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'FiscalYear',
        foreignKey: {
          name: 'FiscalYear_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'FiscalYear',
        foreignKey: {
          name: 'FiscalYear_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'GlAccountPeriodBalance',
        foreignKey: {
          name: 'GlAccountPeriodBalance_accountId_fkey',
          columns: ['accountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'GlAccountPeriodBalance',
        foreignKey: {
          name: 'GlAccountPeriodBalance_accountingPeriodId_fkey',
          columns: ['accountingPeriodId'],
          references: { schema: 'public', table: 'AccountingPeriod', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'GlAccountPeriodBalance',
        foreignKey: {
          name: 'GlAccountPeriodBalance_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'InventoryCostTransaction',
        foreignKey: {
          name: 'InventoryCostTransaction_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'InventoryCostTransaction',
        foreignKey: {
          name: 'InventoryCostTransaction_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'JournalEntry',
        foreignKey: {
          name: 'JournalEntry_accountingPeriodId_fkey',
          columns: ['accountingPeriodId'],
          references: { schema: 'public', table: 'AccountingPeriod', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'JournalEntry',
        foreignKey: {
          name: 'JournalEntry_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'JournalEntry',
        foreignKey: {
          name: 'JournalEntry_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'JournalEntry',
        foreignKey: {
          name: 'JournalEntry_fiscalYearId_fkey',
          columns: ['fiscalYearId'],
          references: { schema: 'public', table: 'FiscalYear', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'JournalEntry',
        foreignKey: {
          name: 'JournalEntry_reversalOfId_fkey',
          columns: ['reversalOfId'],
          references: { schema: 'public', table: 'JournalEntry', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'JournalEntryLine',
        foreignKey: {
          name: 'JournalEntryLine_accountId_fkey',
          columns: ['accountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'JournalEntryLine',
        foreignKey: {
          name: 'JournalEntryLine_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'JournalEntryLine',
        foreignKey: {
          name: 'JournalEntryLine_costCenterId_fkey',
          columns: ['costCenterId'],
          references: { schema: 'public', table: 'cost_centers', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'JournalEntryLine',
        foreignKey: {
          name: 'JournalEntryLine_currencyId_fkey',
          columns: ['currencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'JournalEntryLine',
        foreignKey: {
          name: 'JournalEntryLine_journalEntryId_fkey',
          columns: ['journalEntryId'],
          references: { schema: 'public', table: 'JournalEntry', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'VendorPayment',
        foreignKey: {
          name: 'VendorPayment_bankAccountId_fkey',
          columns: ['bankAccountId'],
          references: { schema: 'public', table: 'bank_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'VendorPayment',
        foreignKey: {
          name: 'VendorPayment_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'VendorPayment',
        foreignKey: {
          name: 'VendorPayment_journalEntryId_fkey',
          columns: ['journalEntryId'],
          references: { schema: 'public', table: 'JournalEntry', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'VendorPayment',
        foreignKey: {
          name: 'VendorPayment_vendorId_fkey',
          columns: ['vendorId'],
          references: { schema: 'public', table: 'vendors', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'VendorPaymentApplication',
        foreignKey: {
          name: 'VendorPaymentApplication_apBillId_fkey',
          columns: ['apBillId'],
          references: { schema: 'public', table: 'ApBill', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'VendorPaymentApplication',
        foreignKey: {
          name: 'VendorPaymentApplication_vendorPaymentId_fkey',
          columns: ['vendorPaymentId'],
          references: { schema: 'public', table: 'VendorPayment', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'item_class_account_mappings',
        foreignKey: {
          name: 'item_class_account_mappings_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
