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
