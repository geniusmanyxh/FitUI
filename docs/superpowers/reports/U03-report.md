# U03 交付报告 — 修复文档示例复制与文档质量检查

## 一、任务信息

| 项目     | 内容                                                                 |
| -------- | -------------------------------------------------------------------- |
| 任务编号 | U03（FitUI 2.0 Alpha.2，文档/示例工程师）                            |
| 分支     | `fit2/u03-doc-examples`                                              |
| worktree | `F:/CodeSpace/FitUI/.worktrees/u03`                                  |
| 基准 SHA | `ab4a356`（`fit2/u00-integration` 验收 tip，含 U01/U02）             |
| 代码提交 | `8e42b5b`、`ab9f207`、`62737ad`                                      |
| 报告提交 | 本文件所在提交（分支 tip，最终 SHA 见 `git log` 与 Captain 最终回复） |
| 依据     | `AGENTS.md`、ADR-007 §1/§2/§4、`docs/superpowers/tasks/U03.md`、升级方案 U03 节 |
| 状态     | `READY_FOR_REVIEW`                                                   |

## 二、问题复现（TDD 红证据）

原始问题：DemoFrame 直接以 `?raw` 展示并复制 `packages/{ui,ai}/src/*/examples/*.vue`，示例源码包含内部引用（`../index`、`../../<dir>`、`../types`、`../../types`、`@fit-internal/theme`、`../icons`、`../../../../icons/src/icons/*`），复制到独立项目后无法构建；评估口径为原样复制 0/105、转换公共导入路径 103/105、补齐内部图标和类型 105/105（临时验证）。

