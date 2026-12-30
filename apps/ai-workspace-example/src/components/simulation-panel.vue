<script setup lang="ts" vapor>
import { FitAiMarkdown } from '@geniusmanyxh/fit-ai/markdown'
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitCard } from '@geniusmanyxh/fit-ui/card'
import { FitSelect, type FitSelectOption, type FitSelectValue } from '@geniusmanyxh/fit-ui/select'
import { FitSwitch } from '@geniusmanyxh/fit-ui/switch'
import { SIMULATION_HELP } from '../data/seed'
import { workspaceStore } from '../store'

const store = workspaceStore

const delayOptions: FitSelectOption[] = [
  { label: '80 ms（快速）', value: 80 },
  { label: '200 ms（标准）', value: 200 },
  { label: '400 ms（慢速）', value: 400 },
]

type FlagKey = 'failNext' | 'outOfOrder' | 'failNextHistory' | 'failNextAttachment'

interface SimFlag {
  key: FlagKey
  label: string
  description: string
  testId: string
}

const flags: SimFlag[] = [
  {
    key: 'failNext',
    label: '下一次回答失败',
    description: '下一次回答产出 2 个分片后失败，用于验证错误态与重试。',
    testId: 'aiw-sim-fail',
  },
  {
    key: 'outOfOrder',
    label: '乱序 / 迟到分片',
    description: '流中插入旧序号迟到分片，停止后仍投递迟到分片，均应被丢弃。',
    testId: 'aiw-sim-out-of-order',
  },
  {
    key: 'failNextHistory',
    label: '历史加载失败',
    description: '下一次加载更早历史消息失败，用于验证失败提示与重试。',
    testId: 'aiw-sim-history-fail',
  },
  {
    key: 'failNextAttachment',
    label: '附件上传失败',
    description: '下一次附件上传进入失败态，用于验证错误状态与移除。',
    testId: 'aiw-sim-attachment-fail',
  },
]

function onDelayChange(value: FitSelectValue): void {
  const next = Number(Array.isArray(value) ? value[0] : value)
  store.setChunkDelay(next)
}
</script>

<template>
  <FitCard header="模拟控制" shadow="always" class="aiw-sim">
    <div class="aiw-sim__body" data-testid="aiw-simulation">
      <div class="aiw-sim__help">
        <FitAiMarkdown :content="SIMULATION_HELP" />
      </div>
      <div class="aiw-sim__field">
        <span class="aiw-sim__label">分片间隔</span>
        <FitSelect
          :model-value="store.simulation.chunkDelayMs"
          :options="delayOptions"
          label="分片间隔"
          size="sm"
          data-testid="aiw-sim-delay"
          @update:model-value="onDelayChange"
        />
      </div>
      <div class="aiw-sim__switches">
        <div v-for="flag in flags" :key="flag.key" class="aiw-sim__switch">
          <FitSwitch
            :model-value="store.simulation[flag.key]"
            :aria-label="flag.label"
            :data-testid="flag.testId"
            size="sm"
            @update:model-value="store.setSimulationFlag(flag.key, $event === true)"
          />
          <div class="aiw-sim__switch-text">
            <span class="aiw-sim__switch-label">{{ flag.label }}</span>
            <span class="aiw-sim__switch-desc">{{ flag.description }}</span>
          </div>
        </div>
      </div>
      <dl class="aiw-sim__stats" data-testid="aiw-stats">
        <div class="aiw-sim__stat">
          <dt>生成次数</dt>
          <dd data-testid="aiw-stat-generations">{{ store.stats.generations }}</dd>
        </div>
        <div class="aiw-sim__stat">
          <dt>已完成</dt>
          <dd data-testid="aiw-stat-completed">{{ store.stats.completed }}</dd>
        </div>
        <div class="aiw-sim__stat">
          <dt>已停止</dt>
          <dd data-testid="aiw-stat-cancelled">{{ store.stats.cancelled }}</dd>
        </div>
        <div class="aiw-sim__stat">
          <dt>失败</dt>
          <dd data-testid="aiw-stat-errors">{{ store.stats.errors }}</dd>
        </div>
        <div class="aiw-sim__stat">
          <dt>丢弃迟到分片</dt>
          <dd data-testid="aiw-stat-late">{{ store.stats.lateChunks }}</dd>
        </div>
        <div class="aiw-sim__stat">
          <dt>历史加载</dt>
          <dd data-testid="aiw-stat-history">{{ store.stats.historyLoads }}</dd>
        </div>
        <div class="aiw-sim__stat">
          <dt>附件上传</dt>
          <dd data-testid="aiw-stat-attachments">{{ store.stats.attachments }}</dd>
        </div>
      </dl>
      <div class="aiw-sim__log-head">
        <span class="aiw-sim__label">操作日志</span>
        <FitButton size="sm" data-testid="aiw-clear-log" @click="store.clearLog()">
          清空日志
        </FitButton>
      </div>
      <ul class="aiw-sim__log" data-testid="aiw-activity-log">
        <li
          v-for="entry in store.activityLog"
          :key="entry.id"
          class="aiw-sim__log-item"
          :class="`is-${entry.kind}`"
          data-testid="aiw-activity-item"
        >
          {{ entry.text }}
        </li>
        <li v-if="store.activityLog.length === 0" class="aiw-sim__log-empty">暂无操作记录</li>
      </ul>
    </div>
  </FitCard>
</template>

<style scoped>
.aiw-sim__body {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-12);
  min-width: 0;
}

.aiw-sim__help {
  padding: var(--fit-space-8) var(--fit-space-12);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-page);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.aiw-sim__field {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-4);
  min-width: 0;
}

.aiw-sim__label {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  font-weight: var(--fit-font-weight-medium);
}

.aiw-sim__switches {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-8);
  min-width: 0;
}

.aiw-sim__switch {
  display: flex;
  align-items: flex-start;
  gap: var(--fit-space-8);
  min-width: 0;
}

.aiw-sim__switch-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.aiw-sim__switch-label {
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  color: var(--fit-color-text-primary);
}

.aiw-sim__switch-desc {
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  color: var(--fit-color-text-secondary);
  overflow-wrap: anywhere;
}

.aiw-sim__stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
  gap: var(--fit-space-8);
  margin: 0;
}

.aiw-sim__stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--fit-space-8);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-md);
  background: var(--fit-color-bg-page);
}

.aiw-sim__stat dt {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}

.aiw-sim__stat dd {
  margin: 0;
  font-size: var(--fit-text-body-size);
  line-height: var(--fit-text-body-line-height);
  font-weight: var(--fit-font-weight-semibold);
}

.aiw-sim__log-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--fit-space-8);
}

.aiw-sim__log {
  display: flex;
  flex-direction: column;
  gap: var(--fit-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
  max-height: 160px;
  overflow-y: auto;
}

.aiw-sim__log-item {
  padding: var(--fit-space-4) var(--fit-space-8);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-page);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  color: var(--fit-color-text-primary);
  overflow-wrap: anywhere;
}

.aiw-sim__log-item.is-success {
  color: var(--fit-color-success);
}

.aiw-sim__log-item.is-warning {
  color: var(--fit-color-warning);
}

.aiw-sim__log-item.is-danger {
  color: var(--fit-color-danger);
}

.aiw-sim__log-empty {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
