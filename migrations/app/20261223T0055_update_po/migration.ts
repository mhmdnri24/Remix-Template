#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/83c2473317fcea0cc0582bafb903dab45c39a7f424b099bf3807e0f2cca7d13f/contract';
import endContract from '../../snapshots/83c2473317fcea0cc0582bafb903dab45c39a7f424b099bf3807e0f2cca7d13f/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e8d29d9f129ea70e57e9f709ea0a604137061411369141d019796c6a146fbf45/contract';
import startContract from '../../snapshots/e8d29d9f129ea70e57e9f709ea0a604137061411369141d019796c6a146fbf45/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'purchase_orders',
        constraint: 'purchase_orders_idempotencyKey_key',
      }),
      this.dropColumn({ schema: 'public', table: 'purchase_orders', column: 'approvedAt' }),
      this.dropColumn({ schema: 'public', table: 'purchase_orders', column: 'approvedById' }),
      this.dropColumn({ schema: 'public', table: 'purchase_orders', column: 'freightTotal' }),
      this.addUnique({
        schema: 'public',
        table: 'purchase_orders',
        constraint: 'purchase_orders_companyId_idempotencyKey_key',
        columns: ['companyId', 'idempotencyKey'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
