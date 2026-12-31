# R05 交付报告 — 1.x → 2.0 迁移参考应用（RC.1）

## 一、任务信息与状态

| 项目 | 内容 |
| --- | --- |
| 任务 ID | R05（RC.1，P0，方案 §8.1 可运行的 1.x → 2.0 迁移参考项目） |
| 分支 | `fit2/r05-migration-example` |
| worktree | `.worktrees/r05`（`F:/CodeSpace/FitUI/.worktrees/r05`） |
| base SHA | `6061efb6e63e11da66212ee1bb8b908ebed705f0`（`fit2/rc-integration` tip，含 R04 合并后的验收 tip） |
| 最终代码 SHA | `d204c7c2efd85259e9b8f70925f5e939cf27f488`（应用与门禁）、`a0b3fc4f9672a963f0df6cd132c01a49af195d89`（e2e/视觉/无障碍/消费验收）、`db747ce89359b6f7340a1914ccf0238455ea054a`（文档）、`040ec8495acaa8b375dd910abf1ad56d6cd41e35`（文档配置加载说明）；报告与 `gate-logs/r05-*.log` 提交紧随其后，最终 HEAD 以 `git log -1` 为准 |
| 状态 | **READY_FOR_REVIEW** |

**原始问题与复现**：RC.1 已有 2.0 原生的订单管理参考应用（C15 `apps/admin-example/`）与 AI 工作台参考应用（A09 `apps/ai-workspace-example/`），但没有一个可运行的 1.x → 2.0 迁移参考项目；`apps/docs/guide/migration.md`、R01 破坏性变更与 Q01/RC 迁移核对只有表格与代码片段，缺少把典型 1.x 页面按 2.0 写法迁移并接入全部门禁的实例。TDD 红灯证据（`gate-logs/r05-tdd-red.log`，exit 1）：新增应用单测与门禁断言后，`pnpm exec vitest run apps/migration-example/src/__tests__ tests/unit/ci/ci-workflows.test.ts tests/unit/ci/ci-flows.test.ts` → **8 个测试文件失败**（6 个新应用单测文件因应用模块尚不存在失败 + `ci-workflows.test.ts` 1 failed + `ci-flows.test.ts` 1 failed）；`pnpm exec vitest run --config tests/consumer/vitest.config.ts tests/consumer/fixture.test.ts` → **1 failed | 5 passed**。

**根因**：工作区缺少 `apps/migration-example/` 应用及配套单测、e2e/视觉/无障碍/消费测试、文档页面与门禁接线；根 `package.json` 无 `migration-example:dev` / `migration-example:build` 脚本，`test:consumer:types` 未包含迁移应用消费验收，`scripts/verify.mjs` / `verify-release.mjs` / `ci.mjs` 未包含该应用构建，Playwright 配置无 migration-example dev webServer，`vitest.config.ts` 未登记应用单测目录。

## 二、交付清单与修改范围

新增应用 `apps/migration-example/`（27 个文件、4242 行，包名 `@fit-apps/migration-example`）：

