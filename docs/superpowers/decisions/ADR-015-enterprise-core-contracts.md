# ADR-015 — 企业基础组件与公共接口契约（M3 / B07–B12）

- 状态：Accepted（Lead，2027-01-01，N00 冻结；组件级 API 明细在各任务卡与实现评审中冻结）
- 适用：M3 全部任务 B07–B12；基线为 M2 验收后的集成 tip
- 前置：ADR-013、ADR-014；方案第七章

## 1. 背景

RC.1 后组件库缺树形、级联、布局等企业基础组件（历史 B07–B10 曾 BACKLOG）。M3 补齐 FitTree、FitTreeSelect、FitCascader、FitLayout 与日期时间直接录入，并确定公共接口契约与复用边界。

## 2. 决策

1. **新增组件与导出**：`FitTree`、`FitTreeSelect`、`FitCascader`、`FitLayout`（含 `FitLayoutHeader/Aside/Main/Footer` 子组件）加入 `packages/ui` 公开入口，命名遵循 AGENTS.md §四（`Fit*`、目录 kebab-case、CSS 类 `.fit-` BEM、CSS 变量 `--fit-`、注入键类型安全 Symbol）。
2. **树数据工具下沉共享**：树索引/扁平化/祖先查找/复选计算工具沉淀为组件间共享模块（单一写入者：B07 作者），B08/B09 复用，禁止复制树渲染逻辑。
3. **异步加载契约**：`load(node, signal) => Promise<FitTreeNode[]>`；单节点单加载任务；失败可重试；迟到响应忽略；`AbortSignal` 触发取消。B08 懒加载与 B09 异步子节点同契约。
4. **值契约**：
   - FitTreeSelect：值为节点 key（单选）、键数组（多选，去重）或 `null`；未加载节点用已选标签映射回显。
   - FitCascader 首版：单路径 `(string | number)[] | null`；默认仅叶可选，`checkStrictly` 时非叶可选；切换上级清除失效下级；异步返回不覆盖新路径。
   - 空/清空沿全库 `null` 契约与 `clearable` 行为。
5. **FitTree 键身份**：key 严格身份（`===` 语义）；重复 key 开发告警；禁用节点不参与可操作全选；折叠不清选择；过滤不改用户展开状态。
6. **FitLayout**：`Header / Aside（collapsed）/ Main / Footer`；支持嵌套；侧栏宽度与折叠宽度可配置；主区独立滚动；移动端抽屉由参考应用组合 FitDrawer 实现，不在 Layout 内重复实现；语义化 `header/aside/main/footer` 地标；禁止全局 body 样式侵入；避免嵌套多 `main` 地标。
7. **日期时间直接录入（B11）**：FitDatePicker / FitDateRangePicker / FitTimePicker 新增 `editable?: boolean`（默认 `false`，行为零变化）；合法输入经既有 `update`/`change` 一次性提交；非法输入保留文本并显示错误、不写模型；范围双输入框；粘贴/修改/清空/Enter 确认/Escape 取消；失焦完整校验；遵循既有 min/max/disabledDate/disabledTime/step；复用现有日期工具，禁止 UTC 偏移换算。
8. **表单接入**：新组件必须接入 FitForm 校验上下文与 `disabled/readonly/size/status` 统一契约；键盘与无障碍（Tab/方向键/Home/End/Enter/Space/Escape）按 `specs/design-system.md` 与无障碍测试基线执行。
9. **B12 集成验收（Lead）**：公开入口/导出/字典同步/数量与示例断言/自动导入/子路径 CSS/类型独立消费/最小示例/API 增量冻结清单；每组新增组件 ≥5 个独立用途公开示例，公开示例过独立构建测试。

## 3. 影响

- 新增公开 API 全部记入「新增 API 审批清单」并经 Lead 批准后由 Lead 刷新冻结基线。
- 新组件需配套：types.ts、component.meta.ts、style/tokens.css、单测、E2E、视觉与无障碍基准、文档页。

## 4. 验收口径

1. `pnpm check:api-freeze` 刷新后差异 0；新增导出全部有审批记录。
2. 每组件：键盘操作全绿、明暗视觉基准、a11y 0 serious/critical、390px 视口无横向溢出（适用项）。
3. B12 阶段断言（组件组计数、示例计数、文档覆盖）接入 verify 门禁并由 Lead 复核。
