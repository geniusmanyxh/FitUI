# U02 评审报告 — 修复按需样式与依赖关系

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-27
- 被评审分支：`fit2/u02-style-deps`（tip `d745321`，实现 `65d3975`，文档 `bdeae90`，基准 `409ca25`）
- 合并提交：`6771a9a`（`--no-ff` 合并入 `fit2/u00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 复跑全绿）

## 一、需求符合性评审

| 任务卡/ADR-007 §1 要求 | 判定 | 证据 |
|---|---|---|
| 构建期生成组件样式依赖图（`@vue/compiler-sfc` + TS AST） | ✅ | `buildStyleDependencyGraph`：SFC parse + TS AST 分析入口/同组件文件/静态运行时导入；`dist/style-deps.json` 产出 |
| 识别实际渲染依赖，兼容目录入口、`index`、直接 `.vue` 导入 | ✅ | `classifyComponentTarget` + `refMatchesComponent`（绑定使用判定、模板标签/表达式、再导出、副作用导入）；排除纯类型/上下文/工具/未使用导入/动态 import |
| 确定性遍历计算传递依赖，依赖在前、自身最后；去重；循环依赖输出完整链 | ✅ | DFS 后序 + `globalOrder`；`组件样式依赖存在循环: x -> y -> z -> x`；单测覆盖 |
| 保留每组件独立 `style.css`，子路径 JS 入口导入相应 CSS | ✅ | `dist/<dir>/index.js` 注入 `../theme.css` + 依赖 `../<dep>/style.css` + `./style.css` |
| 保留根入口纯 JS、`/full`、`/style`、`/theme`、动态导入语义 | ✅ | 测试断言 `dist/index.js` 无 CSS import、`full.js` 以 `./style.css` 开头、异步 Table 样式异步 |
| 同步更新 README、安装说明、快速开始、迁移指南 | ✅ | README、`apps/docs/guide/{installation,quick-start,migration}.md`、`components/installation.md`、`ai/{installation,index}.md` 及 41 组件页导入段 |
| 重点依赖：Table→Checkbox/Empty/Loading；Dialog/Drawer→Button；Input→Icon；Chat→BubbleList→Bubble→Markdown + Sender + Prompts | ✅ | 真实依赖图与测试断言一致；Chat 传递顺序 `markdown, bubble, bubble-list, prompts, sender, chat` |
| 41 组件组子路径消费样式正确 | ✅ | `style-consumption.test.ts` 41 组真实 Vite 构建，仅加载自身+依赖样式，主题 1 次 |
| Button md 高度 36px | ✅ | Playwright Chromium 计算样式：`--fit-control-height-md` 36px、Button 计算高度 36px（明暗） |
| Table 单独导入选择框/空态/加载态样式正常 | ✅ | `.fit-checkbox__box` 16×16 实线边框、`.fit-empty` flex、`.fit-loading--cover` absolute；明暗切换 |
| Chat 单独导入消息区/输入区/提示词/Markdown 样式正常 | ✅ | `.fit-ai-chat`/BubbleList/Bubble/Markdown/Sender/Prompts 计算样式与截图 |
| 同包公共主题仅加载一次 | ✅ | 41 组构建与浏览器场景均断言主题标记 1 次 |
| 单独导入 Button 不引入 Table/Dialog/AI/Shiki | ✅ | JS/CSS 无相关标记；`ai-isolation`/`matrix` 既有断言通过 |
| 异步导入 Table 样式保持异步 | ✅ | 首屏无 Table/Checkbox/Empty/Loading 与主题；异步 chunk 含四者样式且顺序正确 |
| 明暗主题真实浏览器计算样式+截图 | ✅ | `style-browser.test.ts` 2 用例；截图 `ui-light/ui-dark/ai-light/ai-dark.png` |
| 按需测试禁止预引入全量样式 | ✅ | 浏览器场景仅子路径导入，断言无全量样式标记 |

## 二、工程质量评审

- 改动范围：54 文件，全部在任务卡 `allowed_paths` 内（`internal/build/src/index.ts`、README、`apps/docs/**`、`tests/package/style-deps.test.ts`、`tests/treeshake/{style-consumption,style-browser}.test.ts`、`tests/treeshake/real-consumer.ts`、报告）。
- 未改组件运行时行为、`internal/generators`、`packages/ui|ai/package.json` version/dependencies、锁文件；构建后 `git status` 干净（幂等）。
- 测试：新增 `style-deps.test.ts`（6）、`style-consumption.test.ts`（6）、`style-browser.test.ts`（2）；`test:package` 57→63、`test:treeshake` 29→37；无删除/跳过测试。
- 两轮自评审发现并修复：SFC parse errors 检查、模板动态指令 `arg` 遍历、浏览器测试资源释放、`evaluate` 类型泛化、Vapor 自动导入带依赖组件验证、UI/AI 浏览器场景拆分、迁移指南根入口遗漏。
- 遗留说明（接受，不阻塞）：
  1. `dist/style-deps.json` 为内部构建产物，未加入 `exports`，不构成公开 API。
  2. 依赖分析对“运行时导入但仅类型位置使用/同组件未使用导入”保守处理，可能多带少量 CSS，不漏实际渲染依赖；当前 41 组件图与预期一致。
  3. 浏览器测试依赖本机已安装 Chromium（Playwright 1.66.1 期望 chromium-1260，本机 chromium-1228 回退路径），仍为真实 Chromium 渲染。

## 三、Lead 复跑验证（.worktrees/integration，合并后）

日志：`gate-logs/u02-lead-verify.log`（2026-12-27 09:26–09:33 +08:00）

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `pnpm lint` | 0 | 通过 |
| `pnpm format:check` | 0 | 通过 |
| `pnpm typecheck` | 0 | 通过 |
| `pnpm build` | 0 | Core 35 + AI 6 构建通过；构建后 `git status` 干净（幂等） |
| `pnpm test:package` | 0 | 8 文件 / 63 用例通过 |
| `pnpm test:treeshake` | 0 | 6 文件 / 37 用例通过（含 41 组样式消费与浏览器明暗验证） |
| `pnpm test:unit` | 0 | 70 文件 / 995 用例通过 |
| `pnpm docs:build` | 0 | 通过 |
| `pnpm playground:build` | 0 | 通过 |

## 四、决定

- 合并入 `fit2/u00-integration`（`6771a9a`），U02 状态置 `ACCEPTED`。
- 下一步：从集成 tip 创建 `.worktrees/u03`（`fit2/u03-doc-examples`），派发 U03。
