# R03 交付报告 — 公开包声明与 exports 审计（RC.1）

## 一、任务信息

| 项目     | 内容                                                                                                                                                                             |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 任务编号 | R03（FitUI 2.0 RC.1，公开包声明与 exports 审计：`@geniusmanyxh/fit-ui` / `@geniusmanyxh/fit-ai`）                                                                                |
| 分支     | `fit2/r03-package-audit`                                                                                                                                                         |
| worktree | `F:/CodeSpace/FitUI/.worktrees/r03`                                                                                                                                              |
| 基准 SHA | `80d772f`（`fit2/rc-integration` tip，含 Beta.3 合并 `07cafd0` 与冻结基线刷新 `d73bbc1`）                                                                                        |
| 代码提交 | `5ebd098`（`test(package-audit): 新增公开包声明与 exports 机器审计（R03）`）                                                                                                     |
| 日志提交 | `e80d758`（`chore(gate-logs): 归档 R03 门禁与 TDD 证据日志`）                                                                                                                   |
| 报告提交 | 本文件所在 `docs(report)` 提交，分支 tip 即最终 SHA（最终 SHA 见 `git log` 与 Captain 完成总结）                                                                                 |
| 依据     | `AGENTS.md`、`CREW.md`、`docs/superpowers/tasks/R03.md`、ADR-001、ADR-011、R01-report §5.2（fit-ai 可选 peer `workspace:^` 约定）                                                |
| 状态     | `READY_FOR_REVIEW`                                                                                                                                                               |

## 二、问题复现（TDD 红证据）

Beta.3 并入 RC.1 后，两个公开包已有 `test:package`/`test:treeshake`/`test:consumer` 的消费验证，
`tests/package/public-surface.test.ts` 也覆盖了部分 tarball 清单与 dist 声明检查，但缺少系统化的
「声明字段 → exports 子路径 → manifest 组件清单 → `pnpm pack` tarball 实际内容 → 公共入口形状一致」
机器审计：子路径与 manifest 组件是否一一对应、每个 `publishConfig.exports` 目标是否真实进入 tarball、
tarball 是否含源码/测试/示例/`node_modules`/绝对路径 sourcemap、dist 是否残留私有引用或工作区协议、
两个包公共入口形状是否一致，均无独立断言。

按 TDD 先写 `tests/package/package-audit.test.ts`（依赖待实现的 `tests/package/package-audit.ts`）并执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `FIT_CONSUMER_CACHE_DIR=C:/Users/16245/AppData/Local/Temp/fitui-r03-cache pnpm exec vitest run --config tests/package/vitest.config.ts tests/package/package-audit.test.ts` | 0 test：`Error: Cannot find module './package-audit' imported from F:/CodeSpace/FitUI/.worktrees/r03/tests/package/package-audit.test.ts`（审计核心尚未实现） | 1 | `gate-logs/r03-red-package-audit.log` |
| 同上（首次实现后自检） | 3 failed / 11 passed：`./package.json` 元数据被 helper 与测试误判为 CSS 目标（见 §九 Round 1 发现 1） | 1 | `gate-logs/r03-package-audit-first.log` |
| 同上（修正后） | 14 passed (14) | 0 | `gate-logs/r03-package-audit-green1.log`、`gate-logs/r03-package-audit.log` |

**审计结论：当前两个包的 `package.json` 声明与 exports 未发现需要修复的真实缺陷**（89/35 子路径与
manifest 完全一致、全部 tarball 目标存在、tarball 洁净、公共入口形状一致），因此本任务没有
`fix(package)` 提交，也未修改 `packages/ui/package.json` / `packages/ai/package.json`。

## 三、根因

1. **缺少声明与 tarball 的系统化审计层**：既有 `public-surface.test.ts` 只抽查部分清单字段与 dist 声明，
   `tarball.test.ts` 面向 `tests/fixtures/build-probe` 夹具；没有测试把真实两包的
   `package.json`、`src/generated/manifest.json`、`pnpm pack` tarball 条目与内容、公共入口形状
   放在同一组规则下逐项校验。
