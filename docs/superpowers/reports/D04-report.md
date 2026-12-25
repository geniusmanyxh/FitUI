# D04 报告 — AI 独立文档区、AI 搜索限定及聊天示例框架

- 分支：`fit2/d04-docs-ai`（worktree `.worktrees/d04`，base `27e904e`）
- 任务卡：`docs/superpowers/tasks/D04.md`
- 状态：READY_FOR_REVIEW

## 一、交付物清单

| 交付项       | 位置                                     | 说明                                                                                                                                                                             |
| ------------ | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AI 总览完善  | `v2/apps/docs/ai/index.md`               | 在 D01 骨架上完善：条目经动态 `:href` 链接生成 nav 的组件页；补「首版组件规划」表（6 组件，纯文本路径防死链）；新增「聊天示例框架」章节                                          |
| 聊天示例框架 | `v2/apps/docs/ai/index.md` §聊天示例框架 | ADR-006 §4 冻结范式可复制 Vapor SFC：内联 async generator + `setTimeout` 逐段增量、`AbortController` 停止/取消、`try/catch` 错误、`FitAiMessage.status` 流转、`onUnmounted` 清理 |
| 安装页完善   | `v2/apps/docs/ai/installation.md`        | 独立安装、按需（Vapor vite 插件 / VDOM Resolver / 子路径）、全量入口、主题继承与 `FitConfigProvider` 跨包用法（来自 fit-ui）、隔离说明                                           |
| AI 搜索限定  | 零配置改动（验证补缺）                   | D01 已实现双侧 filter（`config.ts` L159-169），D03 已验证；D04 复核并补双侧互斥 e2e（见第三节分工）                                                                              |
| 模拟流工具   | `v2/apps/playground/src/ai-mock.ts`      | `createMockStream({ chunks, interval?, signal?, failAt?, error? })` 异步生成器；纯 TS、无 vue、无网络；仅供 playground / Q02 消费，未进任何组件示例源码                          |
| ai-mock 单测 | `v2/tests/unit/ai-mock/ai-mock.test.ts`  | 8 用例（fake timers），TDD 先红后绿（见第四节）                                                                                                                                  |
| e2e          | `v2/tests/e2e/docs/d04.spec.ts`          | 4 用例：总览/安装可达（nav 数据驱动）、搜索双侧互斥、分类隔离回归、安装页代码块复制；3 浏览器 × 4 视口 12 项目；复用 global-setup 一次性构建，未改 `playwright.config.ts`        |
| 报告与日志   | 本报告 + `v2/gate-logs/d04-*.log`        | 关键日志 `git add -f` 归档（第十一节）                                                                                                                                           |

## 二、修改范围核对（allowed_paths 零越界）

提交触及文件全集：

- `v2/apps/docs/ai/index.md`、`v2/apps/docs/ai/installation.md` ✅
- `v2/apps/playground/src/ai-mock.ts` ✅
- `v2/tests/unit/ai-mock/ai-mock.test.ts`（仅新增）✅
- `v2/tests/e2e/docs/d04.spec.ts`（仅新增）✅
- `docs/superpowers/reports/D04-report.md` + `v2/gate-logs/d04-*.log`（D03 先例归档）✅

未改动：`packages/ai/src/**`、`ai/<dir>.md`（A01/A02 归属）、生成器、锁文件、任何
`package.json` 依赖、`playwright.config.ts`、`internal/testing`、视觉基准、
`apps/docs/.vitepress/config.ts`（搜索限定复核后确认无需改动）。

## 三、搜索限定分工（D01 实现 / D03 验证 / D04 复核补缺）

- **D01 实现**：`apps/docs/.vitepress/config.ts` `miniSearch.searchOptions.filter`
  按 `window.location.pathname` 前缀（`/components/`、`/ai/`）过滤 `result.id`，
  函数自包含（序列化还原，无闭包引用），双侧同时生效。
- **D03 验证**：基础侧「安装」结果全 `/components/`、「单独」基础无结果；AI 侧
  「单独」结果全 `/ai/`（`d03.spec.ts`，已合并基线）。
