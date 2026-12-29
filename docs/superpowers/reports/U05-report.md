# U05 交付报告 — 建立真实发布包消费验收体系

## 一、任务信息

| 项目     | 内容                                                                 |
| -------- | -------------------------------------------------------------------- |
| 任务编号 | U05（FitUI 2.0 Alpha.2，测试基础设施工程师）                         |
| 分支     | `fit2/u05-consumer`                                                  |
| worktree | `F:/CodeSpace/FitUI/.worktrees/u05`                                  |
| 基准 SHA | `1db1734`（`fit2/u00-integration` 验收 tip，含 U01–U04）             |
| 代码提交 | `a231c07`（`test(consumer): 建立真实发布包独立消费验收体系`）        |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 `git log` 与 Captain 最终回复） |
| 依据     | `AGENTS.md`、ADR-007 §5、`docs/superpowers/tasks/U05.md`、升级方案 U05 节 |
| 状态     | `READY_FOR_REVIEW`                                                   |

## 二、问题复现（TDD 红证据）

U05 的目标是整合 U01–U04 成果，建立“构建 Core/AI → `pnpm pack` 真实 tarball → 独立消费项目安装 →
类型检查 → 生产构建 → 浏览器渲染 → 样式检查 → 交互检查 → 体积检查”的发布候选验收体系。
实现前先写失败测试并执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run --config tests/consumer/vitest.config.ts tests/consumer/fixture.test.ts tests/consumer/types.test.ts` | 2 个测试套件失败：`Cannot find module '../package/consumer-fixture'`（缓存键/失败清理/隔离断言尚未实现） | 1 | `gate-logs/u05-red-consumer.log` |
| `pnpm test:consumer:types` | `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL Command "test:consumer:types" not found`（根命令未接线） | 1 | `gate-logs/u05-red-script.log` |

实现过程中还复现了两个真实的隔离/测试缺陷（保留日志）：

- `gate-logs/u05-types-first.log`：在 Vitest 内用 `createRequire` 检查私有模块时，`@fit-internal/theme` 被解析到
  `F:\CodeSpace\FitUI\.worktrees\u05\packages\theme\src\index.ts`（monorepo 工作区源码）。
- `gate-logs/u05-types-second.log`：改用真实 Node 子进程后仍可解析同一路径。根因是 Vitest 向 `process.env`
  注入 `NODE_PATH`（指向 `node_modules/.pnpm/vitest@.../node_modules;...;node_modules/.pnpm/node_modules`），
  消费子进程继承后回退解析到工作区内部包；同时旧消费夹具位于仓库内 `node_modules/.cache`，本身也未彻底脱离
  monorepo 模块解析环境。
- `gate-logs/u05-browser-first.log`：AI 交互测试点击提示词后鼠标悬停导致 `.fit-ai-prompts__item` 背景变为
  `color(srgb ...)`，与未悬停时的 `rgb(255, 255, 255)` 断言不一致（测试脆弱点，非组件缺陷）。

## 三、根因

1. **消费夹具未真正脱离 monorepo 模块解析环境**：旧夹具（`tests/package/consumer.ts`、
   `declaration-consumer.ts`、`examples-consumer.ts`、`tests/treeshake/real-consumer.ts`）安装在仓库内
   `node_modules/.cache/*`，且子进程继承 `process.env`（含 Vitest 注入的 `NODE_PATH`）。Node 解析可沿
   `NODE_PATH` 找到 `node_modules/.pnpm/node_modules` 中的工作区包，导致“独立消费”测试可能被隐式依赖掩盖。
2. **缓存键与失败清理不完整**：旧实现只按 tgz 哈希或 tgz + package.json 缓存，未包含工具版本（node/pnpm/
   typescript/vue-tsc/vite/plugin-vue/vue）；安装失败时可能残留半成品 `node_modules`、锁文件或 marker，
   影响后续运行。
3. **验收入口分散**：U01–U04 的消费测试分散在 `tests/package` 与 `tests/treeshake`，没有统一根命令；
   缺少真实 tarball 消费侧的浏览器交互验收（既有 `style-browser` 只验证计算样式）、41 组组件样式产物完整性
   检查、示例消费隔离性检查，以及把原有 verify、覆盖率、消费验证、文档检查、性能验收串起来的发布门禁。
4. **端口与串行约束**：任务卡端口为 dev 5133 / test 5385 / gallery_test 5395；既有 `style-browser` 使用 5382；
   共享消费夹具禁止并发覆盖构建目录，需要独立串行 vitest 配置与串行脚本。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `tests/package/consumer-fixture.ts`（新增） | 共享消费夹具基础设施：`consumerCacheRoot`（默认 `os.tmpdir()/fitui-consumer-cache`，仓库外）、`computeConsumerDigest`（tarball 内容 + 消费清单 + 静态文件 + 工具版本）、`ensureConsumerFixture`（marker 命中复用；安装前/失败后清理 `node_modules`/`pnpm-lock.yaml`/marker）、`consumerEnv`（剥离 `NODE_PATH` 与 `VITEST*`）、`readToolVersions`、`readDirFiles`、`isInside`。 |
| `tests/package/browser-harness.ts`（新增） | 共享 Playwright Chromium 夹具：静态服务、已安装浏览器回退查找、页面 `pageerror`/`console.error` 收集、明暗主题切换、计算样式采集、`waitForText`/`waitForCount`。 |
| `tests/package/consumer.ts` | P01 build-probe 消费夹具改用 `ensureConsumerFixture`（仓库外缓存 + 工具版本缓存键）；`runInConsumer` 使用 `consumerEnv` 剥离 `NODE_PATH`/`VITEST*`；保留 `readPackedManifest` 与既有 API。 |
| `tests/package/declaration-consumer.ts` | U01 三场景声明消费夹具改用 `ensureConsumerFixture`；`CORE_REGRESSION` 增加私有模块/未公开源码子路径负向类型断言（`@fit-internal/theme`、`@fit-internal/composables`、`@geniusmanyxh/fit-ui/src/theme`）、非法 `FitThemeMode`/`FitResolvedTheme`/`FitTeleportProps` 断言；`AI_REGRESSION` 增加非法 `FitAiChatProps`/缺 `content` 的 `FitAiMessage` 断言；`vue-tsc` 子进程使用 `consumerEnv`。 |
| `tests/package/examples-consumer.ts` | U03 示例消费夹具改用 `ensureConsumerFixture`；`vite build`/`vue-tsc` 子进程使用 `consumerEnv`。 |
| `tests/package/examples.test.ts` | 新增隔离性测试（仓库外、无 `extends`/`paths`、`strict`+`skipLibCheck:false`+`noUncheckedIndexedAccess`、无 `workspace:`/`link:`/浮动版本、无 `@fit-internal`、安装包 realpath 在消费项目内）；示例自动发现断言 `>=105`（不设上限）并输出实际数量；逐示例入口产物递归清单与示例 ID 完全一致；构建产物无私有模块说明符/工作区源码路径；严格类型检查无 `error TS`。既有断言未削弱。 |
| `tests/treeshake/real-consumer.ts` | 运行时消费夹具改用 `ensureConsumerFixture`（`appDir` 位于仓库外临时缓存）；pack 缓存迁至 `node_modules/.cache/fitui-pack`；`buildScenario`/`typecheckConsumer` 保持原 API。 |
| `tests/treeshake/style-browser.test.ts` | 改用共享 `browser-harness`（移除重复的浏览器/静态服务/样式采集代码）；端口改为 `FIT_CONSUMER_BROWSER_PORT ?? 5385`；全部既有计算样式断言与截图保持不变。 |
| `tests/consumer/vitest.config.ts`（新增） | 消费验收专用 vitest 配置：`maxWorkers: 1`、`fileParallelism: false`，include 覆盖 `tests/consumer/**`、`tests/package/examples.test.ts`、`tests/treeshake/{style-consumption,style-browser,size-audit}.test.ts`。 |
| `tests/consumer/fixture.test.ts`（新增，6 测试） | 缓存键对 tarball/清单/文件/工具版本敏感；真实工具版本读取；缓存命中不重装、清单变化重装；`consumerEnv` 剥离 `NODE_PATH`/`VITEST*`；根命令与 `verify:release` 接线完整性；安装失败清理不完整缓存。 |
| `tests/consumer/types.test.ts`（新增，3 测试） | Core 单独 / AI 单独 / 两包共同三场景：仓库外隔离、tsconfig 不继承根配置、无路径别名/隐式依赖、私有模块真实 Node 子进程不可解析、安装包版本与 tarball 一致、全部公开入口类型导入数量一致、发布声明无 `@fit-internal/` 说明符、`dist/types.d.ts` 六个公共类型齐全、`vue-tsc --noEmit` 无 TS2307 且退出码 0。 |
| `tests/consumer/styles.test.ts`（新增，4 测试） | 消费项目隔离与版本一致；41 组组件（UI 35 + AI 6）`style.css` 非空/含 `.fit-`/不内联主题、入口 CSS 导入顺序与依赖图一致；`/theme` 令牌与暗色选择器、`/style` 全量、`/full`、根入口纯 JS；tarball 导出全部组件子路径与 `style.css`、无 `./src/`、产物无私有模块引用。 |
| `tests/consumer/browser.test.ts`（新增，2 测试） | 真实 tarball 消费项目浏览器交互：UI（Button 点击、Input v-model、Checkbox 切换、Dialog 打开/关闭、Table 排序 asc→desc→取消静默、选择 1→空、当前行高亮、明暗主题计算样式、无页面错误）；AI（发送消息、气泡 1→2、输入清空、提示词选择、明暗主题、无页面错误）；截图落盘。 |
| `scripts/verify-release.mjs`（新增） | 发布候选串行门禁：lint、format:check、typecheck、test:unit、test:coverage、build:ui、build:ai、test:package、test:treeshake、test:consumer、probe:build、playground:build、docs:build、docs:check:api、docs:check:coverage、test:perf、test:e2e、test:visual、test:a11y；默认全量串行，支持 `--steps=` 本地分步验收；注入任务卡端口（5133/5385/5395）。 |
| `package.json` | 仅新增根命令：`test:consumer:types`、`test:consumer:styles`、`test:consumer:examples`、`test:consumer`、`verify:release`；未改依赖、版本、锁文件。 |
| `.changeset/alpha-2-consumer-acceptance.md`（新增） | Alpha.2 本地候选 Changeset：`@geniusmanyxh/fit-ui` patch、`@geniusmanyxh/fit-ai` patch（pre 模式 alpha 下生成 `2.0.0-alpha.2` / `1.0.0-alpha.2`，保留独立版本线）；未执行 `changeset version`。 |
| `docs/superpowers/reports/U05-report.md` | 本报告。 |

未修改：`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`packages/ui/package.json`、`packages/ai/package.json`、组件源码/样式/示例、`tests/perf/baseline.json`、既有测试断言（仅追加/重构夹具）。

## 五、API 影响

- **无公开运行时 API 变更**：未修改 `packages/ui`、`packages/ai` 的源码、导出、样式、版本或依赖；发布包内容与 U01–U04 验收结果一致。
- **新增根命令**（仅开发/验收脚本，不进入发布包）：
  - `pnpm test:consumer:types`：真实包公开声明与正负类型测试（含隔离/缓存基础设施单测）。
  - `pnpm test:consumer:styles`：41 组组件样式、依赖、主题、浏览器渲染与交互验证。
  - `pnpm test:consumer:examples`：全部公开示例独立构建与严格类型检查。
  - `pnpm test:consumer`：串行执行上述三项 + 体积审计（`size-audit`）。
  - `pnpm verify:release`：原有 verify 全部门禁 + 覆盖率 + 消费验证 + 文档检查 + 性能验收（默认全量串行；`--steps=` 可选分步）。
- **消费夹具行为变化**：消费项目从仓库内 `node_modules/.cache` 迁至仓库外 `os.tmpdir()/fitui-consumer-cache`（可用 `FIT_CONSUMER_CACHE_DIR` 覆盖）；子进程剥离 `NODE_PATH`/`VITEST*`；缓存键纳入工具版本；安装失败清理不完整缓存。仅影响测试基础设施，不影响发布包。
- **版本线**：仓库内版本仍为 `2.0.0-alpha.1` / `1.0.0-alpha.1`；新增 Changeset 候选为 `2.0.0-alpha.2` / `1.0.0-alpha.2`，实际版本变更由 Lead 按验收结果统一执行。

## 六、测试命令、结果与退出码

全部在 `F:/CodeSpace/FitUI/.worktrees/u05` 内执行；`test:package`、`test:treeshake`、`test:consumer` 串行执行。
日志位于 `gate-logs/u05-*.log`（`*.log` 被 `.gitignore` 忽略，不提交，保留在工作树供审计）。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm lint` | 0 warnings / 0 errors（705 文件） | 0 | `gate-logs/u05-lint.log` |
| `pnpm format:check` | All matched files use the correct format（874 文件） | 0 | `gate-logs/u05-format.log` |
| `pnpm typecheck` | `vue-tsc --noEmit -p tsconfig.json` 通过 | 0 | `gate-logs/u05-typecheck.log` |
| `pnpm test:unit` | 71 文件 / 1018 用例通过（106.68s） | 0 | `gate-logs/u05-unit.log` |
| `pnpm test:coverage` | 71 文件 / 1018 用例通过；All files Statements 93.11% / Branches 85.97% / Functions 96.64% / Lines 93.49% | 0 | `gate-logs/u05-coverage.log` |
| `pnpm build` | `build:ui` 35 组件 + `build:ai` 6 组件通过；构建后 `git status` 幂等（无新增/变更） | 0 | `gate-logs/u05-build.log` |
| `pnpm test:package` | 10 文件 / 89 用例通过（107.10s；既有 88 + 新增示例隔离 1） | 0 | `gate-logs/u05-test-package.log` |
| `pnpm test:treeshake` | 6 文件 / 37 用例通过（156.65s） | 0 | `gate-logs/u05-test-treeshake.log` |
| `pnpm test:consumer:types` | 2 文件 / 9 用例通过（3 场景声明 + 6 夹具单测） | 0 | `gate-logs/u05-consumer-types-final.log` |
| `pnpm test:consumer:styles` | 4 文件 / 14 用例通过（style-consumption 6 + style-browser 2 + styles 4 + browser 2） | 0 | `gate-logs/u05-consumer-styles-final.log` |
| `pnpm test:consumer:examples` | 1 文件 / 4 用例通过；自动发现 105 个示例，独立生产构建 + 严格类型检查通过 | 0 | `gate-logs/u05-consumer-examples.log` |
| `pnpm test:consumer` | 串行 4 段共 35 用例通过（types 9 + styles 14 + examples 4 + size-audit 8；224.1s） | 0 | `gate-logs/u05-consumer-final.log` |
| `pnpm verify:release -- --steps="lint,format:check,typecheck,test:unit,test:coverage,build:ui,build:ai,test:package,test:treeshake,test:consumer,probe:build,playground:build,docs:build,docs check:api,docs check:coverage,test:perf"` | 16 个非 e2e 步骤全部 PASS（452.3s；见下方说明） | 0 | `gate-logs/u05-verify-release-non-e2e.log` |
| `pnpm verify:release -- --steps=lint,format:check,typecheck,docs:check:api,docs:check:coverage` | 新步骤标签子集 PASS（19.2s） | 0 | `gate-logs/u05-verify-release-labels.log` |
| `pnpm --filter @fit-apps/docs check:api` | 35 组件，缺页 0，差异 0 条 | 0 | `gate-logs/u05-check-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `gate-logs/u05-check-coverage.log` |
| `pnpm docs:build` | VitePress 构建成功（5.75s） | 0 | `gate-logs/u05-docs-build.log` |
| `pnpm playground:build` | 构建成功（2.20s） | 0 | `gate-logs/u05-playground-build.log` |
| `pnpm probe:build` | 构建成功（69ms） | 0 | `gate-logs/u05-probe-build.log` |
| `FIT_PLAYGROUND_PORT=5133 pnpm test:perf` | 8 场景全部低于基线，回归守卫 3 用例通过 | 0 | `gate-logs/u05-perf.log` |
| `FIT_TEST_PORT=5385 FIT_GALLERY_TEST_PORT=5395 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 table-pagination` | 3/3 passed（17.3s；端口用后释放） | 0 | `gate-logs/u05-e2e-table-pagination.log` |
| `git diff --check` | 无空白错误 | 0 | — |

说明：

- `pnpm verify:release` 默认全量包含 `test:e2e`（12 项目）、`test:visual`、`test:a11y`；本次因全量 e2e 约 1.8h 且本机未安装 firefox/webkit 浏览器，未执行默认全量命令，改为通过 `--steps=` 串行执行全部非 e2e 步骤（16 步全部 PASS，退出码 0），并单独执行 Chromium `table-pagination` 3/3 通过。`test:e2e` / `test:visual` / `test:a11y` 全量未执行（如实标注，见第十节）。
- `verify:release` 步骤标签在最终脚本中为 `docs:check:api` / `docs:check:coverage`（非 e2e 全量日志产生于标签重命名前，使用旧标签 `docs check:api` / `docs check:coverage`；重命名后已用子集命令验证新标签可用）。
- 新增跳过测试：`grep -rnE "\.(skip|todo|only)\(" tests packages internal apps` 仅命中既有 `tests/e2e/mobile/q04-mobile.spec.ts` 的视口条件 `test.skip`（非本次新增）；本次新增测试无 skip/todo/only，各测试日志无 skipped。
- 未授权依赖升级：`git diff 1db1734 -- pnpm-lock.yaml pnpm-workspace.yaml packages/ui/package.json packages/ai/package.json` 为空；`package.json` 仅新增 5 个 scripts，无依赖/版本变更。

### Alpha.2 最终验收对照

| 验收项 | 目标 | 证据 |
| --- | ---: | --- |
| TypeScript 私有模块解析错误 | 0 | `tests/consumer/types.test.ts` 三场景 `vue-tsc --noEmit` 退出码 0、输出无 TS2307；发布声明 `.d.ts` 无 `@fit-internal/` 说明符；真实 Node 子进程探针确认 `@fit-internal/theme`、`@fit-internal/composables` 不可解析/不可动态导入。 |
| 已有 41 组组件按需样式正确 | 100% | `style-consumption.test.ts` 6 用例：41 组（UI 35 + AI 6）入口 CSS 导入顺序/去重/主题一次 + 逐组件真实 Vite 构建仅加载自身与依赖样式；`styles.test.ts` 4 用例：41 组 `style.css`/依赖图/tarball 导出；`style-browser.test.ts` 2 用例：真实浏览器明暗计算样式。 |
| 已有 105 个示例独立构建通过 | 100% | `examples.test.ts` 自动发现 105 个示例（不写死上限），独立消费项目 Vite 多入口构建退出码 0，`dist/entries/<id>.js` 105 个入口产物齐全且非空。 |
| 示例严格类型检查通过 | 100% | `examples.test.ts` 消费项目 `vue-tsc --noEmit`（`strict: true`、`skipLibCheck: false`、`noUncheckedIndexedAccess: true`）退出码 0，无 `error TS`。 |
| Table 已知状态回归 | 全部通过 | `pnpm test:unit` 1018 用例通过（含 Table 67 用例，U04 新增 23 条状态回归）；Chromium `table-pagination` e2e 3/3 通过。 |
| 文档 API 差异 | 0 | `check:api`：35 组件，缺页 0，差异 0 条。 |
| 文档缺页 | 0 | `check:coverage`：35 目录 covered 35 / pending 0 / missing 0。 |
| 原有单元测试及新增回归 | 全部通过 | `test:unit` 71 文件 / 1018 用例；`test:package` 89；`test:treeshake` 37；`test:consumer` 35；均退出码 0。 |
| 新增跳过测试 | 0 | 新增测试无 `.skip/.todo/.only`；日志无 skipped（既有 `q04-mobile.spec.ts` 条件 skip 不计新增）。 |
| 未授权依赖升级 | 0 | 锁文件/workspace catalog/两包 package.json 零 diff；根 package.json 仅新增 scripts。 |

## 七、浏览器验证

- **环境**：Playwright 1.66.1，Chromium 161.0.8219.4（本机已安装 `chromium-1260` / `chromium_headless_shell-1260` / `ffmpeg-1013`；`browser-harness` 保留已安装浏览器回退查找）。端口 5385（`FIT_CONSUMER_BROWSER_PORT` 可覆盖）；运行前确认无 LISTENING，结束后确认释放。
- **样式浏览器验证**（`tests/treeshake/style-browser.test.ts`，2/2 通过）：
  - UI 子路径（仅 `FitButton` + `FitTable`）：`--fit-control-height-md` 36px、Button 计算高度 36px / `inline-flex`、Table 选择框 16×16 实线边框、空态纵向 flex / padding-top 32px、加载态 absolute / 容器 relative；明暗主题颜色切换。
  - AI Chat 单独导入：Chat flex 纵向、BubbleList 纵向、Bubble 颜色、Markdown 行高 22px / system-ui / 代码块 padding-top 12px、Sender 输入区、Prompts 列表 flex wrap；明暗主题颜色切换。
  - 截图：`node_modules/.cache/u02-style-browser/{ui-light,ui-dark,ai-light,ai-dark}.png`；计算样式 JSON：`computed-styles-ui.json`、`computed-styles-ai.json`。
- **真实发布包交互验证**（`tests/consumer/browser.test.ts`，2/2 通过）：
  - UI：Button 点击文本 `点击 0 → 1 → 2`；Input 输入 `FitUI` 后绑定输出同步；Checkbox 点击 `false → true → false`；Dialog 打开可见（标题/正文/面板 `display:block`、`border-style:solid`、`position:relative`，遮罩 `position:fixed`）并关闭隐藏；Table 排序 `ascending → descending → none` 且事件日志 `name:ascending,name:descending`（取消静默）；选择日志 `1 → empty`；点击行后当前行 `is-current`；明暗主题下 Button/Input/Checkbox/Table 计算样式切换；`pageerror`/`console.error` 为空。
  - AI：发送 `你好 FitUI` 后提交输出同步、气泡数 `1 → 2`、输入框清空；点击提示词后选中输出 `总结`；明暗主题下 Chat/Bubble/Markdown/Sender/Prompts 计算样式切换；`pageerror`/`console.error` 为空。
  - 截图：`node_modules/.cache/u05-consumer-browser/{ui-interactions-light,ui-interactions-dark,ui-dialog-open,ai-interactions-light,ai-interactions-dark}.png`。
- **e2e 范围**：Chromium `table-pagination` 3/3 通过（17.3s）；全量 `test:e2e`（12 项目）、`test:visual`、`test:a11y` 未执行（见第十节环境限制）。

## 八、性能与体积

- **性能验收**（`FIT_PLAYGROUND_PORT=5133 pnpm test:perf`，退出码 0，`gate-logs/u05-perf.log`）：
  - 环境：Intel i9-14900HX / 32 逻辑核 / 63.74GB / node v24.11.1 / chromium 161.0.8219.4 / vue 3.6.0-rc.20；基线来自 AMD Ryzen AI 9 365 / node v24.12.0（`tests/perf/baseline.json` 未修改）。
  - 独立运行 `gate-logs/u05-perf.log` 8 场景中位数（ms）：button-mount 11.3（基线 14）、button-update 7.6（15.3）、input-update 3.4（7.9）、table-render 49.3（68.5）、table-sort 54.6（110.7）、bubble-list 35.3（46.9）、streaming 35.2（42.5）、dialog-cycle 2.8（4.4）；全部低于基线，回归守卫 3/3 通过。
  - `verify:release` 非 e2e 串行复跑（`gate-logs/u05-verify-release-non-e2e.log`）8 场景中位数（ms）：button-mount 13.5、button-update 10.2、input-update 4.0、table-render 51.2、table-sort 71.6、bubble-list 31.6、streaming 29.6、dialog-cycle 2.8；同样全部低于基线，回归守卫 3/3 通过。
  - 说明：U04 期间共享机器高负载时曾出现 8 场景整体超阈值（含 6 个未改动组件），判定为环境噪声；本次低负载复测全部通过，未修改基线。建议 Lead 在集成环境复跑确认。
- **体积审计**（`tests/treeshake/size-audit.test.ts`，8/8 通过；minify 开启，tarball 消费侧，`apps/benchmark/results/size-audit.json` 不提交）：
  - plain：entry JS 37,275 B / gzip 14,640 B，CSS 0；
  - button-only：entry JS 45,977 / 17,657，CSS 9,456 / 1,995；
  - button+input：entry JS 65,823 / 24,374，CSS 13,127 / 2,568；
  - ui-full：entry JS 205,018 / 66,226，CSS 90,979 / 12,016；
  - ai-bubble：entry JS 170,351 / 67,300，CSS 10,305 / 2,225，异步 JS 10,705,175 / 1,954,845（shiki 仅异步 chunk）；
  - ai-full：entry JS 185,041 / 72,929，CSS 17,776 / 3,157，异步 JS 10,705,175 / 1,954,804；
  - 排序断言（plain < button-only < ui-full、button-only < button+input、ai-bubble < ai-full、非空产物 gzip < raw）全部通过；逐组件 35 UI + 6 AI 入口 JS/CSS 均存在。
- **构建幂等**：`pnpm build` 后 `git status --short` 与构建前一致（无生成产物 diff）；未新增依赖或运行时导入。

## 九、两轮评审发现与修复

### 第一轮：需求符合性

1. **发现**：既有消费夹具位于仓库内 `node_modules/.cache`，且子进程继承 Vitest 注入的 `NODE_PATH`；实测 `@fit-internal/theme` 可解析到 `packages/theme/src/index.ts`，不满足“独立消费项目须脱离 monorepo 的模块解析环境”。
   **修复**：消费项目迁至仓库外 `os.tmpdir()/fitui-consumer-cache`；新增 `consumerEnv()` 剥离 `NODE_PATH` 与 `VITEST*`；`types.test.ts` 增加真实 Node 子进程探针与隔离断言（仓库外、无 `extends`/`paths`、无 `workspace:`/`link:`/浮动版本、无 `@fit-internal`、realpath 在消费项目内）。
2. **发现**：缓存键未包含工具版本，安装失败未清理不完整缓存。
   **修复**：`computeConsumerDigest` 纳入 tarball 哈希、消费清单、静态文件与工具版本（node/pnpm/typescript/vue-tsc/vite/plugin-vue/vue/@types/node）；`ensureConsumerFixture` 安装前/失败后清理 `node_modules`/`pnpm-lock.yaml`/marker；`fixture.test.ts` 覆盖摘要敏感性、缓存命中/重装、失败清理。
3. **发现**：缺少统一根命令与发布门禁；`style-browser` 端口 5382 与任务卡 5385 不一致；`test:consumer` 需覆盖体积检查。
   **修复**：新增 5 个根命令；`tests/consumer/vitest.config.ts` 串行配置；`scripts/verify-release.mjs` 串行覆盖原有 verify 步骤 + 覆盖率 + 消费验证 + 文档检查 + 性能验收 + e2e/visual/a11y；`test:consumer` 追加 `size-audit` 体积检查；浏览器端口统一 `FIT_CONSUMER_BROWSER_PORT ?? 5385`。
4. **发现**：真实 tarball 消费侧缺少浏览器交互验收、41 组样式产物完整性检查、示例隔离性检查。
   **修复**：新增 `tests/consumer/styles.test.ts`、`tests/consumer/browser.test.ts`、`tests/consumer/types.test.ts`；扩展 `tests/package/examples.test.ts` 隔离/入口清单/无私有引用/严格类型检查断言；既有断言未削弱。
5. **发现**：Alpha.2 候选版本与 Changeset 未落地。
   **修复**：新增 `.changeset/alpha-2-consumer-acceptance.md`（两包 patch，pre 模式 alpha 下生成 `2.0.0-alpha.2` / `1.0.0-alpha.2`，保留独立版本线）；在临时 git 仓库模拟 `changeset version` 验证版本结果；未在任务中执行 `changeset version`/发布/tag/push。

### 第二轮：工程质量

1. **发现**：AI 交互测试点击提示词后鼠标悬停使 `.fit-ai-prompts__item` 背景变为 `color(srgb ...)`，计算样式断言脆弱（`gate-logs/u05-browser-first.log`）。
   **修复**：采集计算样式前 `page.mouse.move(0, 0)` 移开鼠标；UI/AI 两场景复跑通过。
2. **发现**：示例入口清单初版用 `readdirSync(dist/entries)` 平铺读取，而 Vite 输出为 `entries/<scope>/<component>/<name>.js` 嵌套目录，断言得到 `[]`。
   **修复**：新增递归 `listByExt` 并归一化相对路径；入口清单与 105 个示例 ID 完全一致。
3. **发现**：`types.test.ts` 初版在 `both` 场景按全部 `_entry_` 前缀计数（49 vs 39），且 AI 单独场景读取不存在的 `regression-core.ts`。
   **修复**：按 `ui`/`ai` 前缀分别计数；`regression-core.ts` 断言仅在 `hasUi` 时执行。
4. **发现**：`styles.test.ts` 残留未使用 `readFileSync` 导入，`pnpm lint` 报 1 error。
   **修复**：移除未使用导入；`pnpm lint` 0 warnings / 0 errors。
5. **发现**：`verify-release.mjs` 步骤标签含空格（`docs check:api`）导致 `--steps=` 逗号参数不便；`real-consumer.ts` 残留未使用 `readFileSync` 导入。
   **修复**：标签改为 `docs:check:api` / `docs:check:coverage`；移除未使用导入；`oxfmt` 格式化并通过 `format:check`。
6. **发现**：四个消费夹具重复实现安装/缓存逻辑，`style-browser` 重复实现浏览器/静态服务/样式采集。
   **修复**：抽取 `tests/package/consumer-fixture.ts` 与 `tests/package/browser-harness.ts`，统一复用；重构后 `test:package` 89、`test:treeshake` 37 全部通过。
7. **发现**：`browser.test.ts` UI 场景 `onSort` 的 `order` 参数类型为宽泛 `string`。
   **修复**：引入 `FitTableSortOrder` 类型并收窄签名；复跑 `test:consumer:styles` 14/14 通过。
8. **复核**：最终复跑 `pnpm lint`、`pnpm format:check`、`pnpm typecheck`、`pnpm test:consumer:types`（9）、`pnpm test:consumer:styles`（14）、`pnpm test:consumer`（35）、`pnpm verify:release -- --steps=...` 非 e2e 16 步、文档检查、性能验收与 Chromium `table-pagination`（3/3），全部通过。

## 十、遗留风险

1. **全量 e2e/visual/a11y 未执行**：`pnpm verify:release` 默认包含 `test:e2e`（3 浏览器 × 4 视口 = 12 项目）、`test:visual`、`test:a11y`；全量 e2e 约 1.8h，且本机未安装 Playwright firefox/webkit 浏览器（仅 chromium-1260 / headless shell / ffmpeg-1013）。本次已执行全部非 e2e 步骤（16 步 PASS）与 Chromium `table-pagination` 3/3；Lead 在集成环境安装浏览器后应执行默认全量 `pnpm verify:release`。
2. **性能基线环境不一致**：`tests/perf/baseline.json` 来自 AMD Ryzen AI 9 365 / node v24.12.0，本机为 Intel i9-14900HX / node v24.11.1；本次低负载复测 8 场景全部通过，但 U04 期间高负载曾整体超阈值。未修改基线，建议 Lead 在与基线一致或稳定负载环境复跑 `pnpm test:perf`。
3. **消费缓存位置**：消费项目默认位于 `os.tmpdir()/fitui-consumer-cache`（仓库外，避免 monorepo 解析泄漏）；首次运行需网络/registry 安装依赖（`--prefer-offline` 优先使用 pnpm store），离线且缓存为空时会失败；可用 `FIT_CONSUMER_CACHE_DIR` 指定缓存目录。
4. **`verify:release` 失败即停**：与既有 `verify.mjs` 一致，任一步失败立即停止并输出汇总（未执行步骤标 `SKIP`）；若 `test:perf` 因环境失败，后续 e2e/visual/a11y 不会执行；可用 `--steps=` 分步定位。
5. **Changeset 本地候选未应用**：`.changeset/config.json` 的 `baseBranch` 为 `fit2/integration`（本地不存在该分支），`changeset status` 在任务分支会因找不到分叉点失败；实际版本变更由 Lead 在集成分支执行 `pnpm exec changeset version` 后统一处理。候选版本：Core `2.0.0-alpha.2`、AI `1.0.0-alpha.2`。
6. **示例数量下限**：`examples.test.ts` 断言自动发现示例数 `>=105`（Alpha.2 基线，不设上限）；新增示例自动纳入，若删除既有示例会失败（符合验收目标）。
7. **既有条件跳过**：`tests/e2e/mobile/q04-mobile.spec.ts` 存在既有视口条件 `test.skip`（非本次新增）；本次新增测试无跳过。

## 十一、提交记录

| SHA | 提交 |
| --- | --- |
| `a231c07` | `test(consumer): 建立真实发布包独立消费验收体系`（消费夹具基础设施、`tests/consumer` 验收套件、`scripts/verify-release.mjs`、根命令、Alpha.2 Changeset） |
| 本报告提交（分支 tip） | `docs(report): 添加 U05 交付报告` |

## 十二、状态

`READY_FOR_REVIEW`

- 已完成：真实 tarball 独立消费验收体系（类型/样式/示例/浏览器交互/体积）、5 个根命令、`verify:release` 串行门禁、Alpha.2 本地候选 Changeset、两轮评审与修复。
- 待 Lead 决策/执行：默认全量 `pnpm verify:release`（含 e2e/visual/a11y，需安装 firefox/webkit 并预留约 1.8h）；按验收结果执行 `pnpm exec changeset version` 将两包版本更新为 `2.0.0-alpha.2` / `1.0.0-alpha.2`；合并到 `fit2/u00-integration`（本任务未合并、未推送、未发布、未打 tag）。