| 文件 | 作用 |
| --- | --- |
| `package.json` / `tsconfig.json` / `vite.config.ts` / `index.html` / `README.md` | workspace 包与脚本（`vite --configLoader runner`，默认端口 5153 strictPort，可用 `FIT_MIGRATION_PORT` 覆盖）；独立严格 tsconfig（`strict` + `noUncheckedIndexedAccess` + `skipLibCheck:false`，无 `extends`/`paths`）；Vite 8.4.5 + `@vitejs/plugin-vue` + `@geniusmanyxh/fit-ui/vite` 自动导入插件；`?theme` 优先的主题防闪烁内联脚本；README 记录运行方式、三种样式契约、迁移前后对照与 `--configLoader runner` 原因 |
| `src/main.ts` / `src/app.vue` / `src/styles.css` | `createVaporApp()` 入口；引入 `/theme` 与 `/style`；`FitConfigProvider` 驱动明暗主题 + `?theme=light|dark` 覆盖 `localStorage(fit-theme)`；`FitMessageHost`；`mig-main` 内部滚动布局与四档视口响应式；卸载时 `store.dispose()` |
| `src/components/app-header.vue` | 品牌头部、当前主题标签与明暗切换按钮（`FitButton` / `FitTag` 子路径导入） |
| `src/components/profile-form.vue` | 用户资料与权限表单：`FitForm` + `FitFormItem` + `FitInput` + `FitSelect` + `FitCheckboxGroup` + `FitCheckbox` + `FitSwitch` + `FitTextarea` + `FitButton` + `FitAlert`；**不手写 Fit\* 值导入**，由 Vapor 自动导入插件按需注入子路径与样式；校验失败/保存成功/保存失败消息反馈；恢复上次保存 |
| `src/components/simulation-panel.vue` | 模拟控制与状态：一次性保存/移除失败开关、120/240/600ms 延迟、5 项统计与最近 30 条操作日志；同样依赖自动导入插件（`FitCard` / `FitSwitch` / `FitSelect`） |
| `src/components/team-table.vue` | 团队成员表格：`FitTable` + `FitTag` + `FitButton`，`#default` 单元格插槽、`fixed: 'right'` 操作列、成员数/数据修订号展示 |
| `src/components/member-drawer.vue` | 成员详情 `FitDrawer`（`v-model:open`）与确认移除 `FitDialog`（`v-model:open`），失败时 `FitAlert` + 宿主化 `useMessage` 错误消息，移除中禁止关闭 |
| `src/components/migration-compare.vue` | 页面底部「迁移对照：1.x → 2.0」区块：3 项样式契约卡片 + 8 项逐项对照（1.x/2.0 代码块 + 改动点），代码块 `tabindex="0"` 可键盘滚动，数据来自本地模块 |
| `src/store.ts` | 响应式 store：保存校验/防重入/模拟失败/浅层替换 `profile` 与 `members` 并递增 `membersRevision`、抽屉与确认移除、统计、活动日志、`dispose()` 中止与清理 |
| `src/api/mock-api.ts` | 本地模拟 API：延迟、一次性保存/移除失败、`AbortSignal` 中止清理、`reset()`；无真实网络请求 |
| `src/data/seed.ts` | 6 位种子成员与当前用户 `m-001` 陈墨的资料、部门/角色/权限选项、状态与角色标签色、克隆工具 |
| `src/data/migration-comparison.ts` | 8 项迁移对照（`vapor-entry` / `prefix-import` / `props-variants` / `form-validation` / `table-shallow` / `overlay-message` / `theme-provider` / `style-contract`）与 3 项样式契约（`subpath-auto-import` / `root-style` / `theme-tokens`）数据，事实与 `migration.md`、R01、RC-migration-audit 一致 |
| `src/utils/profile.ts` / `src/utils/theme.ts` / `src/types.ts` | 纯校验（必填/长度/邮箱/手机号/部门角色词表/权限至少一项/简介 120 字）与 FitForm 规则（共用文案）；草稿归一化/克隆/权限文案/成员行浅层替换；主题解析与持久化异常兜底；类型定义 |
| `src/__tests__/{profile,theme,mock-api,store,migration-comparison,app-source}.test.ts` | 应用纯逻辑与源码静态约束单测（6 文件 / 62 用例） |

新增/修改测试、文档与门禁：

- `tests/e2e/migration-example/migration-example.spec.ts`：6 个流程用例 × Chromium 四档视口（1440/1280/768/390）= 24 用例。
- `tests/visual/migration-example/migration-example.spec.ts` + 新基准 `tests/visual/__snapshots__/visual-chromium/migration-example-{light,dark}.png`（3 用例，仅新增本应用基准）。
- `tests/accessibility/migration-example/migration-example.spec.ts`（7 用例：明/暗主视图、表单校验错误态、抽屉、确认弹窗、迁移对照区块、mobile-390）。
- `tests/consumer/migration-example.test.ts`：复制应用到仓库外消费夹具，安装真实 `@geniusmanyxh/fit-ui` tarball 与冻结工具版本，严格 `vue-tsc --noEmit`（`strict` + `skipLibCheck:false` + `noUncheckedIndexedAccess`）与默认配置加载器 `vite build`，断言 CSS 含 17 个组件类、JS 含中文文案、无 `@fit-internal`。
- `apps/docs/guide/migration-example.md`：参考应用说明、运行与构建、迁移前后对照表、7 步迁移步骤摘要、应用内对照区块、验证方式与相关文档；`apps/docs/.vitepress/config.ts` 在「从 1.x 迁移」后注册「迁移参考应用」；`apps/docs/guide/migration.md` 顶部提示与 `apps/docs/guide/reference-app.md` 相关参考应用加交叉链接；未修改 `apps/docs/ai/index.md`。
- 门禁接线：`package.json`（`migration-example:dev` / `migration-example:build`、`test:consumer:types` 追加 `tests/consumer/migration-example.test.ts`）；`scripts/verify.mjs`（17→18 步，`ai-workspace-example:build` 之后、`docs:build` 之前）；`scripts/verify-release.mjs`（22→23 步，同位置）；`scripts/ci.mjs` integration 流程（19→20 步，同位置）；`internal/testing/src/playwright/config.ts` 新增 migration-example dev webServer（`FIT_MIGRATION_TEST_PORT` 默认 5153，`env: { FIT_MIGRATION_PORT: String(migrationPort) }`，`command: 'pnpm --filter @fit-apps/migration-example dev'`）；`vitest.config.ts` unit 项目登记 `apps/migration-example/src/**/__tests__/**/*.test.ts`；同步 `tests/unit/ci/ci-workflows.test.ts`、`tests/unit/ci/ci-flows.test.ts`、`tests/consumer/fixture.test.ts` 的计数/顺序断言（均在 steps 块内比较）。
- 证据日志：`gate-logs/r05-*.log`（20 个文件，`git add -f` 提交）。