先写失败测试，再实现修复。实现前执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run --config tests/package/vitest.config.ts tests/package/example-source.test.ts` | 20 failed / 1 passed（`convertExampleSource is not a function`、`collectPublicExamples is not a function`、`examples.json` ENOENT、`check:api` 1 条差异、`check:coverage` ENOENT、README 缺 `7959d1f`） | 1 | `gate-logs/u03-red-example-source.log` |
| `pnpm exec vitest run --config tests/package/vitest.config.ts tests/package/examples.test.ts` | 3 failed（`packages/ui/src/generated/examples.json` ENOENT） | 1 | `gate-logs/u03-red-examples-consumer.log` |
| `pnpm --filter @fit-apps/docs check:api` | 差异 1 条：`[props] FitProgress.ariaLabel: 文档=（无） 实现=有` | 1 | — |
| `pnpm --filter @fit-apps/docs check:coverage` | ENOENT：`F:\CodeSpace\FitUI\.worktrees\docs\superpowers\specs\migration-inventory.md` | 1 | — |

## 三、根因

1. **示例源码与公开消费脱节**：`examples/*.vue` 是仓库内部源码（相对路径导入组件/类型、`@fit-internal/theme` 内部类型、内部图标模块），DemoFrame 原样展示/复制，文档复制结果无法在独立项目使用；缺少构建期公开源码转换与共享产物。
2. **类型入口不统一**：示例中的类型导入混用 `../types`、`../../<dir>/types`、`../../types` 与 `@fit-internal/theme`；U01 已从 Core 根入口公开 `FitSize`/`FitColor`/`FitVariant`/`FitThemeMode`/`FitResolvedTheme`/`FitTeleportProps`，但示例未统一到公开类型入口。
3. **内部图标数据**：`input/features` 直接导入 `packages/icons/src/icons/{search,user}`；`menu/collapse` 导入组件内部 `../icons`；公开源码依赖未发布图标数据。
4. **check-coverage 路径错误**：`repoRoot = apps/docs/scripts/../../..` 已是仓库根，脚本又计算 `workspaceRoot = join(repoRoot, '..')`，多向上取一级，读取迁移清单 ENOENT。
5. **FitProgress 文档缺失**：`types.ts` 与 SFC 已实现 `ariaLabel`（默认「进度」、`aria-labelledby` 经 attrs 透传优先），但 `progress.md` Props 表缺行，无障碍章节仍写「组件无内建可访问名称」。
6. **README 1.x 位置过时**：`dev-vite8` 已推进到 2.0，1.x 源码应指向 Git 历史参考提交 `7959d1f`。
7. **U02 已修复项复核**：快速开始 SFC 缺 `vapor`、组件页根导入配合 `/theme` 在基准 `ab4a356` 中已由 U02（`bdeae90`）修复；本次扫描确认当前文档代码块 0 处违规，并新增回归测试防回退。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `internal/generators/src/index.ts` | 新增公开示例源码转换：`convertExampleSource`（相对组件/类型入口 → 公开子路径/包根类型入口；`@fit-internal/theme` 公开类型 → Core 根入口；混合值/类型导入拆分为值走子路径、类型走包根；未支持内部引用/工作区路径/缺 vapor 声明 fail-fast，错误含组件名、目录、示例名、原始路径）与 `collectPublicExamples`（按 manifest 组件扫描 `examples/*.vue`，新增示例自动纳入）；`generatePackage` 写入 `src/generated/examples.json`（无示例夹具包不写，避免污染夹具目录）。 |
| `packages/ui/src/generated/examples.json`、`packages/ai/src/generated/examples.json`（新增，生成产物） | 90 + 15 = 105 个公开示例源码（ui 126,482 B / ai 29,992 B）；不进入 `dist`/tarball/exports。 |
| `packages/ui/src/input/examples/features.vue` | 内联 `searchIcon`、`userIcon` 数据（`FitIconData`），移除内部图标源码导入。 |
| `packages/ui/src/menu/examples/collapse.vue` | 内联 `menuArrowIcon` 数据，移除 `../icons` 导入。 |
| `packages/ui/src/avatar/examples/basic.vue`、`packages/ui/src/tag/examples/{basic,variants}.vue` | 三个内部主题类型示例改用公开类型入口 `@geniusmanyxh/fit-ui`（`FitSize`/`FitColor`/`FitVariant`）。 |
| `packages/ui/src/icon/examples/basic.vue`、`packages/ai/src/chat/examples/full-chat.vue` | 清理公开源码注释中的内部包/playground 引用。 |
| `apps/docs/.vitepress/theme/DemoFrame.vue` | 展示与复制改用生成产物 `examples.json`（按包动态 import 懒加载，失败重置 promise 支持重试；展示与复制共用同一份转换结果；保留 ready/超时/复制失败/主题联动逻辑）。 |
| `apps/docs/scripts/check-coverage.mjs` | 删除 `workspaceRoot = repoRoot/..`，从仓库根读取 `docs/superpowers/specs/migration-inventory.md`。 |
| `apps/docs/components/progress.md` | Props 表补充 `ariaLabel`（`string`，默认 `'进度'`，外部 `aria-labelledby` 透传优先）；无障碍章节更新默认名称与 `aria-labelledby` 行为。 |
| `README.md` | 1.x 源码位置改为 Git 历史参考提交 `7959d1f`（`git show`/`git worktree add` 查阅）。 |
| `tests/package/example-source.test.ts`（新增） | 22 用例：转换规则（相对入口/类型入口/混合导入拆分/AI 共享类型/`@fit-internal/theme`/公开入口保持/字符串不误判）、未支持内部引用 fail-fast（组件/示例/原始路径）、缺 vapor、真实包生成产物与源码实时转换一致且覆盖全部示例、特定示例断言、夹具 `generatePackage` 写入与失败、`check:api`/`check:coverage`/README/文档代码块回归。 |
| `tests/package/examples-consumer.ts`、`tests/package/examples.test.ts`（新增） | 真实 tarball 独立消费夹具：自动发现全部示例（不写死 105），写入 `src/examples/`，Vite 多入口（`preserveEntrySignatures: 'strict'`）逐示例生产构建 + `vue-tsc --noEmit`（`strict: true`、`skipLibCheck: false`、`noUncheckedIndexedAccess: true`）。 |
| `docs/superpowers/reports/U03-report.md` | 本报告。 |

未修改：`pnpm-lock.yaml`、任何依赖版本、`package.json`、组件运行时/样式/模板、`apps/docs/.vitepress/config.ts`、Playground 应用、既有测试断言。

## 五、API 影响

- **无新增公开运行时 API**：未修改 `packages/ui|ai/package.json` 的 `exports`/`version`/`dependencies`；`src/generated/examples.json` 为构建期内部产物，不进入 `dist`、tarball 或公开导出（已验证 tarball 无 `examples.json`/`src/`）。
- **示例公开源码**：值导入统一为组件公开子路径（`@geniusmanyxh/fit-ui/<dir>`、`@geniusmanyxh/fit-ai/<dir>`）；类型导入统一为包根公开类型入口（`@geniusmanyxh/fit-ui`、`@geniusmanyxh/fit-ai`）；不再依赖 `@fit-internal/*`、工作区路径或未发布图标数据。
- **文档行为**：DemoFrame 展示与复制内容改为公开转换结果；源码按包懒加载（首屏不加载 examples chunk）；复制失败提示、独立打开、主题联动行为保持不变。
- **兼容性**：Playground 仍消费原始示例（Vapor 应用隔离不变）；VitePress 独立 Vue 3.5 运行时与 docs 配置未改动；无破坏性变更。

## 六、测试命令、结果与退出码

全部在 `F:/CodeSpace/FitUI/.worktrees/u03` 内执行；`test:package` 与 `test:treeshake` 串行。最终日志位于 `gate-logs/u03-final-*.log`。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm lint` | 0 warnings / 0 errors（695 files） | 0 | `gate-logs/u03-final-lint.log` |
| `pnpm format:check` | All matched files use the correct format（863 files） | 0 | `gate-logs/u03-final-format.log` |
| `pnpm typecheck` | `vue-tsc --noEmit -p tsconfig.json` 通过 | 0 | `gate-logs/u03-final-typecheck.log` |
| `pnpm test:unit` | 70 files / 995 tests passed（33.59s） | 0 | `gate-logs/u03-final-unit.log` |
| `pnpm build` | UI 35 组件 + AI 6 组件构建通过；构建后 `git status` 幂等（无新增/变更） | 0 | `gate-logs/u03-final-build.log` |
| `pnpm test:package` | 10 files / 88 tests passed（45.97s；含新增 `example-source` 22 + `examples` 3） | 0 | `gate-logs/u03-final-package.log` |
| `pnpm test:treeshake` | 6 files / 37 tests passed（78.81s） | 0 | `gate-logs/u03-final-treeshake.log` |
| `pnpm --filter @fit-apps/docs check:api` | 35 组件，缺页 0，差异 0 条 | 0 | `gate-logs/u03-final-check-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `gate-logs/u03-final-check-coverage.log` |
| `pnpm docs:build` | 构建成功（3.57s） | 0 | `gate-logs/u03-final-docs-build.log` |
| `pnpm playground:build` | 构建成功（1.17s） | 0 | `gate-logs/u03-final-playground-build.log` |
| `git diff --check` | 无空白错误 | 0 | — |

新增示例消费测试关键结果（`tests/package/examples.test.ts`）：

- 自动发现 105 个示例（UI 90 + AI 15），生成产物键集合与源码文件集合完全一致（无写死上限）。
- 全部示例源码无 `@fit-internal/`、无相对导入、无 `icons/src`/`packages/` 路径，均声明 `<script setup lang="ts" vapor>`；根入口仅类型导入、无值导入。
- 独立消费项目（真实 tarball 安装，`@geniusmanyxh/fit-ui` + `@geniusmanyxh/fit-ai`）Vite 多入口生产构建通过：`dist/entries/<demo>.js` 105 个入口产物均存在且非空；CSS 含 `.fit-button`/`.fit-table`/`.fit-ai-chat`。
- `vue-tsc --noEmit`（`strict: true`、`skipLibCheck: false`、`noUncheckedIndexedAccess: true`）检查 105 个示例文件，退出码 0，无 TS2307。
- 特定示例：`core/input/features` 内联 `searchIcon`/`userIcon` 且 `import type { FitIconData } from '@geniusmanyxh/fit-ui'`；`core/menu/collapse` 内联 `menuArrowIcon`；`core/avatar/basic`、`core/tag/{basic,variants}` 使用公开类型；`ai/chat/basic` 使用 `@geniusmanyxh/fit-ai/chat` + 包根类型。

既有 docs e2e 尝试：`FIT_TEST_PORT=5383 FIT_GALLERY_TEST_PORT=5393 FIT_DOCS_PREVIEW_PORT=5356 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 docs.spec` 因本机仅安装 Playwright `chromium-1228`、配置期望 `chromium_headless_shell-1260` 而 10/10 启动失败（环境限制，非代码失败；日志 `gate-logs/u03-e2e-docs-desktop.log`，端口已释放）。改用下方自定义 Playwright Chromium 脚本（回退本机已安装 Chromium 可执行文件，与 U02 `style-browser` 先例一致）完成浏览器验证。

## 七、浏览器验证

工具：Playwright Chromium（headless，回退本机已安装 Chromium 可执行文件），真实 docs preview（5356）+ 真实 Playground dev（5383）。启动前检查 5131/5383/5393/5356 均无 LISTENING，结束后确认全部释放。脚本与结果：`node_modules/.cache/u03-browser/verify.mjs`、`results.json`；日志 `gate-logs/u03-final-browser.log`。

结果：**20/20 PASS**（退出码 0）：

- 真实 Playground iframe 渲染 `core/input/features` 示例。
- 源码 chunk 懒加载：首屏不加载 `examples.*.js`；点击「查看源码」后按需加载。
- 源码展示：`import { FitInput } from '@geniusmanyxh/fit-ui/input'`、`import type { FitIconData } from '@geniusmanyxh/fit-ui'`、内联 `searchIcon`/`userIcon` 数据；无 `../index`、`@fit-internal`、`icons/src`、`../../`。
- 复制按钮：剪贴板内容与展示源码一致（Windows 剪贴板将 LF 规范为 CRLF，比较时归一化；2117→2187 字符差异恰为 70 个换行）。
- 独立打开：链接指向 `http://localhost:5383/demo/core/input/features?...`；新页面真实渲染 `.input-example`。
- 主题切换：站点切暗色后真实 iframe `html[data-fit-theme="dark"]` 同步。
- 复制失败提示：clipboard 拒绝时按钮显示「复制失败」，1.5s 后恢复「复制」。
- AI 页面：`ai/chat/basic` 源码展示 `@geniusmanyxh/fit-ai/chat` + `@geniusmanyxh/fit-ai` 类型入口，无内部相对引用；复制内容与展示一致。
- 移动端 390：无横向溢出（overflow=0）；`core/menu/collapse` 源码内联 `menuArrowIcon`、公开子路径导入、无 `../icons`；复制内容与展示一致。

截图（`node_modules/.cache/u03-browser/`）：

- `input-features-light-source.png`（桌面浅色，Input features 源码展开 + 已复制态）
- `input-features-dark-source.png`（桌面暗色，主题联动）
- `menu-collapse-mobile-source.png`（移动端 390，Menu collapse 源码展开）

## 八、性能与体积

- 文档站产物：`apps/docs/.vitepress/dist` 5.8M → 5.5M；主题 chunk 93,117 B → 80,373 B（移除 105 个 raw 示例 loader 映射）；新增懒加载 `chunks/examples.*.js` 133,001 B，仅在查看源码/复制时加载（浏览器验证首屏未请求）。105 个独立 raw 示例 chunk 合并为 1 个懒加载 chunk。
- 生成产物：`packages/ui/src/generated/examples.json` 126,482 B、`packages/ai/src/generated/examples.json` 29,992 B；不进入 `dist`/tarball/exports，发布包体积不变。
- 构建耗时：`pnpm build` 约 9–14s（含生成器转换 105 个示例）；`pnpm docs:build` 3.57s；`pnpm playground:build` 1.17s。
- 消费测试：独立项目安装（缓存命中）后 105 入口生产构建约 2.7–4.1s，严格类型检查约 3.5–4.5s。
- 未新增依赖、未改锁文件；未运行 `pnpm test:perf`（非本任务范围）。

## 九、两轮评审发现与修复

### 第一轮：需求符合性

1. **发现**：初版转换把相对类型导入映射到组件子路径（如 `@geniusmanyxh/fit-ui/icon`），与任务「类型导入统一转换到公开类型入口」及文档页类型导入约定（包根）不一致。
   **修复**：纯 `import type` 统一到包根；混合值/类型导入拆分为值走组件子路径、类型走包根（`form`/`select` 等 9 个示例）；更新单测与消费断言；105 示例严格类型检查通过。
2. **发现**：`generatePackage` 对无示例夹具包也写 `examples.json`，在 `tests/fixtures/build-probe/src/generated/` 产生 allowed_paths 外未跟踪文件。
   **修复**：无示例时不写产物；删除夹具未跟踪文件；复跑 `pnpm build` 与 `test:package` 确认夹具目录干净。
3. **发现**：公开示例注释仍含内部引用（`icon/basic` 的 `@fit-internal/icons`、`full-chat` 的 playground/ADR 内部说明）。
   **修复**：改为面向使用者的注释；重新生成产物并确认无 `@fit-internal`/`icons/src`/`packages/` 文本。
4. **复核**：快速开始 SFC 缺 `vapor`、组件页根导入配合 `/theme` 已在 U02 修复；新增文档代码块扫描回归测试（SFC 必须含 `vapor`、根入口值导入必须同块配合 `/style`），当前 0 违规。

### 第二轮：工程质量

1. **发现**：DemoFrame 动态 import 失败后缓存 rejected promise，重试永远失败。
   **修复**：`loadExamples` 失败时重置 promise；保留按包懒加载与并发复用。
2. **发现**：转换后的兜底校验扫描脚本内任意 `from '...'` 文本，示例字符串中出现类似文本会误报。
   **修复**：兜底校验仅检查 import/export 语句（含未匹配的行尾注释行）；新增「脚本字符串中的 from 文本不误判」单测。
3. **发现**：消费夹具写入示例前未清理旧 `src/examples`，删除示例后残留文件仍会被 `vue-tsc` 检查。
   **修复**：写入前 `rmSync(src/examples, { recursive: true, force: true })`。
4. **发现**：`typeMatch[1]` 在 `noUncheckedIndexedAccess` 下可能为 undefined，`pnpm typecheck` 报 TS2532。
   **修复**：改为 `typeMatch?.[1] ?? entry`；typecheck 通过。
5. **验证**：`pnpm lint`/`format:check`/`typecheck`、`test:unit`、`build`（幂等）、`test:package`、`test:treeshake`、docs 检查与构建、浏览器 20/20 全部复跑通过；tarball 无 `examples.json`/`src/` 泄漏。

## 十、遗留风险

1. 既有 `tests/e2e/docs/docs.spec.ts` 在本机因 Playwright 1.66.1 期望 `chromium-1260`、本机仅安装 `chromium-1228` 无法启动；本次用回退可执行文件的自定义 Playwright Chromium 脚本完成 20/20 验证。CI/Lead 环境安装匹配浏览器后应复跑 `docs.spec`。
2. 生成器无 `typescript` 依赖（锁文件冻结），导入解析采用正则；当前 105 示例全部覆盖，未来若出现行尾注释/import attributes 等非常规导入语法会 fail-fast 并报告组件/示例/原始路径，需要时再扩展解析。
3. `examples.json` 为提交的生成产物；修改示例后需运行 `pnpm build`（或生成器）刷新，否则 `tests/package/example-source.test.ts` 的新鲜度断言失败（有意设计）。
4. AI 示例若未来导入 `@fit-internal/theme` 公开类型，会转换到 Core 根入口 `@geniusmanyxh/fit-ui`；AI 单独安装场景需同时安装 Core（当前无 AI 示例使用主题类型）。
5. 文档页手写代码块与示例源码仍为两套内容（U03 仅要求 DemoFrame 展示/复制与独立消费测试使用转换结果）；如需全站代码块由示例生成，需另立任务。

## 十一、提交记录

| SHA | 提交 |
| --- | --- |
| `8e42b5b` | `feat(generators): 生成公开示例源码并校验内部引用` |
| `ab9f207` | `fix(docs): 使用公开示例源码并修复文档质量检查` |
| `62737ad` | `test(package): 增加公开示例独立消费构建与严格类型检查` |
| 本报告提交 | `docs(report): 添加 U03 交付报告`（分支 tip） |

## 十二、状态

`READY_FOR_REVIEW`
