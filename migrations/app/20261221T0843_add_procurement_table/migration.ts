#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/69f947be3e28b74b55037fe549b0255338f727bfe0c7bb743818ef6289e290c2/contract';
import endContract from '../../snapshots/69f947be3e28b74b55037fe549b0255338f727bfe0c7bb743818ef6289e290c2/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/cf3c44601d4df4ea661fa097bcd9d7260784244f498eb6a6454f6b1baacb7377/contract';
import startContract from '../../snapshots/cf3c44601d4df4ea661fa097bcd9d7260784244f498eb6a6454f6b1baacb7377/contract.json' with { type: 'json' };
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
        table: 'purchase_order_amendment_lines',
        columns: [
          col('amendmentId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('changeReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('newQuantity', 'numeric', { codecRef: { codecId: 'pg/numeric-bignumber@1' } }),
          col('newRequiredDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('newUnitPrice', 'numeric', { codecRef: { codecId: 'pg/numeric-bignumber@1' } }),
          col('previousQuantity', 'numeric', { codecRef: { codecId: 'pg/numeric-bignumber@1' } }),
          col('previousRequiredDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('previousUnitPrice', 'numeric', { codecRef: { codecId: 'pg/numeric-bignumber@1' } }),
          col('purchaseOrderLineId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_order_amendments',
        columns: [
          col('amendmentDate', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('amendmentNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('appliedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('approvedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('approvedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('purchaseOrderId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('reason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('revisionNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('submittedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'purchase_order_amendments_status_check_ac922ddc',
            sql`"status" IN ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'APPLIED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_order_lines',
        columns: [
          col('accountId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('discountAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('lineTotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('purchaseOrderId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantity', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('quotationLineId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('receivedQuantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('requiredDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('requisitionLineId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('returnedQuantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('OPEN'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('taxAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('taxCodeId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('unitPrice', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('uomId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'purchase_order_lines_status_check_c1ff6c43',
            sql`"status" IN ('OPEN', 'PARTIALLY_PROCESSED', 'COMPLETED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_orders',
        columns: [
          col('approvedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('approvedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('costCenterId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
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
          col('exchangeRate', 'numeric', {
            notNull: true,
            default: lit('1'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('expectedDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('freightAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('grandTotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('orderDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('orderNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('paymentTermId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('shippingMethodId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('submittedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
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
          col('vendorQuotationId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('warehouseId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'purchase_orders_status_check_e49100e9',
            sql`"status" IN ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'PARTIALLY_RECEIVED', 'RECEIVED', 'CLOSED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_receipt_lines',
        columns: [
          col('acceptedQuantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('locationId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('purchaseOrderLineId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('purchaseReceiptId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('receivedQuantity', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('rejectedQuantity', 'numeric', {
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
        table: 'purchase_receipts',
        columns: [
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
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
          col('purchaseOrderId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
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
          col('vendorDeliveryRef', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('vendorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('warehouseId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'purchase_receipts_status_check_567e6415',
            sql`"status" IN ('DRAFT', 'CONFIRMED', 'POSTED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_request_lines',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('estimatedAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('estimatedUnitCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('purchaseRequestId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantity', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('requiredDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('OPEN'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('uomId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'purchase_request_lines_status_check_c1ff6c43',
            sql`"status" IN ('OPEN', 'PARTIALLY_PROCESSED', 'COMPLETED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_requests',
        columns: [
          col('approvedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('approvedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('costCenterId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('requestDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('requestNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('requestedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('requiredDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('submittedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'purchase_requests_status_check_03fcc834',
            sql`"status" IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'CONVERTED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_requisition_lines',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('estimatedAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('estimatedUnitCost', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('purchaseRequisitionId', 'uuid', {
            notNull: true,
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('quantity', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('requiredDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('OPEN'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('uomId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'purchase_requisition_lines_status_check_c1ff6c43',
            sql`"status" IN ('OPEN', 'PARTIALLY_PROCESSED', 'COMPLETED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_requisition_request_lines',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantity', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('requestLineId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('requisitionLineId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_requisitions',
        columns: [
          col('approvedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('approvedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('costCenterId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('requiredDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('requisitionDate', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('requisitionNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('submittedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'purchase_requisitions_status_check_f37968a6',
            sql`"status" IN ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'PARTIALLY_CONVERTED', 'CONVERTED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_return_lines',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('purchaseOrderLineId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('purchaseReceiptLineId', 'uuid', {
            notNull: true,
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('purchaseReturnId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('quantity', 'numeric', {
            notNull: true,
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
        table: 'purchase_returns',
        columns: [
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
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
          col('purchaseOrderId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('reason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('returnDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('returnNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('DRAFT'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('vendorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('warehouseId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'purchase_returns_status_check_567e6415',
            sql`"status" IN ('DRAFT', 'CONFIRMED', 'POSTED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'quotation_comparison_lines',
        columns: [
          col('comparisonId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('evaluatedAmount', 'numeric', { codecRef: { codecId: 'pg/numeric-bignumber@1' } }),
          col('evaluatedUnitPrice', 'numeric', { codecRef: { codecId: 'pg/numeric-bignumber@1' } }),
          col('evaluationRemarks', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isSelected', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('requisitionLineId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('vendorQuotationLineId', 'uuid', {
            notNull: true,
            codecRef: { codecId: 'pg/uuid@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'quotation_comparisons',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('comparisonDate', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('comparisonNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('requisitionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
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
            'quotation_comparisons_status_check_ca26b936',
            sql`"status" IN ('DRAFT', 'COMPLETED', 'APPROVED', 'REJECTED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'request_for_quotation_lines',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('inventoryItemId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('lineNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('quantity', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('requiredDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('requisitionLineId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('rfqId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('uomId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'request_for_quotation_vendors',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('invitedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('remarks', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('respondedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('rfqId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('sentAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('INVITED'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('vendorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('viewedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'request_for_quotation_vendors_status_check_7c097387',
            sql`"status" IN ('INVITED', 'SENT', 'VIEWED', 'RESPONDED', 'DECLINED', 'EXPIRED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'request_for_quotations',
        columns: [
          col('closingDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('rfqDate', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('rfqNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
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
            'request_for_quotations_status_check_ee9e7298',
            sql`"status" IN ('DRAFT', 'SENT', 'PARTIALLY_RESPONDED', 'RESPONDED', 'CLOSED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'vendor_quotation_lines',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('deliveryDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('description', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('discountAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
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
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('remarks', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('rfqLineId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('taxAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('unitPrice', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('uomId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('vendorQuotationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'vendor_quotations',
        columns: [
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currencyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('deliveryDays', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('discountTotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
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
          col('paymentTermId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('quotationDate', 'date', {
            notNull: true,
            codecRef: { codecId: 'pg/date-string@1' },
          }),
          col('quotationNumber', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('rfqId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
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
          col('validUntil', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
          col('vendorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('vendorReference', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'vendor_quotations_status_check_2694d0fc',
            sql`"status" IN ('DRAFT', 'SUBMITTED', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED')`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_order_amendment_lines',
        constraint: 'purchase_order_amendment_lines_amendmentId_lineNumber_key',
        columns: ['amendmentId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_order_amendments',
        constraint: 'purchase_order_amendments_companyId_amendmentNumber_key',
        columns: ['companyId', 'amendmentNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_order_amendments',
        constraint: 'purchase_order_amendments_purchaseOrderId_revisionNumber_key',
        columns: ['purchaseOrderId', 'revisionNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_order_lines',
        constraint: 'purchase_order_lines_purchaseOrderId_lineNumber_key',
        columns: ['purchaseOrderId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_orders',
        constraint: 'purchase_orders_companyId_orderNumber_key',
        columns: ['companyId', 'orderNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_receipt_lines',
        constraint: 'purchase_receipt_lines_purchaseReceiptId_lineNumber_key',
        columns: ['purchaseReceiptId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_receipts',
        constraint: 'purchase_receipts_companyId_receiptNumber_key',
        columns: ['companyId', 'receiptNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_request_lines',
        constraint: 'purchase_request_lines_purchaseRequestId_lineNumber_key',
        columns: ['purchaseRequestId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_requests',
        constraint: 'purchase_requests_companyId_requestNumber_key',
        columns: ['companyId', 'requestNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_requisition_lines',
        constraint: 'purchase_requisition_lines_purchaseRequisitionId_lineNumber_key',
        columns: ['purchaseRequisitionId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_requisition_request_lines',
        constraint: 'pr_req_line_source_uq',
        columns: ['requisitionLineId', 'requestLineId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_requisitions',
        constraint: 'purchase_requisitions_companyId_requisitionNumber_key',
        columns: ['companyId', 'requisitionNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_return_lines',
        constraint: 'purchase_return_lines_purchaseReturnId_lineNumber_key',
        columns: ['purchaseReturnId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_returns',
        constraint: 'purchase_returns_companyId_returnNumber_key',
        columns: ['companyId', 'returnNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'quotation_comparisons',
        constraint: 'quotation_comparisons_companyId_comparisonNumber_key',
        columns: ['companyId', 'comparisonNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'request_for_quotation_lines',
        constraint: 'request_for_quotation_lines_rfqId_lineNumber_key',
        columns: ['rfqId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'request_for_quotation_vendors',
        constraint: 'request_for_quotation_vendors_rfqId_vendorId_key',
        columns: ['rfqId', 'vendorId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'request_for_quotations',
        constraint: 'request_for_quotations_companyId_rfqNumber_key',
        columns: ['companyId', 'rfqNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'vendor_quotation_lines',
        constraint: 'vendor_quotation_lines_vendorQuotationId_lineNumber_key',
        columns: ['vendorQuotationId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'vendor_quotations',
        constraint: 'vendor_quotations_companyId_quotationNumber_key',
        columns: ['companyId', 'quotationNumber'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_amendment_lines',
        index: 'purchase_order_amendment_lines_amendmentId_idx_482fafe1',
        columns: ['amendmentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_amendment_lines',
        index: 'purchase_order_amendment_lines_purchaseOrderLineId_idx_0b6b66fb',
        columns: ['purchaseOrderLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_amendments',
        index: 'purchase_order_amendments_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_amendments',
        index: 'purchase_order_amendments_purchaseOrderId_idx_3e3a8c45',
        columns: ['purchaseOrderId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_amendments',
        index: 'purchase_order_amendments_purchaseOrderId_status_idx_82c41ca9',
        columns: ['purchaseOrderId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_lines',
        index: 'purchase_order_lines_accountId_idx_cbfb3085',
        columns: ['accountId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_lines',
        index: 'purchase_order_lines_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_lines',
        index: 'purchase_order_lines_purchaseOrderId_idx_3e3a8c45',
        columns: ['purchaseOrderId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_lines',
        index: 'purchase_order_lines_quotationLineId_idx_be800166',
        columns: ['quotationLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_lines',
        index: 'purchase_order_lines_requisitionLineId_idx_94fa5fd3',
        columns: ['requisitionLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_lines',
        index: 'purchase_order_lines_taxCodeId_idx_5c262fd4',
        columns: ['taxCodeId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_lines',
        index: 'purchase_order_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_companyId_orderDate_status_idx_1231ad7c',
        columns: ['companyId', 'orderDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_companyId_vendorId_orderDate_idx_998c98d3',
        columns: ['companyId', 'vendorId', 'orderDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_costCenterId_idx_a7546a54',
        columns: ['costCenterId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_currencyId_idx_807c74e9',
        columns: ['currencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_paymentTermId_idx_a2b54c11',
        columns: ['paymentTermId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_shippingMethodId_idx_bd10075d',
        columns: ['shippingMethodId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_vendorId_idx_95bbe6fd',
        columns: ['vendorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_vendorQuotationId_idx_a81b069e',
        columns: ['vendorQuotationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipt_lines',
        index: 'purchase_receipt_lines_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipt_lines',
        index: 'purchase_receipt_lines_locationId_idx_7aae3038',
        columns: ['locationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipt_lines',
        index: 'purchase_receipt_lines_purchaseOrderLineId_idx_0b6b66fb',
        columns: ['purchaseOrderLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipt_lines',
        index: 'purchase_receipt_lines_purchaseReceiptId_idx_ffe25907',
        columns: ['purchaseReceiptId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipt_lines',
        index: 'purchase_receipt_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipts',
        index: 'purchase_receipts_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipts',
        index: 'purchase_receipts_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipts',
        index: 'purchase_receipts_companyId_receiptDate_status_idx_e6385c11',
        columns: ['companyId', 'receiptDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipts',
        index: 'purchase_receipts_purchaseOrderId_idx_3e3a8c45',
        columns: ['purchaseOrderId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipts',
        index: 'purchase_receipts_vendorId_idx_95bbe6fd',
        columns: ['vendorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipts',
        index: 'purchase_receipts_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_request_lines',
        index: 'purchase_request_lines_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_request_lines',
        index: 'purchase_request_lines_purchaseRequestId_idx_ef366078',
        columns: ['purchaseRequestId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_request_lines',
        index: 'purchase_request_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requests',
        index: 'purchase_requests_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requests',
        index: 'purchase_requests_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requests',
        index: 'purchase_requests_companyId_requestDate_status_idx_0d5be8d3',
        columns: ['companyId', 'requestDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requests',
        index: 'purchase_requests_companyId_requiredDate_idx_78e157ff',
        columns: ['companyId', 'requiredDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requests',
        index: 'purchase_requests_costCenterId_idx_a7546a54',
        columns: ['costCenterId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_lines',
        index: 'purchase_requisition_lines_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_lines',
        index: 'purchase_requisition_lines_purchaseRequisitionId_idx_6f597228',
        columns: ['purchaseRequisitionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_lines',
        index: 'purchase_requisition_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_request_lines',
        index: 'pr_req_line_idx',
        columns: ['requisitionLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_request_lines',
        index: 'pr_req_source_idx',
        columns: ['requestLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisitions',
        index: 'pr_req_company_date_status_idx',
        columns: ['companyId', 'requisitionDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisitions',
        index: 'purchase_requisitions_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisitions',
        index: 'purchase_requisitions_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisitions',
        index: 'purchase_requisitions_costCenterId_idx_a7546a54',
        columns: ['costCenterId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_return_lines',
        index: 'purchase_return_lines_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_return_lines',
        index: 'purchase_return_lines_purchaseOrderLineId_idx_0b6b66fb',
        columns: ['purchaseOrderLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_return_lines',
        index: 'purchase_return_lines_purchaseReceiptLineId_idx_b310cc6e',
        columns: ['purchaseReceiptLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_return_lines',
        index: 'purchase_return_lines_purchaseReturnId_idx_4d04195c',
        columns: ['purchaseReturnId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_return_lines',
        index: 'purchase_return_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_returns',
        index: 'purchase_returns_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_returns',
        index: 'purchase_returns_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_returns',
        index: 'purchase_returns_companyId_returnDate_status_idx_90e987b3',
        columns: ['companyId', 'returnDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_returns',
        index: 'purchase_returns_purchaseOrderId_idx_3e3a8c45',
        columns: ['purchaseOrderId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_returns',
        index: 'purchase_returns_vendorId_idx_95bbe6fd',
        columns: ['vendorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_returns',
        index: 'purchase_returns_warehouseId_idx_8ff93e70',
        columns: ['warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'quotation_comparison_lines',
        index: 'quotation_comparison_lines_comparisonId_idx_88e4a45e',
        columns: ['comparisonId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'quotation_comparison_lines',
        index: 'quotation_comparison_lines_requisitionLineId_idx_94fa5fd3',
        columns: ['requisitionLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'quotation_comparison_lines',
        index: 'quotation_comparison_lines_vendorQuotationLineId_idx_9028d8c6',
        columns: ['vendorQuotationLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'quotation_comparisons',
        index: 'q_comp_company_date_status_idx',
        columns: ['companyId', 'comparisonDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'quotation_comparisons',
        index: 'quotation_comparisons_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'quotation_comparisons',
        index: 'quotation_comparisons_requisitionId_idx_ddbe18bf',
        columns: ['requisitionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'request_for_quotation_lines',
        index: 'request_for_quotation_lines_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'request_for_quotation_lines',
        index: 'request_for_quotation_lines_requisitionLineId_idx_94fa5fd3',
        columns: ['requisitionLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'request_for_quotation_lines',
        index: 'request_for_quotation_lines_rfqId_idx_feb32f22',
        columns: ['rfqId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'request_for_quotation_lines',
        index: 'request_for_quotation_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'request_for_quotation_vendors',
        index: 'request_for_quotation_vendors_rfqId_idx_feb32f22',
        columns: ['rfqId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'request_for_quotation_vendors',
        index: 'request_for_quotation_vendors_vendorId_idx_95bbe6fd',
        columns: ['vendorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'request_for_quotations',
        index: 'request_for_quotations_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'request_for_quotations',
        index: 'request_for_quotations_companyId_rfqDate_status_idx_62bc24e8',
        columns: ['companyId', 'rfqDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotation_lines',
        index: 'vendor_quotation_lines_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotation_lines',
        index: 'vendor_quotation_lines_rfqLineId_idx_55e5b26e',
        columns: ['rfqLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotation_lines',
        index: 'vendor_quotation_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotation_lines',
        index: 'vendor_quotation_lines_vendorQuotationId_idx_a81b069e',
        columns: ['vendorQuotationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotations',
        index: 'vendor_quotations_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotations',
        index: 'vendor_quotations_companyId_vendorId_quotationDate_idx_d8ecae39',
        columns: ['companyId', 'vendorId', 'quotationDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotations',
        index: 'vendor_quotations_currencyId_idx_807c74e9',
        columns: ['currencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotations',
        index: 'vendor_quotations_paymentTermId_idx_a2b54c11',
        columns: ['paymentTermId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotations',
        index: 'vendor_quotations_rfqId_idx_feb32f22',
        columns: ['rfqId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotations',
        index: 'vendor_quotations_rfqId_status_idx_4d6265cf',
        columns: ['rfqId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotations',
        index: 'vendor_quotations_vendorId_idx_95bbe6fd',
        columns: ['vendorId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_amendment_lines',
        foreignKey: {
          name: 'purchase_order_amendment_lines_amendmentId_fkey',
          columns: ['amendmentId'],
          references: { schema: 'public', table: 'purchase_order_amendments', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_amendment_lines',
        foreignKey: {
          name: 'purchase_order_amendment_lines_purchaseOrderLineId_fkey',
          columns: ['purchaseOrderLineId'],
          references: { schema: 'public', table: 'purchase_order_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_amendments',
        foreignKey: {
          name: 'purchase_order_amendments_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_amendments',
        foreignKey: {
          name: 'purchase_order_amendments_purchaseOrderId_fkey',
          columns: ['purchaseOrderId'],
          references: { schema: 'public', table: 'purchase_orders', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_lines',
        foreignKey: {
          name: 'purchase_order_lines_accountId_fkey',
          columns: ['accountId'],
          references: { schema: 'public', table: 'chart_of_accounts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_lines',
        foreignKey: {
          name: 'purchase_order_lines_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_lines',
        foreignKey: {
          name: 'purchase_order_lines_purchaseOrderId_fkey',
          columns: ['purchaseOrderId'],
          references: { schema: 'public', table: 'purchase_orders', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_lines',
        foreignKey: {
          name: 'purchase_order_lines_quotationLineId_fkey',
          columns: ['quotationLineId'],
          references: { schema: 'public', table: 'vendor_quotation_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_lines',
        foreignKey: {
          name: 'purchase_order_lines_requisitionLineId_fkey',
          columns: ['requisitionLineId'],
          references: { schema: 'public', table: 'purchase_requisition_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_lines',
        foreignKey: {
          name: 'purchase_order_lines_taxCodeId_fkey',
          columns: ['taxCodeId'],
          references: { schema: 'public', table: 'tax_codes', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_lines',
        foreignKey: {
          name: 'purchase_order_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_orders',
        foreignKey: {
          name: 'purchase_orders_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_orders',
        foreignKey: {
          name: 'purchase_orders_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_orders',
        foreignKey: {
          name: 'purchase_orders_costCenterId_fkey',
          columns: ['costCenterId'],
          references: { schema: 'public', table: 'cost_centers', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_orders',
        foreignKey: {
          name: 'purchase_orders_currencyId_fkey',
          columns: ['currencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_orders',
        foreignKey: {
          name: 'purchase_orders_paymentTermId_fkey',
          columns: ['paymentTermId'],
          references: { schema: 'public', table: 'payment_terms', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_orders',
        foreignKey: {
          name: 'purchase_orders_shippingMethodId_fkey',
          columns: ['shippingMethodId'],
          references: { schema: 'public', table: 'shipping_methods', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_orders',
        foreignKey: {
          name: 'purchase_orders_vendorId_fkey',
          columns: ['vendorId'],
          references: { schema: 'public', table: 'vendors', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_orders',
        foreignKey: {
          name: 'purchase_orders_vendorQuotationId_fkey',
          columns: ['vendorQuotationId'],
          references: { schema: 'public', table: 'vendor_quotations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_orders',
        foreignKey: {
          name: 'purchase_orders_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_receipt_lines',
        foreignKey: {
          name: 'purchase_receipt_lines_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_receipt_lines',
        foreignKey: {
          name: 'purchase_receipt_lines_locationId_fkey',
          columns: ['locationId'],
          references: { schema: 'public', table: 'warehouse_locations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_receipt_lines',
        foreignKey: {
          name: 'purchase_receipt_lines_purchaseOrderLineId_fkey',
          columns: ['purchaseOrderLineId'],
          references: { schema: 'public', table: 'purchase_order_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_receipt_lines',
        foreignKey: {
          name: 'purchase_receipt_lines_purchaseReceiptId_fkey',
          columns: ['purchaseReceiptId'],
          references: { schema: 'public', table: 'purchase_receipts', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_receipt_lines',
        foreignKey: {
          name: 'purchase_receipt_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_receipts',
        foreignKey: {
          name: 'purchase_receipts_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_receipts',
        foreignKey: {
          name: 'purchase_receipts_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_receipts',
        foreignKey: {
          name: 'purchase_receipts_purchaseOrderId_fkey',
          columns: ['purchaseOrderId'],
          references: { schema: 'public', table: 'purchase_orders', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_receipts',
        foreignKey: {
          name: 'purchase_receipts_vendorId_fkey',
          columns: ['vendorId'],
          references: { schema: 'public', table: 'vendors', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_receipts',
        foreignKey: {
          name: 'purchase_receipts_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_request_lines',
        foreignKey: {
          name: 'purchase_request_lines_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_request_lines',
        foreignKey: {
          name: 'purchase_request_lines_purchaseRequestId_fkey',
          columns: ['purchaseRequestId'],
          references: { schema: 'public', table: 'purchase_requests', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_request_lines',
        foreignKey: {
          name: 'purchase_request_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requests',
        foreignKey: {
          name: 'purchase_requests_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requests',
        foreignKey: {
          name: 'purchase_requests_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requests',
        foreignKey: {
          name: 'purchase_requests_costCenterId_fkey',
          columns: ['costCenterId'],
          references: { schema: 'public', table: 'cost_centers', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_lines',
        foreignKey: {
          name: 'purchase_requisition_lines_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_lines',
        foreignKey: {
          name: 'purchase_requisition_lines_purchaseRequisitionId_fkey',
          columns: ['purchaseRequisitionId'],
          references: { schema: 'public', table: 'purchase_requisitions', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_lines',
        foreignKey: {
          name: 'purchase_requisition_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_request_lines',
        foreignKey: {
          name: 'purchase_requisition_request_lines_requisitionLineId_fkey',
          columns: ['requisitionLineId'],
          references: { schema: 'public', table: 'purchase_requisition_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_request_lines',
        foreignKey: {
          name: 'purchase_requisition_request_lines_requestLineId_fkey',
          columns: ['requestLineId'],
          references: { schema: 'public', table: 'purchase_request_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisitions',
        foreignKey: {
          name: 'purchase_requisitions_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisitions',
        foreignKey: {
          name: 'purchase_requisitions_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisitions',
        foreignKey: {
          name: 'purchase_requisitions_costCenterId_fkey',
          columns: ['costCenterId'],
          references: { schema: 'public', table: 'cost_centers', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_return_lines',
        foreignKey: {
          name: 'purchase_return_lines_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_return_lines',
        foreignKey: {
          name: 'purchase_return_lines_purchaseOrderLineId_fkey',
          columns: ['purchaseOrderLineId'],
          references: { schema: 'public', table: 'purchase_order_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_return_lines',
        foreignKey: {
          name: 'purchase_return_lines_purchaseReceiptLineId_fkey',
          columns: ['purchaseReceiptLineId'],
          references: { schema: 'public', table: 'purchase_receipt_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_return_lines',
        foreignKey: {
          name: 'purchase_return_lines_purchaseReturnId_fkey',
          columns: ['purchaseReturnId'],
          references: { schema: 'public', table: 'purchase_returns', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_return_lines',
        foreignKey: {
          name: 'purchase_return_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_returns',
        foreignKey: {
          name: 'purchase_returns_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_returns',
        foreignKey: {
          name: 'purchase_returns_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_returns',
        foreignKey: {
          name: 'purchase_returns_purchaseOrderId_fkey',
          columns: ['purchaseOrderId'],
          references: { schema: 'public', table: 'purchase_orders', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_returns',
        foreignKey: {
          name: 'purchase_returns_vendorId_fkey',
          columns: ['vendorId'],
          references: { schema: 'public', table: 'vendors', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_returns',
        foreignKey: {
          name: 'purchase_returns_warehouseId_fkey',
          columns: ['warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'quotation_comparison_lines',
        foreignKey: {
          name: 'quotation_comparison_lines_comparisonId_fkey',
          columns: ['comparisonId'],
          references: { schema: 'public', table: 'quotation_comparisons', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'quotation_comparison_lines',
        foreignKey: {
          name: 'quotation_comparison_lines_requisitionLineId_fkey',
          columns: ['requisitionLineId'],
          references: { schema: 'public', table: 'purchase_requisition_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'quotation_comparison_lines',
        foreignKey: {
          name: 'quotation_comparison_lines_vendorQuotationLineId_fkey',
          columns: ['vendorQuotationLineId'],
          references: { schema: 'public', table: 'vendor_quotation_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'quotation_comparisons',
        foreignKey: {
          name: 'quotation_comparisons_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'quotation_comparisons',
        foreignKey: {
          name: 'quotation_comparisons_requisitionId_fkey',
          columns: ['requisitionId'],
          references: { schema: 'public', table: 'purchase_requisitions', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'request_for_quotation_lines',
        foreignKey: {
          name: 'request_for_quotation_lines_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'request_for_quotation_lines',
        foreignKey: {
          name: 'request_for_quotation_lines_requisitionLineId_fkey',
          columns: ['requisitionLineId'],
          references: { schema: 'public', table: 'purchase_requisition_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'request_for_quotation_lines',
        foreignKey: {
          name: 'request_for_quotation_lines_rfqId_fkey',
          columns: ['rfqId'],
          references: { schema: 'public', table: 'request_for_quotations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'request_for_quotation_lines',
        foreignKey: {
          name: 'request_for_quotation_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'request_for_quotation_vendors',
        foreignKey: {
          name: 'request_for_quotation_vendors_rfqId_fkey',
          columns: ['rfqId'],
          references: { schema: 'public', table: 'request_for_quotations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'request_for_quotation_vendors',
        foreignKey: {
          name: 'request_for_quotation_vendors_vendorId_fkey',
          columns: ['vendorId'],
          references: { schema: 'public', table: 'vendors', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'request_for_quotations',
        foreignKey: {
          name: 'request_for_quotations_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_quotation_lines',
        foreignKey: {
          name: 'vendor_quotation_lines_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_quotation_lines',
        foreignKey: {
          name: 'vendor_quotation_lines_rfqLineId_fkey',
          columns: ['rfqLineId'],
          references: { schema: 'public', table: 'request_for_quotation_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_quotation_lines',
        foreignKey: {
          name: 'vendor_quotation_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_quotation_lines',
        foreignKey: {
          name: 'vendor_quotation_lines_vendorQuotationId_fkey',
          columns: ['vendorQuotationId'],
          references: { schema: 'public', table: 'vendor_quotations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_quotations',
        foreignKey: {
          name: 'vendor_quotations_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_quotations',
        foreignKey: {
          name: 'vendor_quotations_currencyId_fkey',
          columns: ['currencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_quotations',
        foreignKey: {
          name: 'vendor_quotations_paymentTermId_fkey',
          columns: ['paymentTermId'],
          references: { schema: 'public', table: 'payment_terms', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_quotations',
        foreignKey: {
          name: 'vendor_quotations_rfqId_fkey',
          columns: ['rfqId'],
          references: { schema: 'public', table: 'request_for_quotations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_quotations',
        foreignKey: {
          name: 'vendor_quotations_vendorId_fkey',
          columns: ['vendorId'],
          references: { schema: 'public', table: 'vendors', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
