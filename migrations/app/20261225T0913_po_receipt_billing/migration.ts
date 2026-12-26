#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/40cc4c3f7db68d522af9f01547c6041f7d436d464c0551a74c1f62b402e9493a/contract';
import startContract from '../../snapshots/40cc4c3f7db68d522af9f01547c6041f7d436d464c0551a74c1f62b402e9493a/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/415ee586259eead84641b4e5cffabdfef561269d5853e211f4514e7df01d280b/contract';
import endContract from '../../snapshots/415ee586259eead84641b4e5cffabdfef561269d5853e211f4514e7df01d280b/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'inventory_items',
        column: col('requiresReceiptOverride', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'item_classes',
        column: col('requiresReceiptByDefault', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_order_lines',
        column: col('requiresReceipt', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_orders',
        column: col('closedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_orders',
        column: col('closedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_orders',
        column: col('closureMode', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'purchase_orders',
        constraint: 'purchase_orders_closureMode_check_afac599f',
        expression: sql`"closureMode" IN ('AUTOMATIC', 'MANUAL')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
