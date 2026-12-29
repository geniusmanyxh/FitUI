<script setup lang="ts" vapor>
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitCard } from '@geniusmanyxh/fit-ui/card'
import { FitGrid, FitGridItem } from '@geniusmanyxh/fit-ui/grid'
import { FitSelect, type FitSelectOption, type FitSelectValue } from '@geniusmanyxh/fit-ui/select'
import { FitSwitch, type FitSwitchValue } from '@geniusmanyxh/fit-ui/switch'
import { FitTag } from '@geniusmanyxh/fit-ui/tag'
import { adminStore } from '../store'
import type { ActivityEntry } from '../types'

type SimFlagKey =
  | 'failNextList'
  | 'failNextCustomer'
  | 'failNextSave'
  | 'failNextUpload'
  | 'failNextBatch'
  | 'outOfOrder'
  | 'emptyResult'

interface SimFlag {
  key: SimFlagKey
  label: string
  description: string
  testId: string
}

const store = adminStore

const delayOptions: FitSelectOption[] = [
  { label: '0 ms（即时）', value: 0 },
  { label: '100 ms（快速）', value: 100 },
  { label: '200 ms（默认）', value: 200 },
  { label: '600 ms（较慢）', value: 600 },
  { label: '1200 ms（很慢）', value: 1200 },
]

const simFlags: SimFlag[] = [
  {
    key: 'failNextList',
    label: '列表下一次失败',
    description: '下一次订单列表请求返回错误，用于验证错误态与重试。',
    testId: 'admin-sim-fail-list',
  },
  {
    key: 'failNextCustomer',
    label: '客户搜索下一次失败',
    description: '下一次远程客户搜索失败，用于验证下拉错误态与重试。',
    testId: 'admin-sim-fail-customer',
  },
  {
    key: 'failNextSave',
    label: '保存下一次失败',
    description: '下一次保存订单失败，用于验证抽屉内错误提示与重试。',
    testId: 'admin-sim-fail-save',
  },
  {
    key: 'failNextUpload',
    label: '上传下一次失败',
    description: '下一次附件上传失败，用于验证上传错误与表单校验。',
    testId: 'admin-sim-fail-upload',
  },
  {
    key: 'failNextBatch',
    label: '批量下一次失败',
    description: '下一次批量操作失败，用于验证批量错误提示。',
    testId: 'admin-sim-fail-batch',
  },
  {
    key: 'outOfOrder',
    label: '乱序响应',
    description: '每个接口第 1 次请求慢、第 2 次快，用于验证迟到响应被丢弃。',
    testId: 'admin-sim-out-of-order',
  },
  {
    key: 'emptyResult',
    label: '空结果',
    description: '订单列表始终返回空结果，用于验证空数据态。',
    testId: 'admin-sim-empty',
  },
]

const kindMeta: Record<
  ActivityEntry['kind'],
  { label: string; color: 'primary' | 'success' | 'warning' | 'danger' }
> = {
  info: { label: '信息', color: 'primary' },
  success: { label: '成功', color: 'success' },
  warning: { label: '警告', color: 'warning' },
  danger: { label: '错误', color: 'danger' },
}

function onDelayChange(value: FitSelectValue): void {
  const next = Number(Array.isArray(value) ? value[0] : value)
  if (Number.isFinite(next) && next >= 0) store.simulation.delayMs = next
}

function onFlagChange(key: SimFlagKey, value: FitSwitchValue): void {
  store.simulation[key] = value === true
}

function resetMock(): void {
  void store.resetMockData()
}

function clearLog(): void {
  store.clearLog()
}
</script>

