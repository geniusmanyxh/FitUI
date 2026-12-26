<script setup lang="ts" vapor>
// 安全演示：原始 HTML 转义、白名单外协议链接中和、不安全图片降级为 alt 文本。
import { FitAiMarkdown } from '../index'

// 拆开书写 script 闭合标签，避免 SFC 解析器把字符串内容当作脚本块结束
const closeScript = '</scr' + 'ipt>'
const content = `原始 HTML 一律转义为文本：

<script>alert('xss')${closeScript}

<img src=x onerror=alert(1)>

白名单外协议链接渲染为纯文本：[javascript 链接](javascript:alert(1))、
[data 链接](data:text/html,evil)。

不安全图片降级为 alt 文本：![危险图片](data:image/svg+xml,<svg/>)

安全外链正常渲染：[https 链接](https://example.com)。
`
</script>

<template>
  <div class="markdown-security-example">
    <FitAiMarkdown :content="content" data-testid="markdown-security" />
  </div>
</template>

<style>
.markdown-security-example {
  max-width: 560px;
}
</style>
