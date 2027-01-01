# 常见问题

本页汇总 FitUI 2.0（RC.1）安装、样式、Vapor 使用、组件能力与版本状态的高频问题。
每条给出简明结论与对应文档入口；完整约束与未覆盖项见[已知限制](/guide/known-limitations)。

## 安装与 peer 依赖

**Q：两个包是什么关系？需要一起安装吗？**

`@geniusmanyxh/fit-ui`（基础组件）与 `@geniusmanyxh/fit-ai`（AI 组件）是两个独立发布、
独立版本线的包，可按需分别安装，也可同时安装。当前版本为 **RC 本地候选
（`2.0.0-rc.1` / `1.0.0-rc.1`），尚未发布 npm**，请以 tarball 本地安装：

```sh
# FitUI 仓库根产出 tarball（详见安装页「tarball 本地安装」）
pnpm build
pnpm --filter @geniusmanyxh/fit-ui pack --pack-destination ../fitui-tarballs
pnpm --filter @geniusmanyxh/fit-ai pack --pack-destination ../fitui-tarballs

# 目标项目安装
pnpm add vue@^3.6.0-rc.20
pnpm add -D vite@^8.4.5 @vitejs/plugin-vue@^6.1.2
pnpm add <fitui-tarballs 路径>/geniusmanyxh-fit-ui-2.0.0-rc.1.tgz
pnpm add <fitui-tarballs 路径>/geniusmanyxh-fit-ai-1.0.0-rc.1.tgz   # 可选
```

两个包都声明 `vue: ^3.6.0-rc.20` 为 peerDependency，要求 Node.js 24+ 与 Vite 8
（冻结工具链参考版本 Vite 8.4.5 + `@vitejs/plugin-vue` 6.1.2）。AI 包没有对核心包的
运行时依赖，仅以**可选 peerDependency** 声明兼容的 Core 版本范围；内部包 `@fit-internal/*`
不发布，消费侧无需安装。详见[安装](/guide/installation)、
[基础组件安装](/components/installation)与[AI 组件安装](/ai/installation)。

**Q：为什么 `require('@geniusmanyxh/fit-ui')` 报错？**

2.0 仅提供 ESM 产物（exports 无 `require` 条件），请改用 `import` 或组件子路径导入，
并在 `package.json` 中使用 ESM（`"type": "module"`）。从 1.x 升级见
[从 1.x 迁移](/guide/migration)。

## 样式不生效或重复

**Q：组件渲染出来了但没有样式？**

根入口（`@geniusmanyxh/fit-ui`）是纯 JS，不自动引入 CSS。三种正确做法任选其一：

- 使用组件子路径（如 `@geniusmanyxh/fit-ui/button`），自动加载公共主题、自身及依赖组件样式；
- 根入口命名导入时显式引入全量样式：`import '@geniusmanyxh/fit-ui/style'`（注意是精确的
  `/style`，不是 1.x 的 `style.css`）；
- 使用 Vapor 自动导入插件 `@geniusmanyxh/fit-ui/vite`（AI 侧 `@geniusmanyxh/fit-ai/vite`）。