**未改动**：`packages/ui/src/**`、`packages/ai/src/**` 组件实现与公开 API；`docs/superpowers/api/public-api-freeze.json`、`scripts/check-api-freeze.mjs`；`packages/*/package.json`、workspace catalog 与其他依赖/锁文件段落；既有视觉/性能基线、`tests/perf/*`、既有测试；主工作区与其他 worktree；`apps/docs/ai/index.md`。

## 三、公开 API 与兼容性影响

- **组件库公开 API**：零改动。`@geniusmanyxh/fit-ui` 与 `@geniusmanyxh/fit-ai` 的导出、props、events、样式与文档生成物均未修改；`pnpm check:api-freeze` 输出基线一致（差异 0 条：fit-ai 15 组件 / 37 类型 / 35 子路径 / 19 公开值；fit-ui 55 组件 / 179 类型 / 89 子路径 / 80 公开值）；`check:api` 41 组件 0 差异、`check:coverage` 35/35。
- **新增应用**：私有 workspace 包 `@fit-apps/migration-example`，仅导入 `@geniusmanyxh/fit-ui` 公开根入口、公开子路径、`/style`、`/theme`、`/vite` 与 `vue`，不依赖 `@fit-internal/*` 或仓库源码；全部 `.vue` 为 `<script setup lang="ts" vapor>`，入口 `createVaporApp()`；`profile-form.vue` 与 `simulation-panel.vue` 不手写 `Fit*` 值导入，由自动导入插件注入。
- **根脚本/门禁**：新增 `migration-example:dev`、`migration-example:build`；`test:consumer:types` 追加迁移应用消费验收；`verify` / `verify-release` / `ci` integration 按任务卡位置加入 `migration-example:build`；Playwright webServer 新增 migration-example dev server（`FIT_MIGRATION_TEST_PORT` 默认 5153，可用环境变量覆盖）。
- **锁文件**：`pnpm-lock.yaml` 仅新增 `apps/migration-example` importer 段 16 行（`fit-ui` workspace link + 既有 catalog 版本），`pnpm install --frozen-lockfile --offline` 通过（Scope: all 19 workspace projects，Lockfile is up to date）；按任务卡需 Lead 复核。

## 四、关键实现决策

1. **业务场景与种子**：选择「用户资料与权限设置」典型表单页，6 位种子成员，当前用户 `m-001` 陈墨；保存资料与移除成员均通过整体替换 `members` 数组引用实现浅层响应式，并递增 `membersRevision` 供页面与 e2e 观察。
2. **三种样式契约全部演示**：`profile-form.vue` / `simulation-panel.vue` 不写 `Fit*` 导入，由 `@geniusmanyxh/fit-ui/vite` 自动注入子路径；`app.vue` 从根入口导入 `FitConfigProvider` / `FitMessageHost`，`main.ts` 引入精确 `@geniusmanyxh/fit-ui/style`；`main.ts` 同时引入 `@geniusmanyxh/fit-ui/theme`（仅公共令牌），`styles.css` 只消费 `--fit-*` 语义变量。
3. **Vapor 与依赖约束**：入口 `createVaporApp()`；所有 SFC `<script setup lang="ts" vapor>`；不使用 `getCurrentInstance`、`h()`/VNode、JSX、`v-html`、`defineModel`、`@ts-ignore`；不引入路由、状态库、第三方 UI 或网络库；依赖仅 `@geniusmanyxh/fit-ui`（workspace）与 catalog 的 `vue` / `vite` / `@vitejs/plugin-vue`。
4. **主题持久化**：`?theme=light|dark` > `localStorage(fit-theme)` > `light`；`index.html` 内联脚本提前设置 `data-fit-theme` 防闪烁；`FitConfigProvider` 与 `watch` 同步 `html[data-fit-theme]` 与存储（异常时安全回落），行为与 C15 先例一致。
5. **本地模拟异步**：`createMockApi` 以 `setTimeout` + `AbortSignal` 实现延迟、一次性保存/移除失败与中止清理；`store` 在 `dispose()` 时中止进行中请求且不记失败；模拟面板可切换 120/240/600ms 与两个一次性失败开关，统计与日志全部在浏览器内存中。
6. **迁移对照区块**：8 项逐项对照 + 3 项样式契约卡片，数据集中在 `src/data/migration-comparison.ts`；每项包含 1.x/2.0 代码片段与改动点列表，e2e 断言标题、计数、每项 old/new 代码与关键改动点文本可见。
7. **配置加载器**：工作区 `@geniusmanyxh/fit-ui/vite` 的 `exports` 指向源码 TS 入口（内部相对导入省略扩展名），Vite 8 默认配置加载器（Node 原生 TS）无法解析，故应用 `dev` / `build` / `preview` 脚本使用 `--configLoader runner`；发布 tarball 的 `dist/vite.js` 可直接用默认加载器，消费夹具以默认 `vite build` 验证。此事实同时写入 README 与文档页。
8. **端口**：应用 dev 端口 `FIT_MIGRATION_PORT ?? 5153`（strictPort）；Playwright webServer 使用 `FIT_MIGRATION_TEST_PORT ?? 5153` 并传入 `FIT_MIGRATION_PORT`；任务卡 yaml 中 `test: 5433` 与目标 2 明确「`FIT_MIGRATION_TEST_PORT`，默认 5153」及 C15/A09 测试端口默认同 dev 端口的先例不一致，按目标 2 与先例取 5153，可用环境变量覆盖（见第十一节偏差说明）。
9. **测试稳定性**：e2e 在保存/移除前用 `aria-busy` 与统计数字断言加载态；视口适配测试调用 `disableAnimations` 避免抽屉动画中途测量；视觉基准固定 1440×900、关动画、等字体，默认状态无动态时间；明暗差异用 PNG 像素比较验证 > 0。