- **D04 复核补缺**：本任务零配置改动；新增互斥方向断言——基础独有词 `FitButton`
  在基础分区有结果（证明词元存在于索引）、在 AI 分区无结果；AI 分区「安装」结果
  全部 `/ai/`。新增 AI 内容保留「单独」词元且未引入 `FitButton`，既有回归全绿。

## 四、测试证据（实际命令 + 退出码）

单测（cwd `v2/`，TDD）：

| 阶段 | 命令                                                     | 结果                           |
| ---- | -------------------------------------------------------- | ------------------------------ |
| 红   | `pnpm exec vitest run tests/unit/ai-mock --project unit` | exit 1（模块未实现，1 failed） |
| 绿   | 同上                                                     | exit 0，8/8 passed             |

ai-mock 8 用例：按 interval 逐段产出 / 默认 interval=80 / 空 chunks 零计时器 /
中途 abort 干净结束 / 预先 abort 立即结束 / abort 优先于 failAt /
failAt=0 默认错误 / failAt 中途保留已产出段并抛自定义 error 实例；
各场景均断言 `vi.getTimerCount() === 0`（计时器与监听器清理）。

e2e（cwd `v2/`，命令前缀
`pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts`，
显式 `FIT_TEST_PORT=5362 FIT_GALLERY_TEST_PORT=5372`，沙箱外、同 worktree 串行、
运行前 netstat 确认端口无 LISTENING）：

| 轮次                       | 参数                                                               | 结果                                 |
| -------------------------- | ------------------------------------------------------------------ | ------------------------------------ |
| 定向 chromium-desktop-1440 | `--project=chromium-desktop-1440 ../../tests/e2e/docs/d04.spec.ts` | exit 0，4 passed (38.0s)             |
| 全 12 项目                 | `../../tests/e2e/docs/d04.spec.ts`                                 | exit 0，48 passed (4.2m)             |
| 无 env 注入自检            | 定向 chromium，默认端口 5303/5310（先查空闲）                      | exit 0，4 passed (39.1s)             |
| docs 目录全量回归          | `../../tests/e2e/docs/`（docs.spec + d03.spec + d04.spec）         | exit 0，216 passed (15.9m)，零 flaky |

门禁（cwd `v2/`，日志落盘 `gate-logs/`）：

| 门禁         | 命令                | 退出码 | 数字                       |
| ------------ | ------------------- | ------ | -------------------------- |
| lint         | `pnpm lint`         | 0      | 0 warnings / 0 errors      |
| format:check | `pnpm format:check` | 0      | 712 文件全部合规           |
| typecheck    | `pnpm typecheck`    | 0      | vue-tsc 零错误             |
| test:unit    | `pnpm test:unit`    | 0      | 59 文件 / 876 passed (876) |
| docs:build   | `pnpm docs:build`   | 0      | build complete in 11.42s   |

备注：`d04-unit.log` 中 `[Vue warn]: Unhandled error during execution of setup
function` 来自既有 `packages/ui/src/dropdown` 错误路径用例（脱离容器抛错的预期
stderr），非本次引入；套件 876/876 全绿。

## 五、隔离证据（搜索 / 侧边栏 / 总览）

由 `d04.spec.ts` 与既有 `d03.spec.ts` 在 12 项目实测（回归 216/216）：

- **搜索**：AI 分区「安装」结果 href 全部以 `/ai/` 开头；基础独有词 `FitButton`
  在 AI 分区 no-results；「单独」在基础分区 no-results；`FitButton` 在基础分区
  有结果且全部 `/components/`。
- **侧边栏**：AI 侧栏不含 `FitConfigProvider` 文本，全部链接以 `/ai/` 开头；
  基础侧栏含 `FitConfigProvider`、不含 `FitAi`，无 `/ai/` 链接。
- **总览**：基础总览 `.VPDoc` 不含 `FitAi` 文本（AI 组件名只出现在 AI 分区）。

## 六、聊天示例框架契约落点

- 组件**受控**、业务负责模型请求：示例中 `mockReply` 内联生成器标注「业务侧替换
  为真实模型请求（SSE / fetch 流）」。
- 状态流转逐字对齐 `packages/ai/src/types.ts`：
  `pending → streaming → completed / cancelled / error`。
