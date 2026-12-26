# ADR-007 — Alpha.2 发布质量契约（样式 / 声明 / Table 数据 / 阶段验收）

- 状态：Accepted（Lead，2026-12-27，Alpha.2 启动）
- 前置：ADR-001（工具链）、ADR-002（meta/主题契约）、ADR-003（DemoFrame 协议）、
  ADR-004（生成产物/端口/协同）、ADR-005（浮层/队列纪律）、ADR-006（AI 契约）
- 适用：U00–U05（Alpha.2）；后续阶段沿用本 ADR 的样式与声明契约
- 方案基准：`docs/superpowers/plans/fitui-2.0-upgrade-plan.md`；基准提交 `625a4a4`（dev-vite8）

## 1. 样式契约（冻结）

| 使用方式 | 样式行为 | 定位 |
|---|---|---|
| `/button` 等组件子路径 | 自动加载主题、自身及依赖组件样式 | 默认推荐 |
| Vapor 自动导入插件 | 自动加载对应组件及依赖样式 | 推荐 |
| 包根命名导入 + `/style` | 全量样式 | 手动导入 |
| `/full` | 全量注册及全量样式 | 全量安装 |
| `/theme` | 仅公共主题令牌 | 主题定制 |

- 默认快速开始示例统一为：

```vue
<script setup lang="ts" vapor>
import { FitButton } from '@geniusmanyxh/fit-ui/button'
</script>

<template>
  <FitButton color="primary">你好 FitUI</FitButton>
</template>
```

- 根入口使用方式明确写为：

```ts
import { FitButton } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

- 根入口保持纯 JS；组件子路径 JS 入口导入相应 CSS；`/full`、`/theme`、动态导入语义保持。
- 构建期生成组件样式依赖图：`@vue/compiler-sfc` + TypeScript AST 分析组件入口、SFC 和静态运行时导入；
  按组件清单识别实际渲染依赖（兼容目录入口、`index`、直接 `.vue` 导入）；排除纯类型引用、上下文、
  独立工具函数；确定性遍历计算传递依赖，先依赖后自身；去重；循环依赖输出完整链；每个组件保留独立 `style.css`。
- 重点依赖：FitTable → FitCheckbox/FitEmpty/FitLoading；FitDialog/FitDrawer → FitButton；
  FitInput → FitIcon；FitAiChat → FitAiBubbleList → FitAiBubble → FitAiMarkdown + FitAiSender + FitAiPrompts。
- 按需测试禁止预先引入全量样式掩盖缺陷；同一包内公共主题仅加载一次；单独导入 Button 不引入
  Table/Dialog/AI/Shiki；异步导入 Table 时相关组件样式保持异步加载。

## 2. 声明交付契约（冻结）

- 内部主题类型为唯一类型来源；构建期生成包内自包含的公共声明模块；内部包保持 private，运行时依赖关系不变。
- Core 根入口公开：`FitSize`、`FitColor`、`FitVariant`、`FitThemeMode`、`FitResolvedTheme`、`FitTeleportProps`。
- 生成声明中的内部模块引用解析到包内相对声明，覆盖普通类型导入、类型再导出和 `import()` 类型表达式；
  用 TypeScript AST 检查发布声明依赖，禁止简单字符串替换。
- 消费测试统一 `strict: true` + `skipLibCheck: false`；覆盖 Core 单独安装、AI 单独安装、两包共同安装。
- 禁止虚假环境声明、放宽类型、无说明 `any`、安装内部包。

## 3. Table 数据更新约定（冻结）

- 保留浅响应式：`shallowRef` + 替换数组（`rows.value = rows.value.map(...)` / `[...rows.value, row]`）；
  保留原始行、列事件引用。
- 深层字段原地修改及 `push()` 不属于支持的数据刷新契约，文档明确说明。
- 当前行：稳定行键管理；设置 `currentRowKey` 时受控主键为准；同主键替换对象保持高亮；数据为空不显示、
  主键再现恢复；无 `rowKey` 保留 WeakMap 对象身份 + 开发期警告；非受控继续支持点击行与 `setCurrentRow()`。
- 选中集合：按行键索引，保留原始行对象作为事件载荷；重复选中/取消幂等；同主键刷新更新引用；跨页保留；
  当前页全选/取消只影响当前页；`clearSelection()` 清空；单选替换；禁用行不可新增；集合未变化不重复发
  `selection-change`/`select`/`select-all`；仅行内容刷新且主键集合不变时静默更新引用；业务切换查询条件时
  调用 `clearSelection()`。
- 保留 `ascending → descending → 取消` 行为，旧 `sort` 事件在取消时保持静默。

## 4. 示例公开源码契约（冻结）

- 组件 `examples/*.vue` 为唯一源码来源；构建期按组件 manifest 转换为公开子路径导入与公开类型入口；
  DemoFrame 展示与复制使用同一份转换结果；未支持的内部引用构建失败并报告组件/示例/原始路径。
- 公开源码不依赖内部包、工作区路径和未发布图标数据；Input features 内联 `searchIcon`/`userIcon`，
  Menu collapse 内联图标数据，Avatar/Tag 内部主题类型改公开类型。
- 新增示例自动纳入测试，禁止写死 105 上限。

## 5. 阶段验收标准（Alpha.2）

| 验收项 | 目标 |
|---|---:|
| TypeScript 私有模块解析错误 | 0 |
| 已有 41 组组件按需样式正确 | 100% |
| 已有 105 个示例独立构建通过 | 100% |
| 示例严格类型检查通过 | 100% |
| Table 已知状态回归 | 全部通过 |
| 文档 API 差异 | 0 |
| 文档缺页 | 0 |
| 原有单元测试及新增回归 | 全部通过 |
| 新增跳过测试 | 0 |
| 未授权依赖升级 | 0 |

- 每任务：TDD 红→绿证据、两轮评审（需求符合性 + 工程质量）、`docs/superpowers/reports/<ID>-report.md`、
  `READY_FOR_REVIEW`/`BLOCKED`。
- 阶段集成后：`pnpm test:coverage`、`pnpm verify`、`pnpm test:perf`；U05 后 `pnpm verify:release`。
- 本地候选：Core `2.0.0-alpha.2`、AI `1.0.0-alpha.2`（Changeset，保留独立版本线；实际版本变更由 Lead 按验收结果统一处理）。
- 禁止：删除/跳过测试、降低覆盖率、忽略类型错误、无依据更新视觉快照/性能基准、推送远程、npm 发布、正式 tag、线上部署。
