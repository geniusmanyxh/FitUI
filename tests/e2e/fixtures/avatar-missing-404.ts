// Avatar fallback 稳定性夹具（N05）：同源确定性失败资源，替代外部 URL
// （RC.1 已知问题：q04-core avatar/fallback 明暗 2 例依赖 invalid.example.com，
// 本机网络环境 5s 内未 404 回退导致超时）。
//
// 路径与示例 `packages/ui/src/avatar/examples/fallback.vue` 内的 src 字面量保持一致：
// 未注册本夹具时，dev 服务器对该不存在路径同样返回 404，示例行为不变；
// 注册后（`page.route`）由同源 `route.fulfill` 确定性返回，不发起真实网络请求。
export const AVATAR_MISSING_PATH = '/fit-avatar-missing.png'
export const AVATAR_MISSING_PATTERN = `**${AVATAR_MISSING_PATH}*`

// tests/ 目录无法解析裸 `@playwright/test`（仅 internal/testing 的 devDependency，
// 见 internal/testing barrel 说明），按结构类型声明 Playwright Route 的 fulfill 面。
export interface AvatarMissingRoute {
  fulfill: (options: { status: number; body: string; contentType: string }) => Promise<unknown>
}

/** 确定性 404 响应：图片解码失败，触发 Avatar 的真实 error → 回退链。 */
export function fulfillAvatarMissing404(route: AvatarMissingRoute): Promise<unknown> {
  return route.fulfill({ status: 404, body: '', contentType: 'text/plain' })
}
