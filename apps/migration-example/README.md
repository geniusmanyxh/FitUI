# FitUI 1.x → 2.0 迁移参考应用

`apps/migration-example/`（workspace 包 `@fit-apps/migration-example`）是 FitUI 2.0 的可运行 1.x → 2.0 迁移参考项目：把 1.x 常见写法（`FInput` / `FSelect` / `FCheckbox` / `FCheckboxGroup` / `FButton` / `FTable` / `FModal` / `FDrawer` / `FMessage`）迁移为 2.0 `Fit*` 组件，业务场景为「用户资料与权限设置」。

## 运行与构建

```sh
# 本地开发（默认端口 5153，strictPort；可用 FIT_MIGRATION_PORT 覆盖）
pnpm migration-example:dev

# 生产构建
pnpm migration-example:build
```

应用使用 Vite 8 + Vue Vapor `createVaporApp()`，全部 `.vue` 使用 `<script setup lang="ts" vapor>`，只依赖 `@geniusmanyxh/fit-ui` 的公开入口与子路径，不引入路由、状态库或第三方库，不发起任何真实网络请求。工作区内 `@geniusmanyxh/fit-ui/vite` 指向源码（扩展名省略的 TS 入口），因此 `dev` / `build` 脚本带 `--configLoader runner` 让 Vite 通过模块运行器加载配置；发布 tarball 的 `dist/vite.js` 可直接用默认 `bundle` 加载器（消费夹具即使用默认 `vite build`）。

## 演示内容

- **用户资料表单**：`FitForm` + `FitFormItem` + `FitInput` + `FitSelect` + `FitCheckboxGroup` + `FitCheckbox` + `FitSwitch` + `FitTextarea`，覆盖必填 / 邮箱 / 手机号 / 权限数量校验与保存成功 / 失败反馈。
- **团队成员表格**：`FitTable` + `FitTag` + `FitButton`，演示单元格默认插槽与浅层响应式（保存或移除成员后整体替换数据数组引用，页面显示「数据修订」）。
- **成员抽屉与确认弹窗**：`FitDrawer`（`v-model:open`）展示成员详情，`FitDialog`（`v-model:open`）确认移除，失败时展示 `FitAlert` 并可用 `FitMessage` 反馈。
- **消息与主题**：`FitMessageHost` + `useMessage()`（`duration: 0` 不自动关闭）；`FitConfigProvider` 驱动明暗主题，`?theme=light|dark` 优先于 `localStorage(fit-theme)`。
- **迁移对照区块**：应用内展示 1.x / 2.0 静态代码片段与逐项改动点（Vapor 入口、组件前缀与导入、属性词表、表单校验、Table 浅层响应式、浮层与消息、主题 Provider、样式契约），数据来自 `src/data/migration-comparison.ts`。
- **本地模拟**：可切换「下一次保存失败 / 下一次移除失败」与 120 / 240 / 600 ms 延迟，统计与操作日志全部在浏览器内存中。

## 样式契约（三种方式均在本应用演示）

| 方式                            | 说明                                                                             | 本应用位置                                                                                     |
| ------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| 按需子路径 + Vapor 自动导入插件 | `@geniusmanyxh/fit-ui/vite` 在 SFC 源码层注入子路径 import，样式随子路径自动关联 | `vite.config.ts`；`profile-form.vue`、`simulation-panel.vue` 不手写 `Fit*` 导入                |
| 根入口 + `/style` 全量样式      | 包根命名导入必须配合 `import '@geniusmanyxh/fit-ui/style'`                       | `src/main.ts` 引入 `/style`，`src/app.vue` 从根入口导入 `FitConfigProvider` / `FitMessageHost` |
| `/theme` 仅公共主题令牌         | 只包含公共主题令牌，用于主题定制，不包含组件样式                                 | `src/main.ts` 引入 `@geniusmanyxh/fit-ui/theme`，`styles.css` 只消费 `--fit-*` 变量            |

## 迁移前后对照（摘要）

| 1.x                                                                | 2.0                                                                                                                                   |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `createApp(App)`                                                   | `createVaporApp(App)` + `<script setup lang="ts" vapor>`                                                                              |
| `FButton` / `FInput` / `FSelect` / `FTable` / `FModal` / `FDrawer` | `FitButton` / `FitInput` / `FitSelect` / `FitTable` / `FitDialog` / `FitDrawer`（特例 `FModal → FitDialog`、`FToolTip → FitTooltip`） |
| `type="primary"` / `plain` / `size="small"`                        | `color="primary"` / `variant="outline"` / `size="sm"`（`sm/md/lg`）                                                                   |
| `import '@geniusmanyxh/fit-ui/style.css'`                          | 子路径按需自动样式、`@geniusmanyxh/fit-ui/vite` 自动导入、根入口 + `import '@geniusmanyxh/fit-ui/style'`、`/theme` 仅令牌             |
| `<FTable><template #cell="{ row, column }">`                       | `<FitTable row-key="id"><template #default="{ row, column }">`，数据整体替换数组引用（浅层响应式）                                    |
| `<FModal v-model>` / `<FDrawer v-model:visible>`                   | `<FitDialog v-model:open>` / `<FitDrawer v-model:open>`，新增 `close(reason)` 与焦点圈定                                              |
| `useMessage().success('…')` / `duration: 'notime'`                 | Provider 内挂 `<FitMessageHost />`，`success({ content: '…' })` / `duration: 0`，`error → danger`、`warn → warning`                   |
| `[data-theme]` / `.f-*` / `--f-*`                                  | `FitConfigProvider` + `[data-fit-theme]` / `.fit-*` / `--fit-*`                                                                       |
| `FCheckboxGroup label="权限"`                                      | `FitCheckboxGroup aria-label="权限"`（组 `label` / `validateEvent` 移除）                                                             |

完整对照见应用内「迁移对照」区块与文档 `apps/docs/guide/migration-example.md`、`apps/docs/guide/migration.md`。
