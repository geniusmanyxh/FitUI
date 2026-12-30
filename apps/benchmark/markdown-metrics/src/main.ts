import { createVaporApp } from 'vue'
import '../../../../packages/ui/src/style'
import '../../../../packages/ai/src/style'
import App from './app.vue'

createVaporApp(App).mount('#app')
