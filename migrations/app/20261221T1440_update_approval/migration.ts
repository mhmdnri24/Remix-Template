#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0f95ab21d0a5dd6c3e900368924719b8812d2e9ad16ce1744544e7351ac1ee9b/contract';
import endContract from '../../snapshots/0f95ab21d0a5dd6c3e900368924719b8812d2e9ad16ce1744544e7351ac1ee9b/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/d61152b31af48e5d48a32782532361a9e746dbedd66f49174338afacd7bed924/contract';
import startContract from '../../snapshots/d61152b31af48e5d48a32782532361a9e746dbedd66f49174338afacd7bed924/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'ApprovalCycle',
        column: col('returnedAt', 'timestamptz(3)', {
          codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApprovalCycle',
        column: col('returnedToUserId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApprovalMap',
        column: col('returnTarget', 'text', {
          notNull: true,
          default: lit('SUBMITTER'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'ApprovalMapStep',
        column: col('skipIfNoMatchingRule', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'ApprovalMap',
        constraint: 'ApprovalMap_returnTarget_check_89976960',
        expression: sql`"returnTarget" IN ('SUBMITTER', 'PREVIOUS_STEP_APPROVER')`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalCycle',
        index: 'ApprovalCycle_returnedToUserId_idx_436d0a88',
        columns: ['returnedToUserId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalCycle',
        index: 'rtoui_status',
        columns: ['returnedToUserId', 'status'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalCycle',
        foreignKey: {
          name: 'ApprovalCycle_returnedToUserId_fkey',
          columns: ['returnedToUserId'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
