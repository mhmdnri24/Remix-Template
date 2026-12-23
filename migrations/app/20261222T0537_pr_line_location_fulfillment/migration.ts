#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0f95ab21d0a5dd6c3e900368924719b8812d2e9ad16ce1744544e7351ac1ee9b/contract';
import startContract from '../../snapshots/0f95ab21d0a5dd6c3e900368924719b8812d2e9ad16ce1744544e7351ac1ee9b/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c1317e068eb369881a5cae078983d4aba1d54f1ff37e0c185a74a6083e2ef795/contract';
import endContract from '../../snapshots/c1317e068eb369881a5cae078983d4aba1d54f1ff37e0c185a74a6083e2ef795/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'purchase_order_lines',
        column: col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_order_lines',
        column: col('warehouseId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_request_lines',
        column: col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_request_lines',
        column: col('cancelReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_request_lines',
        column: col('cancelledAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_request_lines',
        column: col('cancelledById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_request_lines',
        column: col('cancelledQuantity', 'numeric', {
          notNull: true,
          default: lit('0'),
          codecRef: { codecId: 'pg/numeric-bignumber@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_request_lines',
        column: col('fulfillmentStatus', 'text', {
          notNull: true,
          default: lit('OPEN'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_request_lines',
        column: col('warehouseId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisition_lines',
        column: col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisition_lines',
        column: col('warehouseId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisition_request_lines',
        column: col('cancelReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisition_request_lines',
        column: col('cancelledAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisition_request_lines',
        column: col('cancelledById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'purchase_request_lines',
        constraint: 'purchase_request_lines_fulfillmentStatus_check_ea7a01af',
        expression: sql`"fulfillmentStatus" IN ('OPEN', 'PARTIALLY_ALLOCATED', 'CLOSED', 'CANCELLED')`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_lines',
        index: 'purchase_order_lines_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_lines',
        index: 'purchase_order_lines_branchId_warehouseId_idx_8b711d79',
        columns: ['branchId', 'warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_request_lines',
        index: 'purchase_request_lines_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_request_lines',
        index: 'purchase_request_lines_branchId_warehouseId_idx_8b711d79',
        columns: ['branchId', 'warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_lines',
        index: 'purchase_requisition_lines_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_lines',
        index: 'purchase_requisition_lines_branchId_warehouseId_idx_8b711d79',
        columns: ['branchId', 'warehouseId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_lines',
        foreignKey: {
          name: 'purchase_order_lines_branchId_warehouseId_fkey',
          columns: ['branchId', 'warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['branchId', 'id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_lines',
        foreignKey: {
          name: 'purchase_order_lines_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_request_lines',
        foreignKey: {
          name: 'purchase_request_lines_branchId_warehouseId_fkey',
          columns: ['branchId', 'warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['branchId', 'id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_request_lines',
        foreignKey: {
          name: 'purchase_request_lines_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_lines',
        foreignKey: {
          name: 'purchase_requisition_lines_branchId_warehouseId_fkey',
          columns: ['branchId', 'warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['branchId', 'id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_lines',
        foreignKey: {
          name: 'purchase_requisition_lines_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
