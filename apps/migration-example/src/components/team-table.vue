<script setup lang="ts" vapor>
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitCard } from '@geniusmanyxh/fit-ui/card'
import { FitTable, type FitTableColumn, type FitTableRow } from '@geniusmanyxh/fit-ui/table'
import { FitTag } from '@geniusmanyxh/fit-ui/tag'
import {
  DEPARTMENT_OPTIONS,
  ROLE_COLORS,
  ROLE_OPTIONS,
  STATUS_COLORS,
  STATUS_LABELS,
} from '../data/seed'
import { migrationStore } from '../store'
import type { MemberStatus } from '../types'
import { formatPermissions } from '../utils/profile'

const store = migrationStore

const columns: FitTableColumn[] = [
  { key: 'name', label: '姓名', width: 96 },
  { key: 'email', label: '邮箱', minWidth: 200 },
  { key: 'department', label: '部门', width: 92 },
  { key: 'role', label: '角色', width: 96 },
  { key: 'permissions', label: '权限', minWidth: 180 },
  { key: 'status', label: '状态', width: 92 },
  { key: 'actions', label: '操作', width: 84, fixed: 'right' },
]

function textOf(row: FitTableRow, key: string): string {
  const value = row[key]
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

function idOf(row: FitTableRow): string {
  return typeof row.id === 'string' ? row.id : ''
}

function departmentLabel(row: FitTableRow): string {
  const value = textOf(row, 'department')
  return DEPARTMENT_OPTIONS.find((option) => option.value === value)?.label ?? value
}

function roleLabel(row: FitTableRow): string {
  const value = textOf(row, 'role')
  return ROLE_OPTIONS.find((option) => option.value === value)?.label ?? value
}

function roleColor(row: FitTableRow): 'primary' | 'success' | 'neutral' {
  return ROLE_COLORS[textOf(row, 'role')] ?? 'neutral'
}

function statusOf(row: FitTableRow): MemberStatus {
  const value = textOf(row, 'status')
  return value === 'pending' || value === 'disabled' ? value : 'active'
}

function permissionText(row: FitTableRow): string {
  const value = row.permissions
  return Array.isArray(value)
    ? formatPermissions(value.filter((item): item is string => typeof item === 'string'))
    : ''
}

function viewMember(row: FitTableRow): void {
  const id = idOf(row)
  const member = store.members.find((item) => item.id === id)
  if (member) store.openMember(member)
}
</script>

<template>
  <FitCard class="mig-card mig-team-card" shadow="always" data-testid="mig-team-card">
    <div class="mig-card__head">
      <div>
        <h2 class="mig-section-title">团队成员与权限</h2>
        <p class="mig-section-desc" data-testid="mig-table-hint">
          FitTable 浅层响应式：保存或移除成员后整体替换数据数组引用；单元格插槽由 1.x 的 #cell 改为
          #default。
        </p>
      </div>
      <div class="mig-team-meta">
        <span class="mig-chip" data-testid="mig-member-count"
          >共 {{ store.members.length }} 位成员</span
        >
        <span class="mig-chip" data-testid="mig-members-revision">
          数据修订 #{{ store.membersRevision }}
        </span>
      </div>
    </div>

    <FitTable
      :data="store.members"
      :columns="columns"
      row-key="id"
      stripe
      data-testid="mig-team-table"
    >
      <template #default="{ row, column }">
        <template v-if="column.key === 'role'">
          <FitTag
            :label="roleLabel(row)"
            :color="roleColor(row)"
            variant="soft"
            size="sm"
            :data-testid="`mig-role-${idOf(row)}`"
          />
        </template>
        <template v-else-if="column.key === 'permissions'">
          <span class="mig-permission-text" :data-testid="`mig-permissions-${idOf(row)}`">
            {{ permissionText(row) }}
          </span>
        </template>
        <template v-else-if="column.key === 'status'">
          <FitTag
            :label="STATUS_LABELS[statusOf(row)]"
            :color="STATUS_COLORS[statusOf(row)]"
            variant="soft"
            size="sm"
            :data-testid="`mig-status-${idOf(row)}`"
          />
        </template>
        <template v-else-if="column.key === 'department'">{{ departmentLabel(row) }}</template>
        <template v-else-if="column.key === 'actions'">
          <FitButton
            size="sm"
            variant="text"
            color="primary"
            :data-testid="`mig-view-${idOf(row)}`"
            @click.stop="viewMember(row)"
          >
            查看
          </FitButton>
        </template>
        <template v-else>{{ textOf(row, column.key) }}</template>
      </template>
    </FitTable>
  </FitCard>
</template>

<style scoped>
.mig-team-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
}

.mig-permission-text {
  color: var(--fit-color-text-secondary);
}
</style>
