<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitConfigProvider } from '../../config-provider'
import { FitGrid, FitGridItem } from '../index'

const showMiddle = ref(true)
const listItems = ['一', '二', '三', '四', '五', '六', '七', '八']
const narrowItems = ['一', '二', '三', '四', '五', '六']
const innerItems = ['A', 'B', 'C', 'D']
</script>

<template>
  <FitConfigProvider>
    <div class="grid-states" data-testid="grid-states">
      <section class="grid-states__section">
        <h3 class="grid-states__title">嵌套栅格</h3>
        <FitGrid :cols="2" gap="md" data-testid="grid-states-nested">
          <FitGridItem data-testid="grid-states-nested-outer-1">
            <FitGrid :cols="2" gap="sm" data-testid="grid-states-nested-inner-1">
              <FitGridItem v-for="item in innerItems" :key="item">
                <div class="grid-states__cell">{{ item }}</div>
              </FitGridItem>
            </FitGrid>
          </FitGridItem>
          <FitGridItem data-testid="grid-states-nested-outer-2">
            <FitGrid :cols="2" gap="sm" data-testid="grid-states-nested-inner-2">
              <FitGridItem>
                <div class="grid-states__cell">E</div>
              </FitGridItem>
              <FitGridItem>
                <div class="grid-states__cell">F</div>
              </FitGridItem>
            </FitGrid>
          </FitGridItem>
        </FitGrid>
      </section>

      <section class="grid-states__section">
        <h3 class="grid-states__title">条件渲染</h3>
        <div class="grid-states__row">
          <div class="grid-states__conditional-wrap">
            <FitGrid :cols="3" gap="sm" data-testid="grid-states-conditional">
              <FitGridItem data-testid="grid-states-conditional-a">
                <div class="grid-states__cell">甲</div>
              </FitGridItem>
              <FitGridItem v-if="showMiddle" data-testid="grid-states-conditional-b">
                <div class="grid-states__cell">乙</div>
              </FitGridItem>
              <FitGridItem data-testid="grid-states-conditional-c">
                <div class="grid-states__cell">丙</div>
              </FitGridItem>
            </FitGrid>
          </div>
          <button
            type="button"
            class="grid-states__button"
            data-testid="grid-states-toggle"
            @click="showMiddle = !showMiddle"
          >
            {{ showMiddle ? '隐藏中间项' : '显示中间项' }}
          </button>
          <span class="grid-states__state" data-testid="grid-states-conditional-state">
            {{ showMiddle ? '显示中间项' : '隐藏中间项' }}
          </span>
        </div>
      </section>

      <section class="grid-states__section">
        <h3 class="grid-states__title">列表渲染（v-for）</h3>
        <FitGrid :cols="4" gap="sm" data-testid="grid-states-vfor">
          <FitGridItem v-for="item in listItems" :key="item">
            <div class="grid-states__cell">{{ item }}</div>
          </FitGridItem>
        </FitGrid>
      </section>

      <section class="grid-states__section">
        <h3 class="grid-states__title">窄屏响应式（base 1 / sm 2 / md 3）</h3>
        <FitGrid :cols="{ base: 1, sm: 2, md: 3 }" gap="sm" data-testid="grid-states-narrow">
          <FitGridItem
            v-for="item in narrowItems"
            :key="item"
            data-testid="grid-states-narrow-item"
          >
            <div class="grid-states__cell">{{ item }}</div>
          </FitGridItem>
        </FitGrid>
      </section>

      <section class="grid-states__section">
        <h3 class="grid-states__title">边界场景</h3>
        <div class="grid-states__edge">
          <div class="grid-states__edge-item">
            <span class="grid-states__caption">空栅格</span>
            <FitGrid :cols="3" data-testid="grid-states-empty" />
          </div>
          <div class="grid-states__edge-item">
            <span class="grid-states__caption">单子项</span>
            <FitGrid :cols="3" data-testid="grid-states-single">
              <FitGridItem>
                <div class="grid-states__cell">唯一项</div>
              </FitGridItem>
            </FitGrid>
          </div>
          <div class="grid-states__edge-item">
            <span class="grid-states__caption">长内容自动换行</span>
            <FitGrid :cols="2" gap="sm" data-testid="grid-states-long">
              <FitGridItem>
                <div class="grid-states__cell grid-states__cell--long">
                  这是一段较长的内容，用于验证栅格子项在窄容器中自动换行且不会撑破栅格轨道。这是一段较长的内容，用于验证栅格子项在窄容器中自动换行且不会撑破栅格轨道。
                </div>
              </FitGridItem>
              <FitGridItem>
                <div class="grid-states__cell">正常项</div>
              </FitGridItem>
            </FitGrid>
          </div>
        </div>
      </section>
    </div>
  </FitConfigProvider>
</template>

<style>
.grid-states {
  display: grid;
  gap: var(--fit-space-20);
  color: var(--fit-color-text-primary);
  font-family: var(--fit-font-family);
  font-size: var(--fit-text-body-size);
}
.grid-states__section {
  display: grid;
  gap: var(--fit-space-8);
}
.grid-states__title {
  margin: 0;
  font-size: var(--fit-text-title-size);
  line-height: var(--fit-text-title-line-height);
}
.grid-states__cell {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: var(--fit-space-40);
  padding: var(--fit-space-8) var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
  text-align: center;
}
.grid-states__cell--long {
  justify-content: flex-start;
  text-align: left;
  overflow-wrap: anywhere;
}
.grid-states__row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fit-space-12);
  align-items: center;
}
.grid-states__conditional-wrap {
  flex: 1 1 280px;
  min-width: 0;
}
.grid-states__button {
  height: var(--fit-control-height-sm);
  padding: 0 var(--fit-space-12);
  border: var(--fit-border-width) solid var(--fit-color-border-control);
  border-radius: var(--fit-radius-sm);
  background: var(--fit-color-bg-surface);
  color: var(--fit-color-text-primary);
  font-family: inherit;
  font-size: var(--fit-text-aux-size);
  cursor: pointer;
}
.grid-states__button:hover {
  background: var(--fit-state-hover-bg);
}
.grid-states__button:focus-visible {
  outline: var(--fit-focus-ring-width) solid var(--fit-color-primary);
  outline-offset: var(--fit-focus-ring-offset);
}
.grid-states__state {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
.grid-states__edge {
  display: grid;
  gap: var(--fit-space-12);
}
.grid-states__edge-item {
  display: grid;
  gap: var(--fit-space-4);
}
.grid-states__caption {
  color: var(--fit-color-text-secondary);
  font-size: var(--fit-text-aux-size);
  line-height: var(--fit-text-aux-line-height);
}
</style>