## 五、需求逐项对照

| 任务卡要求 | 实现与证据 | 结果 |
| --- | --- | --- |
| workspace 应用 `@fit-apps/migration-example`，技术栈与 C15/A09 一致，依赖仅现有 catalog，`pnpm-lock.yaml` 仅新增 importer 段 | `apps/migration-example/package.json`、`tsconfig.json`、`vite.config.ts`；`app-source.test.ts` 包与配置断言；`git diff pnpm-lock.yaml` 仅 16 行 importer；`pnpm install --frozen-lockfile --offline` exit 0 | 通过 |
| 典型 1.x 表单页迁移为 2.0：Fit\* 组件、根入口/子路径与样式契约、FitConfigProvider 主题、Table 浅层响应式、Form 校验、Dialog/Drawer 浮层、Message 反馈 | 用户资料与权限设置页（`profile-form.vue`、`team-table.vue`、`member-drawer.vue`、`simulation-panel.vue`）；`app-source.test.ts` 断言 18 个核心组件/API 覆盖与三种样式契约；e2e 完整流程断言校验、保存、表格更新、抽屉、确认移除与消息 | 通过 |
| 至少演示三种样式引入方式中的两种并在 README/页面说明 | 三种全部演示：自动导入插件（两个 SFC 无 `Fit*` 值导入）、根入口 + `/style`（`app.vue` + `main.ts`）、`/theme` 令牌；README 样式契约表 + 应用内 `mig-style-contracts` 区块 + 文档页步骤 3；e2e 断言三张契约卡片 | 通过 |
| 应用内「迁移对照」区块：1.x/2.0 静态代码片段与逐项改动点，数据来自本地模块，e2e 可断言 | `src/data/migration-comparison.ts`（8 项 + 3 样式契约）与 `migration-compare.vue`；`migration-comparison.test.ts` 11 用例校验结构与事实；e2e 断言标题、`共 8 项对照`、8 个 item、各 old/new 代码与 changes 文本、3 张样式卡片 | 通过 |
| 本地数据与模拟异步（保存成功/失败、校验失败、主题切换持久化），无真实网络 | `mock-api.ts` + `store.ts` + `simulation-panel.vue`；`mock-api.test.ts` 9 用例、`store.test.ts` 13 用例、`theme.test.ts` 6 用例；e2e 保存失败重试、移除失败重试、校验失败、主题切换与 `?theme` 覆盖；`app-source.test.ts` 断言无 `fetch`/XHR/WebSocket/EventSource/axios/sendBeacon 且外链仅示例域名 | 通过 |
| 根脚本 `migration-example:dev` / `migration-example:build`、`test:consumer:types` 追加新消费测试 | `package.json`；`tests/unit/ci/ci-workflows.test.ts` 断言脚本值；`tests/consumer/migration-example.test.ts` 在 `test:consumer:types` 中通过 | 通过 |
| `verify.mjs` 17→18、`verify-release.mjs` 22→23、`ci.mjs` integration 19→20，位置在 `ai-workspace-example:build` 后、`docs:build` 前；同步断言在 steps 块内 | 三个脚本修改；`ci-workflows.test.ts`、`ci-flows.test.ts`、`fixture.test.ts` 计数与顺序断言；`fixture.test.ts` 6/6、`ci-workflows.test.ts` 10/10、`ci-flows.test.ts` 7/7 通过 | 通过 |
| Playwright 配置 migration-example dev webServer（`FIT_MIGRATION_TEST_PORT` 默认 5153，env `FIT_MIGRATION_PORT`，command）；e2e/visual/a11y 目录自动匹配 | `internal/testing/src/playwright/config.ts` 新增 webServer 段；e2e 24、visual 3、a11y 7 全部通过；`tests/e2e/migration-example/` 等三个目录按现有 glob 自动匹配，无需改 `playwright.config.ts` | 通过 |
| 应用单测与 `vitest.config.ts` 纳入新应用目录 | 6 文件 / 62 用例随 `pnpm test:unit` 运行；`vitest.config.ts` 增加 `apps/migration-example/src/**/__tests__/**/*.test.ts`；全量单测 155 文件 / 2188 用例 | 通过 |
| 新增 `apps/docs/guide/migration-example.md`、侧栏注册、`migration.md`/`reference-app.md` 交叉链接；docs 搜索分区与 `check:api`/`check:coverage`/`docs:build` 通过；不改 `apps/docs/ai/index.md` | 文档页、侧栏、交叉链接与配置加载说明；`pnpm docs:build` exit 0；`check:api` 41/0/0；`check:coverage` 35/35；docs e2e `d03` + `d04` 8 passed；新文档无「单独」，含根入口导入的代码块同块含精确 `import '@geniusmanyxh/fit-ui/style'`，`<script>` 含 `vapor` | 通过 |
| 报告 `docs/superpowers/reports/R05-report.md`（12 节），含迁移前后对照表与验证证据 | 本报告；应用内对照与文档页均含迁移前后对照表，第六至九节列实际命令与结果 | 通过 |
| 全量非浏览器门禁 + 定向浏览器验收 + `test:e2e:chromium` 相关 spec 无回归 | 见第九节命令表；新增 e2e/visual/a11y/docs e2e 全绿；全量 `test:e2e:chromium` 未整套运行（范围说明见第十一节） | 通过（范围见说明） |

