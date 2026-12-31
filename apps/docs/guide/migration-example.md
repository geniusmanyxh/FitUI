# 迁移参考应用

`apps/migration-example/`（workspace 包 `@fit-apps/migration-example`）是一个可运行的 1.x → 2.0
迁移参考项目：把典型 1.x「用户资料与权限设置」页面（`FInput` / `FSelect` / `FCheckboxGroup` /
`FSwitch` / `FButton` / `FTable` / `FModal` / `FMessage`）按 2.0 写法迁移为 Vapor 应用，
并在页面内逐项对照 1.x 与 2.0 的代码差异。迁移规则与破坏性变更以 [从 1.x 迁移](/guide/migration)
为准，本页说明参考应用如何把规则落到可运行代码。

## 运行与构建

```sh
# 本地开发（默认端口 5153，strictPort，可用 FIT_MIGRATION_PORT 覆盖）
pnpm migration-example:dev

# 生产构建
pnpm migration-example:build

# 预览构建产物（默认 4173）
pnpm --filter @fit-apps/migration-example preview
```

应用使用 Vite 8 + Vue Vapor `createVaporApp()`，依赖仅 `@geniusmanyxh/fit-ui`（workspace 引用）与
现有 catalog 中的 `vue`、`vite`、`@vitejs/plugin-vue`，不引入路由、状态库或 UI 框架；所有数据来自
本地种子与模拟异步，不发起真实网络请求。

工作区内 `@geniusmanyxh/fit-ui/vite` 指向源码 TS 入口，`dev` / `build` 脚本使用
`--configLoader runner` 加载 Vite 配置；发布 tarball 的 `dist/vite.js` 可直接使用默认配置加载器
（消费夹具按默认 `vite build` 验证）。

## 迁移前后对照

| 维度       | 1.x 写法                                                | 2.0 写法                                                                                     |
| ---------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 应用入口   | `createApp(App).mount('#app')`                          | `createVaporApp(App).mount('#app')`，页面组件 `<script setup lang="ts" vapor>`               |
| 组件前缀   | `FInput` / `FSelect` / `FTable` / `FModal` / `FMessage` | `FitInput` / `FitSelect` / `FitTable` / `FitDialog` / 宿主化 `FitMessageHost` + `useMessage` |
| 导入路径   | 包根命名导入                                            | 组件子路径（`@geniusmanyxh/fit-ui/button` 等）或根入口 + `@geniusmanyxh/fit-ui/style`        |
| 样式引入   | `@geniusmanyxh/fit-ui/style.css`                        | 子路径自动关联样式、Vapor 自动导入插件、根入口 `/style`、`/theme` 令牌                       |
| 属性与事件 | `type`、`size="small"`、`plain`、`v-model:visible`      | `color`、`size="sm"`、`variant`、`v-model:open`                                              |
| Table      | `#cell` 插槽，深层修改数组                              | `#default` 插槽，`shallowRef` 数组整体替换引用                                               |
| 主题       | 全局样式覆盖                                            | `FitConfigProvider` 驱动 `[data-fit-theme]` 明暗切换                                         |
| 校验       | Form 组件校验与错误文案                                 | `FitForm` / `FitFormItem` 规则校验，错误提示经 `aria-describedby` 关联                       |

## 迁移步骤摘要

1. **升级环境与入口**：Node 24、Vite 8、Vue `^3.6.0-rc.20`，仅 ESM；入口改用 `createVaporApp()`，
   页面组件全部 `<script setup lang="ts" vapor>`，不使用 Options API、`getCurrentInstance()`、
   `h()`/VNode、JSX 或 `globalProperties`。

   ```ts
   // 1.x
   import { createApp } from 'vue'
   import App from './App.vue'
   createApp(App).mount('#app')

   // 2.0
   import { createVaporApp } from 'vue'
   import App from './app.vue'
   createVaporApp(App).mount('#app')
   ```

2. **替换组件名与导入路径**：43 个旧公开导出全部保留并改名映射（`F*` → `Fit*`；特例
   `FModal` → `FitDialog`、`FToolTip` → `FitTooltip`），优先从组件子路径按需导入：

   ```vue
   <script setup lang="ts" vapor>
   import { FitButton } from '@geniusmanyxh/fit-ui/button'
   import { FitInput } from '@geniusmanyxh/fit-ui/input'
   import { FitSelect } from '@geniusmanyxh/fit-ui/select'
   import { FitTable } from '@geniusmanyxh/fit-ui/table'
   import { FitDialog } from '@geniusmanyxh/fit-ui/dialog'
   </script>
   ```

