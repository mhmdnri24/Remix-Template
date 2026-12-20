#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/ebfe11bd8ecaf9a9f6018625d2e558ace2b80f04dc5caf49af6e986da008bae3/contract';
import endContract from '../../snapshots/ebfe11bd8ecaf9a9f6018625d2e558ace2b80f04dc5caf49af6e986da008bae3/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'app_users',
        columns: [
          col('avatarUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('emailVerifiedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('failedLoginCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('fullName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lastLoginAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('lockedUntil', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('mustChangePassword', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('passwordChangedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('passwordHash', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('phone', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('username', 'character varying(80)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 80 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'app_users_status_check_67b15734',
            sql`"status" IN ('ACTIVE', 'INACTIVE', 'LOCKED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'audit_logs',
        columns: [
          col('action', 'character varying(60)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 60 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('entityId', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('entityName', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('ipAddress', 'character varying(50)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 50 } },
          }),
          col('module', 'character varying(60)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 60 } },
          }),
          col('newValues', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('oldValues', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('userAgent', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'bank_accounts',
        columns: [
          col('accountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('accountName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('accountNumber', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('bankName', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('branchName', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currencyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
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
        table: 'branches',
        columns: [
          col('address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('branchCode', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('branchName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('email', 'character varying(150)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('phone', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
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
        table: 'chart_of_accounts',
        columns: [
          col('accountCode', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('accountName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('accountType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isHeader', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isPosting', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('normalBalance', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('parentAccountId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'chart_of_accounts_accountType_check_c3acab10',
            sql`"accountType" IN ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE')`,
          ),
          checkExpression(
            'chart_of_accounts_normalBalance_check_eba4e86f',
            sql`"normalBalance" IN ('DEBIT', 'CREDIT')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'companies',
        columns: [
          col('baseCurrencyId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyCode', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('companyName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('legalName', 'character varying(200)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('taxNumber', 'character varying(50)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 50 } },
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
        table: 'cost_centers',
        columns: [
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('costCenterCode', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('costCenterName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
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
        table: 'currencies',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currencyCode', 'character varying(3)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 3 } },
          }),
          col('currencyName', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('decimalPlaces', 'int4', {
            notNull: true,
            default: lit(2),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('symbol', 'character varying(10)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 10 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'customer_contacts',
        columns: [
          col('contactName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('customerId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('email', 'character varying(150)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isPrimary', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('phone', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('position', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'customer_locations',
        columns: [
          col('address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('city', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('countryCode', 'character varying(2)', {
            notNull: true,
            default: lit('ID'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 2 } },
          }),
          col('customerId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isDefault', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('locationCode', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('locationName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('postalCode', 'character varying(20)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('province', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'customers',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('creditLimit', 'numeric(20,4)', {
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 20, scale: 4 },
            },
          }),
          col('currencyId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('customerCode', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('customerName', 'character varying(200)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('defaultArAccountId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('email', 'character varying(150)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isTaxable', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('paymentTermId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('phone', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('taxNumber', 'character varying(50)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 50 } },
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
        table: 'departments',
        columns: [
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('departmentCode', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('departmentName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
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
        table: 'exchange_rates',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('effectiveDate', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('exchangeRate', 'numeric(20,8)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 20, scale: 8 },
            },
          }),
          col('fromCurrencyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('toCurrencyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_cost_balances',
        columns: [
          col('averageCost', 'numeric(20,8)', {
            notNull: true,
            default: lit('0.00000000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 20, scale: 8 },
            },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryValue', 'numeric(20,4)', {
            notNull: true,
            default: lit('0.0000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 20, scale: 4 },
            },
          }),
          col('quantityOnHand', 'numeric(20,6)', {
            notNull: true,
            default: lit('0.000000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 20, scale: 6 },
            },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('warehouseId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_items',
        columns: [
          col('barcode', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('baseUomId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('brand', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('categoryId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isPurchasableOverride', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('isSellableOverride', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('itemClassId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('itemCode', 'character varying(60)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 60 } },
          }),
          col('itemName', 'character varying(200)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
          col('itemTypeOverride', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('manufacturer', 'character varying(150)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('trackingMethodOverride', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('valuationMethodOverride', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'inventory_items_itemTypeOverride_check_080b2136',
            sql`"itemTypeOverride" IN ('STOCK', 'NON_STOCK', 'SERVICE')`,
          ),
          checkExpression(
            'inventory_items_trackingMethodOverride_check_ce57e646',
            sql`"trackingMethodOverride" IN ('NONE', 'LOT', 'SERIAL')`,
          ),
          checkExpression(
            'inventory_items_valuationMethodOverride_check_88801fb2',
            sql`"valuationMethodOverride" IN ('AVERAGE', 'FIFO', 'STANDARD', 'SPECIFIC')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'item_account_overrides',
        columns: [
          col('accountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('accountRole', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'item_account_overrides_accountRole_check_a52ab9d7',
            sql`"accountRole" IN ('INVENTORY_ASSET', 'PURCHASE_EXPENSE', 'COGS', 'INVENTORY_ADJUSTMENT', 'PURCHASE_PRICE_VARIANCE', 'ACCRUED_RECEIPT', 'SALES_REVENUE', 'FREIGHT_EXPENSE')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'item_categories',
        columns: [
          col('categoryCode', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('categoryName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('parentId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'item_class_account_mappings',
        columns: [
          col('accountId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('accountRole', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('itemClassId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'item_class_account_mappings_accountRole_check_a52ab9d7',
            sql`"accountRole" IN ('INVENTORY_ASSET', 'PURCHASE_EXPENSE', 'COGS', 'INVENTORY_ADJUSTMENT', 'PURCHASE_PRICE_VARIANCE', 'ACCRUED_RECEIPT', 'SALES_REVENUE', 'FREIGHT_EXPENSE')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'item_classes',
        columns: [
          col('classCode', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('className', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isPurchasable', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isSellable', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('itemType', 'text', {
            notNull: true,
            default: lit('STOCK'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('trackingMethod', 'text', {
            notNull: true,
            default: lit('NONE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('valuationMethod', 'text', {
            notNull: true,
            default: lit('AVERAGE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'item_classes_itemType_check_ef15c53e',
            sql`"itemType" IN ('STOCK', 'NON_STOCK', 'SERVICE')`,
          ),
          checkExpression(
            'item_classes_trackingMethod_check_245ccecb',
            sql`"trackingMethod" IN ('NONE', 'LOT', 'SERIAL')`,
          ),
          checkExpression(
            'item_classes_valuationMethod_check_7508005e',
            sql`"valuationMethod" IN ('AVERAGE', 'FIFO', 'STANDARD', 'SPECIFIC')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'item_uom_conversions',
        columns: [
          col('conversionRate', 'numeric(20,8)', {
            notNull: true,
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 20, scale: 8 },
            },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isPurchaseUom', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isSalesUom', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('uomId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'item_warehouses',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('defaultLocationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('maximumStock', 'numeric(20,6)', {
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 20, scale: 6 },
            },
          }),
          col('reorderPoint', 'numeric(20,6)', {
            notNull: true,
            default: lit('0.000000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 20, scale: 6 },
            },
          }),
          col('safetyStock', 'numeric(20,6)', {
            notNull: true,
            default: lit('0.000000'),
            codecRef: {
              codecId: 'pg/numeric-bignumber@1',
              typeParams: { precision: 20, scale: 6 },
            },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('warehouseId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'numbering_sequences',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('nextNumber', 'int8', {
            notNull: true,
            default: lit('1'),
            codecRef: { codecId: 'pg/int8@1' },
          }),
          col('paddingLength', 'int4', {
            notNull: true,
            default: lit(5),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('prefix', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('resetMonthly', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('resetYearly', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('sequenceCode', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('sequenceName', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('suffix', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'payment_methods',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('methodCode', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('methodName', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'payment_terms',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('discountDays', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('discountPercent', 'numeric(8,4)', {
            notNull: true,
            default: lit('0.0000'),
            codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 8, scale: 4 } },
          }),
          col('dueDays', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('termCode', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('termName', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'permissions',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('moduleCode', 'character varying(60)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 60 } },
          }),
          col('permissionCode', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('permissionName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'role_permissions',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('permissionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('roleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'roles',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isSystem', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('roleCode', 'character varying(50)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 50 } },
          }),
          col('roleName', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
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
        table: 'shipping_methods',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('methodCode', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('methodName', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'tax_categories',
        columns: [
          col('categoryCode', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('categoryName', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'tax_codes',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('effectiveFrom', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('effectiveTo', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('taxCategoryId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('taxCode', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('taxName', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('taxRate', 'numeric(8,4)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1', typeParams: { precision: 8, scale: 4 } },
          }),
          col('taxType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'tax_codes_taxType_check_6747c5bb',
            sql`"taxType" IN ('PURCHASE', 'SALES', 'BOTH')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'units_of_measure',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('decimalPlaces', 'int4', {
            notNull: true,
            default: lit(2),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('uomCode', 'character varying(20)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('uomName', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'user_companies',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isDefault', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('joinedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'user_roles',
        columns: [
          col('assignedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('expiresAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('roleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('scope', 'text', {
            notNull: true,
            default: lit('COMPANY'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('userCompanyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('warehouseId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'user_roles_scope_check_52ae18be',
            sql`"scope" IN ('COMPANY', 'BRANCH', 'WAREHOUSE')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'user_sessions',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('deviceName', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('expiresAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('ipAddress', 'character varying(50)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 50 } },
          }),
          col('lastUsedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('refreshTokenHash', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('revokedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('userAgent', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'user_sessions_status_check_15f2bee4',
            sql`"status" IN ('ACTIVE', 'REVOKED', 'EXPIRED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'vendor_contacts',
        columns: [
          col('contactName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('email', 'character varying(150)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isPrimary', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('phone', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('position', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('vendorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'vendor_locations',
        columns: [
          col('address', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('city', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('countryCode', 'character varying(2)', {
            notNull: true,
            default: lit('ID'),
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 2 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isDefault', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('locationCode', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('locationName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('postalCode', 'character varying(20)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 20 } },
          }),
          col('province', 'character varying(100)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('vendorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'vendors',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currencyId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('defaultApAccountId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('email', 'character varying(150)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isTaxable', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('paymentTermId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('phone', 'character varying(30)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('taxNumber', 'character varying(50)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 50 } },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('vendorCode', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('vendorName', 'character varying(200)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 200 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'warehouse_locations',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isDefault', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('locationCode', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('locationName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('locationType', 'text', {
            notNull: true,
            default: lit('STORAGE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('warehouseId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'warehouse_locations_locationType_check_ed9545bb',
            sql`"locationType" IN ('STORAGE', 'RECEIVING', 'SHIPPING', 'QC', 'DAMAGED', 'TRANSIT')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'warehouses',
        columns: [
          col('branchId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('warehouseCode', 'character varying(30)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 30 } },
          }),
          col('warehouseName', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('warehouseType', 'text', {
            notNull: true,
            default: lit('GENERAL'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'warehouses_warehouseType_check_71890e82',
            sql`"warehouseType" IN ('GENERAL', 'RAW_MATERIAL', 'FINISHED_GOODS', 'TRANSIT', 'CONSIGNMENT')`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'app_users',
        constraint: 'app_users_email_key',
        columns: ['email'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'app_users',
        constraint: 'app_users_username_key',
        columns: ['username'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'bank_accounts',
        constraint: 'bank_accounts_companyId_accountNumber_key',
        columns: ['companyId', 'accountNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'branches',
        constraint: 'branches_companyId_branchCode_key',
        columns: ['companyId', 'branchCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'branches',
        constraint: 'branches_companyId_id_key',
        columns: ['companyId', 'id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'chart_of_accounts',
        constraint: 'chart_of_accounts_companyId_accountCode_key',
        columns: ['companyId', 'accountCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'chart_of_accounts',
        constraint: 'chart_of_accounts_companyId_id_key',
        columns: ['companyId', 'id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'companies',
        constraint: 'companies_companyCode_key',
        columns: ['companyCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'cost_centers',
        constraint: 'cost_centers_companyId_costCenterCode_key',
        columns: ['companyId', 'costCenterCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'cost_centers',
        constraint: 'cost_centers_companyId_id_key',
        columns: ['companyId', 'id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'currencies',
        constraint: 'currencies_currencyCode_key',
        columns: ['currencyCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'customer_locations',
        constraint: 'customer_locations_customerId_locationCode_key',
        columns: ['customerId', 'locationCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'customers',
        constraint: 'customers_companyId_customerCode_key',
        columns: ['companyId', 'customerCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'departments',
        constraint: 'departments_companyId_id_key',
        columns: ['companyId', 'id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'exchange_rates',
        constraint: 'exchange_rates_fromCurrencyId_toCurrencyId_effectiveDate_key',
        columns: ['fromCurrencyId', 'toCurrencyId', 'effectiveDate'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_cost_balances',
        constraint: 'inventory_cost_balances_inventoryItemId_warehouseId_key',
        columns: ['inventoryItemId', 'warehouseId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_items',
        constraint: 'inventory_items_itemCode_key',
        columns: ['itemCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'item_account_overrides',
        constraint: 'item_account_overrides_inventoryItemId_accountRole_key',
        columns: ['inventoryItemId', 'accountRole'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'item_categories',
        constraint: 'item_categories_categoryCode_key',
        columns: ['categoryCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'item_class_account_mappings',
        constraint: 'item_class_account_mappings_itemClassId_accountRole_key',
        columns: ['itemClassId', 'accountRole'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'item_classes',
        constraint: 'item_classes_classCode_key',
        columns: ['classCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'item_uom_conversions',
        constraint: 'item_uom_conversions_inventoryItemId_uomId_key',
        columns: ['inventoryItemId', 'uomId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'item_warehouses',
        constraint: 'item_warehouses_inventoryItemId_warehouseId_key',
        columns: ['inventoryItemId', 'warehouseId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'numbering_sequences',
        constraint: 'numbering_sequences_companyId_sequenceCode_key',
        columns: ['companyId', 'sequenceCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'payment_methods',
        constraint: 'payment_methods_companyId_methodCode_key',
        columns: ['companyId', 'methodCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'payment_terms',
        constraint: 'payment_terms_companyId_termCode_key',
        columns: ['companyId', 'termCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'permissions',
        constraint: 'permissions_permissionCode_key',
        columns: ['permissionCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'role_permissions',
        constraint: 'role_permissions_roleId_permissionId_key',
        columns: ['roleId', 'permissionId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'roles',
        constraint: 'roles_companyId_id_key',
        columns: ['companyId', 'id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'roles',
        constraint: 'roles_companyId_roleCode_key',
        columns: ['companyId', 'roleCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'shipping_methods',
        constraint: 'shipping_methods_companyId_methodCode_key',
        columns: ['companyId', 'methodCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'tax_categories',
        constraint: 'tax_categories_companyId_categoryCode_key',
        columns: ['companyId', 'categoryCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'tax_codes',
        constraint: 'tax_codes_taxCategoryId_taxCode_effectiveFrom_key',
        columns: ['taxCategoryId', 'taxCode', 'effectiveFrom'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'units_of_measure',
        constraint: 'units_of_measure_uomCode_key',
        columns: ['uomCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'user_companies',
        constraint: 'user_companies_companyId_id_key',
        columns: ['companyId', 'id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'user_companies',
        constraint: 'user_companies_userId_companyId_key',
        columns: ['userId', 'companyId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'user_sessions',
        constraint: 'user_sessions_refreshTokenHash_key',
        columns: ['refreshTokenHash'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'vendor_locations',
        constraint: 'vendor_locations_vendorId_locationCode_key',
        columns: ['vendorId', 'locationCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'vendors',
        constraint: 'vendors_companyId_vendorCode_key',
        columns: ['companyId', 'vendorCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'warehouse_locations',
        constraint: 'warehouse_locations_warehouseId_id_key',
        columns: ['warehouseId', 'id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'warehouse_locations',
        constraint: 'warehouse_locations_warehouseId_locationCode_key',
        columns: ['warehouseId', 'locationCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'warehouses',
        constraint: 'warehouses_branchId_id_key',
        columns: ['branchId', 'id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'warehouses',
        constraint: 'warehouses_branchId_warehouseCode_key',
        columns: ['branchId', 'warehouseCode'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'audit_logs',
        index: 'audit_logs_createdAt_idx_9575dbd7',
        columns: ['createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'audit_logs',
        index: 'audit_logs_module_entityName_entityId_idx_b838c0c7',
        columns: ['module', 'entityName', 'entityId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'audit_logs',
        index: 'audit_logs_userId_createdAt_idx_f726f04a',
        columns: ['userId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'audit_logs',
        index: 'audit_logs_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'bank_accounts',
        index: 'bank_accounts_accountId_idx_cbfb3085',
        columns: ['accountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'bank_accounts',
        index: 'bank_accounts_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'bank_accounts',
        index: 'bank_accounts_currencyId_idx_807c74e9',
        columns: ['currencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'branches',
        index: 'branches_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'chart_of_accounts',
        index: 'chart_of_accounts_companyId_accountType_idx_d39b547b',
        columns: ['companyId', 'accountType'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'chart_of_accounts',
        index: 'chart_of_accounts_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'chart_of_accounts',
        index: 'chart_of_accounts_parentAccountId_idx_54133eb1',
        columns: ['parentAccountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'companies',
        index: 'companies_baseCurrencyId_idx_d8782e01',
        columns: ['baseCurrencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'cost_centers',
        index: 'cost_centers_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'cost_centers',
        index: 'cost_centers_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'customer_contacts',
        index: 'customer_contacts_customerId_idx_b2a8a46c',
        columns: ['customerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'customer_locations',
        index: 'customer_locations_customerId_idx_b2a8a46c',
        columns: ['customerId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'customers',
        index: 'customers_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'customers',
        index: 'customers_currencyId_idx_807c74e9',
        columns: ['currencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'customers',
        index: 'customers_defaultArAccountId_idx_ab51f5ad',
        columns: ['defaultArAccountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'customers',
        index: 'customers_paymentTermId_idx_a2b54c11',
        columns: ['paymentTermId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'departments',
        index: 'departments_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'departments',
        index: 'departments_companyId_branchId_idx_0b596f26',
        columns: ['companyId', 'branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'departments',
        index: 'departments_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'exchange_rates',
        index: 'exchange_rates_fromCurrencyId_idx_e51fe298',
        columns: ['fromCurrencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'exchange_rates',
        index: 'exchange_rates_toCurrencyId_idx_1cbbaae5',
        columns: ['toCurrencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_cost_balances',
        index: 'inventory_cost_balances_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_cost_balances',
        index: 'inventory_cost_balances_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_items',
        index: 'inventory_items_baseUomId_idx_d5808de2',
        columns: ['baseUomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_items',
        index: 'inventory_items_categoryId_idx_15c304f2',
        columns: ['categoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_items',
        index: 'inventory_items_itemClassId_idx_5c8807bc',
        columns: ['itemClassId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'item_account_overrides',
        index: 'item_account_overrides_accountId_idx_cbfb3085',
        columns: ['accountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'item_account_overrides',
        index: 'item_account_overrides_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'item_categories',
        index: 'item_categories_parentId_idx_6a68f597',
        columns: ['parentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'item_class_account_mappings',
        index: 'item_class_account_mappings_accountId_idx_cbfb3085',
        columns: ['accountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'item_class_account_mappings',
        index: 'item_class_account_mappings_itemClassId_idx_5c8807bc',
        columns: ['itemClassId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'item_uom_conversions',
        index: 'item_uom_conversions_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'item_uom_conversions',
        index: 'item_uom_conversions_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'item_warehouses',
        index: 'item_warehouses_defaultLocationId_idx_3cd37a96',
        columns: ['defaultLocationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'item_warehouses',
        index: 'item_warehouses_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'item_warehouses',
        index: 'item_warehouses_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'numbering_sequences',
        index: 'numbering_sequences_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'payment_methods',
        index: 'payment_methods_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'payment_terms',
        index: 'payment_terms_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'permissions',
        index: 'permissions_moduleCode_idx_b27c7c04',
        columns: ['moduleCode'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'role_permissions',
        index: 'role_permissions_permissionId_idx_f46fcdf5',
        columns: ['permissionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'role_permissions',
        index: 'role_permissions_roleId_idx_ffccc9a4',
        columns: ['roleId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'roles',
        index: 'roles_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'shipping_methods',
        index: 'shipping_methods_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tax_categories',
        index: 'tax_categories_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tax_codes',
        index: 'tax_codes_taxCategoryId_idx_edf18585',
        columns: ['taxCategoryId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_companies',
        index: 'user_companies_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_companies',
        index: 'user_companies_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_roles',
        index: 'user_roles_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_roles',
        index: 'user_roles_roleId_idx_ffccc9a4',
        columns: ['roleId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_roles',
        index: 'user_roles_userCompanyId_idx_16e560e2',
        columns: ['userCompanyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_roles',
        index: 'user_roles_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_sessions',
        index: 'user_sessions_expiresAt_idx_6b6b8c10',
        columns: ['expiresAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_sessions',
        index: 'user_sessions_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user_sessions',
        index: 'user_sessions_userId_status_idx_e4a128ba',
        columns: ['userId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_contacts',
        index: 'vendor_contacts_vendorId_idx_95bbe6fd',
        columns: ['vendorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_locations',
        index: 'vendor_locations_vendorId_idx_95bbe6fd',
        columns: ['vendorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendors',
        index: 'vendors_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendors',
        index: 'vendors_currencyId_idx_807c74e9',
        columns: ['currencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendors',
        index: 'vendors_defaultApAccountId_idx_011d9c1b',
        columns: ['defaultApAccountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendors',
        index: 'vendors_paymentTermId_idx_a2b54c11',
        columns: ['paymentTermId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'warehouse_locations',
        index: 'warehouse_locations_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'warehouses',
        index: 'warehouses_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'audit_logs',
        foreignKey: {
          name: 'audit_logs_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'bank_accounts',
        foreignKey: {
          name: 'bank_accounts_accountId_fkey',
          columns: ['accountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'bank_accounts',
        foreignKey: {
          name: 'bank_accounts_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'bank_accounts',
        foreignKey: {
          name: 'bank_accounts_currencyId_fkey',
          columns: ['currencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'branches',
        foreignKey: {
          name: 'branches_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'chart_of_accounts',
        foreignKey: {
          name: 'chart_of_accounts_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'chart_of_accounts',
        foreignKey: {
          name: 'chart_of_accounts_parentAccountId_fkey',
          columns: ['parentAccountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'companies',
        foreignKey: {
          name: 'companies_baseCurrencyId_fkey',
          columns: ['baseCurrencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'cost_centers',
        foreignKey: {
          name: 'cost_centers_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'cost_centers',
        foreignKey: {
          name: 'cost_centers_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'customer_contacts',
        foreignKey: {
          name: 'customer_contacts_customerId_fkey',
          columns: ['customerId'],
          references: { schema: 'public', table: 'customers', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'customer_locations',
        foreignKey: {
          name: 'customer_locations_customerId_fkey',
          columns: ['customerId'],
          references: { schema: 'public', table: 'customers', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'customers',
        foreignKey: {
          name: 'customers_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'customers',
        foreignKey: {
          name: 'customers_currencyId_fkey',
          columns: ['currencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'customers',
        foreignKey: {
          name: 'customers_defaultArAccountId_fkey',
          columns: ['defaultArAccountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'customers',
        foreignKey: {
          name: 'customers_paymentTermId_fkey',
          columns: ['paymentTermId'],
          references: { schema: 'public', table: 'payment_terms', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'departments',
        foreignKey: {
          name: 'departments_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'departments',
        foreignKey: {
          name: 'departments_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'exchange_rates',
        foreignKey: {
          name: 'exchange_rates_fromCurrencyId_fkey',
          columns: ['fromCurrencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'exchange_rates',
        foreignKey: {
          name: 'exchange_rates_toCurrencyId_fkey',
          columns: ['toCurrencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_cost_balances',
        foreignKey: {
          name: 'inventory_cost_balances_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_cost_balances',
        foreignKey: {
          name: 'inventory_cost_balances_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_items',
        foreignKey: {
          name: 'inventory_items_baseUomId_fkey',
          columns: ['baseUomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_items',
        foreignKey: {
          name: 'inventory_items_categoryId_fkey',
          columns: ['categoryId'],
          references: { schema: 'public', table: 'item_categories', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_items',
        foreignKey: {
          name: 'inventory_items_itemClassId_fkey',
          columns: ['itemClassId'],
          references: { schema: 'public', table: 'item_classes', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'item_account_overrides',
        foreignKey: {
          name: 'item_account_overrides_accountId_fkey',
          columns: ['accountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'item_account_overrides',
        foreignKey: {
          name: 'item_account_overrides_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'item_categories',
        foreignKey: {
          name: 'item_categories_parentId_fkey',
          columns: ['parentId'],
          references: { schema: 'public', table: 'item_categories', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'item_class_account_mappings',
        foreignKey: {
          name: 'item_class_account_mappings_accountId_fkey',
          columns: ['accountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'item_class_account_mappings',
        foreignKey: {
          name: 'item_class_account_mappings_itemClassId_fkey',
          columns: ['itemClassId'],
          references: { schema: 'public', table: 'item_classes', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'item_uom_conversions',
        foreignKey: {
          name: 'item_uom_conversions_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'item_uom_conversions',
        foreignKey: {
          name: 'item_uom_conversions_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'item_warehouses',
        foreignKey: {
          name: 'item_warehouses_defaultLocationId_fkey',
          columns: ['defaultLocationId'],
          references: { schema: 'public', table: 'warehouse_locations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'item_warehouses',
        foreignKey: {
          name: 'item_warehouses_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'item_warehouses',
        foreignKey: {
          name: 'item_warehouses_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'numbering_sequences',
        foreignKey: {
          name: 'numbering_sequences_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'payment_methods',
        foreignKey: {
          name: 'payment_methods_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'payment_terms',
        foreignKey: {
          name: 'payment_terms_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'role_permissions',
        foreignKey: {
          name: 'role_permissions_permissionId_fkey',
          columns: ['permissionId'],
          references: { schema: 'public', table: 'permissions', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'role_permissions',
        foreignKey: {
          name: 'role_permissions_roleId_fkey',
          columns: ['roleId'],
          references: { schema: 'public', table: 'roles', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'roles',
        foreignKey: {
          name: 'roles_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'shipping_methods',
        foreignKey: {
          name: 'shipping_methods_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tax_categories',
        foreignKey: {
          name: 'tax_categories_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tax_codes',
        foreignKey: {
          name: 'tax_codes_taxCategoryId_fkey',
          columns: ['taxCategoryId'],
          references: { schema: 'public', table: 'tax_categories', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_companies',
        foreignKey: {
          name: 'user_companies_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_companies',
        foreignKey: {
          name: 'user_companies_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_roles',
        foreignKey: {
          name: 'user_roles_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_roles',
        foreignKey: {
          name: 'user_roles_roleId_fkey',
          columns: ['roleId'],
          references: { schema: 'public', table: 'roles', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_roles',
        foreignKey: {
          name: 'user_roles_userCompanyId_fkey',
          columns: ['userCompanyId'],
          references: { schema: 'public', table: 'user_companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_roles',
        foreignKey: {
          name: 'user_roles_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user_sessions',
        foreignKey: {
          name: 'user_sessions_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_contacts',
        foreignKey: {
          name: 'vendor_contacts_vendorId_fkey',
          columns: ['vendorId'],
          references: { schema: 'public', table: 'vendors', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_locations',
        foreignKey: {
          name: 'vendor_locations_vendorId_fkey',
          columns: ['vendorId'],
          references: { schema: 'public', table: 'vendors', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendors',
        foreignKey: {
          name: 'vendors_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendors',
        foreignKey: {
          name: 'vendors_currencyId_fkey',
          columns: ['currencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendors',
        foreignKey: {
          name: 'vendors_defaultApAccountId_fkey',
          columns: ['defaultApAccountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendors',
        foreignKey: {
          name: 'vendors_paymentTermId_fkey',
          columns: ['paymentTermId'],
          references: { schema: 'public', table: 'payment_terms', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'warehouse_locations',
        foreignKey: {
          name: 'warehouse_locations_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'warehouses',
        foreignKey: {
          name: 'warehouses_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