- 停止按钮用原生 `button`（不臆造 A02 未合并组件 API）；示例注明「组件 API 以
  各组件页为准」。
- `createMockStream` 仅在章节说明中提及归属（playground / Q02），**未进入示例
  源码**；示例用内联 `setTimeout` 范式（ADR-006 §4）。
- 示例消息对象用 `reactive` 包裹后入列，保证逐段 `content +=` 触发细粒度更新。

## 七、两轮自检

- **第一轮（开发期）**：ai-mock TDD 红→绿（8/8）→ typecheck exit 0 → 提交 1；
  文档完善 → format:check 修复 index.md 表格对齐 → docs:build exit 0（死链零
  容忍，规划表纯文本路径 + 动态绑定链接）→ 提交 2；d04.spec 定向
  chromium-desktop-1440 4/4 → 提交 3。
- **第二轮（收尾全量）**：全 12 项目 48/48 → 无 env 注入自检 4/4（默认端口
  5303/5310 先查空闲）→ docs 目录全量回归 216/216（docs.spec / d03.spec 断言
  零改动、零 flaky）→ 全门禁复跑（lint / format / typecheck / test:unit 876 /
  docs:build）全 exit 0。

## 八、偏差与遗留

1. **零配置改动**：任务卡交付项 3 预期对接 D03 预留接口；实际 D01 已实现双侧
   filter，D03 已验证，本任务按任务卡「验证补缺」分支处理，未改 `.vitepress/`。
2. **nav 为空的数据驱动断言**：A01/A02 未合并，`docs-nav.json` categories 为空。
   e2e 直接消费生成 nav：空时断言占位文案与框架章节；合并后自动升级为「链接
   集合与 nav 完全一致 + 逐页可达含组件名」，无需改 spec。
3. **预览端口 5358**：任务卡端口表分配值；备注 5357 已被 Windows http.sys 保留
   （D03 实测 EACCES），未使用。spec 内硬编码并注释。
4. **覆盖率口径**：vitest coverage include 仅 `packages/*/src` 与
   `internal/testing/src`，playground 不计入覆盖率；ai-mock 由 8 例专项单测覆盖。
5. **遗留（依赖 A 系列）**：组件页链接、总览分类列表、`FitAiChat` 等示例 API
   实义化均待 A01/A02 合并后由生成产物自动生效；示例中组件导入路径
   `@geniusmanyxh/fit-ai`（根 barrel）与子路径 exports 由生成器随组件发布产出。

## 九、提交链

| 提交       | 类型              | 内容                                 |
| ---------- | ----------------- | ------------------------------------ |
| `a70da2a`  | feat(playground)  | ai-mock 模拟流工具 + 8 例单测（TDD） |
| `a530137`  | docs(docs)        | AI 总览/安装页完善 + 聊天示例框架    |
| `6ea80c3`  | test(docs)        | d04.spec.ts e2e（4 用例 × 12 项目）  |
| 本报告提交 | docs(superpowers) | D04 报告 + 关键门禁日志归档          |

## 十、端口与进程收尾

- 浏览器测试显式 `FIT_TEST_PORT=5362 FIT_GALLERY_TEST_PORT=5372`；无 env 自检轮
  使用默认 5303/5310；每轮运行前 netstat 确认无 LISTENING。
- d04.spec `afterAll` 以 `taskkill /PID /T /F` 结束 preview 进程树；回归结束后
  netstat 复核 5358/5362/5372/5335/5356 无残留监听。

## 十一、归档日志

`v2/gate-logs/`（`*.log` 被 gitignore，按 D03 先例 `git add -f` 归档）：

- `d04-unit-red.log` / `d04-unit-green.log` — TDD 红绿证据
- `d04-e2e-chromium.log` — 定向 chromium 4/4
- `d04-e2e-all.log` — 全 12 项目 48/48
- `d04-e2e-noenv.log` — 无 env 注入自检 4/4
- `d04-e2e-regression.log` — docs 目录回归 216/216
- `d04-lint.log` / `d04-format.log` / `d04-typecheck.log` / `d04-unit.log` /
  `d04-docs-build.log` — 收尾全门禁