2. **monorepo 工作区协议与发布面协议需要区分**：`packages/ai/package.json` 的可选 peer
   `@geniusmanyxh/fit-ui` 按 R01 §5.2 使用 `workspace:^`（字面量范围曾致 pnpm autoInstallPeers 转
   registry 解析失败），`devDependencies` 使用 `@fit-internal/*: workspace:*`；`pnpm pack` 会将
   peer 改写为 `^<当前 fit-ui 版本>`、将 `catalog:` 与 `workspace:*` 解析为具体版本。审计因此要求：
   源码 `dependencies` 无 `workspace:`/私有包；`peerDependencies` 仅允许 ai 的
   `@geniusmanyxh/fit-ui: workspace:^` 例外；tarball manifest 任意字段不得残留 `workspace:`/`catalog:`；
   运行时 `dependencies`/`peerDependencies` 不得含 `@fit-internal/*`；`devDependencies` 仅允许
   `@fit-internal/*` 以 `workspace:*` 声明。
3. **dist 中的 `@fit-internal/` 仅出现在历史注释**：ui 59 处/56 文件、ai 18 处/16 文件，全部位于
   CSS/JS/`.d.ts` 注释（主题聚合说明、图标内联说明、`component.meta.d.ts` 契约注释）；实际
   `import`/`export`/`require`/`@import`/`url()` 模块引用为 0。tarball manifest 的
   `devDependencies` 保留 `@fit-internal/composables`/`@fit-internal/theme`（pnpm 重写为 `0.0.0`，
   属 dev-only 元数据，消费侧忽略）。审计用 `stripComments` 区分「注释提及」与「真实引用」，
   前者计数记录、后者零容忍；`workspace:` 在 dist 与 tarball manifest 中零容忍（含注释）。
4. **本机 Playwright 浏览器版本错配（环境因素，非仓库缺陷）**：冻结工具链 `@playwright/test@1.66.1`
   期望 `chromium_headless_shell-1260`，本机仅安装 revision 1228；`browser-harness` 的回退选择器按
   版本号降序取到 `chromium-1228` 完整 Chrome，完整 Chrome 会请求 `/favicon.ico` 并在静态服务上
   产生 404 console error，导致既有 `tests/consumer/browser.test.ts` 的 `session.errors === []` 断言
   失败。用临时目录 junction 将已安装的 headless shell 暴露为期望 revision 后，headless shell
   不请求 favicon，既有浏览器断言全部通过（未修改/削弱任何测试，详见 §六、§七）。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `tests/package/package-audit.ts`（新增，748 行） | 审计核心纯函数：`auditSourcePackage`（声明字段、运行时依赖协议、manifest 组件清单、exports/publishConfig.exports 子路径集合与目标存在性、条件对象 `types`/`import` 顺序、`./package.json` 元数据）、`auditPackedPackage`（tarball 文件规则、sourcemap 绝对路径、dist 内容扫描、publish 目标存在性、packed manifest 版本/依赖/peer 解析、公共样式齐全、统计）、`parseTarball`（Node 原生 gunzip + tar 解析）、`stripComments`（保留字符串字面量的注释剥离）、`pickPublicEntries`、`expectedSubpathCount` 与公共入口/组件数/sideEffects 常量。 |
| `tests/package/package-audit.test.ts`（新增，732 行，14 测试） | 真实两包审计 9 项（声明字段、`./package.json`、源码 exports 与 manifest 一一对应、publish 目标在 tarball 中存在、tarball 洁净、dist 内容、packed manifest 依赖与 peer 解析、公共入口形状一致、审计统计 41/89/134 与 14/35/53）+ 变异负向用例 5 项（注释剥离、缺/多子路径与 manifest 不一致、sideEffects/依赖协议/元数据/入口形状、tarball 缺目标/源码/绝对路径 sourcemap/node_modules/缺 theme.css、dist 私有引用/workspace 字符串/manifest 残留），验证每条规则可真实检出缺陷。 |
| `docs/superpowers/reports/R03-report.md`（新增） | 本 12 节交付报告。 |
| `gate-logs/r03-*.log`（新增，20 个文件，`git add -f` 归档） | TDD 红/绿证据与全部门禁原始日志（`*.log` 被根 `.gitignore` 忽略，按 AGENTS.md 证据归档例外提交）。 |
| 未修改 | `packages/ui/package.json`、`packages/ai/package.json`（审计通过，无需修复）、组件源码/样式/示例、构建脚本行为、依赖与 `pnpm-lock.yaml`/`pnpm-workspace.yaml`、`tests/package/*` 既有测试、`tests/perf/*` 基线、视觉基准、`docs/superpowers/api/public-api-freeze.json`、`scripts/check-api-freeze.mjs`、`apps/docs/**`。 |

