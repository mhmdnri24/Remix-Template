#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0e2f412fd6c9f72751aaa53f0d1550abed378bd2a3fd862441322e08e024c5ed/contract';
import endContract from '../../snapshots/0e2f412fd6c9f72751aaa53f0d1550abed378bd2a3fd862441322e08e024c5ed/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/b5a0828fedd722299bac86bec1f6ff2b828d602254695d6dc211056678a05ade/contract';
import startContract from '../../snapshots/b5a0828fedd722299bac86bec1f6ff2b828d602254695d6dc211056678a05ade/contract.json' with { type: 'json' };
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
      this.createTable({
        schema: 'public',
        table: 'Menu',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('externalUrl', 'character varying(500)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 500 } },
          }),
          col('icon', 'character varying(80)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 80 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isVisible', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('menuCode', 'character varying(40)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 40 } },
          }),
          col('menuName', 'character varying(120)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 120 } },
          }),
          col('menuType', 'text', {
            notNull: true,
            default: lit('PAGE'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('openInNewTab', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('parentId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('permissionMode', 'text', {
            notNull: true,
            default: lit('ANY'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('routePath', 'character varying(255)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('sortOrder', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Menu_menuType_check_828f242c',
            sql`"menuType" IN ('GROUP', 'PAGE', 'EXTERNAL')`,
          ),
          checkExpression(
            'Menu_permissionMode_check_34a0b585',
            sql`"permissionMode" IN ('ANY', 'ALL')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'MenuPermission',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('menuId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('permissionId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Menu',
        constraint: 'Menu_menuCode_key',
        columns: ['menuCode'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'MenuPermission',
        constraint: 'MenuPermission_menuId_permissionId_key',
        columns: ['menuId', 'permissionId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Menu',
        index: 'Menu_isActive_isVisible_idx_ca097ea4',
        columns: ['isActive', 'isVisible'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Menu',
        index: 'Menu_parentId_idx_6a68f597',
        columns: ['parentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Menu',
        index: 'Menu_parentId_sortOrder_idx_3d693f96',
        columns: ['parentId', 'sortOrder'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuPermission',
        index: 'MenuPermission_menuId_idx_261f575e',
        columns: ['menuId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MenuPermission',
        index: 'MenuPermission_permissionId_idx_f46fcdf5',
        columns: ['permissionId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Menu',
        foreignKey: {
          name: 'Menu_parentId_fkey',
          columns: ['parentId'],
          references: { schema: 'public', table: 'Menu', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuPermission',
        foreignKey: {
          name: 'MenuPermission_menuId_fkey',
          columns: ['menuId'],
          references: { schema: 'public', table: 'Menu', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MenuPermission',
        foreignKey: {
          name: 'MenuPermission_permissionId_fkey',
          columns: ['permissionId'],
          references: { schema: 'public', table: 'permissions', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
