<script setup lang="ts" vapor>
import { computed } from 'vue'
import { FitAlert } from '@geniusmanyxh/fit-ui/alert'
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitDialog } from '@geniusmanyxh/fit-ui/dialog'
import { FitDrawer } from '@geniusmanyxh/fit-ui/drawer'
import { useMessage } from '@geniusmanyxh/fit-ui/message'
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
const message = useMessage()

const active = computed(() => store.activeMember)
const drawerTitle = computed(() => (active.value ? `成员详情 · ${active.value.name}` : '成员详情'))
const departmentLabel = computed(() => {
  const value = active.value?.department ?? ''
  return DEPARTMENT_OPTIONS.find((option) => option.value === value)?.label ?? value
})
const roleLabel = computed(() => {
  const value = active.value?.role ?? ''
  return ROLE_OPTIONS.find((option) => option.value === value)?.label ?? value
})
const roleColor = computed(() => ROLE_COLORS[active.value?.role ?? ''] ?? 'neutral')
const statusOf = computed<MemberStatus>(() => {
  const value = active.value?.status
  return value === 'pending' || value === 'disabled' ? value : 'active'
})
const permissionText = computed(() => formatPermissions(active.value?.permissions ?? []))

function handleBeforeClose(): boolean {
  return !store.removing
}

function onDrawerClose(): void {
  store.closeDrawer()
}

function closeDrawer(): void {
  if (store.removing) return
  store.closeDrawer()
}

function requestRemove(): void {
  store.requestRemove()
}

function cancelRemove(): void {
  if (store.removing) return
  store.cancelRemove()
}

async function confirmRemove(): Promise<void> {
  const target = store.activeMember
  if (!target) return
  const ok = await store.confirmRemove()
  if (ok) {
    message.success({ content: `已移除成员「${target.name}」` })
    return
  }
  if (store.removeError) {
    message.danger({ content: `移除失败：${store.removeError}`, duration: 0 })
  }
}
</script>

<template>
  <FitDrawer
    v-model:open="store.drawerOpen"
    :title="drawerTitle"
    size="md"
    destroy-on-close
    :before-close="handleBeforeClose"
    @close="onDrawerClose"
  >
    <div v-if="active" class="mig-drawer" data-testid="mig-member-drawer">
      <div class="mig-drawer__head">
        <div class="mig-drawer__avatar" aria-hidden="true">{{ active.name.slice(0, 1) }}</div>
        <div class="mig-drawer__identity">
          <p class="mig-drawer__name" data-testid="mig-member-name">{{ active.name }}</p>
          <p class="mig-drawer__email" data-testid="mig-member-email">{{ active.email }}</p>
        </div>
      </div>
      <dl class="mig-drawer__info">
        <div class="mig-drawer__row">
          <dt>手机号</dt>
          <dd data-testid="mig-member-phone">{{ active.phone }}</dd>
        </div>
        <div class="mig-drawer__row">
          <dt>部门</dt>
          <dd data-testid="mig-member-department">{{ departmentLabel }}</dd>
        </div>
        <div class="mig-drawer__row">
          <dt>角色</dt>
          <dd>
            <FitTag
              :label="roleLabel"
              :color="roleColor"
              variant="soft"
              size="sm"
              data-testid="mig-member-role"
            />
          </dd>
        </div>
        <div class="mig-drawer__row">
          <dt>状态</dt>
          <dd>
            <FitTag
              :label="STATUS_LABELS[statusOf]"
              :color="STATUS_COLORS[statusOf]"
              variant="soft"
              size="sm"
              data-testid="mig-member-status"
            />
          </dd>
        </div>
        <div class="mig-drawer__row">
          <dt>权限</dt>
          <dd data-testid="mig-member-permissions">{{ permissionText }}</dd>
        </div>
        <div class="mig-drawer__row">
          <dt>通知</dt>
          <dd>{{ active.notifications ? '已开启' : '已关闭' }}</dd>
        </div>
        <div class="mig-drawer__row">
          <dt>最近更新</dt>
          <dd>{{ active.updatedAt }}</dd>
        </div>
      </dl>
      <div class="mig-drawer__bio">
        <h3 class="mig-subtitle">个人简介</h3>
        <p data-testid="mig-member-bio">{{ active.bio || '暂无简介' }}</p>
      </div>
    </div>
    <template #footer>
      <div class="mig-drawer__footer">
        <FitButton :disabled="store.removing" data-testid="mig-drawer-close" @click="closeDrawer">
          关闭
        </FitButton>
        <FitButton
          color="danger"
          variant="outline"
          :disabled="store.removing"
          data-testid="mig-remove-member"
          @click="requestRemove"
        >
          移除成员
        </FitButton>
      </div>
    </template>
  </FitDrawer>

  <FitDialog
    v-model:open="store.confirmRemoveOpen"
    title="确认移除成员"
    width="420px"
    :before-close="handleBeforeClose"
  >
    <div class="mig-confirm" data-testid="mig-confirm-remove">
      <p class="mig-confirm__text" data-testid="mig-confirm-text">
        将移除成员「{{ active?.name ?? '' }}」及其权限配置，此操作仅影响本地演示数据。
      </p>
      <FitAlert
        v-if="store.removeError"
        type="danger"
        title="移除失败"
        show-icon
        data-testid="mig-remove-error"
      >
        {{ store.removeError }}
      </FitAlert>
    </div>
    <template #footer>
      <FitButton :disabled="store.removing" data-testid="mig-confirm-cancel" @click="cancelRemove">
        取消
      </FitButton>
      <FitButton
        color="danger"
        variant="solid"
        :loading="store.removing"
        data-testid="mig-confirm-ok"
        @click="confirmRemove"
      >
        确认移除
      </FitButton>
    </template>
  </FitDialog>
</template>

<style scoped>
.mig-drawer {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
}

.mig-drawer__head {
  display: flex;
  align-items: center;
  gap: var(--fit-space-12);
}

.mig-drawer__avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: var(--fit-radius-circle);
  background: var(--fit-color-primary);
  color: var(--fit-color-on-primary);
  font-size: var(--fit-text-title-size);
  font-weight: var(--fit-font-weight-semibold);
}

.mig-drawer__identity {
  min-width: 0;
}

.mig-drawer__name {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
  font-weight: var(--fit-font-weight-semibold);
}

.mig-drawer__email {
  margin: 0;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  overflow-wrap: anywhere;
}

.mig-drawer__info {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-8);
  margin: 0;
}

.mig-drawer__row {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  gap: var(--fit-space-8);
  align-items: center;
}

.mig-drawer__row dt {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.mig-drawer__row dd {
  margin: 0;
  min-width: 0;
  overflow-wrap: anywhere;
}

.mig-drawer__bio p {
  margin: var(--fit-space-4) 0 0;
  color: var(--fit-color-text-secondary);
}

.mig-drawer__footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--fit-space-8);
  width: 100%;
}

.mig-confirm {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
}

.mig-confirm__text {
  margin: 0;
}
</style>
