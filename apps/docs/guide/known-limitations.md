# 已知限制

本页如实列出 FitUI 2.0 RC.1 的未交付项、兼容范围边界、性能与环境依赖以及参考应用限制。
每项结论均可追溯到仓库内报告与实测证据（下文以 `reports/...` 指代
`docs/superpowers/reports/...`）；未验证项不会以「应该可用」表述。

## 未交付组件（BACKLOG）

- **B07 FitTree 树形控件、B08 FitTreeSelect 树形选择、B09 FitCascader 级联选择、
  B10 FitLayout 布局**：优先级 P2，RC.1 保持 `BACKLOG` 未交付。Beta.2 的 C15 订单管理参考应用
  需求验证不依赖树形 / 级联 / 布局组件，默认保持 BACKLOG，由项目负责人决定是否另起批次。
  当前基础包 manifest 为 41 组件（不含这 4 个），API 冻结基线、文档与包导出子路径同样不包含。
  证据：`docs/superpowers/tasks/TASKS.md`、`docs/superpowers/PROGRESS.md`、
  `reports/beta1-acceptance.md`、`reports/beta2-acceptance.md`、`reports/beta3-acceptance.md`。

## 运行时与发布状态

- **Vue 3.6 预发布运行时**：两个包均声明 `vue: ^3.6.0-rc.20`（冻结参考 3.6.0-rc.20），
  依赖 Vapor 模式；上游 Vue 3.6 仍处预发布阶段，正式版兼容性以公开发布时说明为准。
- **仅本地候选版本**：RC.1 候选版本号为 `2.0.0-rc.1`（`@geniusmanyxh/fit-ui`）与
  `1.0.0-rc.1`（`@geniusmanyxh/fit-ai`），由 changesets 落盘；**不发布 npm、不打正式 tag、
  不部署**，正式公开发布由项目负责人另行决定。详见[更新日志](/changelog/)。
