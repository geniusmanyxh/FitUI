import { createVaporApp } from 'vue'
// 样式契约演示（三选一即可，本应用同时展示）：
// 1) /theme 仅公共主题令牌，供主题定制；2) /style 为根入口命名导入提供全量样式；
// 3) Vite 自动导入插件（vite.config.ts）按需注入组件子路径与依赖样式。
import '@geniusmanyxh/fit-ui/theme'
import '@geniusmanyxh/fit-ui/style'
import App from './app.vue'
import './styles.css'

const app = createVaporApp(App)

app.config.errorHandler = (error) => {
  console.error(error)
}

app.mount('#app')
