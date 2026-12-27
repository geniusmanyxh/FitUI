<script setup lang="ts" vapor>
import { ref } from 'vue'
import type { FitIconData } from '../../icon/types'
import { FitInput } from '../index'

// 内联图标数据（示例不依赖内部图标包）
const searchIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></g>',
}
const userIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></g>',
}

const clearable = ref('可清空内容')
const password = ref('secret')
const limited = ref('abcde')
const amount = ref('1000')

const formatter = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
const parser = (value: string) => value.replace(/,/g, '')
</script>

<template>
  <div class="input-example">
    <FitInput v-model="clearable" clearable label="可清空" data-testid="input-clearable" />
    <FitInput v-model="password" show-password label="密码" data-testid="input-password" />
    <FitInput
      v-model="limited"
      maxlength="10"
      show-word-limit
      label="字数限制"
      data-testid="input-limit"
    />
    <FitInput
      :prefix-icon="searchIcon"
      label="搜索"
      placeholder="搜索"
      data-testid="input-prefix-icon"
    />
    <FitInput
      :suffix-icon="userIcon"
      label="用户"
      placeholder="用户"
      data-testid="input-suffix-icon"
    />
    <FitInput label="网址" placeholder="example" data-testid="input-affix">
      <template #prepend>https://</template>
      <template #append>.com</template>
    </FitInput>
    <FitInput
      v-model="amount"
      :formatter="formatter"
      :parser="parser"
      label="金额"
      data-testid="input-formatter"
    />
    <span data-testid="input-formatter-state">{{ amount }}</span>
  </div>
</template>

<style>
.input-example {
  display: grid;
  grid-template-columns: minmax(0, 260px);
  gap: var(--fit-space-12);
  align-items: center;
}
</style>
