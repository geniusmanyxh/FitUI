---
outline: [2, 3]
---

<script setup>
import manifest from '../../../packages/ui/src/generated/manifest.json'

// 子组件锚点：消费各组件 md 原文标题，按 VitePress slugify 规则求 id（禁手写清单）。
const rawModules = import.meta.glob('./*.md', { query: '?raw', import: 'default', eager: true })

// 与 VitePress slugify 等价：NFKD 归一后保留字母/数字（含 CJK），其余折叠为连字符。
// 组件标题不含组合附加符与控制字符，故省略对应剥离步骤。
function slugify(str) {
  return str
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^(\d)/, '_$1')
    .toLowerCase()
}

function findAnchor(dir, name) {
  const raw = rawModules['./' + dir + '.md']
  if (!raw) return null
  for (const line of raw.split('\n')) {
    const m = line.match(/^#{2,3}\s+(.*)$/)
    if (m && m[1].includes(name)) return slugify(m[1].trim())
  }
  return null
}

const categoryLabels = {
  basic: '基础',
  form: '表单',
  data: '数据展示',
  nav: '导航',
  feedback: '反馈',
}

const categories = Object.entries(categoryLabels)
  .map(([key, label]) => ({
    key,
    label,
    items: manifest.components
      .filter((component) => component.category === key)
      .map((component) => ({
        ...component,
        subs: component.exports
          .filter((name) => /^Fit/.test(name) && name !== component.name)
          .map((name) => ({ name, anchor: findAnchor(component.dir, name) }))
          .filter((sub) => sub.anchor),
      })),
  }))
  .filter((category) => category.items.length > 0)
</script>

# 基础组件总览

`@geniusmanyxh/fit-ui` — 基于 Vue Vapor 的基础组件库。本分区与 [AI 组件](/ai/) 导航完全隔离。

安装方式见 [安装（基础组件）](/components/installation)。下列组件按类别分组，
点击组件名进入 API 文档，子组件链接直达对应锚点。

<div v-for="category in categories" :key="category.key">
  <h2>{{ category.label }}</h2>
  <ul>
    <li v-for="item in category.items" :key="item.dir">
      <a :href="'/' + item.docs"><strong>{{ item.name }}</strong></a> — {{ item.description }}
      <span v-if="item.subs.length">
        （子组件：<template v-for="(sub, i) in item.subs" :key="sub.name"><a :href="'/' + item.docs + '#' + sub.anchor">{{ sub.name }}</a><span v-if="i < item.subs.length - 1">、</span></template>）
      </span>
    </li>
  </ul>
</div>

## 演示壳示例

以下演示通过 iframe 嵌入 Playground 实时运行（需先启动 Playground 服务）：

<DemoFrame demo="core/config-provider/basic" title="FitConfigProvider 基础用法" />

<DemoPanel
  demo="core/config-provider/basic"
  :controls="[
    { key: 'size', label: '控件尺寸', type: 'select', default: 'md', options: [
      { label: '小（sm）', value: 'sm' },
      { label: '中（md）', value: 'md' },
      { label: '大（lg）', value: 'lg' },
    ] },
    { key: 'primaryColor', label: '品牌色', type: 'text', default: '#0f766e' },
  ]"
/>

组件 API 文档由组件系列任务补充。