说明：`gate-logs/r03-*.log` 为命令原始输出，保留工具输出的尾部空白与空行（`git diff --check`
对日志会报告 trailing whitespace）；代码提交 `5ebd098` 通过 `git diff --cached --check`。

## 五、公共 API / 兼容影响与审计表

本任务只新增审计测试与报告，不修改任何公开 API、组件实现、导出子路径、版本、依赖或构建产物结构。
`pnpm check:api-freeze` 保持差异 0 条：`@geniusmanyxh/fit-ai`（15 组件 / 37 类型 / 35 导出子路径 /
19 公开值）、`@geniusmanyxh/fit-ui`（55 组件 / 179 类型 / 89 导出子路径 / 80 公开值）。

### 5.1 包声明审计表

| 审计项 | 规则/期望 | `@geniusmanyxh/fit-ui` | `@geniusmanyxh/fit-ai` | 结论 |
| --- | --- | --- | --- | --- |
| `name` | 固定公开包名 | `@geniusmanyxh/fit-ui` | `@geniusmanyxh/fit-ai` | PASS |
| `version` | 合法 semver（本任务不改） | `2.0.0-alpha.2` | `1.0.0-alpha.2` | PASS |
| `type` | `module` | `module` | `module` | PASS |
| `license` | `MIT` | `MIT` | `MIT` | PASS |
| `repository` | git + `github.com/geniusmanyxh/FitUI` | `git+https://github.com/geniusmanyxh/FitUI.git` | 同左 | PASS |
| `files` | 仅 `["dist"]` | `["dist"]` | `["dist"]` | PASS |
| `sideEffects` | 9 项白名单：`**/*.css` + `src` 4 项 + `dist` 4 项 | 完全一致 | 完全一致 | PASS |
| `exports` | 组件×2 + 6 公共入口 + `./package.json` | 89 子路径 | 35 子路径 | PASS |
| `publishConfig.exports` | 与 `exports` 子路径集合一致，指向 dist | 89 子路径 | 35 子路径 | PASS |
| `publishConfig.access` | `public` | `public` | `public` | PASS |
| `dependencies` | 为空或仅公开包 | 未声明（空） | `markdown-it`、`shiki`（源码 `catalog:`；packed `15.2.1` / `4.8.2`） | PASS |
| `peerDependencies` | `vue` 必须声明；运行时无私有/工作区残留 | `vue: ^3.6.0-rc.20` | `vue: ^3.6.0-rc.20`；`@geniusmanyxh/fit-ui: workspace:^` → packed `^2.0.0-alpha.2` | PASS |
| `peerDependenciesMeta` | ai 的 fit-ui 可选 peer | 未声明 | `@geniusmanyxh/fit-ui.optional: true` | PASS |
| `devDependencies` | 工具 `catalog:` + `@fit-internal/*` `workspace:*` | `composables`/`theme` `workspace:*` + 工具 `catalog:` | 同左 | PASS |
| `workspace:` 协议 | 源码 `dependencies` 0；packed manifest 任意字段 0 | 0 | 源码 peer 1 处 `workspace:^`（R01 §5.2 约定）+ dev `workspace:*`；packed 0 | PASS |
| `@fit-internal/*` | 运行时 `dependencies`/`peerDependencies` 0；dist 实际引用 0 | 运行时 0；dev 2 项；dist 实际 0 | 运行时 0；dev 2 项；dist 实际 0 | PASS |

### 5.2 exports 对照表

公共入口（两个包形状完全一致；`exports` 指向源码，`publishConfig.exports` 指向 dist，均存在于 tarball）：

