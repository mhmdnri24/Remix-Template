#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/b546a7d8564cafaa61f0275150cf3f5ee08489c37474c07a69756aa7b0c8f4fb/contract';
import startContract from '../../snapshots/b546a7d8564cafaa61f0275150cf3f5ee08489c37474c07a69756aa7b0c8f4fb/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/e8d29d9f129ea70e57e9f709ea0a604137061411369141d019796c6a146fbf45/contract';
import endContract from '../../snapshots/e8d29d9f129ea70e57e9f709ea0a604137061411369141d019796c6a146fbf45/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_requisition_awards',
        constraint: 'purchase_requisition_awards_requisitionId_key',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_requisition_awards',
        constraint: 'purchase_requisition_awards_vendorQuotationId_key',
      }),
      this.dropCheckConstraint({
        schema: 'public',
        table: 'ApprovalCycle',
        constraint: 'ApprovalCycle_documentType_check_10ef2372',
      }),
      this.dropCheckConstraint({
        schema: 'public',
        table: 'ApprovalEntitySetting',
        constraint: 'ApprovalEntitySetting_documentType_check_10ef2372',
      }),
      this.dropCheckConstraint({
        schema: 'public',
        table: 'ApprovalMap',
        constraint: 'ApprovalMap_documentType_check_10ef2372',
      }),
      this.dropCheckConstraint({
        schema: 'public',
        table: 'purchase_requisition_bidding_vendors',
        constraint: 'purchase_requisition_bidding_vendors_status_check_f9ec8696',
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_orders',
        column: col('idempotencyKey', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisition_awards',
        column: col('activeRequisitionId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisition_awards',
        column: col('approvedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisition_awards',
        column: col('cancelReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisition_awards',
        column: col('cancelledAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisition_awards',
        column: col('cancelledById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisition_awards',
        column: col('status', 'text', {
          notNull: true,
          default: lit('DRAFT'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisition_awards',
        column: col('submittedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisitions',
        column: col('biddingClosedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'ApprovalCycle',
        constraint: 'ApprovalCycle_documentType_check_57e3b6a7',
        expression: sql`"documentType" IN ('PURCHASE_REQUEST', 'PURCHASE_REQUISITION', 'REQUEST_FOR_QUOTATION', 'VENDOR_QUOTATION', 'QUOTATION_COMPARISON', 'PURCHASE_ORDER', 'PURCHASE_RECEIPT', 'PURCHASE_RETURN', 'PURCHASE_ORDER_AMENDMENT', 'PURCHASE_REQUISITION_AWARD')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'ApprovalEntitySetting',
        constraint: 'ApprovalEntitySetting_documentType_check_57e3b6a7',
        expression: sql`"documentType" IN ('PURCHASE_REQUEST', 'PURCHASE_REQUISITION', 'REQUEST_FOR_QUOTATION', 'VENDOR_QUOTATION', 'QUOTATION_COMPARISON', 'PURCHASE_ORDER', 'PURCHASE_RECEIPT', 'PURCHASE_RETURN', 'PURCHASE_ORDER_AMENDMENT', 'PURCHASE_REQUISITION_AWARD')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'ApprovalMap',
        constraint: 'ApprovalMap_documentType_check_57e3b6a7',
        expression: sql`"documentType" IN ('PURCHASE_REQUEST', 'PURCHASE_REQUISITION', 'REQUEST_FOR_QUOTATION', 'VENDOR_QUOTATION', 'QUOTATION_COMPARISON', 'PURCHASE_ORDER', 'PURCHASE_RECEIPT', 'PURCHASE_RETURN', 'PURCHASE_ORDER_AMENDMENT', 'PURCHASE_REQUISITION_AWARD')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_orders',
        constraint: 'purchase_orders_idempotencyKey_key',
        columns: ['idempotencyKey'],
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'purchase_requisition_awards',
        constraint: 'purchase_requisition_awards_status_check_b2e51141',
        expression: sql`"status" IN ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CANCELLED')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_requisition_awards',
        constraint: 'purchase_requisition_awards_activeRequisitionId_key',
        columns: ['activeRequisitionId'],
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'purchase_requisition_bidding_vendors',
        constraint: 'purchase_requisition_bidding_vendors_status_check_518d26f2',
        expression: sql`"status" IN ('INVITED', 'QUOTATION_RECEIVED', 'DECLINED', 'CANCELLED', 'INTERESTED', 'NO_RESPONSE')`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_awards',
        index: 'purchase_requisition_awards_requisitionId_idx_ddbe18bf',
        columns: ['requisitionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_awards',
        index: 'purchase_requisition_awards_vendorQuotationId_idx_a81b069e',
        columns: ['vendorQuotationId'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
