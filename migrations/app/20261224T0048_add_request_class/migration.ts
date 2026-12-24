#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/369a60ad41ceca8f78974179e0e55550f5b66c3178cfa81f746b92a65fc9f6e0/contract';
import startContract from '../../snapshots/369a60ad41ceca8f78974179e0e55550f5b66c3178cfa81f746b92a65fc9f6e0/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/494a38f147d508c268126a46466dce1770d0becda840159cd8b1db97a81b9595/contract';
import endContract from '../../snapshots/494a38f147d508c268126a46466dce1770d0becda840159cd8b1db97a81b9595/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'purchase_request_classes',
        columns: [
          col('allowMultipleVendors', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('hideInventoryItems', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('hideVendorInformation', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('promisedLeadTime', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('restrictRequestedItems', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_request_classes',
        constraint: 'purchase_request_classes_companyId_code_key',
        columns: ['companyId', 'code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_request_classes',
        constraint: 'purchase_request_classes_companyId_id_key',
        columns: ['companyId', 'id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_request_classes',
        index: 'purchase_request_classes_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_request_classes',
        index: 'purchase_request_classes_companyId_isActive_idx_6f8da694',
        columns: ['companyId', 'isActive'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requests',
        index: 'purchase_requests_requestClassId_companyId_idx_1e64491a',
        columns: ['requestClassId', 'companyId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_request_classes',
        foreignKey: {
          name: 'purchase_request_classes_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requests',
        foreignKey: {
          name: 'purchase_requests_requestClassId_companyId_fkey',
          columns: ['requestClassId', 'companyId'],
          references: {
            schema: 'public',
            table: 'purchase_request_classes',
            columns: ['id', 'companyId'],
          },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