## 六、测试清单与 TDD 证据

- **TDD 红灯**（实现前，`gate-logs/r05-tdd-red.log`，exit 1）：应用单测 + CI 断言 8 个测试文件失败（6 个应用单测文件因模块缺失失败 + `ci-workflows.test.ts` 1 failed + `ci-flows.test.ts` 1 failed）；消费夹具断言 `fixture.test.ts` 1 failed | 5 passed。
- **应用单测**：`apps/migration-example/src/__tests__/` 6 文件 / 62 用例（`profile.test.ts` 13、`store.test.ts` 13、`migration-comparison.test.ts` 11、`app-source.test.ts` 10、`mock-api.test.ts` 9、`theme.test.ts` 6），覆盖校验边界与规则文案一致、主题解析/持久化异常、模拟 API 延迟/一次性失败/中止清理、store 保存/失败/防重入/浅层替换/抽屉/移除/清理、迁移对照事实与结构、包/配置/源码静态约束（Vapor、公开子路径、三种样式契约、无网络、组件覆盖）。
- **全量单测（最终树）**：`gate-logs/r05-unit.log` → **155 文件 / 2188 用例通过**（基线 149/2126 + 新增 6/62），exit 0。
- **覆盖率**：`gate-logs/r05-coverage.log` → 155 文件 / 2188 用例通过；全局 **98.37% statements / 94.25% branches / 98.98% functions / 99.57% lines**；`coverage:tools` 13/13（100%）PASS，阈值 95%；exit 0。覆盖率统计范围为 `packages/*/src` 与 `internal/testing/src`（不含 `apps/`），应用逻辑由 62 个专用单测覆盖。
- **tarball 独立消费**（`gate-logs/r05-consumer.log`，最终树）：`tests/consumer/migration-example.test.ts` **1 passed（15.7s）**；仓库外夹具安装真实 `fit-ui` tarball，严格 `vue-tsc --noEmit` 与默认 `vite build` 通过，CSS 含 17 个组件标记、JS 含中文文案、无 `@fit-internal`。
- **全量消费门禁**：`types` 5 文件 / 12 用例、`styles` 4 文件 / 14 用例、`examples` 1 文件 / 4 用例、`size-audit` 1 文件 / 8 用例全部通过，exit 0（198.4s）。
- **包与摇树**（串行）：`test:package` **12 文件 / 107 用例**（`gate-logs/r05-package.log`）、`test:treeshake` **6 文件 / 37 用例**（`gate-logs/r05-treeshake.log`），均 exit 0。
- **应用严格类型检查**：`pnpm exec vue-tsc --noEmit -p apps/migration-example/tsconfig.json` exit 0（`gate-logs/r05-final-checks.log`）；根 `pnpm typecheck` exit 0。
- **源码静态约束**：`app-source.test.ts` 断言全部 `.vue` 使用 `<script setup lang="ts" vapor>`、无 VDOM/JSX/`h()`/`v-html`/`getCurrentInstance`/`defineModel`/`@ts-ignore`、仅公开子路径、根入口值导入仅 `app.vue` 且配合 `/style`、自动导入文件无 `Fit*` 值导入、8 个显式子路径齐全、18 个核心组件/API 覆盖、无真实网络调用、外链仅 `https://fitui.example.com/`、独立严格 tsconfig、README 关键说明齐全。

## 七、浏览器验证与视觉基准

- **e2e（Chromium 四档视口）**：`gate-logs/r05-e2e.log` → **24 passed（55.5s）**，exit 0；6 个用例 × desktop-1440 / laptop-1280 / tablet-768 / mobile-390：
  1. 完整迁移流程：校验失败（姓名/邮箱/手机号）→ 修正保存 → 消息/统计/浅层表格更新（修订号 #1）→ 抽屉 → 确认弹窗取消 → 确认移除（修订号 #2、成员 5）→ 迁移对照 8 项与 3 样式卡片。
  2. 模拟保存失败与重试：错误提示、`duration: 0` 消息关闭按钮、一次性开关复位、重试成功覆盖错误态。
  3. 模拟移除失败与重试：弹窗内错误提示、成员保留、一次性开关复位、重试成功。
  4. 亮暗主题切换与持久化：`html[data-fit-theme]`、`localStorage(fit-theme)`、重载保持、`?theme` 覆盖。
  5. 当前视口无横向溢出：`scrollWidth - clientWidth ≤ 1`、代码块与表格内部滚动、抽屉与弹窗适配视口。
  6. 模拟延迟 600ms：保存加载态 `aria-busy`、延迟后成功与日志。
