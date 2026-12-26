import { createVaporApp } from 'vue'
import type { FitThemeMode } from '../../../packages/theme/src/index'

/** consumer 通过 ready 事件暴露给宿主的主题操作 API。 */
export interface ConsumerApi {
  setTheme(mode: FitThemeMode): void
  toggleTheme(): void
  dispose(): void
}

export interface MountedHost<T> {
  vm: T
  host: HTMLElement
  unmount(): void
}

const cleanups: Array<() => void> = []

/** 挂载 Vapor 宿主组件并登记清理（afterEach 调 cleanupHosts）。 */
export function mountHost<T>(
  root: Parameters<typeof createVaporApp>[0],
  rootProps?: Record<string, unknown>,
): MountedHost<T> {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const app = createVaporApp(root, rootProps)
  const vm = app.mount(host) as T
  let unmounted = false
  const unmount = () => {
    if (unmounted) return
    unmounted = true
    app.unmount()
    host.remove()
  }
  cleanups.push(unmount)
  return { vm, host, unmount }
}

/** 卸载全部宿主、移除 Teleport 残留节点并复位根主题属性。 */
export function cleanupHosts(): void {
  for (const cleanup of cleanups.splice(0)) cleanup()
  for (const el of document.querySelectorAll('.overlay-root')) el.remove()
  document.documentElement.removeAttribute('data-fit-theme')
}
