---
outline: [2, 3]
---

<script setup>
import nav from '../../../packages/ui/src/generated/docs-nav.json'

const categoryLabels = {
  basic: '基础',
  form: '表单',
  data: '数据展示',
  nav: '导航',
  feedback: '反馈',
}
const categories = Object.entries(categoryLabels)
  .map(([key, label]) => ({ key, label, items: nav.categories[key] ?? [] }))
  .filter((category) => category.items.length > 0)
</script>

# 基础组件总览

`@geniusmanyxh/fit-ui` — 基于 Vue Vapor 的基础组件库。本分区与 [AI 组件](/ai/) 导航完全隔离。

安装方式见 [安装（基础组件）](/components/installation)。

<div v-for="category in categories" :key="category.key">
  <h2>{{ category.label }}</h2>
  <ul>
    <li v-for="item in category.items" :key="item.dir">
      <strong>{{ item.name }}</strong> — {{ item.description }}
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
