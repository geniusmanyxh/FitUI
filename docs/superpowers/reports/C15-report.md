# C15 交付报告 — 订单管理参考应用

## 一、任务信息

| 项目     | 内容                                                                                       |
| -------- | ------------------------------------------------------------------------------------------ |
| 任务编号 | C15（FitUI 2.0 Beta.2，订单管理参考应用）                                                  |
| 分支     | `fit2/c15-admin-example`                                                                   |
| worktree | `F:/CodeSpace/FitUI/.worktrees/c15`                                                        |
| 基准 SHA | `fd8f76e745f581dc2885438747978e0db50f773e`（`fit2/c00-integration` 验收 tip，含 C12–C14） |
| 代码提交 | `f64954e185687761af861329dcc20403fa515609`（`feat(admin-example): 新增订单管理参考应用与门禁接入`） |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 Captain 最终回复）                                   |
| 依据     | `AGENTS.md`、`CREW.md`、ADR-010 §6、`docs/superpowers/tasks/C15.md`、升级方案 §C15         |
| 状态     | `READY_FOR_REVIEW`                                                                         |

## 二、问题复现（TDD 红证据）

C15 目标：新增独立参考应用 `apps/admin-example/`（workspace 包 `@fit-apps/admin-example`），以 Vite + Vue Vapor `createVaporApp()` 实现完整订单管理业务流程（关键词搜索、日期范围筛选、远程客户选择、服务端排序及取消排序、分页及跨页勾选、批量操作、Drawer 编辑、Form 校验、附件上传、保存并刷新），覆盖正常/空数据/加载中/请求失败/重试/保存失败/请求乱序（迟到响应丢弃），支持亮暗主题与四档视口，并通过 tarball 独立消费验证与门禁接入。

