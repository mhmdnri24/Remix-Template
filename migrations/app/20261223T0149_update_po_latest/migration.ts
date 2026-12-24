#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/369a60ad41ceca8f78974179e0e55550f5b66c3178cfa81f746b92a65fc9f6e0/contract';
import endContract from '../../snapshots/369a60ad41ceca8f78974179e0e55550f5b66c3178cfa81f746b92a65fc9f6e0/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/83c2473317fcea0cc0582bafb903dab45c39a7f424b099bf3807e0f2cca7d13f/contract';
import startContract from '../../snapshots/83c2473317fcea0cc0582bafb903dab45c39a7f424b099bf3807e0f2cca7d13f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'purchase_order_lines',
        column: col('shipToAddress', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_orders',
        column: col('buyerId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_orders',
        column: col('revisionNumber', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_orders',
        column: col('vendorReferenceNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_buyerId_idx_80be0de9',
        columns: ['buyerId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_orders',
        foreignKey: {
          name: 'purchase_orders_buyerId_fkey',
          columns: ['buyerId'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