| 子路径 | 源码 `exports` | `publishConfig.exports` / tarball 清单 | tarball 目标 |
| --- | --- | --- | --- |
| `.` | `./src/index.ts` | `{ types: './dist/index.d.ts', import: './dist/index.js' }` | 存在 |
| `./full` | `./src/full.ts` | `{ types: './dist/full.d.ts', import: './dist/full.js' }` | 存在 |
| `./resolver` | `./src/resolver/index.ts` | `{ types: './dist/resolver/index.d.ts', import: './dist/resolver.js' }` | 存在 |
| `./vite` | `./src/vite/index.ts` | `{ types: './dist/vite/index.d.ts', import: './dist/vite.js' }` | 存在 |
| `./style` | `./src/style.ts` | `./dist/style.css` | 存在 |
| `./theme` | `./src/theme.ts` | `./dist/theme.css` | 存在 |
| `./package.json` | `./package.json` | `./package.json` | `package/package.json` 存在 |

组件子路径与 `packages/*/src/generated/manifest.json` 一一对应（无缺失、无多余）：

| 包 | manifest 组件数 | 组件子路径（`./<dir>` + `./<dir>/style.css`） | 公共入口 | `./package.json` | 子路径合计（期望/实际） | 导出目标数（types+import+css+package.json） |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `@geniusmanyxh/fit-ui` | 41 | 82 | 6 | 1 | 89 / 89 | 134 |
| `@geniusmanyxh/fit-ai` | 14 | 28 | 6 | 1 | 35 / 35 | 53 |

- ui 组件目录（41）：`alert`、`avatar`、`badge`、`breadcrumb`、`button`、`card`、`checkbox`、
  `code-block`、`config-provider`、`date-picker`、`date-range-picker`、`dialog`、`divider`、
  `drawer`、`dropdown`、`empty`、`form`、`grid`、`icon`、`input`、`input-number`、`loading`、
  `menu`、`message`、`notification`、`pagination`、`popover`、`progress`、`radio`、`result`、
  `select`、`skeleton`、`space`、`switch`、`table`、`tabs`、`tag`、`textarea`、`time-picker`、
  `tooltip`、`upload`。
- ai 组件目录（14）：`actions`、`attachments`、`bubble`、`bubble-list`、`chat`、`conversations`、
  `markdown`、`prompts`、`sender`、`sources`、`suggestion`、`thinking`、`tool-call`、`welcome`。
- 每个 `./<dir>` 的 dev 目标为 `./src/<dir>/index.ts`，publish 目标为
  `{ types: './dist/<dir>/index.d.ts', import: './dist/<dir>/index.js' }`；每个
  `./<dir>/style.css` 的 dev 目标为 `./src/<dir>/style/index.css`，publish 目标为
  `./dist/<dir>/style.css`；全部 41+14 组在源码与 tarball 中均存在。
- `publishConfig.exports` 条件对象统一按 `types` → `import` 顺序且仅含这两个条件。

### 5.3 tarball 文件统计（`pnpm pack` 实测）

| 指标 | `@geniusmanyxh/fit-ui` | `@geniusmanyxh/fit-ai` |
| --- | ---: | ---: |
| tarball | `geniusmanyxh-fit-ui-2.0.0-alpha.2.tgz` | `geniusmanyxh-fit-ai-1.0.0-alpha.2.tgz` |
| 压缩大小 | 244,724 B（约 239.0 KiB） | 69,080 B（约 67.5 KiB） |
| 条目总数（文件数） | 368 | 130 |
| 解压后总字节 | 1,202,070 B | 347,673 B |
| `package/package.json` | 8,291 B | 4,069 B |
| `package/LICENSE` | 1,072 B（MIT License） | 1,072 B（MIT License） |
| `package/dist/**` 文件数 / 字节 | 366 / 1,192,707 B | 128 / 342,532 B |
| dist 扩展名分布 | `.css` 43、`.js` 99、`.d.ts` 223、`.json` 1（`style-deps.json`） | `.css` 16、`.js` 36、`.d.ts` 75、`.json` 1（`style-deps.json`） |
| `dist/style.css`、`dist/theme.css` | 均存在且非空 | 均存在且非空 |
| 组件 `dist/<dir>/style.css` | 41/41 存在且非空 | 14/14 存在且非空 |
| exports 子路径数 | 89 | 35 |
| 导出目标总数 | 134 | 53 |
| 源码 / 测试 / 示例 / `node_modules` / `.vue` / 非声明 `.ts` | 0 | 0 |
| sourcemap 文件 / 绝对路径 sourcemap | 0 / 0 | 0 / 0 |
| dist 与 packed manifest 的 `workspace:` 字符串 | 0 | 0 |
| dist 原始 `@fit-internal/` 提及 | 59 处 / 56 文件（全部为注释） | 18 处 / 16 文件（全部为注释） |
| dist 实际 `@fit-internal/` 模块引用（去注释后） | 0 | 0 |

