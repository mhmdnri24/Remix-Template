#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/47c53a8a25bd660dba6a9b3beab19f1c65c7ecf751b65b82bd70ccb0ffe47739/contract';
import endContract from '../../snapshots/47c53a8a25bd660dba6a9b3beab19f1c65c7ecf751b65b82bd70ccb0ffe47739/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/9a1e0c18eddc275bf314971af45dcc7282e68f3379595e51fa78494fb6af3336/contract';
import startContract from '../../snapshots/9a1e0c18eddc275bf314971af45dcc7282e68f3379595e51fa78494fb6af3336/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_return_lines',
        constraint: 'purchase_return_lines_purchaseOrderLineId_fkey',
        kind: 'foreignKey',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_returns',
        constraint: 'purchase_returns_branchId_fkey',
        kind: 'foreignKey',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_returns',
        constraint: 'purchase_returns_warehouseId_fkey',
        kind: 'foreignKey',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_return_lines',
        index: 'purchase_return_lines_purchaseOrderLineId_idx_0b6b66fb',
      }),
      this.dropColumn({
        schema: 'public',
        table: 'purchase_return_lines',
        column: 'purchaseOrderLineId',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_returns',
        index: 'purchase_returns_branchId_idx_d04da5bb',
      }),
      this.dropColumn({ schema: 'public', table: 'purchase_returns', column: 'branchId' }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_returns',
        index: 'purchase_returns_warehouseId_idx_8ff93e70',
      }),
      this.dropColumn({ schema: 'public', table: 'purchase_returns', column: 'warehouseId' }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_return_lines',
        column: col('lineTotal', 'numeric', {
          notNull: true,
          default: lit('0'),
          codecRef: { codecId: 'pg/numeric-bignumber@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_return_lines',
        column: col('taxAmount', 'numeric', {
          notNull: true,
          default: lit('0'),
          codecRef: { codecId: 'pg/numeric-bignumber@1' },
        }),
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'purchase_return_lines',
        column: 'branchId',
        type: 'uuid',
      }),
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'purchase_return_lines',
        column: 'updatedAt',
        type: 'timestamptz(3)',
        temporaryDefault: sql`'epoch'`,
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'purchase_return_lines',
        column: 'warehouseId',
        type: 'uuid',
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_return_lines',
        index: 'purchase_return_lines_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_return_lines',
        index: 'purchase_return_lines_branchId_warehouseId_idx_8b711d79',
        columns: ['branchId', 'warehouseId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_return_lines',
        foreignKey: {
          name: 'purchase_return_lines_branchId_warehouseId_fkey',
          columns: ['branchId', 'warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['branchId', 'id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_return_lines',
        foreignKey: {
          name: 'purchase_return_lines_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
