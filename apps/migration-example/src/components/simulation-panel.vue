<script setup lang="ts" vapor>
import { migrationStore } from '../store'

// 本组件同样依赖 @geniusmanyxh/fit-ui/vite 自动导入 FitCard / FitSwitch / FitSelect。
const store = migrationStore

const delayOptions = [
  { value: 120, label: '120 ms（快）' },
  { value: 240, label: '240 ms（标准）' },
  { value: 600, label: '600 ms（慢）' },
]

function onFailNextSaveChange(value: boolean | string | number): void {
  store.simulation.failNextSave = value === true
}

function onFailNextRemoveChange(value: boolean | string | number): void {
  store.simulation.failNextRemove = value === true
}

function onDelayChange(value: string | number | (string | number)[]): void {
  const next = Number(Array.isArray(value) ? (value[0] ?? 0) : value)
  if (next === 120 || next === 240 || next === 600) store.simulation.delayMs = next
}

function kindClass(kind: string): string {
  return `mig-log__kind mig-log__kind--${kind}`
}
</script>

<template>
  <FitCard class="mig-card mig-sim-card" shadow="always" data-testid="mig-simulation">
    <div class="mig-card__head">
      <div>
        <h2 class="mig-section-title">模拟控制与状态</h2>
        <p class="mig-section-desc">
          本地模拟异步（保存 / 移除延迟与一次性失败），不发起任何真实网络请求。
        </p>
      </div>
    </div>

    <div class="mig-sim-list">
      <div class="mig-sim-row">
        <div class="mig-sim-row__label">
          <span class="mig-sim-row__title">下一次保存失败</span>
          <span class="mig-sim-row__desc">开启后仅下一次保存返回失败（一次性）</span>
        </div>
        <FitSwitch
          :model-value="store.simulation.failNextSave"
          aria-label="下一次保存失败"
          data-testid="mig-sim-fail-save"
          @update:model-value="onFailNextSaveChange"
        />
      </div>
      <div class="mig-sim-row">
        <div class="mig-sim-row__label">
          <span class="mig-sim-row__title">下一次移除失败</span>
          <span class="mig-sim-row__desc">开启后仅下一次移除成员返回失败（一次性）</span>
        </div>
        <FitSwitch
          :model-value="store.simulation.failNextRemove"
          aria-label="下一次移除失败"
          data-testid="mig-sim-fail-remove"
          @update:model-value="onFailNextRemoveChange"
        />
      </div>
      <div class="mig-sim-row">
        <div class="mig-sim-row__label">
          <span class="mig-sim-row__title">模拟延迟</span>
          <span class="mig-sim-row__desc">保存与移除的异步延迟</span>
        </div>
        <div class="mig-sim-row__control">
          <FitSelect
            :model-value="store.simulation.delayMs"
            :options="delayOptions"
            label="模拟延迟"
            data-testid="mig-sim-delay"
            @update:model-value="onDelayChange"
          />
        </div>
      </div>
    </div>

    <div class="mig-stats" data-testid="mig-stats">
      <div class="mig-stat">
        <span class="mig-stat__label">保存成功</span>
        <span class="mig-stat__value" data-testid="mig-stats-saves">{{ store.stats.saves }}</span>
      </div>
      <div class="mig-stat">
        <span class="mig-stat__label">保存失败</span>
        <span class="mig-stat__value" data-testid="mig-stats-save-failures">
          {{ store.stats.saveFailures }}
        </span>
      </div>
      <div class="mig-stat">
        <span class="mig-stat__label">校验失败</span>
        <span class="mig-stat__value" data-testid="mig-stats-validation-failures">
          {{ store.stats.validationFailures }}
        </span>
      </div>
      <div class="mig-stat">
        <span class="mig-stat__label">移除成功</span>
        <span class="mig-stat__value" data-testid="mig-stats-removals">
          {{ store.stats.removals }}
        </span>
      </div>
      <div class="mig-stat">
        <span class="mig-stat__label">移除失败</span>
        <span class="mig-stat__value" data-testid="mig-stats-remove-failures">
          {{ store.stats.removeFailures }}
        </span>
      </div>
    </div>

    <div class="mig-log" data-testid="mig-activity-log">
      <h3 class="mig-subtitle">操作日志</h3>
      <p
        v-if="store.activityLog.length === 0"
        class="mig-log__empty"
        data-testid="mig-activity-empty"
      >
        暂无操作记录
      </p>
      <ul v-else class="mig-log__list">
        <li
          v-for="entry in store.activityLog"
          :key="entry.id"
          class="mig-log__item"
          data-testid="mig-activity-item"
        >
          <span :class="kindClass(entry.kind)">{{ entry.title }}</span>
          <span class="mig-log__detail">{{ entry.detail }}</span>
          <span class="mig-log__time">{{ entry.time }}</span>
        </li>
      </ul>
    </div>
  </FitCard>
</template>

<style scoped>
.mig-sim-list {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
}

.mig-sim-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-12);
}

.mig-sim-row__label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.mig-sim-row__title {
  font-weight: var(--fit-font-weight-medium);
}

.mig-sim-row__desc {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.mig-sim-row__control {
  flex: none;
  width: 168px;
}

.mig-stats {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--fit-space-8);
  margin-top: var(--fit-space-16);
}

.mig-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--fit-space-8);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-elevated);
  text-align: center;
}

.mig-stat__label {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.mig-stat__value {
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
  font-weight: var(--fit-font-weight-semibold);
}

.mig-log {
  margin-top: var(--fit-space-16);
}

.mig-log__empty {
  margin: var(--fit-space-4) 0 0;
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
}

.mig-log__list {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-4);
  max-height: 132px;
  margin: var(--fit-space-4) 0 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.mig-log__item {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--fit-space-8);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.mig-log__kind {
  font-weight: var(--fit-font-weight-medium);
}

.mig-log__kind--success {
  color: var(--fit-color-success);
}

.mig-log__kind--warning {
  color: var(--fit-color-warning);
}

.mig-log__kind--danger {
  color: var(--fit-color-danger);
}

.mig-log__kind--info {
  color: var(--fit-color-info);
}

.mig-log__detail {
  color: var(--fit-color-text-secondary);
  min-width: 0;
  overflow-wrap: anywhere;
}

.mig-log__time {
  margin-left: auto;
  color: var(--fit-color-text-secondary);
}

@media (max-width: 639px) {
  .mig-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .mig-sim-row__control {
    width: 140px;
  }
}
</style>