- **视觉基准**：`gate-logs/r05-visual-update.log`（首次生成，3 passed）与 `gate-logs/r05-visual.log`（不带 `--update-snapshots` 复跑，**3 passed（11.0s）**，exit 0）；仅新增 `migration-example-light.png` 与 `migration-example-dark.png` 两张 1440×900 基准，明暗差异像素 **1,296,000 > 0**；已人工查看两张基准，确认头部、表单、模拟控制、团队表格与迁移对照首屏渲染正常；`git status` 确认既有视觉基准零改动。
- **无障碍**：`gate-logs/r05-a11y.log` → **7 passed（14.9s）**，exit 0；覆盖亮/暗主视图、表单校验错误态（含消息 toast）、成员抽屉、确认移除弹窗、迁移对照区块与 mobile-390，axe 零 serious/critical。
- **文档 e2e 回归**：`gate-logs/r05-docs-e2e.log` → **8 passed（41.7s）**，exit 0；`d03.spec.ts`（4）与 `d04.spec.ts`（4）全部通过，包含基础/AI 分区搜索互斥、无「单独」泄漏、侧栏隔离、组件链接与安装页代码块复制。
- **服务与端口**：Playwright 运行前确认 5153/5303/5310/5148/5163 与 docs 5356/5358 空闲；运行结束确认无监听进程残留；未并行启动 dev/preview。

## 八、性能与体积影响

- **组件库性能/体积**：未修改 `packages/ui`、`packages/ai`、`tests/perf/*` 与任何既有基线/阈值；`test:package` 107 用例、`test:treeshake` 37 用例、`test:consumer` 体积审计 8 用例全部通过，包产物与摇树行为无变化。性能门禁（`test:perf` / `test:perf:scenarios`）本任务未运行（仅新增应用，不改组件源码；如需可另行在基线环境执行）。
- **应用构建产物体积**（`pnpm migration-example:build`，`gate-logs/r05-builds.log`）：282 modules；`dist/index.html` 1.14 kB（gzip 0.65 kB）；CSS 182.45 kB（gzip 21.65 kB，含所使用组件子路径与 `/style` 全量样式）；JS 220.09 kB（gzip 72.95 kB）；构建耗时 605ms，exit 0。
- **tarball 消费构建**：`tests/consumer/migration-example.test.ts` 默认 `vite build` 通过，CSS 含 `.fit-form` / `.fit-input` / `.fit-select` / `.fit-table` / `.fit-dialog` / `.fit-drawer` / `.fit-message` / `.fit-config-provider` 等 17 个组件标记，JS 无 `@fit-internal`。

## 九、门禁命令与结果（实际命令 + exit code）

