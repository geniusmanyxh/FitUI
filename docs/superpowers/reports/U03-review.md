# U03 评审报告 — 修复文档示例复制与文档质量检查

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-27
- 被评审分支：`fit2/u03-doc-examples`（tip `9bfa707`，代码 `8e42b5b`/`ab9f207`/`62737ad`，基准 `ab4a356`）
- 合并提交：`e5a463a`（`--no-ff` 合并入 `fit2/u00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 复跑全绿）

## 一、需求符合性评审

| 任务卡/ADR-007 §4 要求 | 判定 | 证据 |
|---|---|---|
| 保留现有示例为唯一源码来源 | ✅ | 生成器扫描 `examples/*.vue` 生成 `src/generated/examples.json`；Playground 仍消费原始示例 |
| 构建期按 manifest 将内部组件引用转换为公开子路径 | ✅ | `convertExampleSource`：相对组件入口 → `@geniusmanyxh/fit-ui/<dir>` / `@geniusmanyxh/fit-ai/<dir>`；`collectPublicExamples` 自动发现 105 示例（UI 90 + AI 15） |
| 类型导入统一转换到公开类型入口 | ✅ | 纯 `import type` → 包根；混合值/类型导入拆分为值走子路径、类型走包根；`@fit-internal/theme` 公开类型 → Core 根入口 |
| Input features 内联 `searchIcon`/`userIcon`；Menu collapse 内联图标；Avatar/Tag 三个内部主题类型示例改公开类型 | ✅ | 示例 diff 与 `example-source.test.ts` 断言 |
| DemoFrame 展示与复制使用同一份转换结果 | ✅ | `DemoFrame.vue` 改为按包懒加载 `examples.json`；展示与复制共用 `sourceCode` |
| 未支持内部引用构建失败，报告组件/示例/原始路径 | ✅ | `exampleError` 含组件名、目录、示例名、原始路径；单测覆盖 |
| 保留 VitePress Vue 3.5 与 Playground Vapor 隔离 | ✅ | 未改 docs 配置/Playground；`docs:build`、`playground:build` 通过 |
| `check-coverage.mjs` 从仓库根读取迁移清单 | ✅ | 删除 `workspaceRoot = repoRoot/..`；`check:coverage` 退出码 0（35 目录 covered 35 / pending 0 / missing 0） |
| FitProgress 补充 `ariaLabel` 说明 | ✅ | `progress.md` Props 表补 `ariaLabel`（`string`，默认 `'进度'`，`aria-labelledby` 透传优先）；`check:api` 差异 0 |
| 快速开始 vapor 声明、组件页根导入配合 theme | ✅ | 复核已在 U02 修复；新增文档代码块扫描回归测试（0 违规） |
| README 1.x 源码位置指向 Git 历史 `7959d1f` | ✅ | README diff |
| 105 示例独立项目生产构建 + 严格类型检查 | ✅ | `examples.test.ts`：真实 tarball 独立消费，自动发现全部示例，Vite 多入口 105 入口构建 + `vue-tsc --noEmit`（strict + skipLibCheck:false + noUncheckedIndexedAccess）退出码 0 |
| 公开源码不依赖内部包/工作区路径/未发布图标数据 | ✅ | 消费测试断言无 `@fit-internal/`、无相对导入、无 `icons/src`/`packages/` 路径；均含 vapor 声明 |
| 文档 API 检查零差异、覆盖率检查无缺页 | ✅ | `check:api` 35 组件缺页 0 差异 0；`check:coverage` 35 目录 covered 35 |
| 浏览器验证源码展示/复制/独立打开/主题切换/复制失败提示 | ✅ | 线程 20/20 PASS（真实 docs preview 5356 + Playground 5383，回退本机 Chromium 可执行文件）；截图 `node_modules/.cache/u03-browser/` |
| 新增示例自动纳入测试，不写死 105 | ✅ | `collectPublicExamples` 自动扫描；消费测试按生成产物键集合断言 |

## 二、工程质量评审

- 改动范围：18 文件，全部在任务卡 `allowed_paths` 内（`internal/generators/src/index.ts`、`packages/{ui,ai}/src/*/examples/*.vue`、`packages/{ui,ai}/src/generated/examples.json`、`apps/docs/.vitepress/theme/DemoFrame.vue`、`apps/docs/scripts/check-coverage.mjs`、`apps/docs/components/progress.md`、`README.md`、`tests/package/*`、报告）。
- 未改 `pnpm-lock.yaml`、依赖版本、`package.json`、组件运行时/样式/模板、docs 配置、Playground、既有测试断言。
- 测试：新增 `example-source.test.ts`（22）、`examples-consumer.ts`、`examples.test.ts`（3）；`test:package` 63→88；无删除/跳过测试。
- 两轮自评审发现并修复：类型导入入口统一、夹具包不写 `examples.json`、公开注释清理、DemoFrame rejected promise 重试、兜底校验误报、消费夹具清理旧示例、`noUncheckedIndexedAccess` 类型错误。
- 遗留说明（接受，不阻塞）：
  1. 既有 `tests/e2e/docs/docs.spec.ts` 在本机因 Playwright 1.66.1 期望 `chromium-1260`、本机仅装 `chromium-1228` 无法启动（环境限制，非代码失败）；线程用回退本机 Chromium 的自定义 Playwright 脚本完成 20/20 浏览器验证。CI/集成环境装匹配浏览器后应复跑 `docs.spec`。
  2. 生成器无 `typescript` 依赖（锁文件冻结），示例导入解析采用正则；非常规语法 fail-fast 并报告组件/示例/原始路径。
  3. `examples.json` 为提交的生成产物，修改示例后需 `pnpm build` 刷新（新鲜度断言有意设计）。

## 三、Lead 复跑验证（.worktrees/integration，合并后）

日志：`gate-logs/u03-lead-verify.log`（2026-12-27 10:09–10:12 +08:00）

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `pnpm lint` | 0 | 通过 |
| `pnpm format:check` | 0 | 通过 |
| `pnpm typecheck` | 0 | 通过 |
| `pnpm build` | 0 | Core 35 + AI 6 构建通过；构建后 `git status` 干净（幂等） |
| `pnpm test:package` | 0 | 10 文件 / 88 用例通过 |
| `pnpm test:treeshake` | 0 | 6 文件 / 37 用例通过 |
| `pnpm test:unit` | 0 | 70 文件 / 995 用例通过 |
| `pnpm docs:build` | 0 | 通过 |
| `pnpm playground:build` | 0 | 通过 |
| `pnpm --filter @fit-apps/docs check:api` | 0 | 35 组件，缺页 0，差异 0 |
| `pnpm --filter @fit-apps/docs check:coverage` | 0 | 35 目录 covered 35 / pending 0 / missing 0 |

## 四、决定

- 合并入 `fit2/u00-integration`（`e5a463a`），U03 状态置 `ACCEPTED`。
- 下一步：从集成 tip 创建 `.worktrees/u04`（`fit2/u04-table-state`），派发 U04。
