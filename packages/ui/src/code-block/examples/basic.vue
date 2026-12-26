<script setup lang="ts" vapor>
import { FitCodeBlock } from '../index'

const code = `// 计算斐波那契数列
function fib(n) {
  if (n <= 1) return n
  return fib(n - 1) + fib(n - 2)
}
console.log(fib(10)) // 55`
</script>

<template>
  <div class="code-block-example">
    <FitCodeBlock :code="code" language="js" title="基础用法" data-testid="code-basic" />
    <FitCodeBlock
      :code="code"
      language="js"
      title="显示行号"
      line-numbers
      data-testid="code-lines"
    />
  </div>
</template>

<style>
.code-block-example {
  display: grid;
  gap: var(--fit-space-16);
}
</style>