| 门禁 | 实际命令 | 结果 | exit | 日志 |
| --- | --- | --- | --- | --- |
| 锁文件 | `pnpm install --frozen-lockfile --offline` | Scope: all 19 workspace projects；Lockfile is up to date，Already up to date | 0 | `gate-logs/r05-final-checks.log` |
| lint | `pnpm lint` | 0 warnings / 0 errors，1138 文件 | 0 | `gate-logs/r05-lint.log` |
| format | `pnpm format:check` | All matched files use the correct format（1367 文件） | 0 | `gate-logs/r05-format.log` |
| typecheck | `pnpm typecheck` | vue-tsc 通过 | 0 | `gate-logs/r05-typecheck.log` |
| 应用严格类型检查 | `pnpm exec vue-tsc --noEmit -p apps/migration-example/tsconfig.json` | 通过 | 0 | `gate-logs/r05-final-checks.log` |
| 单测 | `pnpm test:unit` | 155 文件 / 2188 用例通过（应用 6/62） | 0 | `gate-logs/r05-unit.log` |
| 覆盖率 | `pnpm test:coverage` | 全局 98.37 / 94.25 / 98.98 / 99.57；tools 13/13 PASS | 0 | `gate-logs/r05-coverage.log` |
| 构建 UI | `pnpm build:ui` | 41 个组件入口构建完成 | 0 | `gate-logs/r05-builds.log` |
| 构建 AI | `pnpm build:ai` | 14 个组件入口构建完成 | 0 | `gate-logs/r05-builds.log` |
| 应用构建 | `pnpm migration-example:build` | 282 modules；JS 220.09 kB / CSS 182.45 kB | 0 | `gate-logs/r05-builds.log` |
| 包验收 | `pnpm test:package` | 12 文件 / 107 用例通过 | 0 | `gate-logs/r05-package.log` |
| 摇树 | `pnpm test:treeshake` | 6 文件 / 37 用例通过（与 package 串行） | 0 | `gate-logs/r05-treeshake.log` |
| 消费全量 | `FIT_CONSUMER_CACHE_DIR="C:/Users/16245/AppData/Local/Temp/fitui-r05-cache" pnpm test:consumer` | types 5/12 + styles 4/14 + examples 1/4 + size-audit 1/8 通过；`migration-example.test.ts` 1 passed | 0 | `gate-logs/r05-consumer.log` |
| 文档构建 | `pnpm docs:build` | build complete | 0 | `gate-logs/r05-docs-build.log` |
| API 检查 | `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 | 0 | `gate-logs/r05-docs-check-api.log` |
| 文档覆盖 | `pnpm --filter @fit-apps/docs check:coverage` | 35 目录 covered 35 / pending 0 / missing 0 | 0 | `gate-logs/r05-docs-check-coverage.log` |
| API 冻结 | `pnpm check:api-freeze` | 基线一致（差异 0 条） | 0 | `gate-logs/r05-api-freeze.log` |
| e2e | `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --project=chromium-laptop-1280 --project=chromium-tablet-768 --project=chromium-mobile-390 tests/e2e/migration-example/` | 24 passed（6 用例 × 4 视口） | 0 | `gate-logs/r05-e2e.log` |
| visual（生成） | 同上 `--project=visual-chromium --update-snapshots=all tests/visual/migration-example/` | 3 passed（新增两张基准） | 0 | `gate-logs/r05-visual-update.log` |
| visual（复跑） | 同上 `--project=visual-chromium tests/visual/migration-example/` | 3 passed；差异像素 1,296,000 | 0 | `gate-logs/r05-visual.log` |
| a11y | 同上 `--project=a11y-chromium tests/accessibility/migration-example/` | 7 passed | 0 | `gate-logs/r05-a11y.log` |
| docs e2e | 同上 `--project=chromium-desktop-1440 tests/e2e/docs/d03.spec.ts tests/e2e/docs/d04.spec.ts` | 8 passed | 0 | `gate-logs/r05-docs-e2e.log` |

## 十、两轮自审发现与修复

**第一轮（正确性 / 覆盖）**

1. **≥1024px 布局卡片被压扁（真实缺陷，e2e 暴露）**：`.mig-main` 为 `overflow-y: auto` 的纵向 flex 容器，子卡片默认 `flex-shrink: 1`，在 1440/1280 视口下 `.fit-card` 实际高度被压到 2–12px、迁移对照卡被压到 2–105px（`scrollHeight` 4510px 被 `overflow: hidden` 裁剪）；1280 视口下团队成员表格「查看」按钮被卡片/主区拦截点击，e2e 超时 60s。修复：`src/styles.css` 增加 `.mig-main > * { flex: none; }`。复测 1440/1280 下卡片高度恢复为 457px / 4512px，主区可正常滚动，e2e 24 用例全绿。
2. **滚动代码块不可键盘聚焦（axe serious）**：`<pre class="mig-code">` 设置 `overflow-x: auto` 但无焦点能力，axe 报 `scrollable-region-focusable(serious)`，7 个 a11y 用例全部失败。修复：`migration-compare.vue` 中全部 19 个代码块（3 个样式契约 + 8 项 × 2）增加 `tabindex="0"`。复跑 a11y 7 passed，零 serious/critical。
3. **e2e 断言与测量稳定性**：`[data-testid^="mig-style-"]` 误匹配外层 `mig-style-contracts` 导致数量 4≠3，改为 `.mig-style-card`；视口测试在抽屉滑入动画中途测量面板边界导致 `x + width` 超视口，增加 `disableAnimations(page)` 后再测量。复跑四视口 e2e 全绿。

**第二轮（契约 / 可维护性）**

1. **迁移事实逐条核对**：对照 `apps/docs/guide/migration.md`、R01 BC 清单、RC-migration-audit 与 1.x 源码（`git show dev-fit-ui:.../FDrawer` 确认 1.x 发 `update:visible`，`FModal` 发 `update:modelValue`），核对应用内 8 项对照与文档页：43 导出映射与 `FModal→FitDialog` / `FToolTip→FitTooltip` 特例、`type→color` / `variant` / `size` 词表、Select C14 勘误（`remote`/`loading` 重新提供、9 props 移除、未知值回退 `String(value)`）、Form 规则变更与 `aria-label`、Table `#cell→#default` / 浅层替换 / rowKey 收紧 / `sort-change`、Dialog/Drawer/Popover `v-model:open`、Message 宿主化与 `duration: 0`、`[data-fit-theme]` 与 `.fit-*`/`--fit-*` 前缀均一致；未发现需改代码的事实错误。
2. **配置加载器说明补齐（文档契约）**：工作区 `@geniusmanyxh/fit-ui/vite` 指向源码 TS 入口，需 `--configLoader runner`；tarball `dist/vite.js` 默认加载器可用。为避免后续维护者误解与 Vite 9 迁移踩坑，在 `apps/docs/guide/migration-example.md`「运行与构建」补充该说明（提交 `040ec84`），并复跑 format/docs build/check:api/check:coverage/docs e2e（d03/d04）全部通过。
3. **门禁与锁文件最小化复核**：确认 `pnpm-lock.yaml` 仅新增 16 行 `apps/migration-example` importer 段；`verify.mjs` / `verify-release.mjs` / `ci.mjs` 顺序断言均在 steps 块内比较，未使用整份脚本文本 `indexOf`；Playwright 未改 `playwright.config.ts`（目录 glob 自动匹配）；未触碰任何禁止路径；`git diff --check` 无空白问题。

