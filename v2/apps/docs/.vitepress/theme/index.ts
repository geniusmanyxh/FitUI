import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import DemoFrame from './DemoFrame.vue'
import DemoPanel from './DemoPanel.vue'
import Layout from './Layout.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('DemoFrame', DemoFrame)
    app.component('DemoPanel', DemoPanel)
  },
} satisfies Theme
