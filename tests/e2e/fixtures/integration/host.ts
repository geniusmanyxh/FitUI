// Q01 跨组件集成宿主：按 ?scene= 挂载场景组件（tests/e2e/fixtures/integration/scenes/）。
// 组件库经相对路径引用源码（pnpm 严格隔离下 tests/ 无法解析裸包名），
// vue 经 v2 根 devDependency 解析，与 ui 包共享同一 .pnpm 实例（单 Vue 副本）。
import { createVaporApp, type Component } from 'vue'
import '../../../../packages/ui/src/style.ts'

const scenes: Record<string, () => Promise<{ default: Component }>> = {
  'button-group': () => import('./scenes/button-group.vue'),
  'form-input': () => import('./scenes/form-input.vue'),
  'overlay-form': () => import('./scenes/overlay-form.vue'),
  'dropdown-overlay': () => import('./scenes/dropdown-overlay.vue'),
  'table-pagination': () => import('./scenes/table-pagination.vue'),
  'tabs-keyboard': () => import('./scenes/tabs-keyboard.vue'),
  'message-lifecycle': () => import('./scenes/message-lifecycle.vue'),
  'theme-nested': () => import('./scenes/theme-nested.vue'),
  'brand-teleport': () => import('./scenes/brand-teleport.vue'),
}

const params = new URLSearchParams(window.location.search)
if (params.get('theme') === 'dark') {
  document.documentElement.setAttribute('data-fit-theme', 'dark')
}

const scene = params.get('scene') ?? ''
const load = scenes[scene]
const app = document.getElementById('app')!
if (!load) {
  app.textContent = `未知场景：${scene}`
} else {
  const mod = await load()
  createVaporApp(mod.default).mount(app)
}
