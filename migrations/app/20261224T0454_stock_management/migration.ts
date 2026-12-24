#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/494a38f147d508c268126a46466dce1770d0becda840159cd8b1db97a81b9595/contract';
import startContract from '../../snapshots/494a38f147d508c268126a46466dce1770d0becda840159cd8b1db97a81b9595/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/7d60394ba0f06081fd54821640cbaf81f30f2ed251ee8613745b61f08c4ebd14/contract';
import endContract from '../../snapshots/7d60394ba0f06081fd54821640cbaf81f30f2ed251ee8613745b61f08c4ebd14/contract.json' with { type: 'json' };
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

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'inventory_adjustment_lines',
        columns: [
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryAdjustmentId', 'uuid', {
            notNull: true,
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('locationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lotId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantityChange', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('remarks', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('totalCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('unitCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('uomId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_adjustments',
        columns: [
          col('adjustmentDate', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('adjustmentNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('branchId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('confirmedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('postedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('postedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('reason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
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
            'inventory_adjustments_status_check_567e6415',
            sql`"status" IN ('DRAFT', 'CONFIRMED', 'POSTED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_issue_lines',
        columns: [
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryIssueId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('locationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lotId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantity', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('totalCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('unitCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('uomId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_issues',
        columns: [
          col('branchId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('confirmedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('costCenterId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('issueDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('issueNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('postedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('postedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('reason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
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
            'inventory_issues_status_check_567e6415',
            sql`"status" IN ('DRAFT', 'CONFIRMED', 'POSTED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_lots',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expiryDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lotNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('manufactureDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('remarks', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('AVAILABLE'),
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
            'inventory_lots_status_check_bfa1bb7c',
            sql`"status" IN ('AVAILABLE', 'QUARANTINE', 'EXPIRED', 'BLOCKED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_receipt_lines',
        columns: [
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryReceiptId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('locationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lotId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantity', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('totalCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('unitCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('uomId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_receipts',
        columns: [
          col('branchId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('confirmedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('postedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('postedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('receiptDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('receiptNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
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
            'inventory_receipts_status_check_567e6415',
            sql`"status" IN ('DRAFT', 'CONFIRMED', 'POSTED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_reservations',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('consumedQuantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('locationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lotId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('releasedQuantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('reservedQuantity', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('sourceId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('sourceLineId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('sourceType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('ACTIVE'),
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
            'inventory_reservations_sourceType_check_f5277efe',
            sql`"sourceType" IN ('SALES_ORDER', 'PRODUCTION_ORDER', 'INVENTORY_ISSUE', 'INVENTORY_TRANSFER', 'PURCHASE_RETURN')`,
          ),
          checkExpression(
            'inventory_reservations_status_check_3c4f6662',
            sql`"status" IN ('ACTIVE', 'PARTIALLY_RELEASED', 'RELEASED', 'CONSUMED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_serials',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('locationId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('lotId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('serialNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('IN_STOCK'),
            codecRef: { codecId: 'pg/text@1' },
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
            'inventory_serials_status_check_dcc47235',
            sql`"status" IN ('IN_STOCK', 'RESERVED', 'ISSUED', 'IN_TRANSIT', 'DAMAGED', 'RETURNED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_stock_balances',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('locationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lotId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantityOnHand', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('quantityReserved', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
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
        table: 'inventory_transfer_lines',
        columns: [
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('fromLocationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryTransferId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('lotId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantity', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('receivedQuantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('toLocationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('unitCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('uomId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'inventory_transfers',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('confirmedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('fromBranchId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('fromWarehouseId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('postedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('postedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('receivedDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('toBranchId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('toWarehouseId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('transferDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('transferNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'inventory_transfers_status_check_f2a0193e',
            sql`"status" IN ('DRAFT', 'CONFIRMED', 'IN_TRANSIT', 'RECEIVED', 'POSTED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'stock_opname_lines',
        columns: [
          col('countedQuantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('locationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lotId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('remarks', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('stockOpnameId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('systemQuantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('unitCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('uomId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('varianceQuantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'stock_opnames',
        columns: [
          col('branchId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('opnameDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('opnameNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('postedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('postedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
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
            'stock_opnames_status_check_d01cf3db',
            sql`"status" IN ('DRAFT', 'COUNTING', 'REVIEWED', 'POSTED', 'CANCELLED')`,
          ),
        ],
      }),
      this.addColumn({
        schema: 'public',
        table: 'InventoryCostTransaction',
        column: col('locationId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'InventoryCostTransaction',
        column: col('lotId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'InventoryCostTransaction',
        column: col('serialId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_adjustment_lines',
        constraint: 'iadl_adj_line_uq',
        columns: ['inventoryAdjustmentId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_adjustments',
        constraint: 'iadj_co_num_uq',
        columns: ['companyId', 'adjustmentNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_issue_lines',
        constraint: 'iisl_iss_line_uq',
        columns: ['inventoryIssueId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_issues',
        constraint: 'iiss_co_num_uq',
        columns: ['companyId', 'issueNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_lots',
        constraint: 'ilot_co_item_lot_uq',
        columns: ['companyId', 'inventoryItemId', 'lotNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_receipt_lines',
        constraint: 'ircl_rcp_line_uq',
        columns: ['inventoryReceiptId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_receipts',
        constraint: 'ircp_co_num_uq',
        columns: ['companyId', 'receiptNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_serials',
        constraint: 'iser_co_item_sn_uq',
        columns: ['companyId', 'inventoryItemId', 'serialNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_stock_balances',
        constraint: 'isb_item_wh_loc_lot_uq',
        columns: ['companyId', 'inventoryItemId', 'warehouseId', 'locationId', 'lotId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_transfer_lines',
        constraint: 'itrl_trf_line_uq',
        columns: ['inventoryTransferId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'inventory_transfers',
        constraint: 'itrf_co_num_uq',
        columns: ['companyId', 'transferNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'stock_opname_lines',
        constraint: 'sopl_opn_line_uq',
        columns: ['stockOpnameId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'stock_opnames',
        constraint: 'sopn_co_num_uq',
        columns: ['companyId', 'opnameNumber'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryCostTransaction',
        index: 'InventoryCostTransaction_locationId_idx_7aae3038',
        columns: ['locationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryCostTransaction',
        index: 'InventoryCostTransaction_lotId_idx_89e2b884',
        columns: ['lotId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'InventoryCostTransaction',
        index: 'InventoryCostTransaction_serialId_idx_366b8b65',
        columns: ['serialId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_adjustment_lines',
        index: 'inventory_adjustment_lines_inventoryAdjustmentId_idx_534d84da',
        columns: ['inventoryAdjustmentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_adjustment_lines',
        index: 'inventory_adjustment_lines_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_adjustment_lines',
        index: 'inventory_adjustment_lines_locationId_idx_7aae3038',
        columns: ['locationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_adjustment_lines',
        index: 'inventory_adjustment_lines_lotId_idx_89e2b884',
        columns: ['lotId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_adjustment_lines',
        index: 'inventory_adjustment_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_adjustments',
        index: 'iadj_co_dt_st_idx',
        columns: ['companyId', 'adjustmentDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_adjustments',
        index: 'inventory_adjustments_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_adjustments',
        index: 'inventory_adjustments_branchId_warehouseId_idx_8b711d79',
        columns: ['branchId', 'warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_adjustments',
        index: 'inventory_adjustments_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issue_lines',
        index: 'inventory_issue_lines_inventoryIssueId_idx_925a28c7',
        columns: ['inventoryIssueId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issue_lines',
        index: 'inventory_issue_lines_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issue_lines',
        index: 'inventory_issue_lines_locationId_idx_7aae3038',
        columns: ['locationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issue_lines',
        index: 'inventory_issue_lines_lotId_idx_89e2b884',
        columns: ['lotId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issue_lines',
        index: 'inventory_issue_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issues',
        index: 'iiss_co_dt_st_idx',
        columns: ['companyId', 'issueDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issues',
        index: 'inventory_issues_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issues',
        index: 'inventory_issues_branchId_warehouseId_idx_8b711d79',
        columns: ['branchId', 'warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issues',
        index: 'inventory_issues_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issues',
        index: 'inventory_issues_costCenterId_idx_a7546a54',
        columns: ['costCenterId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_lots',
        index: 'ilot_co_exp_st_idx',
        columns: ['companyId', 'expiryDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_lots',
        index: 'inventory_lots_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_lots',
        index: 'inventory_lots_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipt_lines',
        index: 'inventory_receipt_lines_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipt_lines',
        index: 'inventory_receipt_lines_inventoryReceiptId_idx_5c394a1b',
        columns: ['inventoryReceiptId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipt_lines',
        index: 'inventory_receipt_lines_locationId_idx_7aae3038',
        columns: ['locationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipt_lines',
        index: 'inventory_receipt_lines_lotId_idx_89e2b884',
        columns: ['lotId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipt_lines',
        index: 'inventory_receipt_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipts',
        index: 'inventory_receipts_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipts',
        index: 'inventory_receipts_branchId_warehouseId_idx_8b711d79',
        columns: ['branchId', 'warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipts',
        index: 'inventory_receipts_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipts',
        index: 'ircp_co_dt_st_idx',
        columns: ['companyId', 'receiptDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_reservations',
        index: 'inventory_reservations_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_reservations',
        index: 'inventory_reservations_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_reservations',
        index: 'inventory_reservations_locationId_idx_7aae3038',
        columns: ['locationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_reservations',
        index: 'inventory_reservations_lotId_idx_89e2b884',
        columns: ['lotId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_reservations',
        index: 'inventory_reservations_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_reservations',
        index: 'ires_co_item_wh_st_idx',
        columns: ['companyId', 'inventoryItemId', 'warehouseId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_reservations',
        index: 'ires_co_src_idx',
        columns: ['companyId', 'sourceType', 'sourceId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_serials',
        index: 'inventory_serials_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_serials',
        index: 'inventory_serials_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_serials',
        index: 'inventory_serials_locationId_idx_7aae3038',
        columns: ['locationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_serials',
        index: 'inventory_serials_lotId_idx_89e2b884',
        columns: ['lotId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_serials',
        index: 'inventory_serials_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_serials',
        index: 'iser_co_wh_st_idx',
        columns: ['companyId', 'warehouseId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_stock_balances',
        index: 'inventory_stock_balances_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_stock_balances',
        index: 'inventory_stock_balances_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_stock_balances',
        index: 'inventory_stock_balances_locationId_idx_7aae3038',
        columns: ['locationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_stock_balances',
        index: 'inventory_stock_balances_lotId_idx_89e2b884',
        columns: ['lotId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_stock_balances',
        index: 'inventory_stock_balances_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_stock_balances',
        index: 'isb_co_item_idx',
        columns: ['companyId', 'inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_stock_balances',
        index: 'isb_co_wh_loc_idx',
        columns: ['companyId', 'warehouseId', 'locationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_transfer_lines',
        index: 'inventory_transfer_lines_fromLocationId_idx_b4e88e40',
        columns: ['fromLocationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_transfer_lines',
        index: 'inventory_transfer_lines_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_transfer_lines',
        index: 'inventory_transfer_lines_inventoryTransferId_idx_d3b4bbf4',
        columns: ['inventoryTransferId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_transfer_lines',
        index: 'inventory_transfer_lines_lotId_idx_89e2b884',
        columns: ['lotId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_transfer_lines',
        index: 'inventory_transfer_lines_toLocationId_idx_d9ceb078',
        columns: ['toLocationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_transfer_lines',
        index: 'inventory_transfer_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_transfers',
        index: 'inventory_transfers_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_transfers',
        index: 'inventory_transfers_fromBranchId_fromWarehouseId_idx_5365698a',
        columns: ['fromBranchId', 'fromWarehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_transfers',
        index: 'inventory_transfers_fromBranchId_idx_4f52c156',
        columns: ['fromBranchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_transfers',
        index: 'inventory_transfers_toBranchId_idx_b094ca97',
        columns: ['toBranchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_transfers',
        index: 'inventory_transfers_toBranchId_toWarehouseId_idx_18204faf',
        columns: ['toBranchId', 'toWarehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_transfers',
        index: 'itrf_co_dt_st_idx',
        columns: ['companyId', 'transferDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'stock_opname_lines',
        index: 'stock_opname_lines_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'stock_opname_lines',
        index: 'stock_opname_lines_locationId_idx_7aae3038',
        columns: ['locationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'stock_opname_lines',
        index: 'stock_opname_lines_lotId_idx_89e2b884',
        columns: ['lotId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'stock_opname_lines',
        index: 'stock_opname_lines_stockOpnameId_idx_c150daf6',
        columns: ['stockOpnameId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'stock_opname_lines',
        index: 'stock_opname_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'stock_opnames',
        index: 'sopn_co_dt_st_idx',
        columns: ['companyId', 'opnameDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'stock_opnames',
        index: 'stock_opnames_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'stock_opnames',
        index: 'stock_opnames_branchId_warehouseId_idx_8b711d79',
        columns: ['branchId', 'warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'stock_opnames',
        index: 'stock_opnames_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'InventoryCostTransaction',
        foreignKey: {
          name: 'InventoryCostTransaction_locationId_fkey',
          columns: ['locationId'],
          references: { schema: 'public', table: 'warehouse_locations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_adjustment_lines',
        foreignKey: {
          name: 'inventory_adjustment_lines_inventoryAdjustmentId_fkey',
          columns: ['inventoryAdjustmentId'],
          references: { schema: 'public', table: 'inventory_adjustments', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_adjustment_lines',
        foreignKey: {
          name: 'inventory_adjustment_lines_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_adjustment_lines',
        foreignKey: {
          name: 'inventory_adjustment_lines_locationId_fkey',
          columns: ['locationId'],
          references: { schema: 'public', table: 'warehouse_locations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_adjustment_lines',
        foreignKey: {
          name: 'inventory_adjustment_lines_lotId_fkey',
          columns: ['lotId'],
          references: { schema: 'public', table: 'inventory_lots', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_adjustment_lines',
        foreignKey: {
          name: 'inventory_adjustment_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_adjustments',
        foreignKey: {
          name: 'inventory_adjustments_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_adjustments',
        foreignKey: {
          name: 'inventory_adjustments_branchId_warehouseId_fkey',
          columns: ['branchId', 'warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['branchId', 'id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_adjustments',
        foreignKey: {
          name: 'inventory_adjustments_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_issue_lines',
        foreignKey: {
          name: 'inventory_issue_lines_inventoryIssueId_fkey',
          columns: ['inventoryIssueId'],
          references: { schema: 'public', table: 'inventory_issues', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_issue_lines',
        foreignKey: {
          name: 'inventory_issue_lines_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_issue_lines',
        foreignKey: {
          name: 'inventory_issue_lines_locationId_fkey',
          columns: ['locationId'],
          references: { schema: 'public', table: 'warehouse_locations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_issue_lines',
        foreignKey: {
          name: 'inventory_issue_lines_lotId_fkey',
          columns: ['lotId'],
          references: { schema: 'public', table: 'inventory_lots', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_issue_lines',
        foreignKey: {
          name: 'inventory_issue_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_issues',
        foreignKey: {
          name: 'inventory_issues_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_issues',
        foreignKey: {
          name: 'inventory_issues_branchId_warehouseId_fkey',
          columns: ['branchId', 'warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['branchId', 'id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_issues',
        foreignKey: {
          name: 'inventory_issues_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_issues',
        foreignKey: {
          name: 'inventory_issues_costCenterId_fkey',
          columns: ['costCenterId'],
          references: { schema: 'public', table: 'cost_centers', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_lots',
        foreignKey: {
          name: 'inventory_lots_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_lots',
        foreignKey: {
          name: 'inventory_lots_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'InventoryCostTransaction',
        foreignKey: {
          name: 'InventoryCostTransaction_lotId_fkey',
          columns: ['lotId'],
          references: { schema: 'public', table: 'inventory_lots', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_receipt_lines',
        foreignKey: {
          name: 'inventory_receipt_lines_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_receipt_lines',
        foreignKey: {
          name: 'inventory_receipt_lines_inventoryReceiptId_fkey',
          columns: ['inventoryReceiptId'],
          references: { schema: 'public', table: 'inventory_receipts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_receipt_lines',
        foreignKey: {
          name: 'inventory_receipt_lines_locationId_fkey',
          columns: ['locationId'],
          references: { schema: 'public', table: 'warehouse_locations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_receipt_lines',
        foreignKey: {
          name: 'inventory_receipt_lines_lotId_fkey',
          columns: ['lotId'],
          references: { schema: 'public', table: 'inventory_lots', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_receipt_lines',
        foreignKey: {
          name: 'inventory_receipt_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_receipts',
        foreignKey: {
          name: 'inventory_receipts_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_receipts',
        foreignKey: {
          name: 'inventory_receipts_branchId_warehouseId_fkey',
          columns: ['branchId', 'warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['branchId', 'id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_receipts',
        foreignKey: {
          name: 'inventory_receipts_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_reservations',
        foreignKey: {
          name: 'inventory_reservations_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_reservations',
        foreignKey: {
          name: 'inventory_reservations_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_reservations',
        foreignKey: {
          name: 'inventory_reservations_locationId_fkey',
          columns: ['locationId'],
          references: { schema: 'public', table: 'warehouse_locations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_reservations',
        foreignKey: {
          name: 'inventory_reservations_lotId_fkey',
          columns: ['lotId'],
          references: { schema: 'public', table: 'inventory_lots', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_reservations',
        foreignKey: {
          name: 'inventory_reservations_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_serials',
        foreignKey: {
          name: 'inventory_serials_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_serials',
        foreignKey: {
          name: 'inventory_serials_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_serials',
        foreignKey: {
          name: 'inventory_serials_locationId_fkey',
          columns: ['locationId'],
          references: { schema: 'public', table: 'warehouse_locations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_serials',
        foreignKey: {
          name: 'inventory_serials_lotId_fkey',
          columns: ['lotId'],
          references: { schema: 'public', table: 'inventory_lots', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_serials',
        foreignKey: {
          name: 'inventory_serials_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'InventoryCostTransaction',
        foreignKey: {
          name: 'InventoryCostTransaction_serialId_fkey',
          columns: ['serialId'],
          references: { schema: 'public', table: 'inventory_serials', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_stock_balances',
        foreignKey: {
          name: 'inventory_stock_balances_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_stock_balances',
        foreignKey: {
          name: 'inventory_stock_balances_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_stock_balances',
        foreignKey: {
          name: 'inventory_stock_balances_locationId_fkey',
          columns: ['locationId'],
          references: { schema: 'public', table: 'warehouse_locations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_stock_balances',
        foreignKey: {
          name: 'inventory_stock_balances_lotId_fkey',
          columns: ['lotId'],
          references: { schema: 'public', table: 'inventory_lots', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_stock_balances',
        foreignKey: {
          name: 'inventory_stock_balances_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_transfer_lines',
        foreignKey: {
          name: 'inventory_transfer_lines_fromLocationId_fkey',
          columns: ['fromLocationId'],
          references: { schema: 'public', table: 'warehouse_locations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_transfer_lines',
        foreignKey: {
          name: 'inventory_transfer_lines_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_transfer_lines',
        foreignKey: {
          name: 'inventory_transfer_lines_inventoryTransferId_fkey',
          columns: ['inventoryTransferId'],
          references: { schema: 'public', table: 'inventory_transfers', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_transfer_lines',
        foreignKey: {
          name: 'inventory_transfer_lines_lotId_fkey',
          columns: ['lotId'],
          references: { schema: 'public', table: 'inventory_lots', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_transfer_lines',
        foreignKey: {
          name: 'inventory_transfer_lines_toLocationId_fkey',
          columns: ['toLocationId'],
          references: { schema: 'public', table: 'warehouse_locations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_transfer_lines',
        foreignKey: {
          name: 'inventory_transfer_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_transfers',
        foreignKey: {
          name: 'inventory_transfers_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_transfers',
        foreignKey: {
          name: 'inventory_transfers_fromBranchId_fromWarehouseId_fkey',
          columns: ['fromBranchId', 'fromWarehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['branchId', 'id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_transfers',
        foreignKey: {
          name: 'inventory_transfers_fromBranchId_fkey',
          columns: ['fromBranchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_transfers',
        foreignKey: {
          name: 'inventory_transfers_toBranchId_fkey',
          columns: ['toBranchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_transfers',
        foreignKey: {
          name: 'inventory_transfers_toBranchId_toWarehouseId_fkey',
          columns: ['toBranchId', 'toWarehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['branchId', 'id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'stock_opname_lines',
        foreignKey: {
          name: 'stock_opname_lines_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'stock_opname_lines',
        foreignKey: {
          name: 'stock_opname_lines_locationId_fkey',
          columns: ['locationId'],
          references: { schema: 'public', table: 'warehouse_locations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'stock_opname_lines',
        foreignKey: {
          name: 'stock_opname_lines_lotId_fkey',
          columns: ['lotId'],
          references: { schema: 'public', table: 'inventory_lots', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'stock_opname_lines',
        foreignKey: {
          name: 'stock_opname_lines_stockOpnameId_fkey',
          columns: ['stockOpnameId'],
          references: { schema: 'public', table: 'stock_opnames', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'stock_opname_lines',
        foreignKey: {
          name: 'stock_opname_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'stock_opnames',
        foreignKey: {
          name: 'stock_opnames_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'stock_opnames',
        foreignKey: {
          name: 'stock_opnames_branchId_warehouseId_fkey',
          columns: ['branchId', 'warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['branchId', 'id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'stock_opnames',
        foreignKey: {
          name: 'stock_opnames_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
