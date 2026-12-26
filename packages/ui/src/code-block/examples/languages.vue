<script setup lang="ts" vapor>
import { FitCodeBlock } from '../index'

const ts = `interface User {
  name: string
  age: number
}
const user: User = { name: '_fit', age: 2 }`
const html = `<!-- 模板片段 -->
<div class="card">
  <a href="#top">返回顶部</a>
</div>`
const css = `/* 卡片样式 */
.card {
  padding: 12px;
  color: #0f766e;
}`
const plain = `纯文本不高亮
const x = 1`
</script>

<template>
  <div class="code-languages-example">
    <FitCodeBlock :code="ts" language="ts" title="TypeScript" data-testid="code-ts" />
    <FitCodeBlock :code="html" language="html" title="HTML" data-testid="code-html" />
    <FitCodeBlock :code="css" language="css" title="CSS" data-testid="code-css" />
    <FitCodeBlock :code="plain" language="plaintext" title="纯文本" data-testid="code-plain" />
  </div>
</template>

<style>
.code-languages-example {
  display: grid;
  gap: var(--fit-space-16);
}
</style>
