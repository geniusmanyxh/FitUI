import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import DemoFrame from './DemoFrame.vue'
import DemoPanel from './DemoPanel.vue'
import Layout from './Layout.vue'
import StateMatrix from './StateMatrix.vue'
import ThemeEditor from './theme-editor/ThemeEditor.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('DemoFrame', DemoFrame)
    app.component('DemoPanel', DemoPanel)
    app.component('ThemeEditor', ThemeEditor)
    app.component('StateMatrix', StateMatrix)
  },
} satisfies Theme