3. **按样式契约引入样式**：参考应用同时演示三种方式——表单与模拟控制卡片不手写 `Fit*` 导入，
   由 Vapor 自动导入插件按需注入子路径与依赖样式；根入口命名导入配合全量 `/style`；
   `/theme` 仅提供公共主题令牌。`vite.config.ts` 启用插件：

   ```ts
   import vue from '@vitejs/plugin-vue'
   import fitVaporPlugin from '@geniusmanyxh/fit-ui/vite'
   import { defineConfig } from 'vite'

   export default defineConfig({
     plugins: [vue(), fitVaporPlugin()],
   })
   ```

   根入口命名导入（本应用 `app.vue` 引入 `FitConfigProvider` 与 `FitMessageHost`）必须同时引入
   全量样式：

   ```ts
   import { FitConfigProvider, FitMessageHost } from '@geniusmanyxh/fit-ui'
   import '@geniusmanyxh/fit-ui/style'
   ```

   `/theme` 只包含公共主题令牌，不包含组件样式，适合主题定制时引入：

   ```ts
   import '@geniusmanyxh/fit-ui/theme'
   ```

4. **适配属性与事件词表**：语义色 `type` → `color`，视觉变体统一为 `variant`，尺寸统一为
   `sm` / `md` / `lg`；`FitDialog` / `FitDrawer` / `FitPopover` 使用 `v-model:open`；
   `FitSelect` 移除 `remoteMethod` 等内置远程请求 props，改用受控 `options` + `search` 事件
   （C14 已以新语义重新提供 `remote` / `loading` 等能力）。

5. **迁移全局反馈为宿主化消息**：在 `FitConfigProvider` 下挂载 `FitMessageHost`，通过
   `useMessage()` 发送成功 / 警告 / 错误消息；参考应用用消息反馈校验失败、保存失败与移除结果。

6. **迁移 Table 为浅层响应式**：单元格插槽由 `#cell` 改为 `#default`；保存资料或移除成员后
   整体替换成员数组引用（`store.members = nextMembers`），而不是深层修改数组元素，并同步递增
   修订号以便在页面上观察更新。

7. **接入主题 Provider**：`FitConfigProvider` 驱动 `[data-fit-theme]` 明暗主题；参考应用支持
   `?theme=light|dark` 覆盖 `localStorage(fit-theme)`，并在 `index.html` 内联脚本中提前应用，
   避免首屏闪烁。

## 应用内迁移对照区块

页面底部「迁移对照：1.x → 2.0」区块的数据来自本地模块
`apps/migration-example/src/data/migration-comparison.ts`，包含 8 项逐项对照（应用入口、
`F*` → `Fit*` 与导入路径、语义色/变体/尺寸词表、表单与校验、Table 浅层响应式、浮层与消息宿主、
Vapor 约束、主题 Provider）与 3 项样式契约说明。每项展示 1.x 与 2.0 静态代码片段和改动点列表，
e2e 断言区块标题、计数与各条目代码内容可见；内容与 [从 1.x 迁移](/guide/migration) 及 RC.1
迁移核对保持一致。

## 验证方式

- 单元测试：`apps/migration-example/src/__tests__/` 覆盖资料校验、主题解析、模拟 API、store、
  迁移对照数据与源码约束，已纳入根 `vitest.config.ts`。
- tarball 独立消费：`tests/consumer/migration-example.test.ts` 将应用复制到仓库外消费夹具，安装
  真实 `@geniusmanyxh/fit-ui` tarball 后执行严格类型检查（`strict` + `skipLibCheck: false` +
  `noUncheckedIndexedAccess`）与生产构建。
- 浏览器验收：`tests/e2e/migration-example/`（Chromium 四档视口 1440 / 1280 / 768 / 390 的完整
  迁移流程、失败重试、主题持久化、视口适配与延迟加载态）、`tests/visual/migration-example/`
  （明暗基准，仅新增本应用基准）、`tests/accessibility/migration-example/`（axe 零
  serious/critical）。
- 门禁接入：根脚本 `migration-example:build` 已加入 `scripts/verify.mjs`、
  `scripts/verify-release.mjs` 与 `scripts/ci.mjs` 集成流程。

## 相关文档

- [从 1.x 迁移](/guide/migration)：43 个公开导出的迁移映射、已知破坏性变更与代码对照。
- [常见问题](/guide/faq)：样式契约、Vapor 约束、Table 浅层响应式、Form / Select 增强与版本状态。
- [已知限制](/guide/known-limitations)：兼容范围、Vite 配置加载器弃用警告与参考应用边界。
- [订单管理参考应用](/guide/reference-app)：2.0 原生订单管理参考应用（C15）。
- [Vapor 渲染](/guide/vapor)：Vapor 约束与既有 VDOM 应用的互操作方案。
