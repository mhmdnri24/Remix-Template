#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/7d60394ba0f06081fd54821640cbaf81f30f2ed251ee8613745b61f08c4ebd14/contract';
import startContract from '../../snapshots/7d60394ba0f06081fd54821640cbaf81f30f2ed251ee8613745b61f08c4ebd14/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/9a1e0c18eddc275bf314971af45dcc7282e68f3379595e51fa78494fb6af3336/contract';
import endContract from '../../snapshots/9a1e0c18eddc275bf314971af45dcc7282e68f3379595e51fa78494fb6af3336/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropIndex({
        schema: 'public',
        table: 'inventory_issue_lines',
        index: 'inventory_issue_lines_inventoryItemId_idx_ddbb7ccf',
      }),
      this.dropIndex({
        schema: 'public',
        table: 'inventory_receipt_lines',
        index: 'inventory_receipt_lines_inventoryItemId_idx_ddbb7ccf',
      }),
      this.addColumn({
        schema: 'public',
        table: 'inventory_issue_lines',
        column: col('sourceLineId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'inventory_issues',
        column: col('salesOrderId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'inventory_issues',
        column: col('sourceId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'inventory_issues',
        column: col('sourceType', 'text', {
          notNull: true,
          default: lit('MANUAL'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'inventory_receipt_lines',
        column: col('purchaseReceiptLineId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'inventory_receipt_lines',
        column: col('sourceLineId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'inventory_receipts',
        column: col('purchaseReceiptId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'inventory_receipts',
        column: col('sourceId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'inventory_receipts',
        column: col('sourceType', 'text', {
          notNull: true,
          default: lit('MANUAL'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'inventory_issues',
        constraint: 'inventory_issues_sourceType_check_69499fc5',
        expression: sql`"sourceType" IN ('MANUAL', 'SALES_ORDER', 'PRODUCTION_ORDER', 'PURCHASE_RETURN', 'INVENTORY_TRANSFER', 'STOCK_OPNAME', 'SCRAP')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'inventory_receipts',
        constraint: 'inventory_receipts_sourceType_check_dd0d382a',
        expression: sql`"sourceType" IN ('MANUAL', 'PURCHASE_RECEIPT', 'INVENTORY_TRANSFER', 'PRODUCTION_COMPLETION', 'STOCK_OPNAME', 'OPENING_BALANCE')`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issue_lines',
        index: 'iisl_item_idx',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issues',
        index: 'iiss_co_src_idx',
        columns: ['companyId', 'sourceType', 'sourceId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_issues',
        index: 'iiss_so_id_idx',
        columns: ['salesOrderId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipt_lines',
        index: 'ircl_item_idx',
        columns: ['inventoryItemId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipt_lines',
        index: 'ircl_prl_id_idx',
        columns: ['purchaseReceiptLineId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipts',
        index: 'ircp_co_src_idx',
        columns: ['companyId', 'sourceType', 'sourceId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'inventory_receipts',
        index: 'ircp_pr_id_idx',
        columns: ['purchaseReceiptId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_receipt_lines',
        foreignKey: {
          name: 'inventory_receipt_lines_purchaseReceiptLineId_fkey',
          columns: ['purchaseReceiptLineId'],
          references: { schema: 'public', table: 'purchase_receipt_lines', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'inventory_receipts',
        foreignKey: {
          name: 'inventory_receipts_purchaseReceiptId_fkey',
          columns: ['purchaseReceiptId'],
          references: { schema: 'public', table: 'purchase_receipts', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
