# C15 评审报告 — 订单管理参考应用

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-29
- 被评审分支：`fit2/c15-admin-example`（tip `0e1302a`，代码 `f64954e`，基准 `fd8f76e`）
- 合并提交：`04ffaf8`（`--no-ff` 合并入 `fit2/c00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/c15` 复跑 21 项检查，19 项全绿 + 全量 a11y 438 passed / 2 failed 与定向 `q04-core` 复跑同为既有 `avatar/fallback` 外部 URL 超时环境问题，C15 定向 a11y 8 passed）

## 一、需求符合性评审

| 任务卡 C15 / ADR-010 §6 / 方案 §C15 要求 | 判定 | 证据 |
|---|---|---|
| 新增独立参考应用 `apps/admin-example/`（`@fit-apps/admin-example`，Vite + Vue Vapor `createVaporApp()`，无路由/状态库、无新增第三方依赖） | ✅ | `apps/admin-example/{package.json,tsconfig.json,vite.config.ts,index.html,src/main.ts}`；`main.ts` 调用 `createVaporApp(App)`；全部 `.vue` 为 `<script setup lang="ts" vapor>`；依赖仅 `@geniusmanyxh/fit-ui: workspace:*` + catalog 现有 `vue`/`vite`/`@vitejs/plugin-vue` |
| 订单列表完整流程：关键词搜索、日期范围筛选、远程客户选择、服务端排序及取消、分页及跨页勾选、批量操作、Drawer 编辑、Form 校验、附件上传、保存并刷新 | ✅ | `orders-view.vue`（关键词防抖 + Enter、`FitDateRangePicker` 预设、`CustomerSelect` 远程搜索、`FitTable` `remote-sort` + `sort-change` 升/降/取消、`FitPagination`、受控 `selectedRowKeys` 跨页勾选、批量发货/完成/取消 + 确认弹窗）、`order-drawer.vue`（`FitDrawer` + `FitForm` 校验 + `FitUpload` + 保存刷新）；e2e 13 场景 × 4 视口 52 passed |
| 只使用公开包 API（禁止 `packages/*/src`、`@fit-internal/*`、未公开子路径） | ✅ | 源码仅导入 `@geniusmanyxh/fit-ui` 公开子路径与 `/style`；`tests/unit/admin-example/app-source.test.ts` 静态断言（8 用例）；Lead 源码扫描无 `@fit-internal`/`packages/`/`any`/`@ts-ignore`/`getCurrentInstance`/`h()`/`v-html`/真实网络请求 |
| 本地模拟数据与可控异步（延迟、失败、乱序、空结果、重试、保存失败） | ✅ | `src/api/mock-api.ts`（可配置延迟 0–1200ms、一次性失败、乱序响应、空结果、`AbortSignal` 取消、上传进度）；`src/store.ts` 递增序号丢弃迟到响应；`debug-view.vue` 模拟控制与操作日志；单测 39 例（mock-api 15 / store 16 / app-source 8） |
| 亮暗主题 + 四档视口（desktop-1440 / laptop-1280 / tablet-768 / mobile-390） | ✅ | `FitConfigProvider :theme` + `?theme`/`localStorage` 防闪烁；e2e 四档视口无横向溢出与抽屉适配；visual 明暗基准 2 张 + 差异断言；a11y 含 mobile-390 |
| 验证完整流程：筛选 → 编辑 → 上传 → 保存 → 刷新 | ✅ | `tests/e2e/admin-example/admin-example.spec.ts` 首条用例四档视口通过 |
| tarball 独立消费验证（仓库外夹具、真实 tarball、严格类型检查 + 生产构建） | ✅ | `tests/consumer/admin-example.test.ts`（`ensureConsumerFixture` + `ensurePacked`，`strict` + `skipLibCheck:false` + `noUncheckedIndexedAccess`，无 `extends`/`paths`；`vue-tsc` + `vite build`）；接入 `test:consumer:types`；Lead 复跑 `test:consumer` 全绿 |
| 接入门禁：根脚本 `admin-example:build`/`admin-example:dev`、`verify` 步骤、计数/步骤断言测试同步 | ✅ | `package.json` 新增两脚本；`scripts/verify.mjs` 14 → 15 步、`scripts/verify-release.mjs` 19 → 20 步、`scripts/ci.mjs` integration 流程加入 `admin-example:build`；`tests/unit/ci/{ci-workflows,ci-flows}.test.ts`、`tests/consumer/fixture.test.ts` 同步断言；Playwright 配置新增 admin-example webServer（`FIT_ADMIN_TEST_PORT`，默认 5148） |
| e2e / visual / a11y | ✅ | e2e 52 passed（13 × 4 视口）；visual 157 passed（含 admin-example 3 项，既有基准零改动）；a11y 定向 8 passed（axe 零 serious/critical） |
| 文档 | ✅ | 新增 `apps/docs/guide/reference-app.md` 与指南侧边栏/入口链接；`docs:build`、`check:api` 41/0/0、`check:coverage` 35/35 通过 |

## 二、工程质量评审

