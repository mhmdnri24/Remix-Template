#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0c483e3d6f1381f1acd6fa2f6266f88f7048142790a65d8d620baa3d535df6f7/contract';
import startContract from '../../snapshots/0c483e3d6f1381f1acd6fa2f6266f88f7048142790a65d8d620baa3d535df6f7/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/d61152b31af48e5d48a32782532361a9e746dbedd66f49174338afacd7bed924/contract';
import endContract from '../../snapshots/d61152b31af48e5d48a32782532361a9e746dbedd66f49174338afacd7bed924/contract.json' with { type: 'json' };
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
        table: 'ApprovalCycle',
        columns: [
          col('approvalMapId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('completedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('currentStepNumber', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('cycleNumber', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('documentId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('documentType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('mapVersion', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('snapshot', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('submittedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('submittedById', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ApprovalCycle_documentType_check_10ef2372',
            sql`"documentType" IN ('PURCHASE_REQUEST', 'PURCHASE_REQUISITION', 'REQUEST_FOR_QUOTATION', 'VENDOR_QUOTATION', 'QUOTATION_COMPARISON', 'PURCHASE_ORDER', 'PURCHASE_RECEIPT', 'PURCHASE_RETURN', 'PURCHASE_ORDER_AMENDMENT')`,
          ),
          checkExpression(
            'ApprovalCycle_status_check_fa15eb0d',
            sql`"status" IN ('PENDING', 'APPROVED', 'REJECTED', 'RETURNED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ApprovalDecision',
        columns: [
          col('actorUserId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('approvalTaskId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('comments', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('decidedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('decision', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ApprovalDecision_decision_check_4675d039',
            sql`"decision" IN ('APPROVE', 'REJECT', 'RETURN')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ApprovalEntitySetting',
        columns: [
          col('approvalMapId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('documentType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('requireApproval', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ApprovalEntitySetting_documentType_check_10ef2372',
            sql`"documentType" IN ('PURCHASE_REQUEST', 'PURCHASE_REQUISITION', 'REQUEST_FOR_QUOTATION', 'VENDOR_QUOTATION', 'QUOTATION_COMPARISON', 'PURCHASE_ORDER', 'PURCHASE_RECEIPT', 'PURCHASE_RETURN', 'PURCHASE_ORDER_AMENDMENT')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ApprovalHistory',
        columns: [
          col('action', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('actorUserId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('approvalCycleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('details', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ApprovalHistory_action_check_56b56628',
            sql`"action" IN ('SUBMITTED', 'TASK_ASSIGNED', 'STEP_STARTED', 'STEP_COMPLETED', 'TASK_COMPLETED', 'APPROVED', 'REJECTED', 'RETURNED', 'CANCELLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ApprovalMap',
        columns: [
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('documentType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('version', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ApprovalMap_documentType_check_10ef2372',
            sql`"documentType" IN ('PURCHASE_REQUEST', 'PURCHASE_REQUISITION', 'REQUEST_FOR_QUOTATION', 'VENDOR_QUOTATION', 'QUOTATION_COMPARISON', 'PURCHASE_ORDER', 'PURCHASE_RECEIPT', 'PURCHASE_RETURN', 'PURCHASE_ORDER_AMENDMENT')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ApprovalMapRule',
        columns: [
          col('approvalMapStepId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('conditionLogic', 'text', {
            notNull: true,
            default: lit('AND'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('isDefault', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('priority', 'int4', {
            notNull: true,
            default: lit(1),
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
            'ApprovalMapRule_conditionLogic_check_04868c5a',
            sql`"conditionLogic" IN ('AND', 'OR')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ApprovalMapStep',
        columns: [
          col('approvalMapId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('approvalMode', 'text', {
            notNull: true,
            default: lit('ANY'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('stepNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ApprovalMapStep_approvalMode_check_f5175a2f',
            sql`"approvalMode" IN ('ANY', 'ALL')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ApprovalRuleApprover',
        columns: [
          col('approvalRuleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('approverType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('userId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('workgroupId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('workgroupMode', 'text', {
            notNull: true,
            default: lit('ANY_MEMBER'),
            codecRef: { codecId: 'pg/text@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ApprovalRuleApprover_approverType_check_2e9dfa02',
            sql`"approverType" IN ('USER', 'WORKGROUP')`,
          ),
          checkExpression(
            'ApprovalRuleApprover_workgroupMode_check_08b4d4be',
            sql`"workgroupMode" IN ('ANY_MEMBER', 'ALL_MEMBERS')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ApprovalRuleCondition',
        columns: [
          col('approvalRuleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('fieldCode', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('operator', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('value', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('valueTo', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ApprovalRuleCondition_operator_check_6651658e',
            sql`"operator" IN ('EQUALS', 'NOT_EQUALS', 'GREATER_THAN', 'GREATER_THAN_OR_EQUAL', 'LESS_THAN', 'LESS_THAN_OR_EQUAL', 'IN', 'NOT_IN', 'CONTAINS', 'IS_EMPTY', 'IS_NOT_EMPTY', 'BETWEEN')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'ApprovalTask',
        columns: [
          col('approvalCycleId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('approverType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('assignedUserId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('assignedWorkgroupId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('completedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('dueAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('snapshot', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('stepApprovalMode', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('stepName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('stepNumber', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('workgroupMode', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'ApprovalTask_approverType_check_2e9dfa02',
            sql`"approverType" IN ('USER', 'WORKGROUP')`,
          ),
          checkExpression(
            'ApprovalTask_status_check_fa15eb0d',
            sql`"status" IN ('PENDING', 'APPROVED', 'REJECTED', 'RETURNED', 'CANCELLED')`,
          ),
          checkExpression(
            'ApprovalTask_stepApprovalMode_check_13f79e7c',
            sql`"stepApprovalMode" IN ('ANY', 'ALL')`,
          ),
          checkExpression(
            'ApprovalTask_workgroupMode_check_08b4d4be',
            sql`"workgroupMode" IN ('ANY_MEMBER', 'ALL_MEMBERS')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Workgroup',
        columns: [
          col('branchId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('companyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('departmentId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'WorkgroupMember',
        columns: [
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('isActive', 'bool', {
            notNull: true,
            default: lit(true),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('joinedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userCompanyId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('workgroupId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ApprovalCycle',
        constraint: 'approval_cycle_doc_uq',
        columns: ['companyId', 'documentType', 'documentId', 'cycleNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ApprovalDecision',
        constraint: 'approval_decision_actor_uq',
        columns: ['approvalTaskId', 'actorUserId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ApprovalEntitySetting',
        constraint: 'ApprovalEntitySetting_companyId_documentType_key',
        columns: ['companyId', 'documentType'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ApprovalMap',
        constraint: 'ApprovalMap_companyId_documentType_code_key',
        columns: ['companyId', 'documentType', 'code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ApprovalMapRule',
        constraint: 'ApprovalMapRule_approvalMapStepId_priority_key',
        columns: ['approvalMapStepId', 'priority'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'ApprovalMapStep',
        constraint: 'ApprovalMapStep_approvalMapId_stepNumber_key',
        columns: ['approvalMapId', 'stepNumber'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'Workgroup',
        constraint: 'Workgroup_companyId_code_key',
        columns: ['companyId', 'code'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'WorkgroupMember',
        constraint: 'WorkgroupMember_workgroupId_userCompanyId_key',
        columns: ['workgroupId', 'userCompanyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalCycle',
        index: 'ApprovalCycle_approvalMapId_idx_c0c04ec0',
        columns: ['approvalMapId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalCycle',
        index: 'ApprovalCycle_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalCycle',
        index: 'ApprovalCycle_submittedById_idx_89341c73',
        columns: ['submittedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalCycle',
        index: 'approval_cycle_doc_status_idx',
        columns: ['companyId', 'documentType', 'documentId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalCycle',
        index: 'approval_cycle_status_date_idx',
        columns: ['status', 'submittedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalDecision',
        index: 'ApprovalDecision_actorUserId_idx_96dac96c',
        columns: ['actorUserId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalDecision',
        index: 'ApprovalDecision_approvalTaskId_idx_9ec44bcb',
        columns: ['approvalTaskId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalDecision',
        index: 'approval_decision_actor_date_idx',
        columns: ['actorUserId', 'decidedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalEntitySetting',
        index: 'ApprovalEntitySetting_approvalMapId_idx_c0c04ec0',
        columns: ['approvalMapId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalEntitySetting',
        index: 'ApprovalEntitySetting_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalHistory',
        index: 'ApprovalHistory_actorUserId_idx_96dac96c',
        columns: ['actorUserId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalHistory',
        index: 'ApprovalHistory_approvalCycleId_idx_62a0f209',
        columns: ['approvalCycleId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalHistory',
        index: 'approval_history_actor_date_idx',
        columns: ['actorUserId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalHistory',
        index: 'approval_history_cycle_date_idx',
        columns: ['approvalCycleId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalMap',
        index: 'ApprovalMap_companyId_documentType_isActive_idx_5e2582b3',
        columns: ['companyId', 'documentType', 'isActive'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalMap',
        index: 'ApprovalMap_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalMap',
        index: 'ApprovalMap_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalMapRule',
        index: 'ApprovalMapRule_approvalMapStepId_idx_32e73208',
        columns: ['approvalMapStepId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalMapRule',
        index: 'ApprovalMapRule_approvalMapStepId_isActive_idx_f41a99b2',
        columns: ['approvalMapStepId', 'isActive'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalMapStep',
        index: 'ApprovalMapStep_approvalMapId_idx_c0c04ec0',
        columns: ['approvalMapId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalMapStep',
        index: 'ApprovalMapStep_approvalMapId_isActive_idx_3c1dbd76',
        columns: ['approvalMapId', 'isActive'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalRuleApprover',
        index: 'ApprovalRuleApprover_approvalRuleId_idx_76a86012',
        columns: ['approvalRuleId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalRuleApprover',
        index: 'ApprovalRuleApprover_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalRuleApprover',
        index: 'ApprovalRuleApprover_workgroupId_idx_8dbf4685',
        columns: ['workgroupId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalRuleCondition',
        index: 'ApprovalRuleCondition_approvalRuleId_idx_76a86012',
        columns: ['approvalRuleId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalTask',
        index: 'ApprovalTask_approvalCycleId_idx_62a0f209',
        columns: ['approvalCycleId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalTask',
        index: 'ApprovalTask_assignedUserId_idx_d0c6c9aa',
        columns: ['assignedUserId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalTask',
        index: 'ApprovalTask_assignedWorkgroupId_idx_04576794',
        columns: ['assignedWorkgroupId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalTask',
        index: 'approval_task_cycle_step_idx',
        columns: ['approvalCycleId', 'stepNumber', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalTask',
        index: 'approval_task_group_status_idx',
        columns: ['assignedWorkgroupId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ApprovalTask',
        index: 'approval_task_user_status_idx',
        columns: ['assignedUserId', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Workgroup',
        index: 'Workgroup_branchId_idx_d04da5bb',
        columns: ['branchId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Workgroup',
        index: 'Workgroup_companyId_idx_33acc5ed',
        columns: ['companyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Workgroup',
        index: 'Workgroup_companyId_isActive_idx_6f8da694',
        columns: ['companyId', 'isActive'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Workgroup',
        index: 'Workgroup_createdById_idx_8bf640ed',
        columns: ['createdById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Workgroup',
        index: 'Workgroup_departmentId_idx_8e261ed8',
        columns: ['departmentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'WorkgroupMember',
        index: 'WorkgroupMember_userCompanyId_idx_16e560e2',
        columns: ['userCompanyId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'WorkgroupMember',
        index: 'WorkgroupMember_userCompanyId_isActive_idx_8f505560',
        columns: ['userCompanyId', 'isActive'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'WorkgroupMember',
        index: 'WorkgroupMember_workgroupId_idx_8dbf4685',
        columns: ['workgroupId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalCycle',
        foreignKey: {
          name: 'ApprovalCycle_approvalMapId_fkey',
          columns: ['approvalMapId'],
          references: { schema: 'public', table: 'ApprovalMap', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalCycle',
        foreignKey: {
          name: 'ApprovalCycle_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalCycle',
        foreignKey: {
          name: 'ApprovalCycle_submittedById_fkey',
          columns: ['submittedById'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalDecision',
        foreignKey: {
          name: 'ApprovalDecision_actorUserId_fkey',
          columns: ['actorUserId'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalDecision',
        foreignKey: {
          name: 'ApprovalDecision_approvalTaskId_fkey',
          columns: ['approvalTaskId'],
          references: { schema: 'public', table: 'ApprovalTask', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalEntitySetting',
        foreignKey: {
          name: 'ApprovalEntitySetting_approvalMapId_fkey',
          columns: ['approvalMapId'],
          references: { schema: 'public', table: 'ApprovalMap', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalEntitySetting',
        foreignKey: {
          name: 'ApprovalEntitySetting_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalHistory',
        foreignKey: {
          name: 'ApprovalHistory_actorUserId_fkey',
          columns: ['actorUserId'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalHistory',
        foreignKey: {
          name: 'ApprovalHistory_approvalCycleId_fkey',
          columns: ['approvalCycleId'],
          references: { schema: 'public', table: 'ApprovalCycle', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalMap',
        foreignKey: {
          name: 'ApprovalMap_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalMap',
        foreignKey: {
          name: 'ApprovalMap_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalMapRule',
        foreignKey: {
          name: 'ApprovalMapRule_approvalMapStepId_fkey',
          columns: ['approvalMapStepId'],
          references: { schema: 'public', table: 'ApprovalMapStep', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalMapStep',
        foreignKey: {
          name: 'ApprovalMapStep_approvalMapId_fkey',
          columns: ['approvalMapId'],
          references: { schema: 'public', table: 'ApprovalMap', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalRuleApprover',
        foreignKey: {
          name: 'ApprovalRuleApprover_approvalRuleId_fkey',
          columns: ['approvalRuleId'],
          references: { schema: 'public', table: 'ApprovalMapRule', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalRuleApprover',
        foreignKey: {
          name: 'ApprovalRuleApprover_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalRuleApprover',
        foreignKey: {
          name: 'ApprovalRuleApprover_workgroupId_fkey',
          columns: ['workgroupId'],
          references: { schema: 'public', table: 'Workgroup', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalRuleCondition',
        foreignKey: {
          name: 'ApprovalRuleCondition_approvalRuleId_fkey',
          columns: ['approvalRuleId'],
          references: { schema: 'public', table: 'ApprovalMapRule', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalTask',
        foreignKey: {
          name: 'ApprovalTask_approvalCycleId_fkey',
          columns: ['approvalCycleId'],
          references: { schema: 'public', table: 'ApprovalCycle', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalTask',
        foreignKey: {
          name: 'ApprovalTask_assignedUserId_fkey',
          columns: ['assignedUserId'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ApprovalTask',
        foreignKey: {
          name: 'ApprovalTask_assignedWorkgroupId_fkey',
          columns: ['assignedWorkgroupId'],
          references: { schema: 'public', table: 'Workgroup', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Workgroup',
        foreignKey: {
          name: 'Workgroup_branchId_fkey',
          columns: ['branchId'],
          references: { schema: 'public', table: 'branches', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Workgroup',
        foreignKey: {
          name: 'Workgroup_companyId_fkey',
          columns: ['companyId'],
          references: { schema: 'public', table: 'companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Workgroup',
        foreignKey: {
          name: 'Workgroup_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'app_users', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Workgroup',
        foreignKey: {
          name: 'Workgroup_departmentId_fkey',
          columns: ['departmentId'],
          references: { schema: 'public', table: 'departments', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'WorkgroupMember',
        foreignKey: {
          name: 'WorkgroupMember_userCompanyId_fkey',
          columns: ['userCompanyId'],
          references: { schema: 'public', table: 'user_companies', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'WorkgroupMember',
        foreignKey: {
          name: 'WorkgroupMember_workgroupId_fkey',
          columns: ['workgroupId'],
          references: { schema: 'public', table: 'Workgroup', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
