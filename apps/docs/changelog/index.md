# 更新日志

本页按版本记录 `@geniusmanyxh/fit-ui` 与 `@geniusmanyxh/fit-ai` 的变更。
版本管理使用 [Changesets](https://github.com/changesets/changesets)，
两个公开包独立维护版本线，AI 包显式声明兼容的 Core 版本范围。

## 版本策略（计划 16.2）

```text
@geniusmanyxh/fit-ui
    2.0.0-alpha.1 → 2.0.0-alpha.N → 2.0.0-beta.1 → 2.0.0-rc.1 → 2.0.0

@geniusmanyxh/fit-ai
    1.0.0-alpha.1 → 1.0.0-alpha.N → 1.0.0-beta.1 → 1.0.0-rc.1 → 1.0.0
```

::: warning Vue 3.6 预发布说明
Vue 3.6 仍处于预发布阶段，现阶段仅交付本地发布候选版本（不发布 npm），
并明确标注上游版本要求 `vue: ^3.6.0-rc.20`；正式公开发布由项目负责人另行决定。
:::

::: info fit-ai 版本线对齐（已裁决执行）
fit-ai 采用独立 `1.0.0` 版本线：`packages/ai/package.json` 版本号已调整为
`1.0.0-alpha.0`（Changesets 预发布 bump 产出 `1.0.0-alpha.1`），并以
**可选 peerDependency** 显式声明兼容的 Core 版本范围：
`@geniusmanyxh/fit-ui`（仓库内 `workspace:^`，发布时自动转为对应
`^2.0.0-alpha.N` 范围；`peerDependenciesMeta.optional`，不引入运行时依赖，
AI 与 Core 的隔离不变）。裁决依据见
`docs/superpowers/reports/R01-report.md` §5.2（仓库内报告）。
:::

## 2.0.0-rc.1 / 1.0.0-rc.1（本地候选，未发布 npm，2026-12-31）

RC.1 本地发布候选版本：整合 Beta.1（基础组件能力补齐 B01–B06）、Beta.2（企业级核心组件增强
C12–C16）与 Beta.3（AI 组件体系升级 A04–A09），并完成 API 冻结、公开包审计、1.x 迁移核对、
迁移参考应用、工具链与浏览器兼容矩阵、Firefox TimePicker 修复与升级文档。包版本号由 changesets
落盘为 `@geniusmanyxh/fit-ui@2.0.0-rc.1` 与 `@geniusmanyxh/fit-ai@1.0.0-rc.1`。

### 基础组件（@geniusmanyxh/fit-ui，2.0.0-rc.1）

- **新增组件（Beta.1 B01–B06）**：`FitDatePicker`、`FitDateRangePicker`、`FitTimePicker`、
  `FitUpload`、`FitSpace`、`FitGrid` / `FitGridItem`（6 个组件目录 / 7 个新导出）。日期 / 时间组件
  采用本地日历值（`YYYY-MM-DD` / `HH:mm:ss`，禁止 UTC 转换、不绑定第三方日期库），支持禁用日期 /
  时间、快捷预设、步长与时间限制；`FitUpload` 支持拖拽、多选、进度、取消、重试与 `AbortSignal`
  迟到响应丢弃；`FitSpace` 支持水平 / 垂直间距、换行与对齐；`FitGrid` 支持响应式断点
  （sm 640 / md 768 / lg 1024 / xl 1280px）、跨列与间距。基础组件 35 → 41（manifest 41 组件 /
  89 导出子路径）。
- **FitTable 企业级能力（Beta.2 C12）**：`remoteSort` + `sort-change`（`FitTableSortState | null`）、
  受控 `selectedRowKeys` 跨页选择、列 `fixed: 'left' | 'right'`、列宽调整 `resizable` +
  `column-resize`、树形数据 `tree`（懒加载）、虚拟滚动 `virtual` / `rowHeight`、行展开
  `type: 'expand'` + `#expand`、列配置 `hidden` / `setColumnVisible` / `setColumnOrder`、
  泛型类型（`FitTableColumn<Row>` / `FitTableProps<Row>` 等）；新增能力默认关闭或增量，
  不改变既有默认行为。
- **FitForm 表单能力（Beta.2 C13）**：嵌套字段路径与数组字段（`user.address.city`、
  `items.0.name`，原型路径保护）、动态规则函数、`dependencies` 关联校验、异步 validator 竞态保护、
  `validateField` / `clearValidate` / `resetFields` / `scrollToField`、提交失败定位首个错误字段
  （滚动 / 聚焦延迟到可取消的 `setTimeout(0)`）、Dialog / Drawer 联动与 Form / FormItem `readonly`
  上下文。
- **FitSelect 增强（Beta.2 C14）**：`remote` + `search`（IME 组合保护，重置发 `search('')`）、
  `loading` / `error` / `errorText` / `retry`、`readonly`（继承 Form 只读上下文）、`virtual` /
  `optionHeight`、`#option` / `#selected` / `#empty` / `#error` 插槽、已选值标签缓存（未知值回退
  `String(value)`，1.x 为空串）、`maxTagCount` + `+M`。
- **性能回归修复（Beta.2 C16）**：恢复 C12 / C13 / C14 默认路径性能（FitTable 按需列宽测量与列级
  元数据、FitSelect 双分支与 entry 复用、FitForm 可取消延迟滚动与线性首错查找等）；不修改性能基线。
- **Firefox TimePicker 修复（R07F）**：三列 `.fit-time-picker__list` 容器增加 `tabindex="-1"`，
  修正 Firefox 下 Tab 焦点顺序多出可滚动容器停靠点的问题（保留 `role="listbox"`、可编程聚焦与
  roving tabindex，不改公开 API 与文档契约）；`b03` e2e 12 项目 84 通过 / 0 失败、visual b03 4/4、
  a11y b03 11/11。
- **订单管理参考应用（Beta.2 C15）**：新增 `apps/admin-example/`（`@fit-apps/admin-example`），
  覆盖订单列表、远程客户搜索、服务端排序、跨页勾选、批量操作、Drawer 编辑、附件上传、模拟控制与
  异常态；不引入路由或状态库，不发起真实网络请求。
- **兼容性说明**：Beta.1 / Beta.2 新增能力均为默认关闭或增量，未新增 1.x → 2.0 破坏性编号；
  公开示例 148 → 174（含 Beta.3 AI 示例），参考应用共 6 个（playground、component-gallery、docs、
  admin-example、ai-workspace-example、migration-example）。

### AI 组件（@geniusmanyxh/fit-ai，1.0.0-rc.1）

- **新增 8 个 AI 组件（Beta.3 A04–A06）**：`FitAiActions`（复制 / 重试 / 反馈 / 自定义操作）、
  `FitAiSources`（来源引用与安全 URL 校验）、`FitAiAttachments`（附件展示 / 状态 / 移除，
  `removable` 默认 `false`）、`FitAiConversations`（历史会话 / 分组 / 重命名）、`FitAiWelcome`
  （空会话欢迎区）、`FitAiSuggestion`（后续问题与推荐操作）、`FitAiThinking`（思考进度与摘要）、
  `FitAiToolCall`（工具调用状态与结果）。AI 组件 6 → 14（含 `FitAiConfigProvider` 共 15 个组件
  导出；manifest 14 组件 / 35 导出子路径）；既有 7 个 AI 组件公开 API 变更 0 项。
- **FitAiMarkdown 性能优化（Beta.3 A07，方案 §7.3）**：同帧合并（rAF + `setTimeout(16)` 回退）、
  稳定块缓存（LRU 128 条 / 128KiB）、尾部增量 + 回退完整解析、未变代码块不重复高亮 + 同批去重、
  Shiki 动态加载（纯文本页 0 请求）；`stream-plain` 47→8.3ms（-82.3%）、`stream-mixed`
  70.3→42.6ms（-39.4%）、`update-*` -75%～-87.5%，增量与完整解析逐步等价；首屏 JS gzip
  67,077→68,828B（+1751B，+2.6%）。
- **FitAiBubbleList 长会话优化（Beta.3 A08，方案 §7.4）**：`hasMore` / `loadingHistory` /
  `historyError` / `historyThreshold=48` / `load-history` 向上加载历史（防重复、失败重试）、
  prepend 阅读位置保持（锚定偏差 8080px → 0）、上滚暂停跟随与回底恢复、opt-in `renderBatchSize`
  分批渲染、可变高度测量；本轮不引入虚拟列表。
- **AI 工作台参考应用（Beta.3 A09，方案 §7.5）**：新增 `apps/ai-workspace-example/`，使用全部
  14 个 AI 组件与本地模拟流式服务，覆盖会话管理、欢迎区、附件、流式回答 / 停止 / 失败重试、
  Markdown 与来源引用、历史消息分页与阅读位置保持、会话隔离与乱序丢弃、输入区状态、明暗主题与
  四档视口。

### 破坏性变更与迁移指引

本次为 **major 破坏性升级**：环境与分发、全局 API 约定与组件级 API 共 **61 项**有效破坏性变更
（编号 BC-01 ~ BC-62，BC-34 经订正撤销、编号保留不重排）；Beta.1 / Beta.2 新增能力未新增 BC 编号。

- 迁移步骤、43 个公开导出逐一映射与逐项代码对照：[从 1.x 迁移](/guide/migration)。
- 已知破坏性变更速览：[迁移指南 · 已知破坏性变更](/guide/migration#已知破坏性变更)。
- RC.1 核对结论与 R01 勘误（43 导出：等价 4 / 改名 0 / 破坏替代 39 / 移除 0；332 旧测试：241 等价 /
  50 改名 / 41 破坏替代；Select `remote`/`loading` 由 C14 重新提供、`expose sort` 旧行为、
  Breadcrumb 可选 `router` prop、CheckboxGroup / RadioGroup `label`/`validateEvent` 移除、
  Select 未知值回退 `String(value)` 等）：[迁移指南 · RC.1 核对结论与 R01 勘误](/guide/migration#rc-1-核对结论与-r01-勘误)。
- 可运行迁移示例：[迁移参考应用](/guide/migration-example)；订单管理与 AI 工作台参考应用见
  [订单管理参考应用](/guide/reference-app)与 [AI 工作台参考应用](/ai/workspace-example)。
- 完整清单与审计（仓库内报告）：`docs/superpowers/reports/R01-breaking-changes.md`、
  `docs/superpowers/reports/Q01-migration-matrix.md`、`docs/superpowers/reports/RC-migration-audit.md`。

### 已知限制与 RC.1 验证

- 已知限制（未交付组件 B07–B10、浏览器兼容矩阵、四档视口、Table 浅层响应式、性能基线环境依赖、
  Beta.3 已知限制、Vite 配置加载器弃用警告、包审计非运行时残留、参考应用本地模拟边界）：
  [已知限制](/guide/known-limitations)；常见问题见[常见问题](/guide/faq)。
- RC.1 文档与验证：升级指南、常见问题、已知限制与更新日志；迁移参考应用
  `apps/migration-example/` 与 `guide/migration-example.md`；公开 API 冻结基线
  `pnpm check:api-freeze`（ui 55 组件 / 179 类型 / 89 子路径 / 80 公开值；ai 15 组件 / 37 类型 /
  35 子路径 / 19 公开值）；公开包审计（R03：ui 41 组件 / 89 子路径 / 134 目标，ai 14 / 35 / 53，
  无修复项）；迁移核对（R04：43/43 导出、332/332 旧测试闭环）；工具链与浏览器兼容矩阵（R07：
  Chromium 全量 e2e 1492 通过 / 36 跳过 / 0 失败、visual 169、a11y 514 通过 / 2 既有外部 URL
  环境问题；Firefox / WebKit 12 项目首跑 4458 通过 / 18 失败 / 108 跳过，14 项测试基础设施修复
  已于 R07 完成，4 项 Firefox TimePicker 缺陷由 R07F 修复，修复后未重跑 12 项目全量）。

## 2.0.0-alpha.2（本地候选，未发布 npm）

发布质量修复版本：集中解决真实消费项目中的声明、样式、示例与 Table 状态问题。

### 基础组件（@geniusmanyxh/fit-ui，2.0.0-alpha.2）

- **发布声明自包含**：构建期生成包内公共类型模块（`FitSize` / `FitColor` / `FitVariant` /
  `FitThemeMode` / `FitResolvedTheme` / `FitTeleportProps` 从 Core 根入口公开），发布 `.d.ts`
  不再引用私有内部包；独立消费 `strict + skipLibCheck: false` 下 `vue-tsc --noEmit` 零错误。
- **按需样式契约**：组件子路径（如 `@geniusmanyxh/fit-ui/button`）自动加载公共主题、自身及
  依赖组件样式（如 `FitTable` 自动带上 `FitCheckbox` / `FitEmpty` / `FitLoading` 样式）；
  Vapor 自动导入插件同样自动关联；根入口命名导入需配合 `@geniusmanyxh/fit-ui/style`；
  `/theme` 仅公共主题令牌。
- **文档示例可复制**：全部公开示例由构建期转换为公开子路径与公开类型入口，DemoFrame 展示与
  复制共用同一份转换结果；示例独立构建与严格类型检查通过。
- **FitTable 状态管理**：当前行与选中集合按稳定行键管理（同主键刷新保持高亮/选中、跨页选择
  保留、重复选中幂等、事件载荷最新原始引用）；明确 `shallowRef` 数组替换数据更新契约。
- **文档质量**：`check:api` 零差异、`check:coverage` 无缺页；`FitProgress` 补充 `ariaLabel` 说明。

### AI 组件（@geniusmanyxh/fit-ai，1.0.0-alpha.2）

- 保持独立版本线与 Core 隔离；6 组 AI 组件按需样式与公开示例独立消费通过。

### 验收工具

- 新增根命令 `test:consumer:types` / `test:consumer:styles` / `test:consumer:examples` /
  `test:consumer` / `verify:release`，覆盖真实 tarball 独立消费、浏览器渲染与交互、文档检查与性能验收。

## 2.0.0-alpha.1（本地候选，未发布 npm）

FitUI 2.0 架构升级首个 alpha 候选：Vue Vapor / Vite 8 / 深海青设计系统，
基础组件与 AI 组件拆分为两个独立包。

### 基础组件（@geniusmanyxh/fit-ui）

- **渲染架构**：全面迁移 Vue 3.6 Vapor（`createVaporApp` +
  `<script setup vapor>`），VDOM 互操作见 [Vapor 指南](/guide/vapor)。
- **组件迁移**：43 个 1.x 公开导出全部改名迁移为 `Fit*`（特例
  `FModal`→`FitDialog`、`FToolTip`→`FitTooltip`），逐项结果见
  [公开导出覆盖核对表](/guide/migration#公开导出覆盖核对表-43-项)。
- **设计系统**：深海青设计令牌 `--fit-*`，类名 `.fit-*`（BEM + `is-*`），
  明暗切换 `[data-fit-theme]`，全局配置统一 `FitConfigProvider`。
- **API 词表**：语义色 `type`→`color`、视觉变体 `variant`、尺寸 `sm/md/lg`。
- **按需消费**：仅 ESM；组件样式自动关联（子路径 `style.css` + 自动导入
  插件 / `FitUIResolver`）；主题显式引入 `@geniusmanyxh/fit-ui/theme`。
- **图标**：`FitIconData` 结构化对象 / `registerIcons` 注册表，内联 SVG。
- **全局反馈**：`useMessage` / `useNotification` + 宿主组件，`vLoading`
  函数指令。

### AI 组件（@geniusmanyxh/fit-ai，1.0.0-alpha.1）

- 独立包首发：`FitAiBubble` / `FitAiBubbleList` / `FitAiChat` /
  `FitAiMarkdown` / `FitAiPrompts` / `FitAiSender` 六个组件，Vapor 全新实现。
- 与 Core 隔离：零 `@geniusmanyxh/fit-ui` 运行时依赖；markdown-it 按需、
  shiki 仅异步 chunk；`FitAiResolver` 与 `FitUIResolver` 白名单互相隔离。
- 主题令牌与 Core 共享 `--fit-*` 深海青设计系统。

### 破坏性变更

本次为 **major 破坏性升级**：环境与分发（Vapor / ESM / 双包 / 样式消费）、
全局 API 约定（命名 / 词表 / 类名 / 变量）与组件级 API 共 **61 项**破坏性变更
（编号 BC-01 ~ BC-62，其中 BC-34 经订正撤销，编号保留不重排）。

- 迁移步骤与逐项代码对照：[从 1.x 迁移](/guide/migration)。
- 已知破坏性变更速览：[迁移指南 · 已知破坏性变更](/guide/migration#已知破坏性变更)。
- 完整清单（逐项编号 + 旧→新对照 + 来源引用）：
  `docs/superpowers/reports/R01-breaking-changes.md`（仓库内报告）。
- 用例级权威审计（332 条旧用例全闭环）：
  `docs/superpowers/reports/Q01-migration-matrix.md`（仓库内报告）。
