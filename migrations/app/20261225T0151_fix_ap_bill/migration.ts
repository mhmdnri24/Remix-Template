#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/232be728129732e488d5ee5312d7d09585e2e15de4f389c51ee4de15ec1ef638/contract';
import endContract from '../../snapshots/232be728129732e488d5ee5312d7d09585e2e15de4f389c51ee4de15ec1ef638/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/47c53a8a25bd660dba6a9b3beab19f1c65c7ecf751b65b82bd70ccb0ffe47739/contract';
import startContract from '../../snapshots/47c53a8a25bd660dba6a9b3beab19f1c65c7ecf751b65b82bd70ccb0ffe47739/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropColumn({ schema: 'public', table: 'ApBillLine', column: 'sourceId' }),
      this.dropColumn({ schema: 'public', table: 'ApBillLine', column: 'sourceType' }),
      this.dropCheckConstraint({
        schema: 'public',
        table: 'ApprovalCycle',
        constraint: 'ApprovalCycle_documentType_check_57e3b6a7',
      }),
      this.dropCheckConstraint({
        schema: 'public',
        table: 'ApprovalEntitySetting',
        constraint: 'ApprovalEntitySetting_documentType_check_57e3b6a7',
      }),
      this.dropCheckConstraint({
        schema: 'public',
        table: 'ApprovalMap',
        constraint: 'ApprovalMap_documentType_check_57e3b6a7',
      }),
      this.createTable({
        schema: 'public',
        table: 'ap_bill_line_receipt_allocations',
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
          col('purchaseReceiptLineId', 'uuid', {
            notNull: true,
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('unitCost', 'numeric', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'ap_bill_sources',
        columns: [
          col('apBillId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('purchaseOrderId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('purchaseReceiptId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('sourceType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ap_bill_sources_sourceType_check_22b2c862',
            sql`"sourceType" IN ('PURCHASE_ORDER', 'PURCHASE_RECEIPT')`,
          ),
        ],
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBill',
        column: col('paymentTermId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBillLine',
        column: col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBillLine',
        column: col('costCenterId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBillLine',
        column: col('uomId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'ApprovalCycle',
        constraint: 'ApprovalCycle_documentType_check_7aae4e27',
        expression: sql`"documentType" IN ('PURCHASE_REQUEST', 'PURCHASE_REQUISITION', 'REQUEST_FOR_QUOTATION', 'VENDOR_QUOTATION', 'QUOTATION_COMPARISON', 'PURCHASE_ORDER', 'PURCHASE_RECEIPT', 'PURCHASE_RETURN', 'PURCHASE_ORDER_AMENDMENT', 'PURCHASE_REQUISITION_AWARD', 'AP_BILL')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'ApprovalEntitySetting',
        constraint: 'ApprovalEntitySetting_documentType_check_7aae4e27',
        expression: sql`"documentType" IN ('PURCHASE_REQUEST', 'PURCHASE_REQUISITION', 'REQUEST_FOR_QUOTATION', 'VENDOR_QUOTATION', 'QUOTATION_COMPARISON', 'PURCHASE_ORDER', 'PURCHASE_RECEIPT', 'PURCHASE_RETURN', 'PURCHASE_ORDER_AMENDMENT', 'PURCHASE_REQUISITION_AWARD', 'AP_BILL')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'ApprovalMap',
        constraint: 'ApprovalMap_documentType_check_7aae4e27',
        expression: sql`"documentType" IN ('PURCHASE_REQUEST', 'PURCHASE_REQUISITION', 'REQUEST_FOR_QUOTATION', 'VENDOR_QUOTATION', 'QUOTATION_COMPARISON', 'PURCHASE_ORDER', 'PURCHASE_RECEIPT', 'PURCHASE_RETURN', 'PURCHASE_ORDER_AMENDMENT', 'PURCHASE_REQUISITION_AWARD', 'AP_BILL')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'ap_bill_line_receipt_allocations',
        constraint: 'ap_bill_line_receipt_allocations_apBillLineId_purchaseReceiptLi',
        columns: ['apBillLineId', 'purchaseReceiptLineId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ap_bill_sources',
        constraint: 'ap_bill_sources_apBillId_purchaseOrderId_key',
        columns: ['apBillId', 'purchaseOrderId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ap_bill_sources',
        constraint: 'ap_bill_sources_apBillId_purchaseReceiptId_key',
        columns: ['apBillId', 'purchaseReceiptId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBill',
        index: 'ApBill_currencyId_idx_807c74e9',
        columns: ['currencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBill',
        index: 'ApBill_paymentTermId_idx_a2b54c11',
        columns: ['paymentTermId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBillLine',
        index: 'ApBillLine_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBillLine',
        index: 'ApBillLine_costCenterId_idx_a7546a54',
        columns: ['costCenterId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBillLine',
        index: 'ApBillLine_inventoryItemId_idx_ddbb7ccf',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApBillLine',
        index: 'ApBillLine_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ap_bill_line_receipt_allocations',
        index: 'abilla_receipt_line_idx',
        columns: ['purchaseReceiptLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ap_bill_line_receipt_allocations',
        index: 'ap_bill_line_receipt_allocations_apBillLineId_idx_cca6da57',
        columns: ['apBillLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ap_bill_sources',
        index: 'ap_bill_sources_apBillId_idx_8647122e',
        columns: ['apBillId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ap_bill_sources',
        index: 'ap_bill_sources_purchaseOrderId_idx_3e3a8c45',
        columns: ['purchaseOrderId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ap_bill_sources',
        index: 'ap_bill_sources_purchaseReceiptId_idx_ffe25907',
        columns: ['purchaseReceiptId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBill',
        foreignKey: {
          name: 'ApBill_currencyId_fkey',
          columns: ['currencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBill',
        foreignKey: {
          name: 'ApBill_paymentTermId_fkey',
          columns: ['paymentTermId'],
          references: { schema: 'public', table: 'payment_terms', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBillLine',
        foreignKey: {
          name: 'ApBillLine_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBillLine',
        foreignKey: {
          name: 'ApBillLine_costCenterId_fkey',
          columns: ['costCenterId'],
          references: { schema: 'public', table: 'cost_centers', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBillLine',
        foreignKey: {
          name: 'ApBillLine_inventoryItemId_fkey',
          columns: ['inventoryItemId'],
          references: { schema: 'public', table: 'inventory_items', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApBillLine',
        foreignKey: {
          name: 'ApBillLine_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ap_bill_line_receipt_allocations',
        foreignKey: {
          name: 'ap_bill_line_receipt_allocations_purchaseReceiptLineId_fkey',
          columns: ['purchaseReceiptLineId'],
          references: { schema: 'public', table: 'purchase_receipt_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ap_bill_line_receipt_allocations',
        foreignKey: {
          name: 'ap_bill_line_receipt_allocations_apBillLineId_fkey',
          columns: ['apBillLineId'],
          references: { schema: 'public', table: 'ApBillLine', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ap_bill_sources',
        foreignKey: {
          name: 'ap_bill_sources_apBillId_fkey',
          columns: ['apBillId'],
          references: { schema: 'public', table: 'ApBill', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ap_bill_sources',
        foreignKey: {
          name: 'ap_bill_sources_purchaseOrderId_fkey',
          columns: ['purchaseOrderId'],
          references: { schema: 'public', table: 'purchase_orders', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ap_bill_sources',
        foreignKey: {
          name: 'ap_bill_sources_purchaseReceiptId_fkey',
          columns: ['purchaseReceiptId'],
          references: { schema: 'public', table: 'purchase_receipts', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
