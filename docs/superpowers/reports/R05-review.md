# R05 评审报告 — 1.x → 2.0 迁移参考项目 `apps/migration-example/`

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-31
- 被评审分支：`fit2/r05-migration-example`（tip `b095139`，基准 `6061efb`）
- 合并提交：`91ee4ff`（`--no-ff` 合并入 `fit2/rc-integration`）
- 结论：**ACCEPTED**

## 一、需求符合性评审

| 任务卡 R05 要求 | 判定 | 证据 |
| --- | --- | --- |
| 新增 workspace 应用 `apps/migration-example/`（`@fit-apps/migration-example`，Vite + Vapor，依赖仅现有 catalog + `@geniusmanyxh/fit-ui` workspace；锁文件仅新 importer 段） | ✅ | 27 文件 / 4,242 行；`package.json` 依赖 `@geniusmanyxh/fit-ui: workspace:*` + catalog 的 `vue`/`vite`/`@vitejs/plugin-vue`，无路由/状态库/UI 框架；`pnpm-lock.yaml` diff 仅新增 `apps/migration-example` importer 16 行（link + 既有 catalog 版本）；`pnpm install --frozen-lockfile` 通过；`createVaporApp()`、全部 SFC `<script setup lang="ts" vapor>`、无 `getCurrentInstance`/`h()`/JSX/`v-html`/`defineModel`/`@ts-ignore` |
| 典型业务场景 + 三种样式契约（至少两种）+ `FitConfigProvider` 明暗 + Table 浅层响应式 + Form 校验 + Dialog/Drawer + Message + 本地数据/模拟异步/主题持久化 + 迁移对照区块 | ✅ | 「用户资料与权限设置」：6 位种子成员、保存资料/移除成员整体替换 `members` 引用并递增 `membersRevision`；`profile-form.vue`/`simulation-panel.vue` 由 `@geniusmanyxh/fit-ui/vite` 自动导入（不手写 `Fit*` 值导入）、`app.vue` 根入口导入 `FitConfigProvider`/`FitMessageHost` + `main.ts` 引入精确 `@geniusmanyxh/fit-ui/style` + `@geniusmanyxh/fit-ui/theme`；`createMockApi` 延迟/一次性失败/中止清理；`?theme=` > `localStorage` > `light` 与内联脚本防闪烁；迁移对照 8 项（1.x/2.0 代码片段 + 改动点）+ 3 项样式契约卡片，数据在 `src/data/migration-comparison.ts`，e2e 断言可见；内容与 `RC-migration-audit.md` / `guide/migration.md` 现行事实一致 |
| 门禁接入：根脚本 `migration-example:dev|build`、`test:consumer:types`、verify/verify-release/ci 步骤、计数断言、Playwright webServer、vitest 纳入、e2e/visual/a11y/consumer 测试 | ✅ | `package.json` 新增两脚本并把 `tests/consumer/migration-example.test.ts` 加入 `test:consumer:types`；`scripts/verify.mjs` 17→18 步、`verify-release.mjs` 22→23 步、`ci.mjs` integration 19→20 步，`migration-example:build` 均位于 `ai-workspace-example:build` 之后、`docs:build` 之前；`ci-workflows.test.ts`（verifyLabels 18）、`ci-flows.test.ts`（labels 20）、`fixture.test.ts`（releaseLabels 23）计数与块内顺序断言同步；`internal/testing/src/playwright/config.ts` 新增 migration webServer（`FIT_MIGRATION_TEST_PORT` 默认 5153，`env: { FIT_MIGRATION_PORT }`）；`vitest.config.ts` 纳入 `apps/migration-example/src/**/__tests__/**/*.test.ts`（应用 6 文件/62 用例） |
| 文档：新增 `apps/docs/guide/migration-example.md`、侧栏注册、`guide/migration.md` 与 `guide/reference-app.md` 交叉链接；docs 搜索分区与代码块规则通过 | ✅ | 新页 + 侧栏「迁移参考应用」条目（`/guide/migration-example`）+ 两处交叉链接；Lead 复跑 docs e2e d03/d04 8 passed、`test:package` 107 passed（含 `example-source.test.ts` 文档代码块规则）、`check:api` 41/0/0、`check:coverage` 35/35；未改 `apps/docs/ai/index.md` |
| 12 节 `R05-report.md`；TDD 红证据；两轮自审；仅允许路径 | ✅ | 报告 12 节（含迁移前后对照、TDD 证据 `gate-logs/r05-tdd-red.log`、两轮自审修复：≥1024px flex 子项压缩裁剪、19 个 `<pre>` `scrollable-region-focusable`、e2e 选择器/抽屉动画测量、迁移事实核对、配置加载说明）；合并 diff 68 文件：新增 `apps/migration-example/**`、`tests/e2e|visual|accessibility/migration-example/**`（含 2 张新基准）、`tests/consumer/migration-example.test.ts`、`apps/docs/guide/migration-example.md`、`R05-report.md`、20 个 `gate-logs/r05-*.log`；修改仅允许清单内文件（package.json、verify/verify-release/ci、playwright config、vitest.config、3 个计数断言测试、docs 配置与两篇 guide、pnpm-lock.yaml importer）；`packages/**`、冻结基线、既有视觉/性能基线零改动 |

## 二、Lead 在集成分支 tip `91ee4ff` 复跑证据

日志：`gate-logs/r05-lead-verify.log`（含首次运行与 `pnpm install --frozen-lockfile` 后的 RERUN 段，独立消费缓存 `FIT_CONSUMER_CACHE_DIR=.../fitui-lead-cache-r05`）。

