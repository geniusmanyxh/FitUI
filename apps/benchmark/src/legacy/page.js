// 1.x 对照页面公共初始化：与 v2 scenarios/page.ts 完全同口径（禁动画 → 等字体 → 注册钩子）。
// legacy harness 用 .js（VDOM createApp + h 仅限本目录，不进 vue-tsc 类型检查范围）。
export async function setupPage(run) {
  const style = document.createElement('style')
  style.textContent =
    '*, *::before, *::after { animation: none !important; transition: none !important; }'
  document.head.appendChild(style)
  await document.fonts.ready
  window.__FIT_BENCH_RUN__ = run
  window.__FIT_BENCH_READY__ = true
}
