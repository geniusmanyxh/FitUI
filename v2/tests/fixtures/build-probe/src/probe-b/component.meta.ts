import { defineComponentMeta } from '@fit-internal/generators'

export default defineComponentMeta({
  name: 'FitProbeB',
  dir: 'probe-b',
  category: 'form',
  description: '构建管线验证组件 B（表单类，v-model）',
  exports: ['FitProbeB'],
  docs: '/components/probe-b',
  examples: ['basic', 'v-model'],
})
