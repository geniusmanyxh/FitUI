# Q02 交付报告 — AI 流式 / 交互 / 无障碍 / 隔离树摇测试

- 分支：`fit2/q02-ai-test`（worktree `.worktrees/q02`，base c062eb9）
- 角色：测试工程师（只写测试，禁改组件源码 / 生成器 / playwright.config.ts / 他人测试 / 既有 treeshake 断言）
- 权威依据：计划 13.4 场景 12（AI 流式更新）/ 场景 13（AI 发送与停止）、13.6（AI 无障碍）、13.8 行 6（仅 Core 无 AI/Markdown/Shiki）/ 行 7（AI Bubble 不引完整 AI 库）；ADR-006（AI 独立包 / 模拟流契约）。

## 一、交付清单

| 文件                                      | 用例数 | 覆盖                                                                                                                                                                                                            |
| ----------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `v2/tests/e2e/ai/helpers.ts`              | —      | 共享辅助：`page.clock` 定格时间线 + 页内 setTimeout 追踪器（悬空计时器证据）、`freezeStreamAndResume`（axe 专用冻结流）、精确增量文本常量                                                                       |
| `v2/tests/e2e/ai/streaming.spec.ts`       | 5      | 场景 12：逐段精确增量（每 60ms 一段的累积文本）、稳定 key DOM 身份不重建、streaming 期停止内容保留、错误保留已产出内容 + 重试恢复、pending 期取消空内容、SPA 卸载 abort 无计时器残留/复活                       |
| `v2/tests/e2e/ai/interaction.spec.ts`     | 5      | 场景 13：Enter 发送 / Shift+Enter 换行、中文 IME 组合期双守卫、上滚暂停跟随 →「新消息」→ 回底恢复、暗色长文 + 300 字符宽代码块容器内滚动页面零溢出（含 mobile-390）、暗色全链路 + 明暗气泡 computed 配色差异    |
| `v2/tests/e2e/ai/markdown-safety.spec.ts` | 3      | 用户输入侧 XSS：原始 HTML 转义（script/img/事件属性零节点、点击不触发）、javascript:/data: 链接拒绝渲染 + 外链 rel/target 加固、纯文本零 shiki 网络请求 / js 代码块按需 dynamic import 并高亮（token 落地）     |
| `v2/tests/accessibility/ai/ai.spec.ts`    | 5      | 13.6：full-chat 动态四态（streaming/cancelled/error/completed）× 明暗 axe 零 serious/critical、live region 语义（role=log + aria-live + tabindex）/ 输入 label 关联 / 提示词键盘可达、画廊 AI 分片明暗 axe      |
| `v2/tests/treeshake/ai-isolation.test.ts` | 3      | 13.8 行 6/7：真实 `@geniusmanyxh/fit-ui` + `fit-ai` tarball 独立消费项目——清单（AI deps 锁定具体版本 / Core 零运行时依赖 / exports 全指 dist）、场景 A 仅 FitButton 零 AI/Markdown/Shiki 残留、场景 B 仅 Bubble |

场景 B 细节：含 bubble + markdown（markdown-it 同步进包），sender/prompts/chat/bubble-list/fit-button JS 与 CSS 零残留；shiki 首屏 JS 不含 `codeToHast`、仅异步 chunk 含（dynamic import 边界成立）。

## 二、关键测试设计

1. **时钟定格精确推进**：`clock.install → goto → 等挂载 → pauseAt` 后包装页内 setTimeout/clearTimeout 追踪 pending/created；`runFor(400)` / `runFor(60)` 对齐 full-chat 模拟流时间线（t400 首段、每 60ms 一段、t760 completed），断言每步**精确累积文本**而非最终文本——证明逐段渲染。Playwright 断言走 utility world 真实计时，不受主世界暂停影响。
2. **悬空计时器证据**（O-4 范式浏览器侧）：完成 / 停止 / 取消 / 错误 / 卸载五路径均断言基线后创建的计时器 `dangling === []`；卸载用例先证明 streaming 期 `dangling > 0` 再断言归零，且推进 5s 无复活。
3. **稳定 key DOM 身份**：给末条 li 打 `data-q02-mark` 属性，全部增量后属性仍在——节点未被重建（与 A03 单测引用相等证据互补）。
4. **瞬态捕捉沿用 A03 教训**：真实计时用例的 ~370ms streaming 窗口用 `expect.poll(..., { intervals: [50] })` 密集轮询；装观察器前 `await expect(status).toBeVisible()` 守卫 vapor 挂载竞态。
5. **axe 与流式共存**：`freezeStreamAndResume` clear 全部悬空计时器使生成器停在当前增量（promise 永挂起、状态保持 streaming），再 `clock.resume()` 让 axe 内部计时器正常运行；abort 监听仍在，停止按钮依旧可终止进入 cancelled 态。
6. **treeshake 真实包消费**：`build.mjs ui/ai`（生成器 + vite lib 构建）→ `pnpm pack`（publishConfig.exports 与 catalog: 版本落入 tarball 清单）→ 独立 consumer（`--ignore-workspace`、file: tgz、minify off）→ 逐场景改写 app.vue 真实 vite build，JS/CSS 全文按类名与依赖特征标记（`normalizeLink`/`parseLinkDestination`/`codeToHast`/`createHighlighter`）检索；首屏 = index.html 直接引用的 js/css。安装按双 tgz sha256 marker 缓存；构建 + pack + install 惰性 memoized 放入用例内，避免 beforeAll hookTimeout 超限。