tarball 非 dist 条目仅 `package/package.json` 与 `package/LICENSE`（pnpm 自动附带）；`files` 字段严格为
`["dist"]`。packed manifest 的 `exports` 与源码 `publishConfig.exports` 完全一致，`publishConfig`
仅保留 `{ access: "public" }`，`sideEffects`、`files`、`license`、`repository` 与源码声明一致。

### 5.4 兼容影响

- 无公开 API / 导出子路径 / 组件 manifest / 版本 / 依赖 / 构建产物结构变化。
- 冻结基线未改动，`pnpm check:api-freeze` 差异 0 条。
- 新增测试纳入既有 `test:package`（`vitest.config.ts` 的 `tests/package/**/*.test.ts` include），
  不改动根脚本与 CI 计数。

## 六、测试命令、结果与退出码

所有门禁均在冻结工具链下串行执行（`test:package` → `test:treeshake` → `test:consumer`），
并设置独立消费缓存 `FIT_CONSUMER_CACHE_DIR=C:/Users/16245/AppData/Local/Temp/fitui-r03-cache`；
`test:consumer` 使用任务卡端口 `FIT_CONSUMER_BROWSER_PORT=5441`。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm lint` | 0 warnings / 0 errors（1111 文件） | 0 | `gate-logs/r03-lint.log` |
| `pnpm format:check` | All matched files use the correct format（1333 文件） | 0 | `gate-logs/r03-format.log` |
| `pnpm typecheck` | vue-tsc 无错误 | 0 | `gate-logs/r03-typecheck.log` |
| `pnpm check:api-freeze` | 基线一致（差异 0 条）：ai 15/37/35/19；ui 55/179/89/80 | 0 | `gate-logs/r03-api-freeze.log` |
| `pnpm test:unit` | 148 文件 / 2119 测试通过 | 0 | `gate-logs/r03-unit.log` |
| `pnpm test:coverage` | 通过；All files 98.37% stmts / 94.25% branch / 98.98% funcs / 99.57% lines；公共工具 13/13（100%）PASS | 0 | `gate-logs/r03-coverage.log` |
| `pnpm build:ui` | 生成 41 个组件入口并构建完成 | 0 | `gate-logs/r03-build-ui.log` |
| `pnpm build:ai` | 生成 14 个组件入口并构建完成 | 0 | `gate-logs/r03-build-ai.log` |
| `pnpm test:package` | 12 文件 / 107 测试通过（新增 14 项；原 93 项） | 0 | `gate-logs/r03-package.log` |
| `pnpm test:treeshake` | 6 文件 / 37 测试通过 | 0 | `gate-logs/r03-treeshake.log` |
| `pnpm test:consumer` | types 4 文件/11、styles 4 文件/14、examples 1 文件/4、size-audit 1 文件/8，全部通过 | 0 | `gate-logs/r03-consumer.log` |
| `pnpm docs:build` | VitePress 构建通过 | 0 | `gate-logs/r03-docs-build.log` |
| `pnpm --filter @fit-apps/docs check:api` | 合计 41 组件，缺页 0，差异 0 条 | 0 | `gate-logs/r03-docs-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `gate-logs/r03-docs-coverage.log` |

**环境说明（`test:consumer` 浏览器用例）**：首次直接运行 `pnpm test:consumer` 时
`tests/consumer/browser.test.ts` 2 项失败（`console: Failed to load resource: 404`，日志
`gate-logs/r03-consumer-env-fail.log`）。复现确认 404 请求为 `/favicon.ico`：本机 Playwright
期望 `chromium_headless_shell-1260` 但仅安装 revision 1228，`findChromiumExecutable()` 回退选中
`chromium-1228` 完整 Chrome，完整 Chrome 请求 favicon 而静态服务不提供 favicon，触发既有
`session.errors` 空数组断言；非仓库代码/声明问题，也未削弱测试。用临时目录 junction
`C:/Users/16245/AppData/Local/Temp/fitui-r03-pw/chromium_headless_shell-1260` 指向已安装的
`chromium_headless_shell-1228`，并以 `PLAYWRIGHT_BROWSERS_PATH` 指向该临时目录复跑：
`browser.test.ts` 2/2 通过（`gate-logs/r03-consumer-browser.log`），完整 `pnpm test:consumer`
11+14+4+8 全部通过（`gate-logs/r03-consumer.log`）。临时 junction 仅在本机缓存目录，不在仓库内。

