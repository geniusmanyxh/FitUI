---
'@geniusmanyxh/fit-ui': minor
'@geniusmanyxh/fit-ai': minor
---

RC.1 本地发布候选：整合 Beta.1 基础组件能力补齐（B01–B06）、Beta.2 企业级核心组件增强（C12–C16）、Beta.3 AI 组件体系升级（A04–A09）与 RC.1 发布工程（API 冻结、包审计、迁移核对、迁移参考应用、兼容矩阵、TimePicker Firefox 修复、升级文档）。版本线：`@geniusmanyxh/fit-ui` 2.0.0-rc.1、`@geniusmanyxh/fit-ai` 1.0.0-rc.1（仅本地候选，不发布 npm、不打 tag）。

- Core `@geniusmanyxh/fit-ui`：新增 `FitDatePicker` / `FitDateRangePicker` / `FitTimePicker` / `FitUpload` / `FitSpace` / `FitGrid` / `FitGridItem`（基础组件 35 → 41，manifest 41 组件 / 89 导出子路径）；`FitTable` 企业级能力（远程排序 `remoteSort` + `sort-change`、受控 `selectedRowKeys`、固定列、列宽调整、树形数据、虚拟滚动、行展开、列配置、泛型类型）；`FitForm` 增强（嵌套路径、数组字段、动态规则、`dependencies` 关联校验、异步 validator 竞态保护、`validateField` / `clearValidate` / `resetFields` / `scrollToField`、`readonly` 上下文）；`FitSelect` 增强（`remote` + `search`、`loading` / `error` / `errorText` / `retry`、`readonly`、`virtual` / `optionHeight`、`#option` / `#selected` / `#empty` / `#error` 插槽、`maxTagCount`）；C16 性能回归修复；R07F 修复 Firefox 下 `FitTimePicker` 列容器进入 Tab 序列（`tabindex="-1"`）。新增能力均为默认关闭或增量，未新增 1.x → 2.0 破坏性编号。
- AI `@geniusmanyxh/fit-ai`：新增 8 个组件 `FitAiActions` / `FitAiSources` / `FitAiAttachments` / `FitAiConversations` / `FitAiWelcome` / `FitAiSuggestion` / `FitAiThinking` / `FitAiToolCall`（AI 组件 6 → 14，含 `FitAiConfigProvider` 共 15 个组件导出）；`FitAiMarkdown` 性能优化（同帧合并、稳定块缓存、尾部增量 + 回退完整解析、未变代码块不重复高亮、Shiki 动态加载）；`FitAiBubbleList` 长会话优化（`hasMore` / `loadingHistory` / `historyError` / `load-history`、prepend 阅读位置保持、上滚暂停跟随、`renderBatchSize` 分批渲染；本轮不引入虚拟列表）；既有 7 个 AI 组件公开 API 变更 0 项。
- 参考应用与文档：新增 `apps/admin-example/`（订单管理，C15）、`apps/ai-workspace-example/`（AI 工作台，A09）、`apps/migration-example/`（1.x → 2.0 迁移参考，R05），参考应用共 6 个；公开示例 174 个；新增升级指南、常见问题、已知限制与 `2.0.0-rc.1` / `1.0.0-rc.1` 更新日志条目。
- 发布工程与已知限制：公开 API 冻结基线（ui 55 组件 / 179 类型 / 89 子路径 / 80 公开值；ai 15 组件 / 37 类型 / 35 子路径 / 19 公开值）、公开包审计（R03）、1.x 迁移核对（43/43 导出、332/332 旧测试）、工具链与浏览器兼容矩阵（R07）；已知限制见 `apps/docs/guide/known-limitations.md`（含 B07–B10 BACKLOG、Beta.3 性能边界、Vite `--configLoader runner` 弃用警告、Firefox/WebKit 不覆盖视觉与无障碍等）。
