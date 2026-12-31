# ADR-016 — 高级表格、表单与选择器扩展契约（M4 / T01–T08）

- 状态：Accepted（Lead，2027-01-01，N00 冻结；每项能力落地前以任务卡 + 新增 API 审批记录细化）
- 适用：M4 全部任务 T01–T08；基线为 M3 验收后的集成 tip
- 前置：ADR-013；方案第八章

## 1. 背景

M4 为 FitTable / FitForm / FitSelect 引入企业级扩展（列筛选、多级表头、多列排序、可编辑表格、响应式列、Form 动态字段、Select 远程稳定化）。该层改动触及最复杂的既有行为，必须以行为保护测试为前置，公开 API 兼容性全程受控。

## 2. 决策

1. **T01 职责拆分纪律**：先补行为保护测试，再按职责（selection / sort / columns+width / tree+expand / virtual）逐项提取，每次一个职责一个提交；公开 API、DOM 语义、视觉基准不变；不改变 rowKey 稳定性、数组引用替换约定、受控语义、事件顺序、虚拟滚动回退条件。
2. **列筛选（T02）**：`filters / filterMultiple / filterMethod` 列配置；`v-model:filters`、`remoteFilter`、`filter-change`、`clearFilters()`；同列内多条件 OR、跨列 AND；默认精确匹配；远程模式只通知不重排；空筛选等同不筛选；取消恢复未提交值；筛选完成后单次事件；分页回第一页由业务负责。
3. **多级表头（T03）**：`children` 列树；叶列决定数据列；最大层级决定表头高度；父级 colspan、叶级 rowspan；隐藏列重算；无可见子列的父级不渲染；分组列以独立 `FitTableColumnGroup` 类型承载 key；分组列不得兼任选择/展开/索引列。
4. **多列排序（T04）**：`multipleSort?: boolean` + `v-model:sortStates` + `sort-states-change`（复用 `FitTableSortState[]`）；默认关闭行为不变；用户选择顺序定优先级并显示序号；升/降/取消循环；条件相同时保持原始顺序；支持远程排序；多列只用新数组契约（旧单列契约保留）；空值排末尾。
5. **可编辑表格（T05）**：editor 作用域插槽 + 受控编辑位置（rowKey × columnKey）；点击/键盘进入；Enter 提交 / Escape 取消 / Tab 提交并进入下一可编辑格；同步与异步校验；失败保留草稿；编辑中防重复提交；表格不改业务行对象，提交回调携带 旧值/新值/行键/列键；编辑控件复用 FitInput / FitInputNumber / FitSelect / FitDatePicker，禁止在 Table 内硬编码。
6. **响应式列（T06）**：`responsive?: FitGridBreakpoint[]`（未设置恒显示；断点控制可见；`hidden` 与显式隐藏优先；断点切换重算固定列偏移与分组表头；不丢失排序与筛选；提示用户隐藏列仍有生效筛选）。组合能力矩阵（固定列+筛选、多级表头+固定列、虚拟+单元格合并、虚拟+不定高展开、树形+远程排序、编辑+虚拟（移出窗口先结束编辑）、受控选择+分页（保留稳定行键））作为验收用例集。
7. **T08 Select 稳定化**：先补行为保护测试，再提取选项归一化 / 搜索 / 键盘导航 / 虚拟列表；远程连续变化丢弃过期结果；`search` 事件正确处理 IME；空态/失败态/重试一致；多选标签折叠与删除上限；已选值不在当页时保留业务显示信息；键盘跨虚拟窗口时激活项可见；1 万选项 DOM 数量受控；关闭/卸载清理异步任务；网络请求由业务发起并提供应用层范例，公共组件不内置请求。
8. **兼容性**：以上新增 Props/Events/Slots/Exposes/类型全部走「新增 API 审批清单」逐项批准；既有公开 API 语义零变化；冻结期（M0–M1）不允许任何公开 API 改动。

## 3. 影响

- FitTable / FitForm / FitSelect 为单一写入者区域，任务串行（T01–T06 按编号串行）；B 线组件任务不得并行触碰 table/form/select 目录。
- 事件命名沿用现有 kebab 模板；新增类型导出进入公开入口并补充文档页与示例。

## 4. 验收口径

1. 既有行为保护测试全绿且数量只增不减；新增能力先红后绿（TDD 证据留存 gate-logs）。
2. 组合能力矩阵用例全过；视觉基准零意外变化（有意变化走 ADR-014 §2.6 纪律）。
3. `pnpm check:api-freeze` 刷新后差异 0；新增导出有审批记录；消费侧（tests/consumer）类型与样式验证通过。