| 步骤 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm lint` / `format:check` / `typecheck` | 通过 | 0 |
| `pnpm check:api-freeze` | 基线一致，差异 0 条 | 0 |
| `pnpm test:unit` | 155 files / 2188 tests passed（首跑 1 项超时波动，见 §三；RERUN 通过） | 0 |
| `pnpm test:coverage` | 98.37 / 94.25 / 98.98 / 99.57；公共工具 13/13 PASS | 0 |
| `pnpm build:ui` / `build:ai` / `probe:build` / `playground:build` / `admin-example:build` / `ai-workspace-example:build` | 通过 | 0 |
| `pnpm migration-example:build` | 通过（282 modules，built in 726ms；RERUN） | 0 |
| `pnpm test:package` | 12 files / 107 tests passed | 0 |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 package 串行） | 0 |
| `pnpm test:consumer` | 通过：types 5 files/12（含 migration-example 消费验收）、styles 4/14、examples 1/4、size-audit 1/8 | 0 |
| `pnpm docs:build` | 通过 | 0 |
| `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 条 | 0 |
| `pnpm --filter @fit-apps/docs check:coverage` | covered 35 / pending 0 / missing 0 | 0 |
| e2e `tests/e2e/migration-example/`（`chromium-*` 四视口） | 24 passed (1.0m)（RERUN） | 0 |
| visual `tests/visual/migration-example/`（`visual-chromium`） | 3 passed (11.2s)（RERUN；仅新增 light/dark 两张基准） | 0 |
| a11y `tests/accessibility/migration-example/`（`a11y-chromium`） | 7 passed (15.7s)（RERUN） | 0 |
| docs e2e d03 + d04（`chromium-desktop-1440`） | 8 passed (35.4s)（RERUN） | 0 |
| 回归抽查 e2e `tests/e2e/ai-workspace-example/`（`chromium-*`） | 44 passed (2.8m)（RERUN） | 0 |

## 三、环境事件说明（非 R05 缺陷）

1. **集成分支 `node_modules` 过期**：首跑 `migration-example:build` 与 5 个浏览器门禁失败，错误均为 `Cannot find module '@geniusmanyxh/fit-ui/vite'`——`.worktrees/integration` 在合并 R05（新增 `apps/migration-example` importer）后未重跑 `pnpm install`，新应用的 workspace link 不存在。Lead 执行 `pnpm install --frozen-lockfile` 后 `apps/migration-example/node_modules/@geniusmanyxh/fit-ui` 链接就位，`migration-example:build` 与全部浏览器门禁 RERUN 通过。属 Lead 集成步骤遗漏，非代码问题（已记入 NOTES：合并新增 workspace importer 的分支后必须先在集成 worktree `pnpm install --frozen-lockfile`）。
2. **`test:unit` 单项超时波动**：首跑 `tests/unit/scripts/api-freeze.test.ts > 临时副本修改默认值` 5,641ms 超过 5s 默认超时（机器负载下 CLI 临时副本测试偶发）；同批 `test:coverage` 与 RERUN `test:unit` 均 155/2188 全通过，未改任何测试或超时配置。

## 四、Captain 决策（对 R05 线程提出事项的裁决）

1. **`pnpm-lock.yaml` 新增 importer 16 行**：**接受**——仅 `apps/migration-example` importer（`@geniusmanyxh/fit-ui: workspace:*` link + catalog 的 `@vitejs/plugin-vue`/`vite`/`vue` 既有版本），无其他改动；`pnpm install --frozen-lockfile` 通过。
2. **Vite 8 `--configLoader runner` 弃用警告**：**接受为本 RC 已知限制**——冻结工具链为 Vite 8.4.5，工作区 `@geniusmanyxh/fit-ui/vite` 导出指向源码 TS 入口（内部相对导入省略扩展名），默认 native/bundle 加载器无法解析；发布 tarball 的 `dist/vite.js` 默认加载器正常（消费测试验证）。不修改应用脚本、不改包导出；写入 R08 已知限制（升级 Vite 9 前需调整工作区导出或应用配置方式）。
3. **测试端口默认值**：**接受 `FIT_MIGRATION_TEST_PORT ?? 5153`**——与 C15/A09 先例（`FIT_ADMIN_TEST_PORT ?? 5148`、`FIT_AI_WORKSPACE_TEST_PORT ?? 5163`）一致，可用环境变量覆盖；不要求改成 5433。
4. **浏览器回归范围**：接受线程未整套运行 `pnpm test:e2e:chromium`；Lead 已在合并 tip 复跑 migration e2e/visual/a11y、docs e2e d03/d04 与 ai-workspace-example 回归（44 passed）；全量三浏览器矩阵由 R07 覆盖。

## 五、遗留与后续

1. R07 运行完整 Chromium 全量（e2e/visual/a11y）与 Firefox/WebKit 12 项目矩阵（本机已安装 chromium-1260 / chromium_headless_shell-1260 / firefox-1589 / webkit-2413）。
2. R08 需把 Vite `--configLoader runner` 弃用警告、R04 的 R01 勘误、Beta.3 已知限制与 R03 非运行时残留写入升级文档/已知限制。
3. 任务 worktree `.worktrees/r05` 与分支 `fit2/r05-migration-example` 在合并后清理；FITU-36 归档。

## 六、结论

**ACCEPTED** — R05 交付物完整（迁移参考应用 27 文件、三种样式契约、迁移对照区块、门禁 18/23/20 步接线与计数断言、文档页与交叉链接、e2e 24/visual 3/a11y 7/consumer 12 通过）；合并 tip `91ee4ff` Lead 复跑全绿（unit 155/2188、package 12/107、treeshake 6/37、consumer 12+14+4+8、migration-example:build、docs 检查与 docs e2e 8、ai-workspace-example 回归 44），合并入 `fit2/rc-integration`。
