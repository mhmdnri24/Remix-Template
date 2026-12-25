#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/40cc4c3f7db68d522af9f01547c6041f7d436d464c0551a74c1f62b402e9493a/contract';
import endContract from '../../snapshots/40cc4c3f7db68d522af9f01547c6041f7d436d464c0551a74c1f62b402e9493a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/76130eaf4e2604754766c0c9baf0d1db369aa82ec4034fef7b0486fafcea516a/contract';
import startContract from '../../snapshots/76130eaf4e2604754766c0c9baf0d1db369aa82ec4034fef7b0486fafcea516a/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'ap_bill_line_order_allocations',
        columns: [
          col('apBillLineId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('billedQuantity', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('purchaseOrderLineId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('unitCost', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ap_bill_line_order_allocations',
        constraint: 'abiloa_line_pol_uq',
        columns: ['apBillLineId', 'purchaseOrderLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ap_bill_line_order_allocations',
        index: 'abiloa_po_line_idx',
        columns: ['purchaseOrderLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ap_bill_line_order_allocations',
        index: 'ap_bill_line_order_allocations_apBillLineId_idx_cca6da57',
        columns: ['apBillLineId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ap_bill_line_order_allocations',
        foreignKey: {
          name: 'ap_bill_line_order_allocations_purchaseOrderLineId_fkey',
          columns: ['purchaseOrderLineId'],
          references: { schema: 'public', table: 'purchase_order_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ap_bill_line_order_allocations',
        foreignKey: {
          name: 'ap_bill_line_order_allocations_apBillLineId_fkey',
          columns: ['apBillLineId'],
          references: { schema: 'public', table: 'ApBillLine', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
