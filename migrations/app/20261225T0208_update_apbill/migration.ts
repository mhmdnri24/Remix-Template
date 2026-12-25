#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/232be728129732e488d5ee5312d7d09585e2e15de4f389c51ee4de15ec1ef638/contract';
import startContract from '../../snapshots/232be728129732e488d5ee5312d7d09585e2e15de4f389c51ee4de15ec1ef638/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/814c069ccb974599abea7c8b97fd71fc695a940390b873302fcc136049bea4f5/contract';
import endContract from '../../snapshots/814c069ccb974599abea7c8b97fd71fc695a940390b873302fcc136049bea4f5/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'ApBill',
        constraint: 'ApBill_status_check_fc14dd42',
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBill',
        column: col('approvedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBill',
        column: col('approvedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBill',
        column: col('submittedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBill',
        column: col('submittedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBill',
        column: col('voidReason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBill',
        column: col('voidedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApBill',
        column: col('voidedById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'ApBill',
        constraint: 'ApBill_status_check_c3c57346',
        expression: sql`"status" IN ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'POSTED', 'PARTIALLY_PAID', 'PAID', 'VOIDED')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
