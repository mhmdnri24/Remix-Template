#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/b546a7d8564cafaa61f0275150cf3f5ee08489c37474c07a69756aa7b0c8f4fb/contract';
import endContract from '../../snapshots/b546a7d8564cafaa61f0275150cf3f5ee08489c37474c07a69756aa7b0c8f4fb/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/c93148f63491323a9c12979f6386e63fbb12d4b05d01807e4b9855e6e548b89f/contract';
import startContract from '../../snapshots/c93148f63491323a9c12979f6386e63fbb12d4b05d01807e4b9855e6e548b89f/contract.json' with { type: 'json' };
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
      ...this.renameTable({
        schema: 'public',
        table: 'QuotationComparisonLine',
        to: 'quotation_comparison_lines',
      }),
      ...this.renameColumn({
        schema: 'public',
        table: 'purchase_requisition_lines',
        column: 'purchaseRequisitionId',
        to: 'requisitionId',
      }),
      ...this.renameColumn({
        schema: 'public',
        table: 'vendor_quotation_lines',
        column: 'rfqLineId',
        to: 'requisitionLineId',
      }),
      ...this.renameColumn({
        schema: 'public',
        table: 'vendor_quotations',
        column: 'rfqId',
        to: 'requisitionId',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_orders',
        constraint: 'purchase_orders_branchId_fkey',
        kind: 'foreignKey',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_orders',
        constraint: 'purchase_orders_vendorQuotationId_fkey',
        kind: 'foreignKey',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_orders',
        constraint: 'purchase_orders_warehouseId_fkey',
        kind: 'foreignKey',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_receipts',
        constraint: 'purchase_receipts_branchId_fkey',
        kind: 'foreignKey',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_receipts',
        constraint: 'purchase_receipts_warehouseId_fkey',
        kind: 'foreignKey',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_requests',
        constraint: 'purchase_requests_branchId_fkey',
        kind: 'foreignKey',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_requisitions',
        constraint: 'purchase_requisitions_branchId_fkey',
        kind: 'foreignKey',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'vendor_quotation_lines',
        constraint: 'vendor_quotation_lines_requisitionLineId_fkey',
        kind: 'foreignKey',
      }),
      this.dropConstraint({
        schema: 'public',
        table: 'vendor_quotations',
        constraint: 'vendor_quotations_requisitionId_fkey',
        kind: 'foreignKey',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_branchId_idx_d04da5bb',
      }),
      this.dropColumn({ schema: 'public', table: 'purchase_orders', column: 'branchId' }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_vendorQuotationId_idx_a81b069e',
      }),
      this.dropColumn({ schema: 'public', table: 'purchase_orders', column: 'vendorQuotationId' }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_warehouseId_idx_8ff93e70',
      }),
      this.dropColumn({ schema: 'public', table: 'purchase_orders', column: 'warehouseId' }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_receipt_lines',
        index: 'purchase_receipt_lines_purchaseOrderLineId_idx_0b6b66fb',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_receipts',
        index: 'purchase_receipts_branchId_idx_d04da5bb',
      }),
      this.dropColumn({ schema: 'public', table: 'purchase_receipts', column: 'branchId' }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_receipts',
        index: 'purchase_receipts_warehouseId_idx_8ff93e70',
      }),
      this.dropColumn({ schema: 'public', table: 'purchase_receipts', column: 'warehouseId' }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_request_lines',
        index: 'purchase_request_lines_inventoryItemId_idx_ddbb7ccf',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_requests',
        index: 'purchase_requests_branchId_idx_d04da5bb',
      }),
      this.dropColumn({ schema: 'public', table: 'purchase_requests', column: 'branchId' }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_requests',
        index: 'purchase_requests_companyId_requiredDate_idx_78e157ff',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_requisition_lines',
        index: 'purchase_requisition_lines_branchId_warehouseId_idx_8b711d79',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_requisitions',
        index: 'pr_req_company_date_status_idx',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'purchase_requisitions',
        index: 'purchase_requisitions_branchId_idx_d04da5bb',
      }),
      this.dropColumn({ schema: 'public', table: 'purchase_requisitions', column: 'branchId' }),
      this.dropIndex({
        schema: 'public',
        table: 'quotation_comparison_lines',
        index: 'qcl_comparison_req_idx',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'quotation_comparisons',
        index: 'q_comp_company_date_status_idx',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'vendor_quotation_lines',
        index: 'vendor_quotation_lines_rfqLineId_idx_55e5b26e',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'vendor_quotations',
        index: 'vendor_quotations_companyId_vendorId_quotationDate_idx_d8ecae39',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'vendor_quotations',
        index: 'vendor_quotations_rfqId_status_idx_4d6265cf',
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_requisition_awards',
        columns: [
          col('awardedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('awardedById', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currencyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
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
          col('remarks', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('requisitionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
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
          col('vendorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('vendorQuotationId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_requisition_bidding_vendors',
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
          col('requisitionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('respondedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('INVITED'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('vendorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'purchase_requisition_bidding_vendors_status_check_f9ec8696',
            sql`"status" IN ('INVITED', 'QUOTATION_RECEIVED', 'DECLINED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_requisition_direct_purchase_lines',
        columns: [
          col('directPurchaseId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('discountAmount', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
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
          col('requisitionLineId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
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
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'purchase_requisition_direct_purchases',
        columns: [
          col('confirmedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('confirmedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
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
          col('grandTotal', 'numeric', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric-bignumber@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('reason', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('requisitionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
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
          col('vendorId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'purchase_requisition_direct_purchases_status_check_a9d20945',
            sql`"status" IN ('DRAFT', 'CONFIRMED', 'CANCELLED')`,
          ),
        ],
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_order_lines',
        column: col('directPurchaseLineId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_orders',
        column: col('awardId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_orders',
        column: col('directPurchaseId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_orders',
        column: col('freightTotal', 'numeric', {
          notNull: true,
          default: lit('0'),
          codecRef: { codecId: 'pg/numeric-bignumber@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisitions',
        column: col('estimatedTotalCost', 'numeric', {
          notNull: true,
          default: lit('0'),
          codecRef: { codecId: 'pg/numeric-bignumber@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requisitions',
        column: col('sourcingMethod', 'text', {
          notNull: true,
          default: lit('BIDDING'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'vendor_quotations',
        column: col('exchangeRateDate', 'date', { codecRef: { codecId: 'pg/date-string@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'vendor_quotations',
        column: col('isCurrent', 'bool', {
          notNull: true,
          default: lit(true),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'vendor_quotations',
        column: col('revisionNumber', 'int4', {
          notNull: true,
          default: lit(1),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'vendor_quotations',
        column: col('supersedesQuotationId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.setNotNull({ schema: 'public', table: 'purchase_order_lines', column: 'branchId' }),
      this.setNotNull({ schema: 'public', table: 'purchase_order_lines', column: 'warehouseId' }),
      this.setNotNull({
        schema: 'public',
        table: 'purchase_requisition_lines',
        column: 'branchId',
      }),
      this.setNotNull({
        schema: 'public',
        table: 'purchase_requisition_lines',
        column: 'warehouseId',
      }),
      this.setNotNull({
        schema: 'public',
        table: 'vendor_quotation_lines',
        column: 'requisitionLineId',
      }),
      this.setNotNull({ schema: 'public', table: 'vendor_quotations', column: 'requisitionId' }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'purchase_receipt_lines',
        column: 'branchId',
        type: 'uuid',
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'purchase_receipt_lines',
        column: 'warehouseId',
        type: 'uuid',
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'purchase_requisitions',
        column: 'currencyId',
        type: 'uuid',
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_requisition_awards',
        constraint: 'purchase_requisition_awards_requisitionId_key',
        columns: ['requisitionId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_requisition_awards',
        constraint: 'purchase_requisition_awards_vendorQuotationId_key',
        columns: ['vendorQuotationId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_requisition_bidding_vendors',
        constraint: 'purchase_requisition_bidding_vendors_requisitionId_vendorId_key',
        columns: ['requisitionId', 'vendorId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_requisition_direct_purchase_lines',
        constraint: 'purchase_requisition_direct_purchase_lines_directPurchaseId_lin',
        columns: ['directPurchaseId', 'lineNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_requisition_direct_purchase_lines',
        constraint: 'purchase_requisition_direct_purchase_lines_directPurchaseId_req',
        columns: ['directPurchaseId', 'requisitionLineId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_requisition_direct_purchases',
        constraint: 'purchase_requisition_direct_purchases_requisitionId_key',
        columns: ['requisitionId'],
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'purchase_requisitions',
        constraint: 'purchase_requisitions_sourcingMethod_check_f81ba107',
        expression: sql`"sourcingMethod" IN ('BIDDING', 'DIRECT_PURCHASE')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'vendor_quotation_lines',
        constraint: 'vendor_quotation_lines_vendorQuotationId_requisitionLineId_key',
        columns: ['vendorQuotationId', 'requisitionLineId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'vendor_quotations',
        constraint: 'vendor_quotations_requisitionId_vendorId_revisionNumber_key',
        columns: ['requisitionId', 'vendorId', 'revisionNumber'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_order_lines',
        index: 'pol_idx_order_line',
        columns: ['directPurchaseLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_awardId_idx_53392477',
        columns: ['awardId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_orders',
        index: 'purchase_orders_directPurchaseId_idx_2259b0ed',
        columns: ['directPurchaseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipt_lines',
        index: 'prcl_idx_receipt_line',
        columns: ['purchaseOrderLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipt_lines',
        index: 'purchase_receipt_lines_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_receipt_lines',
        index: 'purchase_receipt_lines_branchId_warehouseId_idx_8b711d79',
        columns: ['branchId', 'warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_request_lines',
        index: 'prl_idx_request_line',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requests',
        index: 'purchase_requests_requiredDate_idx_be5f03e4',
        columns: ['requiredDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_awards',
        index: 'purchase_requisition_awards_currencyId_idx_807c74e9',
        columns: ['currencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_awards',
        index: 'purchase_requisition_awards_vendorId_idx_95bbe6fd',
        columns: ['vendorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_bidding_vendors',
        index: 'prbv_idx_vendor_status',
        columns: ['vendorId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_bidding_vendors',
        index: 'purchase_requisition_bidding_vendors_requisitionId_idx_ddbe18bf',
        columns: ['requisitionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_bidding_vendors',
        index: 'purchase_requisition_bidding_vendors_vendorId_idx_95bbe6fd',
        columns: ['vendorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_direct_purchase_lines',
        index: 'purchase_requisition_direct_purchase_lines_directPurch_2259b0ed',
        columns: ['directPurchaseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_direct_purchase_lines',
        index: 'purchase_requisition_direct_purchase_lines_requisition_94fa5fd3',
        columns: ['requisitionLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_direct_purchase_lines',
        index: 'purchase_requisition_direct_purchase_lines_uomId_idx_46afba66',
        columns: ['uomId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_direct_purchases',
        index: 'purchase_requisition_direct_purchases_currencyId_idx_807c74e9',
        columns: ['currencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_direct_purchases',
        index: 'purchase_requisition_direct_purchases_vendorId_idx_95bbe6fd',
        columns: ['vendorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisition_lines',
        index: 'prql_idx_req_line',
        columns: ['branchId', 'warehouseId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisitions',
        index: 'pr_idx_date_status',
        columns: ['companyId', 'requisitionDate', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisitions',
        index: 'pr_idx_source_status',
        columns: ['companyId', 'sourcingMethod', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'purchase_requisitions',
        index: 'purchase_requisitions_currencyId_idx_807c74e9',
        columns: ['currencyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'quotation_comparison_lines',
        index: 'qcl_idx_cmp_req',
        columns: ['comparisonId', 'requisitionLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'quotation_comparisons',
        index: 'quotation_comparisons_requisitionId_status_idx_3f0c7e97',
        columns: ['requisitionId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotation_lines',
        index: 'vql_idx_quotation_line',
        columns: ['requisitionLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotations',
        index: 'ci_idx_company_vendor_date',
        columns: ['requisitionId', 'vendorId', 'isCurrent'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotations',
        index: 'vendor_quotations_supersedesQuotationId_idx_efca5ad2',
        columns: ['supersedesQuotationId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'vendor_quotations',
        index: 'vq_idx_company_vendor_date',
        columns: ['companyId', 'vendorId', 'quotationDate'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_receipt_lines',
        foreignKey: {
          name: 'purchase_receipt_lines_branchId_warehouseId_fkey',
          columns: ['branchId', 'warehouseId'],
          references: { schema: 'public', table: 'warehouses', columns: ['branchId', 'id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_receipt_lines',
        foreignKey: {
          name: 'purchase_receipt_lines_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_awards',
        foreignKey: {
          name: 'purchase_requisition_awards_currencyId_fkey',
          columns: ['currencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_awards',
        foreignKey: {
          name: 'purchase_requisition_awards_vendorId_fkey',
          columns: ['vendorId'],
          references: { schema: 'public', table: 'vendors', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_awards',
        foreignKey: {
          name: 'purchase_requisition_awards_requisitionId_fkey',
          columns: ['requisitionId'],
          references: { schema: 'public', table: 'purchase_requisitions', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_awards',
        foreignKey: {
          name: 'purchase_requisition_awards_vendorQuotationId_fkey',
          columns: ['vendorQuotationId'],
          references: { schema: 'public', table: 'vendor_quotations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_orders',
        foreignKey: {
          name: 'purchase_orders_awardId_fkey',
          columns: ['awardId'],
          references: { schema: 'public', table: 'purchase_requisition_awards', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_bidding_vendors',
        foreignKey: {
          name: 'purchase_requisition_bidding_vendors_requisitionId_fkey',
          columns: ['requisitionId'],
          references: { schema: 'public', table: 'purchase_requisitions', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_bidding_vendors',
        foreignKey: {
          name: 'purchase_requisition_bidding_vendors_vendorId_fkey',
          columns: ['vendorId'],
          references: { schema: 'public', table: 'vendors', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_direct_purchase_lines',
        foreignKey: {
          name: 'purchase_requisition_direct_purchase_lines_directPurchaseId_fke',
          columns: ['directPurchaseId'],
          references: {
            schema: 'public',
            table: 'purchase_requisition_direct_purchases',
            columns: ['id'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_direct_purchase_lines',
        foreignKey: {
          name: 'purchase_requisition_direct_purchase_lines_requisitionLineId_fk',
          columns: ['requisitionLineId'],
          references: { schema: 'public', table: 'purchase_requisition_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_direct_purchase_lines',
        foreignKey: {
          name: 'purchase_requisition_direct_purchase_lines_uomId_fkey',
          columns: ['uomId'],
          references: { schema: 'public', table: 'units_of_measure', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_order_lines',
        foreignKey: {
          name: 'purchase_order_lines_directPurchaseLineId_fkey',
          columns: ['directPurchaseLineId'],
          references: {
            schema: 'public',
            table: 'purchase_requisition_direct_purchase_lines',
            columns: ['id'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_direct_purchases',
        foreignKey: {
          name: 'purchase_requisition_direct_purchases_currencyId_fkey',
          columns: ['currencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_direct_purchases',
        foreignKey: {
          name: 'purchase_requisition_direct_purchases_vendorId_fkey',
          columns: ['vendorId'],
          references: { schema: 'public', table: 'vendors', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisition_direct_purchases',
        foreignKey: {
          name: 'purchase_requisition_direct_purchases_requisitionId_fkey',
          columns: ['requisitionId'],
          references: { schema: 'public', table: 'purchase_requisitions', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_orders',
        foreignKey: {
          name: 'purchase_orders_directPurchaseId_fkey',
          columns: ['directPurchaseId'],
          references: {
            schema: 'public',
            table: 'purchase_requisition_direct_purchases',
            columns: ['id'],
          },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'purchase_requisitions',
        foreignKey: {
          name: 'purchase_requisitions_currencyId_fkey',
          columns: ['currencyId'],
          references: { schema: 'public', table: 'currencies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_quotation_lines',
        foreignKey: {
          name: 'vendor_quotation_lines_requisitionLineId_fkey',
          columns: ['requisitionLineId'],
          references: { schema: 'public', table: 'purchase_requisition_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_quotations',
        foreignKey: {
          name: 'vendor_quotations_supersedesQuotationId_fkey',
          columns: ['supersedesQuotationId'],
          references: { schema: 'public', table: 'vendor_quotations', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'vendor_quotations',
        foreignKey: {
          name: 'vendor_quotations_requisitionId_fkey',
          columns: ['requisitionId'],
          references: { schema: 'public', table: 'purchase_requisitions', columns: ['id'] },
        },
      }),
      this.renameConstraint({
        schema: 'public',
        table: 'purchase_requisitions',
        kind: 'unique',
        from: 'purchase_requisitions_companyId_requisitionNumber_key',
        to: 'pr_uq_company_number',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
