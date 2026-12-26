# 架构规范（spec）— FitUI 2.0

权威依据：计划第二/三/四/六章（行 81-441、613-761）。本文件固化关键结论，冲突时以计划+ADR 为准。

## 1. 工作区与包边界

- 同仓并行重建：1.x `packages/fit-ui|fit-docs|fit-test` 保留对照；新工程在 `v2/` 独立
  pnpm workspace + 独立锁文件。全部阶段验收后由 Lead 将 v2/ 提升至仓库根（I06）。
- 发布包：`@geniusmanyxh/fit-ui`（packages/ui）、`@geniusmanyxh/fit-ai`（packages/ai），
  仅 ESM + d.ts，Vue 为 peerDependency，禁止打包第二份 Vue。
- 内部包（不发布）：`@fit-internal/theme|icons|shared|composables|build|testing` 及
  internal/config、internal/generators。构建时打包/复制进公开产物，禁止泄漏内部包路径。
- 依赖方向：docs → playground → {ai, ui}；ai → ui 公开 API；ui → theme/icons/composables；
  composables → shared。禁止：ui 依赖 ai、shared 依赖 vue、theme 依赖业务组件、组件循环依赖、
  AI 的 Markdown/高亮依赖进入 Core 默认依赖图。

## 2. 工具链

冻结版本见 ADR-001 与 AGENTS.md 第二节。Vite 8 库构建用 `build.rolldownOptions`；
`cssCodeSplit: true` 必须显式开启（库模式默认关闭）。

## 3. 构建产物与按需加载（计划 6.2/6.3）

dist 结构：`index.js|d.ts`（静态命名再导出）、`full.js|d.ts`（全量注册）、`theme.css`、
`style.css`、`resolver/`、`vite/`（自研 Vapor 自动导入插件入口）、每组件
`<name>/{index.js,index.d.ts,style.css}`。

核心规则：多入口保留组件边界；每组件入口关联独立 CSS；组件 JS 模块副作用引入自身
style（消费端无需手动引 CSS）；公共主题 CSS 同一模块路径去重；`sideEffects` 精确声明
CSS 与必要副作用入口；exports 由生成器同步生成并验证；产物禁止源码别名/绝对路径；
验收必须含真实 npm tarball 独立消费项目（tests/package）。

自动导入（ADR-001 第 8 条负面结论）：Vapor 侧使用自研 enforce:pre SFC 源码级插件
（@vue/compiler-sfc parse 模板 AST → 识别 Fit*/FitAi* 白名单标签 → 向 script setup 注入静态
import），提供 `/vite` 入口；`/resolver` 供 VDOM 消费侧 unplugin-vue-components 使用，
两个 Resolver 各自白名单，FitUIResolver 不得匹配 FitAi*。禁止全局注册全部组件作降级。
失败测试基线：`v2/tests/fixtures/auto-import-probe/`（TDD red，验收=产物含组件代码且无
`createAssetComponent("FitProbe")` 回退）。

图标：独立 ESM SVG 数据模块、组件内静态导入、FitIcon 接受图标对象、动态字符串走显式
注册表/异步加载器；禁止默认全量图标集与全局 CSS 图标；currentColor 继承；装饰性 aria-hidden。

体积预算（计划 6.6）：Button 独立 CSS ≤8KB gzip、JS ≤10KB gzip（不含 Vue）、公共主题
CSS ≤5KB gzip、Core 全量 CSS ≤100KB gzip；未使用组件零残留；预算调整须 Lead 记录 ADR。

## 4. 组件目录与元数据（计划 4.1）

标准目录：index.ts / <name>.vue / types.ts / use-<name>.ts(可选) / component.meta.ts /
style/{index.css,tokens.css} / __tests__ / examples。
component.meta.ts 是导出、自动导入白名单、Resolver、文档导航、组件清单的唯一生成源；
禁止手改全局入口/注册清单。生成器位于 internal/generators（P01 交付）。

## 5. 公共 API 契约（计划 4.3，阶段 2 后冻结）

FitSize/FitColor/FitVariant/FitThemeMode 见 AGENTS.md 第四节；defineModel 默认 modelValue；
弹层 v-model:open + 关闭原因事件参数；表单 disabled/readonly/size/status；
defineExpose 显式公开；事件类型声明、模板 kebab-case 监听；公开 API 中文 JSDoc；
旧 `type="primary"` → `color="primary"`，原生类型 `type="button|submit|reset"`。

## 6. Vapor 禁止项与陷阱

见 AGENTS.md 第三节（计划 3.2 全表 + ADR-001 第 2/3/8 条）。补充：
`<template vapor>` 也是合法标记（模板-only SFC）；vitest 宿主配置不得回退。

## 7. 文档/示例隔离（计划第九章）

VitePress 2（vue 3.5 边界）只负责内容/导航/Props 面板；演示经 DemoFrame iframe +
postMessage 协议（FitDemoEvent，版本号+示例 ID+来源校验，禁执行任意代码）嵌入独立
createVaporApp Playground。示例 import.meta.glob 按需加载。基础组件 `/components/` 与
AI `/ai/` 的导航/侧边栏/总览/安装/搜索完全隔离，禁止混排。
