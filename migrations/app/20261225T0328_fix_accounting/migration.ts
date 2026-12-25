#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/76130eaf4e2604754766c0c9baf0d1db369aa82ec4034fef7b0486fafcea516a/contract';
import endContract from '../../snapshots/76130eaf4e2604754766c0c9baf0d1db369aa82ec4034fef7b0486fafcea516a/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/814c069ccb974599abea7c8b97fd71fc695a940390b873302fcc136049bea4f5/contract';
import startContract from '../../snapshots/814c069ccb974599abea7c8b97fd71fc695a940390b873302fcc136049bea4f5/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropIndex({
        schema: 'public',
        table: 'AccountingPeriod',
        index: 'AccountingPeriod_startDate_endDate_status_idx_8671bf40',
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'AccountingPeriod',
        column: 'companyId',
        type: 'uuid',
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountingPeriod',
        index: 'AccountingPeriod_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountingPeriod',
        index: 'AccountingPeriod_companyId_startDate_endDate_idx_914d66c9',
        columns: ['companyId', 'startDate', 'endDate'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AccountingPeriod',
        index: 'AccountingPeriod_fiscalYearId_status_idx_c40f6363',
        columns: ['fiscalYearId', 'status'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AccountingPeriod',
        foreignKey: {
          name: 'AccountingPeriod_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