实现前先写失败测试并执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run tests/unit/admin-example tests/unit/ci/ci-workflows.test.ts tests/unit/ci/ci-flows.test.ts` | 5 files failed / 9 failed / 16 passed（应用源码、mock-api、store、app-source 约束与 CI 脚本/流程断言均未实现） | 1 | `gate-logs/c15-tdd-red.log` |
| `pnpm exec vitest run --config tests/consumer/vitest.config.ts tests/consumer/fixture.test.ts` | 1 failed / 5 passed（`test:consumer:types` 未包含 `tests/consumer/admin-example.test.ts`，verify-release 未包含 `admin-example:build`） | 1 | `gate-logs/c15-tdd-red.log` |

实现后浏览器验收阶段复现并处理了以下现象：

- 首次 smoke：页面无样式且列表为空——缺少公共主题令牌 CSS（组件样式变量未定义）且应用挂载时未触发首次列表加载；修复为 `main.ts` 引入 `@geniusmanyxh/fit-ui/style`、`app.vue` `onMounted` 调用 `store.loadOrders()`。
- 首次 smoke 控制台警告：`data-testid` 传给 `FitDialog` / `FitDrawer` 无法自动继承（fragment/teleport 根）；改为把 `data-testid` 放到弹窗正文与抽屉内容容器。
- 首轮 e2e：空数据态点击「重置筛选」后仍为空（`simulation.emptyResult` 未清除）；`FitDialog` 关闭后保留隐藏 DOM 导致 `toHaveCount(0)` 失败；抽屉滑入动画期间 `boundingBox` 超出视口。分别修复为 `resetAll` 清除 `emptyResult`、断言改用 `toBeHidden()`、抽屉边界用 `expect.poll` 等待动画稳定。
- 评审第一轮复现：远程客户搜索输入后立即选择（防抖未完成）时，防抖结果覆盖已选客户选项，输入框显示错误客户且列表为空；修复 `customer-select.vue` 在 `onUpdate` 清除防抖并重新加载全量客户，并补 e2e 回归用例。

## 三、根因

1. **缺少企业级参考应用**：Beta.2 组件（C12 FitTable 企业能力、C13 FitForm、C14 FitSelect 远程搜索等）已具备，但缺少一个只消费公开包 API、覆盖真实业务闭环与异常态的独立应用来验证组件库可用性，并作为后续组件开发的集成回归项目。
2. **应用边界与构建方式**：`apps/admin-example` 作为独立 workspace 包，使用 `vite` + `@vitejs/plugin-vue` + `vue`（catalog 现有冻结版本）与 `@geniusmanyxh/fit-ui: workspace:*`；无路由/状态库，视图切换用 `FitTabs` 数据模式，数据流用 Vue `reactive`/`ref` 实现 store；`main.ts` 使用 `createVaporApp()`，全部 `.vue` 使用 `<script setup lang="ts" vapor>`。
3. **公开 API 与样式**：应用只导入 `@geniusmanyxh/fit-ui` 公开子路径与 `/style`；`/style` 提供公共主题令牌与组件样式，组件子路径同时自动加载自身及依赖样式。源码约束由 `tests/unit/admin-example/app-source.test.ts` 静态断言（禁止 `@fit-internal`、`packages/*/src`、未公开子路径、真实网络请求、`getCurrentInstance`/`h()`/JSX/`v-html`/`@ts-ignore`）。
4. **本地模拟异步**：`src/api/mock-api.ts` 提供可配置延迟（0/100/200/600/1200ms）、一次性失败（列表/客户搜索/保存/上传/批量）、乱序响应（每接口第 1 次慢 900ms、第 2 次快 60ms）、空结果与 `AbortSignal` 取消；上传按 20% 步进回报进度；不发起真实网络请求。
5. **请求竞态与迟到响应丢弃**：`src/store.ts` 用递增请求序号判断迟到响应，迟到成功/失败均丢弃并记录 `丢弃迟到响应` / `丢弃迟到失败响应` 日志与统计；`dispose()` 中止在途请求并忽略迟到结果。`CustomerSelect` 同样用序号丢弃迟到客户搜索响应，并处理防抖、loading/error/retry 与卸载清理。
6. **完整业务流程**：`orders-view.vue` 组合关键词防抖（300ms + Enter 立即）、`FitDateRangePicker` 预设、远程客户选择、`FitTable` 远程排序（`remote-sort` + `sort-change`，升序→降序→取消）、`FitPagination`（5/10/20 条每页）、受控 `selectedRowKeys` 跨页勾选、批量发货/完成/取消（取消带 `FitDialog` 确认）、空态与错误重试；`order-drawer.vue` 组合 `FitDrawer`（响应式宽度 320–680px、`destroy-on-close`、保存中阻止关闭）+ `FitForm` 校验 + `FitUpload` 上传 + 保存并刷新。
7. **主题与视口**：`FitConfigProvider :theme` 驱动组件主题，`?theme=light|dark` 优先于 `localStorage(fit-theme)`，`index.html` 内联脚本在模块加载前设置 `data-fit-theme` 防闪烁；四档视口通过响应式栅格/抽屉宽度与表格内部横向滚动避免页面横向溢出。
8. **门禁接入**：根脚本新增 `admin-example:dev` / `admin-example:build`；`scripts/verify.mjs`（14→15 步）、`scripts/verify-release.mjs`（19→20 步）、`scripts/ci.mjs` integration 流程加入 `admin-example:build`；`test:consumer:types` 加入 tarball 独立消费测试；Playwright 配置新增 admin-example dev webServer（`FIT_ADMIN_PORT`，默认 5148）。
9. **锁文件最小变更**：因新增 workspace 包 `apps/admin-example`，经 Captain 书面批准方案 A，仅在 `pnpm-lock.yaml` 新增该 importer 条目（链接现有 catalog 版本与 workspace `@geniusmanyxh/fit-ui`），未新增/升级任何第三方包，未修改 `pnpm-workspace.yaml` 或 catalog。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `apps/admin-example/package.json` | workspace 包 `@fit-apps/admin-example`，scripts `dev`/`build`/`preview`，依赖 `@geniusmanyxh/fit-ui: workspace:*`，devDependencies 使用 catalog 现有 `@vitejs/plugin-vue`/`vite`/`vue`。 |
| `apps/admin-example/tsconfig.json` | 独立严格 tsconfig：`strict`、`skipLibCheck:false`、`noUncheckedIndexedAccess`、`noEmit`、`types:["vite/client"]`，无 `extends`/`paths`。 |
| `apps/admin-example/vite.config.ts` | `@vitejs/plugin-vue`、`server.port = Number(process.env.FIT_ADMIN_PORT ?? 5148)`、`strictPort: true`。 |
| `apps/admin-example/index.html` | `lang="zh-CN"`、`#app`、`/src/main.ts`、`?theme > localStorage(fit-theme) > light` 防闪烁脚本。 |
| `apps/admin-example/src/main.ts` | `createVaporApp(App)`、`@geniusmanyxh/fit-ui/style`、`./styles.css`、错误处理与挂载。 |
| `apps/admin-example/src/app.vue` | `FitConfigProvider` + `FitMessageHost` + `AppHeader` + `FitTabs`（订单列表/模拟与日志）+ `OrdersView`/`DebugView` + `OrderDrawer`；主题初始化/持久化；`onMounted` 首次加载；`onUnmounted` `store.dispose()`。 |
| `apps/admin-example/src/types.ts` | 订单/客户/查询/分页/更新/批量/草稿/日志类型（`Order`/`OrderDraft` 用 type alias 兼容 FitTable/FitForm 的 Record 约束）。 |
| `apps/admin-example/src/data/seed.ts` | 12 客户（c12 白鹭文旅无订单）、23 订单（5 种状态、3 档优先级、日期 2026-11-22..2026-12-20），`findCustomer`/`cloneOrder`/`cloneCustomer`。 |
| `apps/admin-example/src/api/mock-api.ts` | 本地模拟 API：筛选/默认排序/服务端排序/分页钳制/空结果/一次性失败/乱序/客户搜索/保存/批量状态流转/上传进度与 abort/reset。 |
| `apps/admin-example/src/store.ts` | 响应式 store：查询条件、加载/错误/重试、请求序号丢弃迟到响应、跨页选择、批量、编辑抽屉、保存失败、上传日志、统计、模拟开关、dispose。 |
| `apps/admin-example/src/utils/format.ts` | 状态/优先级文案与语义色、选项、金额格式化、类型守卫。 |
| `apps/admin-example/src/composables/use-viewport.ts` | 响应式视口宽度，resize 监听清理。 |
| `apps/admin-example/src/styles.css` | 全局基础样式与响应式 padding，全部使用设计令牌。 |
| `apps/admin-example/src/components/app-header.vue` | 标题/副标题、主题状态标签与切换按钮。 |
| `apps/admin-example/src/components/customer-select.vue` | 远程客户选择：防抖 250ms、loading/error/retry、序号丢弃迟到响应、`#option` 插槽、卸载清理、选择时清除待处理防抖并恢复全量选项。 |
| `apps/admin-example/src/components/orders-view.vue` | 筛选区、错误重试、批量工具栏、`FitTable`（固定列/远程排序/受控选择/空态插槽）、`FitPagination`、批量取消确认 `FitDialog`。 |
| `apps/admin-example/src/components/order-drawer.vue` | `FitDrawer` 响应式宽度 + `FitForm` 校验 + 客户/商品/金额/状态/优先级/日期/联系人/电话/地址/备注/附件字段 + `FitUpload` 上传 + 保存失败提示与重试。 |
| `apps/admin-example/src/components/debug-view.vue` | 模拟控制（延迟、7 个一次性/乱序/空结果开关、重置模拟数据、清空日志）、统计卡片、操作日志列表。 |
| `tests/unit/admin-example/{mock-api,store,app-source}.test.ts`（新增） | 15 + 16 + 8 = 39 项单测：模拟 API、store 竞态/失败/批量/保存/上传/重置、源码约束与包配置。 |
| `tests/consumer/admin-example.test.ts`（新增） | tarball 独立消费：复制应用到仓库外夹具，安装真实 `@geniusmanyxh/fit-ui` tarball，严格 `vue-tsc` + `vite build`，断言 CSS/JS 产物。 |
| `tests/unit/ci/ci-workflows.test.ts`、`ci-flows.test.ts`、`tests/consumer/fixture.test.ts` | 同步根脚本、verify/verify-release 步骤与 integration 流程断言。 |
| `tests/e2e/admin-example/admin-example.spec.ts`（新增） | 13 个 e2e 场景：完整流程、排序、分页/跨页勾选/批量、空态、加载中、列表失败、保存失败、乱序丢弃、主题持久化、客户搜索失败、立即选择防抖回归、上传失败校验、四档视口无溢出。 |
| `tests/visual/admin-example/admin-example.spec.ts` + `tests/visual/__snapshots__/visual-chromium/admin-example-{light,dark}.png`（新增） | 明暗主视图基准与明暗差异断言（差异像素 1296000）。 |
| `tests/accessibility/admin-example/admin-example.spec.ts`（新增） | 8 个 axe 用例：明暗主视图、抽屉、模拟与日志、错误态、空数据态、确认弹窗、mobile-390。 |
| `internal/testing/src/playwright/config.ts` | 新增 admin-example dev webServer（`FIT_ADMIN_TEST_PORT`，默认 5148）。 |
| `package.json`、`scripts/verify.mjs`、`scripts/verify-release.mjs`、`scripts/ci.mjs` | 根脚本 `admin-example:dev`/`admin-example:build`、`test:consumer:types` 接线、verify 15 步、verify-release 20 步、integration 流程加入 `admin-example:build`。 |
| `tsconfig.json` | 根 typecheck include 增加 `apps/admin-example/src/**/*.ts` 与 `.vue`（使 `pnpm typecheck` 覆盖应用源码；应用自身严格 tsconfig 另由 `vue-tsc -p apps/admin-example/tsconfig.json` 与 tarball 消费测试验证）。 |
| `apps/docs/guide/reference-app.md`（新增）、`apps/docs/.vitepress/config.ts`、`guide/introduction.md`、`guide/quick-start.md` | 新增「订单管理参考应用」文档页与指南侧边栏/入口链接。 |
| `pnpm-lock.yaml` | 仅新增 `apps/admin-example` importer 条目（16 行，Captain 批准方案 A）。 |
| `gate-logs/c15-{tdd-red,static,gates}.log` | TDD 红证据、静态门禁原始日志、全门禁汇总记录。 |

未修改 `pnpm-workspace.yaml`、catalog、`packages/*` 公共源码/API、性能基线（`tests/perf/*`）、既有视觉基准（`playground-{light,dark}.png` 等零改动）。

### 锁文件最小变更（Captain 批准方案 A）

`git diff --stat pnpm-lock.yaml`：

```text
 pnpm-lock.yaml | 16 ++++++++++++++++
 1 file changed, 16 insertions(+)
```

完整 diff：

```diff
diff --git a/pnpm-lock.yaml b/pnpm-lock.yaml
index a147219..a35e958 100644
--- a/pnpm-lock.yaml
+++ b/pnpm-lock.yaml
@@ -123,6 +123,22 @@ importers:
         specifier: 'catalog:'
         version: 3.4.4(typescript@5.9.3)

+  apps/admin-example:
+    dependencies:
+      '@geniusmanyxh/fit-ui':
+        specifier: workspace:*
+        version: link:../../packages/ui
+    devDependencies:
+      '@vitejs/plugin-vue':
+        specifier: 'catalog:'
+        version: 6.1.2(vite@8.4.5(@types/node@24.19.5)(jiti@2.6.1)(yaml@2.9.1))(vue@3.6.0-rc.20(typescript@5.9.3))
+      vite:
+        specifier: 'catalog:'
+        version: 8.4.5(@types/node@24.19.5)(jiti@2.6.1)(yaml@2.9.1)
+      vue:
+        specifier: 'catalog:'
+        version: 3.6.0-rc.20(typescript@5.9.3)
+
   apps/benchmark: {}

   apps/docs:
```

验证：`pnpm install --frozen-lockfile` 通过（exit 0，`Lockfile is up to date`）。

## 五、API 影响

- **公共包 API**：未修改 `packages/ui`、`packages/ai`、`packages/shared` 任何源码、类型、样式或生成产物；`@geniusmanyxh/fit-ui` / `@geniusmanyxh/fit-ai` 公共 API 零变化，`check:api` 41 组件 0 差异。
- **新增 workspace 包**：`@fit-apps/admin-example`（private，不发布），仅消费公开包 API；`pnpm-lock.yaml` 新增其 importer 条目（见上）。
- **根脚本**：新增 `admin-example:dev`、`admin-example:build`；`test:consumer:types` 增加 `tests/consumer/admin-example.test.ts`。
- **门禁流程**：`scripts/verify.mjs` 15 步、`scripts/verify-release.mjs` 20 步、`scripts/ci.mjs` integration 流程均加入 `admin-example:build`（位于 `playground:build` 之后、`docs:build` 之前）。
- **测试基础设施**：Playwright 配置新增 admin-example webServer（`FIT_ADMIN_PORT`，默认 5148，`strictPort`）；既有 e2e/visual/a11y 项目不受影响（全量 visual 157/157 通过，既有 playground 基准零改动）。
- **根 tsconfig**：include 增加应用源码两行，使 `pnpm typecheck` 覆盖应用；应用自身 `skipLibCheck:false` 严格检查由 `vue-tsc -p apps/admin-example/tsconfig.json` 与 tarball 消费测试独立验证。
- **文档**：新增 `/guide/reference-app` 页面与指南入口，不影响组件 API 文档检查。

## 六、测试命令、结果与退出码

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm lint` | 0 warnings / 0 errors（974 files，96 rules） | 0 | `gate-logs/c15-static.log` |
| `pnpm format:check` | 全部通过（1170 files） | 0 | `gate-logs/c15-static.log` |
| `pnpm typecheck` | vue-tsc 通过 | 0 | `gate-logs/c15-static.log` |
| `pnpm exec vue-tsc --noEmit -p apps/admin-example/tsconfig.json` | 应用独立严格 tsconfig 通过（`skipLibCheck:false`） | 0 | `gate-logs/c15-static.log` |
| `pnpm admin-example:build` | 198 modules transformed；CSS 177.42 kB (gzip 21.13 kB)、JS 266.61 kB (gzip 86.80 kB)、HTML 1.14 kB | 0 | `gate-logs/c15-static.log` |
| `pnpm install --frozen-lockfile` | Lockfile is up to date | 0 | `gate-logs/c15-static.log` |
| `pnpm test:unit` | 123 files / 1853 tests passed（最终树） | 0 | `gate-logs/c15-gates.log` |
| `pnpm test:coverage` | 阈值 95/95/97/90 通过；公共工具 13/13 100% PASS（最终树） | 0 | `gate-logs/c15-gates.log` |
| `pnpm exec vitest run tests/unit/admin-example tests/unit/ci/ci-workflows.test.ts tests/unit/ci/ci-flows.test.ts` | 5 files / 56 tests passed | 0 | `gate-logs/c15-gates.log` |
| `pnpm build` | UI 41 组件 + AI 6 组件构建通过 | 0 | `gate-logs/c15-gates.log` |
| `pnpm build:ui` | 41 组件入口生成通过 | 0 | `gate-logs/c15-gates.log` |
| `pnpm test:package` | 11 files / 93 tests passed | 0 | `gate-logs/c15-gates.log` |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 test:package 串行） | 0 | `gate-logs/c15-gates.log` |
| `pnpm test:consumer` | types（含 admin-example tarball 独立消费）+ styles 14 + examples 4 + size-audit 8 全部通过 | 0 | `gate-logs/c15-gates.log` |
| `pnpm exec vitest run --config tests/consumer/vitest.config.ts tests/consumer/admin-example.test.ts` | 1 file / 1 test passed（评审修复后重跑） | 0 | `gate-logs/c15-gates.log` |
| `pnpm docs:build` | VitePress 构建通过（build complete in 3.98s） | 0 | `gate-logs/c15-gates.log` |
| `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 条 | 0 | `gate-logs/c15-gates.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录 covered 35 / pending 0 / missing 0 | 0 | `gate-logs/c15-gates.log` |
| `FIT_TEST_PORT=5410 FIT_GALLERY_TEST_PORT=5420 pnpm test:visual` | 157 passed（含 admin-example 3 项；既有 playground 基准零改动） | 0 | `gate-logs/c15-gates.log` |
| 定向 visual：`--project=visual-chromium tests/visual/admin-example/admin-example.spec.ts` | 3 passed（评审修复后重跑） | 0 | `gate-logs/c15-gates.log` |
| 定向 e2e：`--project=chromium-desktop-1440 --project=chromium-laptop-1280 --project=chromium-tablet-768 --project=chromium-mobile-390 tests/e2e/admin-example/admin-example.spec.ts` | 52 passed（13 场景 × 4 视口） | 0 | `gate-logs/c15-gates.log` |
| 既有相关回归 e2e（desktop-1440）：c12/c13/c14 + integration table-pagination/overlay-form/form-input/tabs-keyboard/dropdown-overlay | 32 passed | 0 | `gate-logs/c15-gates.log` |
| 定向 a11y：`--project=a11y-chromium tests/accessibility/admin-example/admin-example.spec.ts` | 8 passed（评审修复后重跑） | 0 | `gate-logs/c15-gates.log` |
| `FIT_TEST_PORT=5410 FIT_GALLERY_TEST_PORT=5420 pnpm test:a11y` | 438 passed / 2 failed（仅既有 `q04-core` `avatar/fallback` light/dark 外部 404 回退超时，见第十节） | 1 | `gate-logs/c15-gates.log` |
| TDD 红证据 | 5 files failed / 9 failed / 16 passed；consumer fixture 1 failed / 5 passed | 1 | `gate-logs/c15-tdd-red.log` |

## 七、浏览器验证与截图

- **e2e（Chromium 四档视口 1440/1280/768/390）**：52/52 通过，覆盖完整流程（关键词/日期/远程客户筛选 → 编辑抽屉 → 表单校验失败 → 填写 → 附件上传 → 保存 → 刷新）、服务端排序升/降/取消、分页与跨页勾选、批量发货/完成/取消（含确认弹窗与跳过计数）、空数据态与重置恢复、加载中与 1200ms 延迟、列表失败与重试、保存失败与重试、乱序迟到响应丢弃（统计与日志）、亮暗主题切换与 localStorage 持久化、远程客户搜索失败与重试、输入后立即选择防抖回归、上传失败与表单校验、四档视口无横向溢出与抽屉适配。
- **visual**：全量 157/157 通过；新增 `tests/visual/__snapshots__/visual-chromium/admin-example-light.png`（67,602 bytes）与 `admin-example-dark.png`（69,123 bytes）；明暗基准差异像素数 1296000（1440×900 全像素）；既有 `playground-{light,dark}.png` 等基准零改动。
- **a11y**：admin-example 定向 8/8 通过（明暗主视图、编辑抽屉、模拟与日志、列表错误态、空数据态、批量取消确认弹窗、mobile-390 主视图与抽屉），axe 零 serious/critical；全量 a11y 438 passed / 2 failed，仅既有 `q04-core` `avatar/fallback` 外部 404 回退环境问题（C13/C14 报告已记录同类抖动，非本次改动）。
- **人工 smoke 截图**（未提交，位于 `~/.capy/work/c15/`）：`smoke-light2.png`、`smoke-drawer.png`、`smoke-debug.png`、`smoke-dark-debug.png`、`smoke-mobile.png`、`smoke-mobile-drawer.png`。
- **证据日志**：`gate-logs/c15-tdd-red.log`、`gate-logs/c15-static.log`、`gate-logs/c15-gates.log`。

## 八、性能与体积

- 未新增第三方依赖，未升级任何包；`pnpm-lock.yaml` 仅新增 `apps/admin-example` importer 16 行（见第四节）。
- 应用生产构建（`pnpm admin-example:build`）：`dist/index.html` 1.14 kB（gzip 0.65 kB）；`dist/assets/index-BbvbJLUY.css` 177.42 kB（gzip 21.13 kB）；`dist/assets/index-D3-JfO9x.js` 266.61 kB（gzip 86.80 kB）；构建耗时约 0.44–0.61s。
  - CSS 含 `@geniusmanyxh/fit-ui/style` 全量公共主题令牌与组件样式（应用通过 `/style` 引入主题令牌；组件子路径同时自动加载自身及依赖样式），对参考应用体积可接受。
- 未修改性能基线（`tests/perf/*` 无变更）；未新增运行时全局监听/定时器：`store.dispose()`、`CustomerSelect` 防抖/abort、`OrdersView` 关键词防抖、`useViewportWidth` resize 监听、`mock-api` wait/上传 interval abort 均在卸载或完成时清理。
- 视觉基准新增 2 张 PNG（约 136 KB），既有基准零改动。

## 九、两轮评审发现与修复

### 第一轮（实现与浏览器验收）

| 编号 | 发现 | 处理 |
| --- | --- | --- |
| R1-1 | `FitTable` 非泛型 `defineProps` 使 `FitTableColumn<OrderTableRow>[]` 与模板 `FitTableRow` 不兼容（typecheck 失败） | 列类型改为 `FitTableColumn[]`，模板通过 `statusOf`/`priorityOf`/`amountOf`/`idOf`/`textOf`/`editRow` 做运行时收窄，无类型断言 |
| R1-2 | 首次 smoke 页面无样式：缺少公共主题令牌 CSS | `main.ts` 引入 `@geniusmanyxh/fit-ui/style`（公开子路径），组件样式与令牌生效 |
| R1-3 | 首次 smoke 列表为空：应用挂载未触发首次加载 | `app.vue` `onMounted` 调用 `store.loadOrders()` |
| R1-4 | `data-testid` 传给 `FitDialog` / `FitDrawer` 触发 Vue 警告（fragment/teleport 根无法继承） | 移除组件根 `data-testid`，改放到弹窗正文与抽屉内容容器 |
| R1-5 | 空数据态点击「重置筛选」后仍为空：`simulation.emptyResult` 未清除 | `orders-view.vue` `resetAll` 先清除 `emptyResult` 再 `resetFilters()`；e2e 覆盖恢复 |
| R1-6 | 远程客户搜索输入后立即选择时，待处理防抖结果覆盖已选客户选项（输入框显示错误客户、列表为空） | `customer-select.vue` `onUpdate` 清除防抖并在有待处理搜索时重新加载全量客户；新增 e2e 回归用例（四档视口通过） |
| R1-7 | e2e 断言问题：`FitDialog` 关闭后保留隐藏 DOM（`toHaveCount(0)` 失败）；抽屉滑入动画期间 `boundingBox` 超出视口 | 弹窗关闭改用 `toBeHidden()`；抽屉边界用 `expect.poll` 等待动画稳定 |

### 第二轮（工程、边界、无障碍与文档）

| 编号 | 发现 | 处理 |
| --- | --- | --- |
| R2-1 | 复核全部源码：无 `any`/`@ts-ignore`/`@ts-expect-error`/`getCurrentInstance`/`h()`/`v-html`/真实网络请求；全部 `.vue` 为 `<script setup lang="ts" vapor>` | 静态检查与 `app-source.test.ts` 通过 |
| R2-2 | 复核定时器/监听器清理：store dispose、客户搜索防抖/abort、关键词防抖、resize 监听、mock wait/上传 interval | 均有清理路径；单测覆盖 abort 与 dispose |
| R2-3 | 复核类型与构建：根 `pnpm typecheck`、应用独立严格 tsconfig、tarball 消费严格 `vue-tsc` + `vite build` | 全部通过 |
| R2-4 | 复核门禁接线：verify 15 步、verify-release 20 步、integration 流程、`test:consumer:types`、Playwright webServer | 单元测试与 `pnpm install --frozen-lockfile` 通过 |
| R2-5 | 复核锁文件：`git diff --stat pnpm-lock.yaml` 仅 16 行 importer，无其他解析变更 | 符合 Captain 批准方案 A |
| R2-6 | 复核文档：参考应用页命令、流程、模拟控制、验证方式与实际实现一致 | 无需修改 |
| R2-7 | 复核端口与残留：5148/5410/5420/5389/5379 无 LISTENING 残留；Playwright 自行启停 admin-example dev server | 通过 |
| R2-8 | 复核既有视觉基准与回归：全量 visual 157/157、既有相关 e2e 32/32 | 通过，无新缺陷 |

## 十、遗留风险

1. **全量 a11y 既有 2 项环境失败**：`tests/accessibility/components/q04-core.spec.ts` 的 `avatar/fallback` light/dark 因外部 404 头像未在 5s 内完成回退（`img` 数量 2 而非 0）失败；C13/C14 报告已记录同类环境抖动，非本次改动。admin-example 定向 a11y 8/8 通过，全量其余 438 项通过。
2. **根 `tsconfig.json` 修改**：为让 `pnpm typecheck` 覆盖应用源码，在 Lead 所有的根 tsconfig include 中增加两行；未改变任何编译选项。应用自身 `skipLibCheck:false` 严格检查由独立命令与 tarball 消费测试验证。
3. **`/style` 全量样式**：应用通过公开 `/style` 引入主题令牌与全量组件样式（CSS 177.42 kB / gzip 21.13 kB）；若后续希望进一步减小参考应用体积，可改用 `@geniusmanyxh/fit-ui/theme` 仅引入令牌（需同步 app-source 允许列表）。
4. **Playwright 全局 webServer**：admin-example dev server（5148）随所有 Playwright 运行启动；CI 中 `reuseExistingServer:false` 且 `strictPort:true`，若 5148 被占用会失败，需保证端口空闲。
5. **内存模拟数据**：订单/客户数据仅存于页面内存，刷新页面恢复种子；符合“本地模拟数据、不发起真实网络请求”的参考应用定位。
6. **store 单例 dispose**：`app.vue` 卸载时调用 `store.dispose()` 中止在途请求；生产/测试整页加载无影响，开发期 HMR 若仅热替换 `app.vue` 可能需要整页刷新恢复 store。
7. **视觉基准范围**：仅主视图纳入明暗基准；debug 视图含操作日志时间戳，未纳入视觉基准（由 e2e/a11y 覆盖）。
8. **文档页超出任务卡显式清单**：新增 `apps/docs/guide/reference-app.md` 与指南入口，用于说明参考应用运行/验证方式；不影响 `check:api`/`check:coverage`。

## 十一、提交记录

| 提交 | 说明 |
| --- | --- |
| `f64954e185687761af861329dcc20403fa515609` | `feat(admin-example): 新增订单管理参考应用与门禁接入`（应用源码、单测、tarball 消费测试、e2e/visual/a11y、视觉基准、根脚本/门禁/Playwright 配置、文档页、锁文件 importer、证据日志） |
| 本文件所在提交 | `docs(admin-example): 补充 C15 交付报告`（报告） |

基准：`fd8f76e745f581dc2885438747978e0db50f773e`；分支：`fit2/c15-admin-example`；未 push、未合并、未发布。

## 十二、状态

`READY_FOR_REVIEW`

- 交付门禁：lint / format:check / typecheck / 应用独立严格 tsconfig / test:unit / test:coverage / build / build:ui / test:package / test:treeshake / test:consumer（含 admin-example tarball 独立消费）/ docs:build / check:api / check:coverage / test:visual / 定向 e2e（四档视口 52/52 + 既有回归 32/32）/ 定向 a11y（8/8）全部通过；`pnpm install --frozen-lockfile` 通过。
- 全量 a11y：438 passed / 2 failed，仅既有 `q04-core` `avatar/fallback` 外部 404 回退超时（环境问题，非 C15 改动；证据见第十节）。
- 需 Captain 决定：是否接受全量 a11y 既有 `q04-core` 2 项环境抖动；确认根 `tsconfig.json` 两行 include 变更与 `apps/docs/guide/reference-app.md` 文档页在任务范围内。