`@geniusmanyxh/fit-ui/theme` 仅包含公共主题令牌，不包含任何组件样式，不能替代上述任一方式。
详见[安装](/guide/installation)与[样式契约](/guide/migration#样式契约)。

**Q：样式重复引入或 CSS 体积变大？**

组件子路径与全量 `/style`（或 `@geniusmanyxh/fit-ui/full`）混用不会让样式失效，但会重复注入
全量样式。按需项目选择组件子路径或自动导入插件即可；只有包根命名导入才需要 `/style`。
另外请检查是否仍残留 1.x 的 `style.css` 引入或手写全量样式。

**Q：样式覆盖不生效？**

2.0 类名前缀为 `.fit-*`（BEM，状态类 `is-*`），CSS 变量前缀为 `--fit-*`，明暗属性为
`[data-fit-theme]`。1.x 的 `.f-*` / `--f-*` / `[data-theme]` 选择器需要同步替换，
详见[从 1.x 迁移](/guide/migration)。

## 按需与全量如何选择

| 方式                                        | 适用场景                     | 文档                                                                      |
| ------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------- |
| 组件子路径（`@geniusmanyxh/fit-ui/button`） | 默认推荐，手动按需导入       | [基础组件安装](/components/installation)                                  |
| Vapor 自动导入插件 `/vite`                  | Vapor 应用自动注入导入与样式 | [基础组件安装](/components/installation)、[AI 组件安装](/ai/installation) |
| 包根命名导入 + `/style`                     | 已有统一入口、需要全量样式   | [安装](/guide/installation)                                               |
| `@geniusmanyxh/fit-ui/full`                 | 原型验证或全量注册           | [基础组件安装](/components/installation)                                  |
| `@geniusmanyxh/fit-ui/theme`                | 仅主题令牌，用于主题定制     | [设计令牌](/theme/tokens)                                                 |

**Q：可以用 `unplugin-vue-components` 自动导入吗？**

Vapor 应用**不可以**：`unplugin-vue-components` 的自动导入与 Vapor codegen 不兼容，必须使用
包内源码级插件 `@geniusmanyxh/fit-ui/vite` / `@geniusmanyxh/fit-ai/vite`。`FitUIResolver` /
`FitAiResolver` 仅适用于传统 VDOM 消费侧，且两侧白名单互相隔离。详见
[基础组件安装](/components/installation)与[AI 组件安装](/ai/installation)。

## Vapor 模板约束

**Q：迁移后组件渲染为空或报 Vapor 错误？**

应用入口必须使用 `createVaporApp()`，页面与业务组件一律 `<script setup lang="ts" vapor>`。
Vapor 模式禁用 Options API、`getCurrentInstance()`、`h()`/VNode、JSX、`globalProperties`
等 VDOM 写法；既有 VDOM 应用嵌入 Vapor 组件请走官方桥接能力（如 `createAssetComponent`）。
详见 [Vapor 渲染](/guide/vapor)与[Vapor 约束与陷阱](/guide/migration#vapor-约束与陷阱)。

**Q：自定义 Vapor 组件的 `defineModel()` 有什么坑？**

Vapor 下 `defineModel()` 赋值后同步读回仍是旧值（ADR-001 陷阱 1）。组件内须用本地变量承载
下一个值再 emit，不能依赖赋值后立即读取 model。在 FitUI 仓库内运行单测还需经根 `vitest.config.ts`
的 vue+@vue esm-bundler alias 配置（Vue 的 Node 入口不含 Vapor API，ADR-001 陷阱 2）。

**Q：为什么消息 / 通知调用后没有显示？**

2.0 的 `useMessage` / `useNotification` 改为宿主组件 + 队列驱动：须在 Provider 子树内挂载
`<FitMessageHost />` / `<FitNotificationHost />`，`content` 字段替代旧的 `msg` / `message`，
`duration: 0` 表示不自动关闭。详见[从 1.x 迁移](/guide/migration#全局反馈-api-message-notification-loading)。

## Table 浅层响应式

**Q：修改了 `data` 里的行数据，表格为什么没有更新？**

`FitTable` 以浅响应式（`shallowRef`）消费 `data`，必须**整体替换数组引用**来触发更新，例如
`rows.value = rows.value.map(...)` 或 `rows.value = [...rows.value, row]`。原地修改字段
（`rows.value[0].name = ...`）或 `rows.value.push(row)` 不会触发更新。当前行与选中集合按稳定
`rowKey` 管理；切换查询条件时由业务调用 `clearSelection()` 重置选择范围。详见
[FitTable 表格](/components/table)的「数据更新契约」章节。

**Q：`table.sort()` 为什么不触发 `sort` 事件？**

expose 的 `sort()` / `clearSort()` 只改变排序状态，不 emit `sort`（1.x 也是如此）；表头点击
emit `sort`，命令式或受控排序状态变化发出 `sort-change`。远程排序使用 `remoteSort` +
`sort-change`，详见 [FitTable 表格](/components/table)与[从 1.x 迁移](/guide/migration#rc-1-核对结论与-r01-勘误)。

## Form / Select 增强能力如何启用

**Q：Form 增强能力（嵌套路径、数组字段、动态规则等）要额外配置吗？**

不需要开关，全部为增量能力且向后兼容：`prop` 支持点路径与数组下标（`user.address.city`、
`items.0.name`），`rules` 支持函数形式、`dependencies` 关联校验、异步 `validator` 竞态保护，
并提供 `validateField` / `clearValidate` / `resetFields` / `scrollToField` 与 Form/FormItem
`readonly` 上下文（显式 prop 优先于上下文）。注意 `resetFields` 恢复的是 FormItem 注册时的
初始值快照（不删除 model 键）。详见 [FitForm 表单](/components/form)与
[从 1.x 迁移](/guide/migration)。

**Q：Select 的远程搜索、加载 / 错误态、虚拟滚动怎么开启？**

`FitSelect` 增量提供以下能力（默认关闭，按需传入 props / 监听事件即可）：

- 远程搜索：`remote` 启用内嵌搜索输入并关闭本地过滤，输入变化发出 `search(query)`
  （IME 组合期间不发出，重置为空时发出 `search('')`）；请求、取消与迟到响应判断由业务层负责。
- 加载 / 错误 / 重试：`loading`、`error`、`errorText`、`retry` 事件，配合 `#empty` / `#error` 插槽。
- 只读与虚拟滚动：`readonly`（继承 Form/FormItem 只读上下文）、`virtual` + `optionHeight`（分组回退告警）。
- 自定义与标签：`#option` / `#selected` 插槽、`maxTagCount` + `+M`、已选值标签缓存；
  从未见过的值回退显示 `String(value)`（1.x 为空串，见迁移勘误）。

详见 [FitSelect 选择器](/components/select)与[从 1.x 迁移](/guide/migration)。

## 主题与暗色模式

**Q：如何切换明暗主题与品牌色？**

全局配置与明暗统一经 `FitConfigProvider`（`theme` / `size` / `primaryColor` / `locale` /
`storageKey`）驱动，明暗属性为 `[data-fit-theme]`；也可直接设置 `[data-fit-theme='dark']`。
嵌套 Provider 可局部覆盖主题与品牌色。AI 包在同时安装核心包时继承 `FitConfigProvider` 的主题、
尺寸、品牌色与 Teleport 配置；仅安装 AI 包时可使用 `FitAiConfigProvider` 切换内置
`zh-CN` / `en-US`。详见[暗色模式](/theme/dark-mode)、[设计令牌](/theme/tokens)、
[ConfigProvider 与主题迁移](/guide/migration#configprovider-与主题迁移)，也可用
[主题编辑器](/theme/editor)导出 CSS 变量。

**Q：`useTheme` / `createThemeInitScript` 可以导入吗？**

不能。这两个 API 属于内部包 `@fit-internal/composables`，未公开导出，不作为 2.0 公开 API 承诺；
请通过 `FitConfigProvider`、`[data-fit-theme]` 与 `--fit-*` 变量实现主题控制。

## SSR 与构建问题

**Q：构建时报 Vite 配置加载失败或出现 `--configLoader runner` 弃用警告？**

冻结工具链为 Vite 8.4.5 + `@vitejs/plugin-vue` 6.1.2 + Vue `^3.6.0-rc.20`，仅支持 ESM 构建。
仓库内参考应用使用 `--configLoader runner` 是因为工作区 `@geniusmanyxh/fit-ui/vite` 指向源码
TS 入口、Vite 8 默认加载器无法解析；发布 tarball 的 `dist/vite.js` 用默认加载器正常。
Vite 8 会输出该选项的弃用警告，Vite 9 前需要调整（详见[已知限制](/guide/known-limitations)）。

**Q：支持 SSR 吗？**

RC.1 的 FitUI 2.0 是浏览器端 Vapor 组件库，浏览器兼容矩阵只验证 Chromium / Firefox / WebKit
（见[已知限制](/guide/known-limitations)）。文档站自身是独立的 VitePress（VDOM、Vue 3.5）
运行时，通过 iframe 嵌入 Playground 演示，**不是** FitUI 组件的 SSR 消费示例。部分能力在无
`window` / `document` 环境下做了守卫（如主题上下文不抛错、Breadcrumb 无 router 时降级文本、
Grid 媒体查询无 JS 监听、列配置持久化示例仅在浏览器读写 `localStorage`），但 RC.1 未提供或
验证完整 SSR 渲染方案；如目标框架需要 SSR，请先自行验证并关注后续版本说明。

**Q：AI 包的依赖会不会打进主包？**

不会。AI 包与 Core 隔离，`markdown-it` 按需、`shiki` 仅异步 chunk；核心包不依赖 AI 包，
AI 包也不引入核心包的运行时代码。两包共存时仅共享 `--fit-*` 设计令牌与全局 Symbol 配置上下文。

## AI 组件与核心组件的关系

**Q：AI 组件属于基础包吗？文档与搜索为什么分区？**

不属于。AI 组件在独立包 `@geniusmanyxh/fit-ai`（独立版本线、独立文档分区与搜索范围），
包含 14 个 `FitAi*` 组件（`FitAiActions`、`FitAiAttachments`、`FitAiBubble`、`FitAiBubbleList`、
`FitAiChat`、`FitAiConversations`、`FitAiMarkdown`、`FitAiPrompts`、`FitAiSender`、`FitAiSources`、
`FitAiSuggestion`、`FitAiThinking`、`FitAiToolCall`、`FitAiWelcome`）与 `FitAiConfigProvider`
（共 15 个组件导出）。AI 组件全部受控：组件只负责渲染与交互事件，模型请求由业务侧负责。
详见 [AI 组件总览](/ai/)、[AI 组件安装](/ai/installation)与
[AI 工作台参考应用](/ai/workspace-example)。

## 版本线与发布状态

**Q：现在是什么版本？发布到 npm 了吗？**

版本线规划为：`@geniusmanyxh/fit-ui` `2.0.0-alpha.1 → 2.0.0-alpha.N → 2.0.0-beta.1 →
2.0.0-rc.1 → 2.0.0`；`@geniusmanyxh/fit-ai` `1.0.0-alpha.1 → 1.0.0-alpha.N → 1.0.0-beta.1 →
1.0.0-rc.1 → 1.0.0`。当前为**本地发布候选**
（候选版本号 `2.0.0-rc.1` / `1.0.0-rc.1`，由 changesets 落盘），**未发布 npm、不打正式 tag**，
安装方式见[安装](/guide/installation)（tarball 本地安装）；
Vue 3.6 仍为预发布版本（`vue: ^3.6.0-rc.20`），正式公开发布由项目负责人另行决定。各版本变更见
[更新日志](/changelog/)，当前已知边界见[已知限制](/guide/known-limitations)。

## 如何反馈问题

**Q：遇到 Bug 或想提功能建议，去哪里反馈？**

通过 GitHub 提交：

- Bug / 功能建议：[GitHub Issues](https://github.com/geniusmanyxh/FitUI/issues)。提交 Issue 请附
  问题描述、复现步骤、期望与实际行为、环境信息（浏览器 / 操作系统 / Vue 版本）与最小可复现示例；
  功能建议请说明使用场景、建议方案、替代方案与期望 API 设计。
- 代码贡献：[GitHub Pull Requests](https://github.com/geniusmanyxh/FitUI/pulls)，请先阅读仓库根
  `CONTRIBUTING.md`（Vapor 强制、TDD、Conventional Commits 中文提交、真实浏览器验证等要求）。

反馈前建议先查阅[已知限制](/guide/known-limitations)与[从 1.x 迁移](/guide/migration)，
确认是否属于已披露边界或迁移行为变化。
