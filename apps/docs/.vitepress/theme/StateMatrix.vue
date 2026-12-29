<script setup lang="ts">
// E05 组件状态展示矩阵表：消费主题包共享数据源（packages/theme/src/state-matrix.ts），
// 与视觉回归 spec、主题编辑器状态预览共用同一份状态清单与单元格标识。
import {
  FIT_STATE_MATRIX_COMPONENTS,
  FIT_STATE_MATRIX_STATES,
  getStateMatrixCellId,
} from '../../../../packages/theme/src/index'
</script>

<template>
  <div class="fit-state-matrix" data-testid="state-matrix-table">
    <div class="fit-state-matrix__legend">
      <div
        v-for="state in FIT_STATE_MATRIX_STATES"
        :key="state.key"
        class="fit-state-matrix__legend-item"
      >
        <span class="fit-state-matrix__state-label">{{ state.label }}</span>
        <span class="fit-state-matrix__state-desc">{{ state.description }}</span>
      </div>
    </div>
    <div class="fit-state-matrix__scroll">
      <table class="fit-state-matrix__table">
        <thead>
          <tr>
            <th scope="col">组件</th>
            <th v-for="state in FIT_STATE_MATRIX_STATES" :key="state.key" scope="col">
              {{ state.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="component in FIT_STATE_MATRIX_COMPONENTS" :key="component.id">
            <th scope="row">
              <span class="fit-state-matrix__name">{{ component.title }}</span>
              <code class="fit-state-matrix__code">{{ component.name }}</code>
              <span v-if="component.note" class="fit-state-matrix__note">{{ component.note }}</span>
            </th>
            <td
              v-for="state in FIT_STATE_MATRIX_STATES"
              :key="state.key"
              :data-testid="getStateMatrixCellId(component.id, state.key)"
            >
              <span
                v-if="component.states.includes(state.key)"
                class="fit-state-matrix__yes"
                :aria-label="`${component.title} 支持${state.label}`"
              >
                ✓
              </span>
              <span v-else class="fit-state-matrix__no" aria-hidden="true">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style>
.fit-state-matrix {
  margin: 16px 0;
  font-size: 13px;
  line-height: 1.6;
}

.fit-state-matrix__legend {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 8px 16px;
  margin-bottom: 16px;
  padding: 12px 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
}

.fit-state-matrix__legend-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.fit-state-matrix__state-label {
  color: var(--vp-c-text-1);
  font-weight: 600;
}

.fit-state-matrix__state-desc {
  color: var(--vp-c-text-2);
  font-size: 12px;
}

.fit-state-matrix__scroll {
  overflow-x: auto;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}

.fit-state-matrix__table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}

.fit-state-matrix__table th,
.fit-state-matrix__table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--vp-c-divider);
  text-align: center;
  white-space: nowrap;
}

.fit-state-matrix__table thead th {
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-weight: 600;
}

.fit-state-matrix__table tbody th {
  min-width: 220px;
  text-align: left;
  white-space: normal;
}

.fit-state-matrix__table tbody tr:last-child th,
.fit-state-matrix__table tbody tr:last-child td {
  border-bottom: none;
}

.fit-state-matrix__name {
  display: block;
  color: var(--vp-c-text-1);
  font-weight: 600;
}

.fit-state-matrix__code {
  display: inline-block;
  margin-top: 2px;
  color: var(--vp-c-text-2);
  font-size: 12px;
}

.fit-state-matrix__note {
  display: block;
  margin-top: 4px;
  color: var(--vp-c-text-2);
  font-size: 12px;
  font-weight: 400;
}

.fit-state-matrix__yes {
  color: var(--vp-c-brand-1);
  font-weight: 700;
}

.fit-state-matrix__no {
  color: var(--vp-c-text-3);
}
</style>