- **仅 ESM**：包产物无 `require` 条件，CJS `require(...)` 不可用。
- **图标数据须自备**：`@fit-internal/icons` 为私有包不发布，2.0.0 不提供公开图标数据集
  （是否发布留待 2.0 后 minor 版本决策，见 `reports/R01-report.md` 立案）；业务通过
  `FitIconData` 对象或 `registerIcons` 注册表自行提供图标（见[从 1.x 迁移](/guide/migration#图标消费方式)）。

## 浏览器兼容范围

以下为 R07 实测结论（`reports/RC-compatibility-matrix.md`，2026-12-31，Windows 11，
Node v24.11.1，pnpm 10.27.0；Playwright 1.66.1：Chromium 161.0.8219.4、Firefox 162.0.1、
WebKit 27.2；12 项目 = Chromium / Firefox / WebKit × 四档视口）：

| 范围                         | 实测结果                                                                                                                                                                                                                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Chromium 全量 e2e            | **1492 通过 / 36 跳过 / 0 失败**（跳过为 `q04-mobile` 在非 mobile-390 视口按设计跳过；测试修复后全量回归复跑同为 1492 / 36 / 0）                                                                                                                                                                 |
| Chromium 视觉                | **169 通过 / 0 失败**（`visual-chromium`，1440×900，明 / 暗两主题）                                                                                                                                                                                                                              |
| Chromium 无障碍              | **514 通过 / 2 失败**（`a11y-chromium`；2 项为既有外部 URL 环境问题，见下）                                                                                                                                                                                                                      |
| Firefox / WebKit 12 项目 e2e | 首跑 **4458 通过 / 18 失败 / 108 跳过**（跳过为 `q04-mobile` 在 9 个非 mobile-390 项目按设计跳过）；18 项中 14 项为测试基础设施跨引擎 / 时序问题（R07 最小修复，定向 12 项目 48/48 通过 + WebKit tablet-768 重复 5 次 10/10 通过），4 项为 Firefox `FitTimePicker` 产品缺陷（R07F 已修复，见下） |
| Firefox `FitTimePicker` 修复 | R07F 为三列 `.fit-time-picker__list` 容器增加 `tabindex="-1"`（保留 `role="listbox"`、可编程聚焦与 roving tabindex，不改公开 API 与文档契约）；b03 e2e 12 项目 **84 通过 / 0 失败**、visual b03 4/4（基准零改动）、a11y b03 11/11                                                                |
| 修复后 12 项目全量           | **未重跑**：修复后以「4 个修复用例 × 12 项目定向复跑 48/48」+「WebKit tablet-768 重复 5 次 10/10」+「Chromium 全量回归 1492 / 36 / 0」+「b03 × 12 项目 84/84」验证；按修复结果推算全量应为 4472 通过 / 0 失败 / 108 跳过，但该数字**未作为实测结果宣称**                                         |

已知问题与未覆盖项：

- **无障碍既有环境失败 2 项（已修复）**：`q04-core` 的 `avatar/fallback` 明暗 2 例曾依赖外部 URL
  （`https://invalid.example.com/broken.png`）在 5s 内 404 回退；本机网络环境下 5s 内未失败，
  `img` 数量未归零导致超时。现示例已改用同源确定性失败资源 `/fit-avatar-missing.png`
  （Playwright 同源 `route.fulfill` 404 夹具），不再依赖外部 DNS，明暗两例复跑通过。
- **Firefox / WebKit 不覆盖视觉与无障碍**：Playwright 配置仅定义 `visual-chromium` 与
  `a11y-chromium` 两个项目；CI `fit2-nightly` 的 `test:visual` / `test:a11y` 同样只跑 Chromium。
  因此 Firefox / WebKit 的截图基准与 axe 扫描属于「本机与 CI 均未覆盖」的范围边界。
- **全量 12 项目耗时约 3.1 小时**（Chromium 约 25.5 分钟，Firefox / WebKit 约 2.5 小时）；
  机器负载高时真实时间敏感用例更易抖动，R07 已将相关用例改为确定性时钟控制。
- **共享浏览器目录**：`%LOCALAPPDATA%/ms-playwright` 可能同时存在其他项目遗留的旧 revision
  目录；Playwright 1.66.1 按精确 revision 使用 1260 / 1589 / 2413。若其他项目改动共享目录
  影响复现，可按 `pnpm --filter @fit-internal/testing exec playwright install chromium firefox webkit`
  恢复。
- **工具链偏差记录**：实测 Node v24.11.1 符合「Node 24」大版本冻结口径；ADR-001 记录的
  24.12.0 为性能基线环境，存在 patch 偏差；其余冻结依赖逐项精确命中。
- **文档预览端口**：仓库 docs e2e spec 固定使用 5356 / 5358 / 5359 / 5379
  （D03/D04/D05/R01/Q04 既有约定），不读取外部端口环境变量；实际运行无端口冲突。

## 响应式与视口范围

- **四档视口**：浏览器验收固定覆盖 desktop-1440（1440×900）、laptop-1280（1280×800）、
  tablet-768（768×1024）、mobile-390（390×844）；其他尺寸断点未纳入 e2e / 视觉 / 无障碍门禁。
  （FitGrid 等组件内部另有 `sm 640 / md 768 / lg 1024 / xl 1280px` 的 CSS 媒体查询断点，
  属于组件布局契约，与测试视口矩阵不是同一概念。）
- **视觉基准范围**：固定 1440×900、明 / 暗两主题（170 个 PNG 基准）；无 1280 / 768 / 390
  视觉基准，docs 文档站无视觉基准。

## Table 浅层响应式

- `FitTable` 以浅响应式消费 `data`（内部 `shallowRef`），通过**替换数组引用**触发更新，
  不做整份数据的深层 reactive 转换。**不支持**原地修改字段（如 `rows.value[0].name = '新值'`）
  与 `rows.value.push(row)`，这类修改不会触发界面更新；请使用 `rows.value = rows.value.map(...)`
  或 `[...rows.value, row]` 等整体替换写法。
- 当前行与选中集合按稳定行键（`rowKey`）管理；仅行内容刷新且主键集合不变时静默更新引用，
  切换查询条件时由业务调用 `clearSelection()` 明确重置选择范围。
- 详见 [FitTable 表格](/components/table)的「数据更新契约」与[从 1.x 迁移](/guide/migration)。

## 性能基准与环境依赖

- **固定基线环境**：`tests/perf/baseline.json` 来自 AMD Ryzen AI 9 365 w/ Radeon 880M /
  20 逻辑核 / Node v24.12.0 / Chromium 161.0.8219.4 / Vue 3.6.0-rc.20；
  `tests/perf/scenarios-baseline.json` 的新场景基线来自 Intel i9-14900HX（E03 报告）。
  本机实测环境为 Intel i9-14900HX / Node v24.11.1，与基线环境存在 CPU 与 Node patch 差异。
- **`test:perf` / `test:perf:scenarios` 对机器负载敏感**：高负载下可能出现整机偏移导致失败。
  Beta.1 验收首轮 perf / scenarios 在高负载下失败，空闲复跑 40/40、3/3 通过；Beta.3 A09
  线程运行期间机器高负载（Trae CN 86–95%、MsMpEng 约 228%）导致 perf / scenarios 失败，
  Lead 在空闲集成 tip 复跑 40/40、3/3 通过（`controlMedian` 2.2–2.4ms）。判定性能回归前
  应在空闲环境复跑并对照局部负载归一化，不因环境噪声刷新基线。
- **跨设备偏移**：新场景基线来自 Intel i9-14900HX，固定设备 runner 若硬件不同，首次运行可能
  整体偏移（局部对照归一化可抵消整机差异，逐场景门槛需在固定设备复核）。
- 所有性能数字（包括下文 Markdown / BubbleList 基准）依赖上述固定环境与脚本，不代表所有设备。

## Beta.3（AI 组件）已知限制

- **巨大单块代码块 / 表格尾部全量重解析**：单个持续增长的巨大代码块或表格在尾部追加时仍需
  整块重解析（`parsedChars` 占比 99.9%，见 A07 报告四数据集测量）；本轮不做块内 token 级增量
  以换取与完整解析的严格等价，更新耗时通过稳定前缀缓存、同帧合并与未变代码块不重复高亮优化。
  证据：`reports/A07-report.md`、`reports/beta3-acceptance.md` §3.2 / §六。
- **BubbleList 3000 条并发流式 + 滚动掉帧**：可变高度消息下，3000 条消息同时流式增量并滚动时
  平均帧耗时 **25.55ms**、最大 **283.3ms**（中位数 26.11ms），超过 16.7ms 帧预算；纯滚动
  1000 / 3000 条稳定 16.67ms/帧（60fps）。**本轮不引入虚拟列表**（完整 `role="log"` 语义、
  读屏全量播报、键盘可达、稳定 key、历史 prepend 锚定与既有性能场景均依赖完整 DOM）；建议长会话
  启用 `hasMore` 历史分页控制 DOM 规模，必要时启用 `renderBatchSize` 分批渲染，虚拟列表留作
  后续显式 opt-in 能力。证据：`reports/A08-report.md`、`reports/beta3-acceptance.md` §3.3 / §六、
  [FitAiBubbleList 文档](/ai/bubble-list)。
- **`FitAiBubbleListLocaleMessages` 新增 4 个必需文案键**：`loadHistory` / `loadingHistory` /
  `historyError` / `retryHistory`。内置 `zh-CN` / `en-US` 字典已包含，运行时配置兼容；若外部代码
  直接构造该导出接口的自定义字典对象，需补齐这 4 个键（类型层面提示；当前无自定义文案注入 API）。
  证据：`reports/A08-report.md`、`reports/beta3-acceptance.md` §五 / §六。
- **`FitAiAttachments.removable` 默认 `false`**：需要显示移除按钮时显式传入 `removable`
  （ADR-012 已勘误）。证据：`reports/A04-report.md`、`reports/beta3-acceptance.md` §二 / §五。
- **首屏 JS gzip +1751B（+2.6%）**：Markdown 优化新增缓存 / 调度 / 增量模块，首屏入口 chunk
  gzip 由 67,077B 增至 68,828B（raw 168,458 → 173,969B），未做懒加载拆分；首次高亮 4 文件不变
  （+9B gzip），全部异步 329 JS / 0 CSS 不变（+23B gzip 噪声）。Captain 已接受该体积变化。
  证据：`reports/A07-report.md`、`reports/beta3-acceptance.md` §3.2 / §五。
- **AI 组件全部受控**：组件只负责渲染与交互事件，模型请求与流式数据由业务侧负责；组件本身
  不发起模型请求。

## 参考应用与工具链限制

- **`apps/migration-example/` 配置加载器（Vite 8 弃用警告）**：工作区
  `@geniusmanyxh/fit-ui/vite` 指向源码 TS 入口且内部相对导入省略扩展名，Vite 8 默认配置加载器
  无法解析，因此应用 `dev` / `build` / `preview` 脚本使用 `--configLoader runner`；Vite 8.4.5
  每次启动输出「`runner` config loader is deprecated and will be removed in Vite 9」弃用警告。
  发布 tarball 的 `dist/vite.js` 可直接使用默认加载器（消费夹具按默认 `vite build` 验证）。
  Vite 9 前需调整工作区导出或应用配置方式。证据：`reports/R05-report.md` §十一、
  [迁移参考应用](/guide/migration-example)。
- **公开包非运行时残留（R03 包审计）**：
  - tarball 的 dist 注释保留 `@fit-internal/` 说明文字：ui **59 处 / 56 文件**、ai **18 处 /
    16 文件**，全部位于 CSS / JS / `.d.ts` 注释（主题聚合说明、图标内联说明、
    `component.meta.d.ts` 契约注释）；去除注释后实际 `import` / `export` / `require` /
    `@import` / `url()` 模块引用为 **0**，`workspace:` 字符串为 **0**。
  - packed manifest 的 `devDependencies` 保留内部包名（`@fit-internal/composables` /
    `@fit-internal/theme`，pnpm 重写为 `0.0.0`）：属 dev-only 元数据，消费侧安装忽略，
    **无运行时依赖**；`dependencies` / `peerDependencies` 无私有包。
  - 证据：`reports/R03-report.md` §三 / §5.3 / §十。
- **参考应用的本地模拟边界**：
  - [AI 工作台参考应用](/ai/workspace-example)（`apps/ai-workspace-example/`）使用现有 14 个
    AI 组件，全部数据在浏览器内存中生成、不持久化（刷新后恢复种子数据）；模拟流与附件上传为
    本地计时器实现，不代表真实模型或上传服务的性能与协议；来源外链指向 `fitui.example.com`
    样例域名；不请求任何外部网络或模型 API，无需 API Key。
  - [订单管理参考应用](/guide/reference-app)（`apps/admin-example/`）与
    [迁移参考应用](/guide/migration-example)（`apps/migration-example/`）同样不发起真实网络请求，
    使用本地种子与模拟异步（延迟、一次性失败、乱序响应等），不代表真实后端集成。
- **文档站与演示**：文档站自身是 VitePress（VDOM、Vue 3.5）独立运行时，与 Vapor 应用隔离；
  组件演示经 iframe 嵌入 Playground 并走 `postMessage` 协议。docs 无视觉基准；无障碍审计
  覆盖关键页明暗主题（首页、快速开始、基础组件总览、Button 文档页、AI 组件总览、主题编辑器、
  组件状态矩阵，R08 追加常见问题与已知限制页）。

## 其他组件能力边界

以下来自 Beta.1 / Beta.2 阶段验收遗留项（`reports/beta1-acceptance.md` §四、
`reports/beta2-acceptance.md` §四），不属于缺陷但迁移或选型时需知悉：

- **日期 / 时间组件输入语义**：`FitDatePicker` / `FitDateRangePicker` / `FitTimePicker` 为
  「按钮触发器 + 浮层」交互，不提供可键入文本输入框；非法受控值按空值展示或拒绝。
- **`FitUpload` 上传中表单提交**：Form 无内置阻止逻辑，业务需通过自定义规则检查
  `status === 'uploading'` 拒绝提交。
- **Form 校验失败后的自动滚动 / 聚焦时机**：`validate()` 失败后的滚动 / 聚焦在下一个宏任务
  （`setTimeout(0)`，可取消）执行；显式 `scrollToField()` 仍同步。
- **`FitGrid` 样式体积**：`grid/style.css` 原始 24,234B / gzip 2,846B（360 条响应式类规则）；
  如需缩小原始体积可后续评估 CSS 变量 + 媒体查询方案。
- **SSR 未在 RC.1 验证范围**：RC.1 为浏览器端 Vapor 组件库，浏览器矩阵只覆盖 Chromium /
  Firefox / WebKit；部分能力对无 `window` / `document` 环境做了守卫，但未提供或验证完整 SSR
  渲染方案（详见[常见问题](/guide/faq#ssr-与构建问题)）。

相关文档：[常见问题](/guide/faq)、[从 1.x 迁移](/guide/migration)、[更新日志](/changelog/)。