- 改动范围：45 文件（`apps/admin-example/**`、`apps/docs/guide/reference-app.md` + 导航、`tests/{unit/admin-example,consumer,e2e/admin-example,visual/admin-example,accessibility/admin-example,unit/ci,consumer/fixture.test.ts}`、`internal/testing/src/playwright/config.ts`、`package.json`、`scripts/{verify,verify-release,ci}.mjs`、`tsconfig.json`、`pnpm-lock.yaml`、报告与 `gate-logs/c15-*.log`），全部在任务卡范围内。
- 锁文件：经 Lead 书面批准方案 A，`pnpm-lock.yaml` 仅新增 `apps/admin-example` importer 16 行（链接现有 catalog 版本与 workspace `@geniusmanyxh/fit-ui`），无新包、无版本变更、`pnpm-workspace.yaml` 零 diff；`pnpm install --frozen-lockfile` 通过。
- 根 `tsconfig.json`：仅 include 增加 `apps/admin-example/src/**/*.{ts,vue}` 两行，使 `pnpm typecheck` 覆盖应用源码；未改任何编译选项。应用自身 `skipLibCheck:false` 严格检查由 `vue-tsc -p apps/admin-example/tsconfig.json` 与 tarball 消费测试独立验证。接受。
- TDD：红证据 `gate-logs/c15-tdd-red.log`（5 files failed / 9 failed / 16 passed；consumer fixture 1 failed / 5 passed，exit 1）→ 实现后绿。
- 视觉基准：新增 `admin-example-light.png`（67,602 bytes）与 `admin-example-dark.png`（69,123 bytes）；Lead 复核渲染图（明暗主视图：筛选区、批量工具栏、订单表格、分页、主题切换均正确）；既有 `playground-{light,dark}.png` 等基准零改动。
- 两轮自评审发现并修复：`FitTable` 非泛型列类型运行时收窄、`/style` 主题令牌引入、首次加载触发、`FitDialog`/`FitDrawer` testid 继承警告、空数据重置清除 `emptyResult`、远程客户搜索立即选择防抖覆盖（补 e2e 回归）、e2e 弹窗隐藏/抽屉动画断言。
- 遗留说明（接受，不阻塞）：
  1. 全量 a11y 2 个失败为既有 `q04-core` `avatar/fallback` light/dark 外部 URL（`https://invalid.example.com/broken.png`）超时环境问题；Lead 定向复跑 `tests/accessibility/components/q04-core.spec.ts` 同样 2 failed / 57 passed，确认与 C15 无关（C13/C14 已记录）；C15 定向 a11y 8 passed、全量其余 438 passed。
  2. 应用通过公开 `/style` 引入全量主题令牌与组件样式（CSS 177.42 kB / gzip 21.13 kB）；后续如需减小体积可改用 `/theme` 仅引入令牌。
  3. Playwright 全局 webServer 新增 admin-example dev server（5148，`strictPort`）；CI 中需保证端口空闲。
  4. 模拟数据仅存页面内存，刷新恢复种子；符合参考应用定位。
  5. 本机仅 Chromium；Firefox/WebKit 与 12 项目全量 e2e 由 CI 夜间/发布候选 workflow 覆盖。
  6. `pnpm test:perf` 不在 C15 门禁清单，未改性能基线。

## 三、Lead 复跑验证（.worktrees/c15，合并前）

日志：`gate-logs/c15-lead-verify.log`（2026-12-29 09:38–09:54 +08:00）

| 检查 | 结果 |
|---|---|
| `pnpm install --frozen-lockfile` | PASS（Lockfile is up to date） |
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm exec vue-tsc --noEmit -p apps/admin-example/tsconfig.json` | PASS（exit 0） |
| `pnpm admin-example:build` | PASS（198 modules；CSS 177.42 kB / gzip 21.13 kB；JS 266.61 kB / gzip 86.80 kB） |
| `pnpm test:unit` | PASS（123 文件 / 1853 用例） |
| `pnpm test:coverage` | PASS（123 文件 / 1853 用例；Statements 98.54% / Branches 94.32% / Functions 99.18% / Lines 99.58%；公共工具 13/13 100%） |
| `pnpm build` | PASS（41 UI + 6 AI） |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 10 / styles 14 / examples 4 / size-audit 8，含 admin-example tarball 独立消费） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（41 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| 定向 e2e（`tests/e2e/admin-example/admin-example.spec.ts`，4 视口） | PASS（52 passed，2.0m） |
| 既有相关回归 e2e（desktop-1440：c12/c13/c14 + table-pagination/overlay-form/form-input/tabs-keyboard/dropdown-overlay） | PASS（32 passed，32.4s） |
| `pnpm test:visual` | PASS（157 passed，1.5m） |
| `pnpm test:a11y` | 438 passed / 2 failed（均为既有 `q04-core.spec.ts` `avatar/fallback` light/dark 外部 URL 超时环境问题） |
| 定向 a11y `tests/accessibility/admin-example/admin-example.spec.ts` | PASS（8 passed，11.9s） |
| 定向 a11y `tests/accessibility/components/q04-core.spec.ts` | 57 passed / 2 failed（同上，确认与 C15 无关） |

## 四、结论

ACCEPTED。C15 状态 ACCEPTED。Beta.2 全部任务（C12–C15）完成并合并入 `fit2/c00-integration`（tip `04ffaf8`），进入 Beta.2 阶段验收。