## 七、浏览器验证与截图

- 本任务不改组件源码、样式、包声明或构建产物结构，任务卡明确不需要跑浏览器 e2e/visual/a11y/perf；
  未新增视觉基准或手工浏览器截图。
- 既有 `pnpm test:consumer` 包含的真实 tarball 消费浏览器门禁（`tests/consumer/browser.test.ts`
  2 项、`tests/treeshake/style-browser.test.ts` 2 项）在最终运行中通过；`browser.test.ts` 的截图输出
  位于 `node_modules/.cache/u05-consumer-browser`（未跟踪缓存，不提交）。
- 浏览器环境错配与复跑方式见 §六 环境说明；失败日志与通过日志均已归档。

## 八、性能 / 体积变化

- 无源码/构建行为变化，构建产物与 tarball 内容与基线一致：ui tarball 244,724 B / 368 文件 /
  89 子路径 / 134 目标；ai tarball 69,080 B / 130 文件 / 35 子路径 / 53 目标（详见 §5.3）。
- 未改动 `tests/perf/*` 基线，未运行 perf 套件（任务卡不要求）。
- `test:package` 新增 1 个测试文件（14 测试）；复用 `ensurePacked()` 的构建+pack 结果，热缓存约 10s、
  冷启动约 37s；全量 `test:package` 107 测试通过。

## 九、两轮评审发现与修复

### Round 1（正确性 / 覆盖）

1. **`./package.json` 元数据被误判为 CSS 目标**：首版 `auditSourcePackage` 要求所有字符串型
   `publishConfig.exports` 目标以 `./dist/` 开头，显式测试循环也把字符串目标一律匹配
   `/^\.\/dist\/.*\.css$/`，导致 `./package.json` 误报。修复：helper 对 `./package.json` 放行精确目标
   `./package.json`，测试分支单独断言元数据目标。红→绿证据：`r03-package-audit-first.log`（3 failed）
   → `r03-package-audit-green1.log`（14 passed）。
2. **dist 内容扫描漏掉 JSON 产物**：初版只扫描 `.js`/`.css`/`.d.ts`，而两个包 dist 各有 1 个
   `style-deps.json`（样式依赖图）。修复：扫描扩展名扩展为 `.js`/`.css`/`.d.ts`/`.json`，实测两包
   `style-deps.json` 无 `@fit-internal/`、`workspace:` 或绝对路径。
3. **条件导出顺序未约束**：初版用排序后的 key 集合判断 `types`/`import`，无法发现顺序颠倒。
   修复：改为要求 `Object.keys(actual)` 严格等于 `['types', 'import']`（仅两者且顺序正确），
   与 Node/TS 条件解析及构建脚本生成契约一致。
4. **源码目标存在性可能被目录满足**：初版用 `existsSync`；修复为 `statSync(...).isFile()`，
   确保 `exports` 每个子路径指向真实文件。

### Round 2（契约 / 可维护性）

1. **导出目标数断言公式可读性差**：测试中 `PUBLIC_ENTRIES.length * 2 - 2 + 1` 不直观；重构为从
   `PUBLIC_PUBLISH_EXPORTS` 计算公共入口目标数（4 个 JS 入口×2 + 2 个 CSS×1）再加 `./package.json`
   1 个，组件部分按 3 目标/组件计算，ui 134 / ai 53 清晰可审。
2. **测试夹具与调用清理**：移除未使用的 `Fixture.tgz` 字段；缓存 `sources` 与 `tgzBytes` 避免重复读盘；
   变异用例中 `auditSourcePackage(meta/shape/srcLeak)` 只计算一次错误列表。
3. **收窄辅助模块导出面**：将仅内部使用的 `stableStringify`、`countOccurrences` 取消导出，保留测试
   实际消费的常量与审计函数。