## 三、门禁结果（日志 `v2/gate-logs/q02-*.log`，按派发约定 `git add -f` 入库）

| 门禁           | 结果                                                                        |
| -------------- | --------------------------------------------------------------------------- |
| lint           | 0 warnings / 0 errors（646 文件）                                           |
| format:check   | 798 文件全部符合（新文件先经 oxfmt 绝对路径格式化）                         |
| typecheck      | vue-tsc 0 errors                                                            |
| e2e ai 全矩阵  | 13 用例 × 12 项目（3 浏览器 × 4 视口）= **156 passed**（8.1m）              |
| a11y ai        | **5 passed**（23.6s，动态四态明暗 + live region + 画廊分片明暗）            |
| test:treeshake | 2 文件 / **11 passed**（80.46s；既有 matrix 8 + 新增 ai-isolation 3，串行） |

浏览器测试均在沙箱外、显式 `FIT_TEST_PORT=5365 FIT_GALLERY_TEST_PORT=5375`、跑前 netstat 确认端口无 LISTENING、同 worktree 串行；收工前复查无遗留进程。treeshake 与浏览器套件串行执行，未与 test:package 并行。

## 四、两轮自检

**第一轮（计划逐项核对 + 范围隔离）**：13.4 场景 12（流式增量粒度 / 停止 / 取消 / 错误 / 卸载）、场景 13（发送 / IME / 跟随 / 溢出 / 暗色）、13.6（动态态 axe + 语义 + 键盘）、13.8 行 6/7（Core 纯净 / Bubble 按需 + shiki 异步）全部有对应用例且断言为正向存在 + 反向零残留双向口径；`git status` 仅 `tests/e2e/ai/`、`tests/accessibility/ai/`、`tests/treeshake/ai-isolation.test.ts` 三处新增——allowed_paths 之外零改动；`git diff -- v2/packages v2/internal v2/playwright.config.ts pnpm-lock.yaml` 为空（构建管线跑后 tracked 文件零变化，dist 均 gitignored）；未改他人测试与既有 treeshake 断言（matrix.test.ts 原样 8 用例通过）。

**第二轮（门禁复验）**：lint 修复（helpers.ts 一处 no-useless-spread）后三门禁复跑全绿；该修复仅涉 `freezeStreamAndResume`（Set 迭代中删除当前元素为规范安全操作，语义等价），其唯一消费方为 a11y 套件——修复后 a11y 复验 5/5 全绿；e2e 消费的 `openFullChat`/`timerSnapshot` 未触碰，156 结果有效。treeshake 正式复跑 11/11（安装缓存命中，80.46s）；收工前 netstat 复查 5365/5375 无 LISTENING 残留。

## 五、偏差与遗留

1. **无产品缺陷发现**：全部用例一次调通后全绿，AI 组件行为与 ADR-006 / 计划契约一致，无缺陷清单条目。
2. **测试侧修正两处（非产品缺陷）**：① markdown-safety 代码块定位——js 代码块在 user 气泡（倒数第二条 `.nth(-2)`），末条为助手纯文本回复，初版误用 `.last()` 已修正；② helpers.ts 冻结流的 `[...pending]` 快照 spread 触发 oxlint no-useless-spread——Set 迭代中删除当前元素本就安全，改为直接迭代（语义等价，a11y 复验通过）。
3. **treeshake 时间预算放宽（仅新增文件内）**：Windows 下 shiki 语法文件硬链接落盘慢，独立安装实测超 200s（首跑两场景因此超时失败，见 `q02-treeshake-dev.log`），install 预算放宽至 400s、三个用例级 timeout 480s；构建 + pack + install 惰性 memoized 放入用例内避开 hookTimeout。复跑缓存命中后全套 80.46s。既有配置与他人文件未动。
4. **catalog: 替换已实测确认**：`pnpm pack` 将 fit-ai 的 `markdown-it: catalog:` / `shiki: catalog:` 替换为具体版本 `15.2.1` / `4.8.2` 落入 tarball 清单，用例按具体版本断言（非偏差，落实派发时的待验证项）。
5. **e2e 与既有套件互补不重复**：a01（markdown 单组件安全）/ a02（Sender 单组件）/ a03（full-chat 状态序列）已覆盖的口径不重复断言；本任务聚焦增量粒度、DOM 身份、计时器生命周期、组合链路交互与真实包隔离。
6. **gate-logs 入库**：`v2/gate-logs/q02-*.log`（含 dev 调通过程日志与正式日志）经 `git add -f` 入库供审计。

提交链见 git log（c062eb9..HEAD，Conventional Commits 中文分批：e2e → a11y → treeshake → 报告 + 日志）。
