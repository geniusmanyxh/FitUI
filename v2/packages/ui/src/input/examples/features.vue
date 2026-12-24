<script setup lang="ts" vapor>
import { ref } from 'vue'
import { searchIcon } from '../../../../icons/src/icons/search'
import { userIcon } from '../../../../icons/src/icons/user'
import { FitInput } from '../index'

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
