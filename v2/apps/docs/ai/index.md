---
outline: [2, 3]
---

<script setup>
import nav from '../../../packages/ai/src/generated/docs-nav.json'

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

# AI 组件总览

`@geniusmanyxh/fit-ai` — 面向 AI 场景的独立组件库，与 [基础组件](/components/) 导航完全隔离，可单独安装使用。

安装方式见 [安装（AI 组件）](/ai/installation)。

<div v-for="category in categories" :key="category.key">
  <h2>{{ category.label }}</h2>
  <ul>
    <li v-for="item in category.items" :key="item.dir">
      <strong>{{ item.name }}</strong> — {{ item.description }}
    </li>
  </ul>
</div>

<p v-if="categories.length === 0">AI 组件文档建设中，组件清单发布后此处自动列出。</p>