4. **契约复核（工作区协议与注释提及）**：确认源码 ai peer `workspace:^` 属 R01 §5.2 既定设计且 packed
   解析为 `^2.0.0-alpha.2`；packed manifest 全局无 `workspace:`/`catalog:`；`devDependencies` 的内部包名
   为 dev-only 元数据；dist 的 `@fit-internal/` 仅注释提及、实际引用 0。相关判断写入审计规则与报告
   §三/§5.1/§十，不修改包声明。
5. **串行与环境复核**：确认 `test:package`/`test:treeshake`/`test:consumer` 串行且使用独立缓存目录；
   记录 Playwright revision 错配与临时 headless shell junction 复跑方式，未改测试断言。

## 十、剩余风险与依赖

1. **dist 注释中的历史 `@fit-internal/` 文案**：ui 59 处/56 文件、ai 18 处/16 文件，全部为注释；
   无运行时模块引用。彻底清理需改组件源码注释或构建注释保留策略（本任务禁止），当前审计在
   去注释后对实际引用零容忍，若未来出现真实引用会失败。
2. **tarball manifest 保留 devDependencies**：pnpm/npm 标准行为，内部 dev 包名被重写为 `0.0.0`；
   消费侧安装忽略 `devDependencies`，`dependencies`/`peerDependencies` 无私有包。若发布策略要求
   彻底移除 `devDependencies` 或内部包名，需要发布工具/prepack 行为变更，超出 R03 允许路径。
3. **ai 源码可选 peer 使用 `workspace:^`**：依赖 pnpm pack/publish 重写为 `^<fit-ui 版本>`；
   本审计在 tarball 层断言精确等于 `^<packages/ui/package.json version>`，R09 升版本后自动跟随，
   若改用非 pnpm 工具发布需重新确认重写行为。
4. **本机 Playwright revision 错配**：`@playwright/test@1.66.1` 期望 1260，本机仅 1228；默认回退
   选到完整 Chrome 会在 `/favicon.ico` 404 上失败。建议后续由 Lead/环境维护方安装匹配浏览器，
   或单开任务让 `findChromiumExecutable()` 在 headless 模式优先 headless shell 并让静态服务容忍
   favicon；本任务未改动该既有测试基础设施。
5. **组件数 41/14 与子路径数 89/35 在审计中显式锁定**：符合 RC.1 冻结基线；若后续新增组件需同步
   更新审计常量、manifest、冻结基线与计数断言（预期行为，非 RC.1 风险）。
6. **`test:package` 依赖 `ensurePacked()` 重建产物**：与其他消费类测试一致，需保证 `test:package`
   与 `test:treeshake` 串行（任务卡已要求，本次执行遵守）。

## 十一、提交记录

| 提交 | 类型 | 说明 |
| --- | --- | --- |
| `5ebd098` | `test(package-audit)` | 新增 `tests/package/package-audit.ts` 与 `tests/package/package-audit.test.ts`（公开包声明、exports、tarball 审计与变异用例） |
| `e80d758` | `chore(gate-logs)` | 归档 `gate-logs/r03-*.log`（TDD 红/绿证据与全部门禁日志，`git add -f`） |
| 本报告所在提交 | `docs(report)` | 新增 `docs/superpowers/reports/R03-report.md`（12 节交付报告，分支 tip） |

## 十二、状态

**`READY_FOR_REVIEW`**

- 审计测试已纳入 `pnpm test:package` 并通过（12 文件 / 107 测试），14 项审计/变异用例覆盖两个包的
  声明字段、89/35 子路径与 manifest 组件一一对应、tarball 目标存在性、tarball 洁净规则、dist 内容、
  packed manifest 依赖与 peer 解析、公共入口形状一致与统计。
- 冻结工具链下全部必跑门禁通过（退出码均为 0，日志见 §六）；无 `packages/*/package.json` 修复项，
  无公开 API / 版本 / 依赖 / 锁文件 / 冻结基线改动。
- 需 Lead 决定/知悉：`test:consumer` 浏览器用例在本机需按 §六 环境说明使用 headless shell（或安装
  匹配 Playwright revision 1260）复跑；dist 注释中的 `@fit-internal/` 文案与 packed `devDependencies`
  内部包名属非运行时残留，是否需要后续任务清理由 Lead 裁决。
