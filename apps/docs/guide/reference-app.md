# 订单管理参考应用

`apps/admin-example/`（workspace 包 `@fit-apps/admin-example`）是 FitUI 2.0 的独立订单管理参考应用，用于验证组件库在企业项目中的实际可用性，并作为后续组件开发的集成回归项目。

## 运行与构建

```sh
# 本地开发（默认端口 5148，strictPort）
pnpm admin-example:dev

# 生产构建
pnpm admin-example:build
```

应用使用 Vite + Vue Vapor `createVaporApp()`，不引入路由或状态库，视图切换与数据流由 Vue 响应式 store 实现；只导入 `@geniusmanyxh/fit-ui` 的公开子路径与 `/style`，不依赖 `@fit-internal/*` 或仓库内部源码。

## 业务流程

- 订单列表：`FitTable` 展示订单号、客户、商品、金额、状态、优先级、下单日期与操作列，支持固定列、斑马纹与加载态。
- 关键词搜索：`FitInput` 防抖 300ms，回车立即查询。
- 日期范围筛选：`FitDateRangePicker` 提供「12 月上旬 / 12 月中旬 / 11 月下旬」预设。
- 远程客户选择：`FitSelect` 远程搜索（防抖 250ms、加载态、错误态与重试），选择「白鹭文旅」可验证空数据态。
- 服务端排序及取消排序：`FitTable` `remote-sort` 配合 `sort-change`，按订单号 / 金额 / 下单日期升序、降序、取消。
- 分页及跨页勾选：`FitPagination` 支持 5 / 10 / 20 条每页，`FitTable` 受控 `selectedRowKeys` 跨页保留勾选。
- 批量操作：批量发货（已付款 → 已发货）、批量完成（已发货 → 已完成）、批量取消（待付款 / 已付款 → 已取消，带确认弹窗），并反馈更新与跳过数量。
- Drawer 编辑订单：`FitDrawer` 响应式宽度（320–680px），`FitForm` 校验客户、商品、金额、状态、优先级、日期、联系人、电话、地址、备注与附件。
- 附件上传：`FitUpload` 支持拖拽、多选、数量与大小限制、上传进度与失败重试。
- 保存并刷新列表：保存成功后关闭抽屉并重新加载当前查询结果。

## 模拟控制与异常态

应用不发起真实网络请求，所有数据来自本地种子（12 个客户、23 个订单）。在「模拟与日志」视图可控制：

- 模拟延迟：0 / 100 / 200 / 600 / 1200 ms。
- 一次性失败：列表、客户搜索、保存、上传、批量操作。
- 乱序响应：每个接口第 1 次慢、第 2 次快，用于验证迟到响应被丢弃并记录日志。
- 空结果：订单列表始终返回空，用于验证空数据态与重置筛选恢复。
- 统计卡片与操作日志：列表请求、丢弃迟到响应、保存成功 / 失败、上传、批量操作次数与最近 60 条日志。

## 主题与视口

- 亮色 / 暗色主题：`FitConfigProvider` 驱动，`?theme=light|dark` 优先于 `localStorage(fit-theme)`，`index.html` 内联脚本避免首屏闪烁。
- 四档视口：desktop-1440、laptop-1280、tablet-768、mobile-390；页面无横向溢出，表格在窄屏内部横向滚动，抽屉宽度自适应视口。

## 验证方式

- 单元测试：`tests/unit/admin-example/` 覆盖模拟 API、store 与源码约束。
- tarball 独立消费：`tests/consumer/admin-example.test.ts` 将应用复制到仓库外消费夹具，安装真实 `@geniusmanyxh/fit-ui` tarball 后执行严格类型检查与生产构建。
- 浏览器验收：`tests/e2e/admin-example/`（完整流程与异常态）、`tests/visual/admin-example/`（明暗基准）、`tests/accessibility/admin-example/`（axe 零 serious/critical）。
- 门禁接入：根脚本 `admin-example:build` 已加入 `scripts/verify.mjs`、`scripts/verify-release.mjs` 与 `scripts/ci.mjs` 集成流程。

## 相关参考应用

- 1.x → 2.0 迁移参考应用见 [迁移参考应用](/guide/migration-example)，以「用户资料与权限设置」页面演示组件改名、样式契约、Vapor 约束、Table 浅层响应式与宿主化消息。
- AI 工作台参考应用见 [AI 工作台参考应用](/ai/workspace-example)，使用 `@geniusmanyxh/fit-ai` 全部组件与本地模拟流式服务演示会话、流式回答、停止与失败重试、历史消息分页等流程。
- 参考应用的本地模拟边界与未覆盖范围见[已知限制](/guide/known-limitations)；迁移与使用问题见[常见问题](/guide/faq)与[从 1.x 迁移](/guide/migration)。
