#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/c1317e068eb369881a5cae078983d4aba1d54f1ff37e0c185a74a6083e2ef795/contract';
import startContract from '../../snapshots/c1317e068eb369881a5cae078983d4aba1d54f1ff37e0c185a74a6083e2ef795/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/c93148f63491323a9c12979f6386e63fbb12d4b05d01807e4b9855e6e548b89f/contract';
import endContract from '../../snapshots/c93148f63491323a9c12979f6386e63fbb12d4b05d01807e4b9855e6e548b89f/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'purchase_requests',
        column: col('currencyId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requests',
        column: col('departmentId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requests',
        column: col('estimatedTotalCost', 'numeric', {
          notNull: true,
          default: lit('0'),
          codecRef: { codecId: 'pg/numeric-bignumber@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'purchase_requests',
        column: col('requestClassId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
