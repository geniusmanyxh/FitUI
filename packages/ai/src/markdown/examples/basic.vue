<script setup lang="ts" vapor>
import { FitAiMarkdown } from '../index'

const content = `# 回答标题

这是 **加粗** 与 *斜体*，行内代码 \`npm run dev\`，以及[外部链接](https://example.com)。

- 要点一
- 要点二
- 要点三

> 引用：软换行开启，
同一段落内的换行会渲染为换行符。

| 参数 | 说明 |
| ---- | ---- |
| content | Markdown 原文 |
`
</script>

<template>
  <div class="markdown-basic-example">
    <FitAiMarkdown :content="content" data-testid="markdown-basic" />
  </div>
</template>

<style>
.markdown-basic-example {
  max-width: 560px;
}
</style>
