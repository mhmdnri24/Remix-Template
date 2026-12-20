#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/b5a0828fedd722299bac86bec1f6ff2b828d602254695d6dc211056678a05ade/contract';
import endContract from '../../snapshots/b5a0828fedd722299bac86bec1f6ff2b828d602254695d6dc211056678a05ade/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ebfe11bd8ecaf9a9f6018625d2e558ace2b80f04dc5caf49af6e986da008bae3/contract';
import startContract from '../../snapshots/ebfe11bd8ecaf9a9f6018625d2e558ace2b80f04dc5caf49af6e986da008bae3/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropConstraint({
        schema: 'public',
        table: 'departments',
        constraint: 'departments_companyId_id_key',
      }),
      this.addUnique({
        schema: 'public',
        table: 'departments',
        constraint: 'departments_companyId_departmentCode_key',
        columns: ['companyId', 'departmentCode'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
