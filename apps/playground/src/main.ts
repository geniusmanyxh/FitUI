import { createVaporApp } from 'vue'
import App from './app.vue'
import { notifyError } from './protocol'

const app = createVaporApp(App)

// 运行时错误经协议上报父页面（嵌入模式），避免父页面只见白屏
app.config.errorHandler = (error) => {
  notifyError(error instanceof Error ? error.message : String(error))
  console.error(error)
}

app.mount('#app')