<template>
  <section class="admin-debug" data-testid="admin-debug">
    <FitCard header="模拟控制" shadow="always">
      <div class="debug-controls">
        <div class="debug-delay">
          <span class="debug-label">模拟延迟</span>
          <FitSelect
            :model-value="store.simulation.delayMs"
            :options="delayOptions"
            label="模拟延迟"
            data-testid="admin-sim-delay"
            @update:model-value="onDelayChange"
          />
        </div>
        <div class="debug-switches">
          <div v-for="flag in simFlags" :key="flag.key" class="debug-switch">
            <FitSwitch
              :model-value="store.simulation[flag.key]"
              :aria-label="flag.label"
              :data-testid="flag.testId"
              @update:model-value="(value) => onFlagChange(flag.key, value)"
            />
            <div class="debug-switch__text">
              <span class="debug-switch__label">{{ flag.label }}</span>
              <span class="debug-switch__desc">{{ flag.description }}</span>
            </div>
          </div>
        </div>
        <div class="debug-actions">
          <FitButton
            color="primary"
            variant="solid"
            data-testid="admin-sim-reset"
            @click="resetMock"
          >
            重置模拟数据
          </FitButton>
          <FitButton data-testid="admin-clear-log" @click="clearLog">清空日志</FitButton>
        </div>
      </div>
    </FitCard>

    <FitGrid :cols="{ base: 1, sm: 2, lg: 4 }" gap="md">
      <FitGridItem :span="1">
        <FitCard shadow="always">
          <div class="debug-stat">
            <span class="debug-stat__label">列表请求次数</span>
            <span class="debug-stat__value" data-testid="admin-stats-list-requests">
              {{ store.stats.listRequests }}
            </span>
          </div>
        </FitCard>
      </FitGridItem>
      <FitGridItem :span="1">
        <FitCard shadow="always">
          <div class="debug-stat">
            <span class="debug-stat__label">丢弃迟到响应</span>
            <span class="debug-stat__value" data-testid="admin-stats-discarded">
              {{ store.stats.discarded }}
            </span>
          </div>
        </FitCard>
      </FitGridItem>
      <FitGridItem :span="1">
        <FitCard shadow="always">
          <div class="debug-stat">
            <span class="debug-stat__label">保存成功</span>
            <span class="debug-stat__value" data-testid="admin-stats-saves">
              {{ store.stats.saves }}
            </span>
          </div>
        </FitCard>
      </FitGridItem>
      <FitGridItem :span="1">
        <FitCard shadow="always">
          <div class="debug-stat">
            <span class="debug-stat__label">保存失败</span>
            <span class="debug-stat__value" data-testid="admin-stats-save-failures">
              {{ store.stats.saveFailures }}
            </span>
          </div>
        </FitCard>
      </FitGridItem>
      <FitGridItem :span="1">
        <FitCard shadow="always">
          <div class="debug-stat">
            <span class="debug-stat__label">附件上传</span>
            <span class="debug-stat__value" data-testid="admin-stats-uploads">
              {{ store.stats.uploads }}
            </span>
          </div>
        </FitCard>
      </FitGridItem>
      <FitGridItem :span="1">
        <FitCard shadow="always">
          <div class="debug-stat">
            <span class="debug-stat__label">上传失败</span>
            <span class="debug-stat__value" data-testid="admin-stats-upload-failures">
              {{ store.stats.uploadFailures }}
            </span>
          </div>
        </FitCard>
      </FitGridItem>
      <FitGridItem :span="1">
        <FitCard shadow="always">
          <div class="debug-stat">
            <span class="debug-stat__label">批量操作</span>
            <span class="debug-stat__value" data-testid="admin-stats-batches">
              {{ store.stats.batches }}
            </span>
          </div>
        </FitCard>
      </FitGridItem>
    </FitGrid>

    <FitCard header="操作日志" shadow="always">
      <div
        v-if="store.activityLog.length === 0"
        class="debug-log-empty"
        data-testid="admin-activity-empty"
      >
        暂无操作日志
      </div>
      <ol v-else class="debug-log" data-testid="admin-activity-log">
        <li
          v-for="entry in store.activityLog"
          :key="entry.id"
          class="debug-log__item"
          data-testid="admin-activity-item"
        >
          <span class="debug-log__time">{{ entry.time }}</span>
          <FitTag
            :label="kindMeta[entry.kind].label"
            :color="kindMeta[entry.kind].color"
            variant="soft"
            size="sm"
          />
          <span class="debug-log__title">{{ entry.title }}</span>
          <span v-if="entry.detail" class="debug-log__detail">{{ entry.detail }}</span>
        </li>
      </ol>
    </FitCard>
  </section>
</template>

<style scoped>
.admin-debug {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
}

.debug-controls {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-16);
}

.debug-delay {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-4);
  max-width: 280px;
}

.debug-label {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.debug-switches {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--fit-space-12);
}

.debug-switch {
  display: flex;
  align-items: flex-start;
  gap: var(--fit-space-8);
  min-width: 0;
}

.debug-switch__text {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-2);
  min-width: 0;
}

.debug-switch__label {
  font-weight: var(--fit-font-weight-medium);
}

.debug-switch__desc {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.debug-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-8);
}

.debug-stat {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-4);
}

.debug-stat__label {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.debug-stat__value {
  font-size: var(--fit-text-title-size);
  font-weight: var(--fit-font-weight-semibold);
  line-height: var(--fit-text-title-line-height);
  font-variant-numeric: tabular-nums;
}

.debug-log-empty {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.debug-log {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-8);
  margin: 0;
  padding: 0;
  list-style: none;
}

.debug-log__item {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--fit-space-8);
  padding-bottom: var(--fit-space-8);
  border-bottom: 1px solid var(--fit-color-border-subtle);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.debug-log__item:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.debug-log__time {
  color: var(--fit-color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.debug-log__title {
  font-weight: var(--fit-font-weight-medium);
}

.debug-log__detail {
  color: var(--fit-color-text-secondary);
}

@media (max-width: 767px) {
  .debug-switches {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
