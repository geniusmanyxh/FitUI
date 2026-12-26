// 基准页面公共初始化：注入禁动画样式 → 等待字体就绪 → 注册运行钩子。
// 运行器等待 __FIT_BENCH_READY__ 后反复调用 __FIT_BENCH_RUN__（返回毫秒数）。
declare global {
  interface Window {
    __FIT_BENCH_RUN__?: () => Promise<number>
    __FIT_BENCH_READY__?: boolean
  }
}

export async function setupPage(run: () => Promise<number>): Promise<void> {
  const style = document.createElement('style')
  style.textContent =
    '*, *::before, *::after { animation: none !important; transition: none !important; }'
  document.head.appendChild(style)
  await document.fonts.ready
  window.__FIT_BENCH_RUN__ = run
  window.__FIT_BENCH_READY__ = true
}
