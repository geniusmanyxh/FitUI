import { ref } from 'vue'

// 极简 history 路由：/ 首页索引，/demo/<演示ID> 通配（ID 含斜杠，见 ADR-003 第 2 节）。
export type FitRoute = { name: 'home' } | { name: 'demo'; id: string }

const DEMO_PREFIX = '/demo/'

function parseRoute(pathname: string): FitRoute {
  if (pathname.startsWith(DEMO_PREFIX)) {
    try {
      return { name: 'demo', id: decodeURIComponent(pathname.slice(DEMO_PREFIX.length)) }
    } catch {
      // 畸形百分号转义（如 /demo/%）触发 URIError：回落首页而非白屏
      return { name: 'home' }
    }
  }
  return { name: 'home' }
}

export const route = ref<FitRoute>(parseRoute(window.location.pathname))

window.addEventListener('popstate', () => {
  route.value = parseRoute(window.location.pathname)
})

/** pushState 前进（链接点击拦截调用，保留真实 href 以便新标签打开）。 */
export function navigate(path: string): void {
  window.history.pushState(null, '', path)
  route.value = parseRoute(window.location.pathname)
}