## 十一、剩余风险与偏差

1. **Vite 配置加载器弃用警告**：应用脚本使用 `--configLoader runner`，Vite 8.4.5 每次启动输出「`runner` config loader is deprecated and will be removed in Vite 9」。原因是工作区 `@geniusmanyxh/fit-ui/vite` 导出指向源码 TS 入口且内部相对导入省略扩展名，Vite 8 默认 `native` 与 `bundle` 加载器均无法解析（已实测报 `ERR_MODULE_NOT_FOUND`）；发布 tarball 的 `dist/vite.js` 使用默认加载器正常（消费测试验证）。冻结工具链为 Vite 8.4.5，不影响本 RC；升级 Vite 9 前需由 Lead 决定调整工作区导出或应用配置方式。
2. **测试端口与任务卡 yaml 偏差**：任务卡 yaml 写 `ports: { dev: 5153, test: 5433, ... }`，但目标 2 明确「`FIT_MIGRATION_TEST_PORT`，默认 5153」，且 C15/A09 先例测试端口默认与 dev 端口一致（`FIT_ADMIN_TEST_PORT ?? 5148`、`FIT_AI_WORKSPACE_TEST_PORT ?? 5163`）。本实现取 `FIT_MIGRATION_TEST_PORT ?? 5153`，可用环境变量覆盖；如需严格使用 5433 请 Captain 决定（改动仅一处默认值及测试 spec 默认值）。
3. **浏览器回归范围**：未整套运行 `pnpm test:e2e:chromium`（4 引擎 × 4 视口 × 全量 spec）与既有 admin-example/ai-workspace-example 回归；已运行受影响的 `docs`（d03/d04）与新增 migration-example e2e（4 视口）、visual、a11y，且 Playwright 运行期间同时启动 playground / gallery / admin / ai-workspace / migration 五个 dev server 均正常。未运行 `pnpm verify` / `pnpm verify:release` 全量串行入口（其中包含 e2e/visual/a11y/perf），已逐项执行任务卡要求的全量非浏览器门禁与定向浏览器门禁。
4. **性能门禁未运行**：`test:perf` / `test:perf:scenarios` 未执行；本任务未修改组件库源码、既有性能基线或 `tests/perf/*`，消费体积审计通过。
5. **`pnpm-lock.yaml` 手工新增 importer**：按任务卡「仅新增本应用 importer 段（需 Lead 复核）」手工写入 16 行，`pnpm install --frozen-lockfile --offline` 验证通过；请 Lead 复核。
6. **视觉基准新增**：仅新增本应用 `migration-example-{light,dark}.png` 两张，未修改任何既有基准；基准为 1440×900 首屏（与 C15/A09 先例一致）。

## 十二、提交记录与结论

| 顺序 | SHA | 提交 |
| --- | --- | --- |
| 1 | `d204c7c2efd85259e9b8f70925f5e939cf27f488` | `feat(migration-example): 新增 1.x → 2.0 迁移参考应用与门禁接线`（应用 27 文件 + 锁文件 importer + 根脚本/verify/verify-release/ci/Playwright/vitest/门禁断言，37 files changed） |
| 2 | `a0b3fc4f9672a963f0df6cd132c01a49af195d89` | `test(migration-example): 补充 e2e、视觉基准、无障碍与消费验收`（6 files changed，含两张新基准） |
| 3 | `db747ce89359b6f7340a1914ccf0238455ea054a` | `docs(migration): 新增迁移参考应用文档并补充交叉链接`（4 files changed） |
| 4 | `040ec8495acaa8b375dd910abf1ad56d6cd41e35` | `docs(migration): 补充迁移参考应用配置加载说明`（1 file changed） |
| 5 | 报告与 gate-logs 提交（紧随其后） | `docs(report): 归档 R05 报告与门禁日志`；最终 HEAD 以 `git log -1` 为准 |

**结论**：R05 交付完成，状态 **READY_FOR_REVIEW**。应用、门禁接线、文档、单测/e2e/视觉/无障碍/tarball 消费验收与全量非浏览器门禁均通过；无组件库公开 API 变更、无既有基线改动、无禁止路径改动；未推送/发布/合并。需 Captain/Lead 关注：`pnpm-lock.yaml` importer 复核、Vite `--configLoader runner` 弃用警告的后续升级决策、测试端口默认值 5153 与任务卡 yaml 5433 的确认。
