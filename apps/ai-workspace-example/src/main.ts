import { createVaporApp } from 'vue'
import '@geniusmanyxh/fit-ui/style'
import App from './app.vue'
import './styles.css'

const app = createVaporApp(App)

app.config.errorHandler = (error) => {
  console.error(error)
}

app.mount('#app')
