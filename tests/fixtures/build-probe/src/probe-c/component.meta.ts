import { defineComponentMeta } from '@fit-internal/generators'

export default defineComponentMeta({
  name: 'FitProbeC',
  dir: 'probe-c',
  category: 'data',
  description: '构建管线验证组件 C（数据类，含子组件，异步导入场景）',
  exports: ['FitProbeC', 'FitProbeCRow'],
  docs: '/components/probe-c',
  examples: ['basic', 'async'],
})
