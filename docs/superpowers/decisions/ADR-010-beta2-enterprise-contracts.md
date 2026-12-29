# ADR-010 — Beta.2 企业级核心组件增强契约（C12–C15）

- 状态：Accepted（Lead，2026-12-28，Beta.2 启动）
- 前置：ADR-001～009；Beta.1 阶段验收 `docs/superpowers/reports/beta1-acceptance.md`（tip `bcdbf71`）
- 适用：C12–C15（Beta.2）；方案 `docs/superpowers/plans/fitui-2.0-upgrade-plan.md` 第六章

## 1. 任务与端口分配

| 任务 | 内容 | 优先级 | 分支 | Worktree | dev | test | gallery_test | docs preview |
|---|---|---|---|---|---|---|---|---|
| C12 | FitTable 企业级能力升级 | P1+P2 | fit2/c12-table | .worktrees/c12 | 5145 | 5407 | 5417 | 5386 |
| C13 | FitForm 表单能力增强 | P1 | fit2/c13-form | .worktrees/c13 | 5146 | 5408 | 5418 | 5387 |
| C14 | FitSelect 增强 | P1 | fit2/c14-select | .worktrees/c14 | 5147 | 5409 | 5419 | 5388 |
| C15 | 订单管理参考应用 | P1 | fit2/c15-admin-example | .worktrees/c15 | 5148 | 5410 | 5420 | 5389 |

- 集成分支 `fit2/c00-integration`（从 Beta.1 验收 tip `bcdbf71` 创建），worktree `.worktrees/integration`。
- 执行顺序：C12 → C13 → C14 → C15 串行（设备 worker 单线程；C12/C13/C14 同改 `packages/ui/src`，C15 依赖 C12–C14 能力）。
- 每任务从已验收的 `fit2/c00-integration` tip 创建独立分支/worktree；Lead 串行 `--no-ff` 合并。
- B07–B10（Beta.1 P2，BACKLOG）在 C15 订单管理参考应用需求验证后评估：订单应用不依赖树形/级联/布局组件，默认保持 BACKLOG，由负责人决定是否另起批次。

## 2. 冻结约束（沿用 ADR-001/007/008/009）

- 冻结工具链不升级；不新增依赖（C15 参考应用只用现有 catalog：vue、vite、@vitejs/plugin-vue、typescript、vue-tsc；不引入路由/状态库）。
- Vapor 强制规范、TDD、两轮评审、报告 12 节、`READY_FOR_REVIEW`/`BLOCKED` 沿用。
- 禁止：删除/跳过测试、降低覆盖率（阈值 95/95/97/90 + 公共工具 95%）、扩大覆盖率排除范围、无依据更新视觉/性能基准、推送远程、npm 发布、正式 tag、部署。
- 交付停留本地 `fit2/c00-integration`；不合并至 `dev-vite8`（除非负责人指示）。
- 既有组件 API 兼容：新增高级功能默认关闭；既有 props/events/expose 行为保持不变（新增事件/属性为兼容扩展）。
- 新增示例会改变 `playground-{light,dark}.png` 视觉基准（每个示例链接 +32px）；以像素 diff 证据更新并记录，其余既有基准不得改动。

## 3. C12 FitTable 企业级能力升级契约（方案 §C12）

新增 `FitTableEnhancement`（`packages/ui/src/table/types.ts` 导出，`FitTableProps` 继承）：

```ts
interface FitTableEnhancement {
  remoteSort?: boolean
  selectedRowKeys?: (string | number)[]
  expandedRowKeys?: (string | number)[]
  virtual?: boolean
  rowHeight?: number
}
```

- **远程排序**（P1）：`remoteSort` 开启时仅通知业务，禁止对当前页数据再次排序；表头排序按钮仍按 asc → desc → 取消 循环；新增 `sort-change` 事件，载荷 `FitTableSortState | null`（取消排序传 `null`）；保留现有 `sort` 事件行为（取消排序不发出）。`sort-change` 在本地排序与远程排序下均于排序状态变化时发出（含 `sort()`/`clearSort()` 触发的状态变化）。分页继续由 `FitPagination` 组合完成。
- **受控选择**（P1）：`selectedRowKeys` 受控（配合 `v-model:selectedRowKeys` / `update:selectedRowKeys`）；跨页勾选：不在当前页的键保持选中，数据回到当前页时恢复勾选；`selection-change`/`select`/`select-all` 保留；受控模式下内部操作发出 `update:selectedRowKeys` 并同步事件；非受控模式保持现有行为。
- **固定列**（P1）：列定义新增 `fixed?: 'left' | 'right'`；左/右固定列 + 横向滚动（sticky 定位 + 计算偏移）；表头/表体对齐；与选择列/序号列组合；固定列分隔阴影；明暗主题与 reduced-motion。
- **列宽调整**（P2）：列定义 `resizable?: boolean`；表头右缘拖动手柄；最小宽度取 `minWidth`（缺省下限如 48px）；拖动实时更新列宽并发出 `column-resize` 事件（载荷含列 key 与宽度）；拖拽手柄可访问（`role="separator"` 或等价 + 本地化 `aria-label`）。
- **泛型类型**（P1）：`FitTableColumn<Row>`、`FitTableProps<Row>`、`FitTableEmits<Row>`、`FitTableExpose<Row>` 与行类型关联（`key: keyof Row & string` 或等价，默认 `Row = FitTableRow` 保持向后兼容）；回调（`rowClassName`/`rowStyle`/`spanMethod`/`selectable`/`summaryMethod`）与事件载荷使用 `Row`；补充类型测试（含 `@ts-expect-error` 负向断言）并通过 `test:consumer:types` 严格检查。
- **树形数据**（P2）：`tree?: { childrenKey?: string; hasChildrenKey?: string; lazy?: boolean; load?: (row: FitTableRow) => Promise<FitTableRow[]> | FitTableRow[] }`（或等价命名，报告说明）；展开/收起、子节点缩进、懒加载（行内加载态）；`expandedRowKeys` 受控（`v-model:expandedRowKeys` / `update:expandedRowKeys`）+ `expand-change` 事件；选择/行点击作用于可见行。
- **虚拟滚动**（P2）：`virtual?: boolean` + `rowHeight?: number`（首版要求固定行高）；仅渲染可视区 + overscan；需要 `height`/`maxHeight` 作为滚动容器（缺失时开发期告警并回退普通渲染）；合并单元格（`spanMethod`）与不定高展开行使用普通渲染模式并提供开发期提示；键盘/选择/固定列/排序在虚拟模式下保持正确；**先完成性能基准再验收收益**：报告中给出 10000 行虚拟滚动 vs 普通渲染的渲染耗时与 DOM 节点数对比（可复用/扩展 `apps/benchmark` 或临时脚本，不修改 `tests/perf/baseline.json`/`scenarios-baseline.json`）。
- **行展开**（P2）：列定义 `type: 'expand'` 渲染展开按钮；`expandedRowKeys` 受控/非受控（`defaultExpandedRowKeys`）+ `expand-change` 事件；`#expand` 插槽（`{ row, index }`）渲染详情行（跨全部列）；`rowExpandable?: (row) => boolean`；展开行不定高时虚拟滚动回退普通渲染并告警。
- **列配置**（P2）：列定义 `hidden?: boolean`；expose `setColumnVisible(key, visible)` 与 `setColumnOrder(keys: string[])`（或等价）；示例展示显示隐藏、顺序调整与 localStorage 持久化。
- 默认关闭新增高级功能（`remoteSort`/`virtual`/`fixed`/`resizable`/`tree`/`expand` 列/`hidden` 均不改变既有默认渲染）。
- 文档 `apps/docs/components/table.md` 更新 Props/Events/Slots/Exposes 表（`check:api` 0 差异）；新增示例（远程排序、固定列、树形、虚拟滚动、行展开、列配置等，按实际能力组织）并同步 `component.meta.ts` 的 `examples`；e2e/visual/a11y 覆盖新能力。

## 4. C13 FitForm 表单能力增强契约（方案 §C13）

- **嵌套字段路径**：`prop` 支持 `user.address.city` 与数组下标（`items.0.name` / `items[0].name` 归一化）；读写经路径解析；**禁止访问对象原型相关路径**（`__proto__`、`constructor`、`prototype` 段一律拒绝并开发期告警，不读不写）。
- **数组字段及动态增删**：`items.0.name` 等路径可校验；动态增删 FormItem 时注册/注销正确；数组整体规则（`type: 'array'`、`min`/`max`/`len`）与子项规则并存。
- **动态规则与条件校验**：`rules` 支持函数形式 `(model) => FitFormRule | FitFormRule[]`（校验时求值，支持条件规则）；`rules` 响应式更新后下次校验生效；`required` 推导同步。
- **局部校验、清除校验、重置初始值**：Form expose `validateField(props)`、`clearValidate(props?)`、`resetFields(props?)`、`scrollToField(prop)`；FormItem 既有 `validate`/`resetField`/`clearValidate` 保留。
- **多字段关联校验**：`FitFormRule.validator` 增加第 4 参数上下文 `{ model, prop }`（向后兼容）；规则支持 `dependencies?: string[]`，依赖字段变化时自动重新校验本字段（如确认密码与密码一致）。
- **异步校验竞态保护**：同一字段并发异步校验只采纳最后一次结果（序号/令牌校验），过期结果丢弃；不产生未处理 Promise 拒绝。
- **提交失败定位到首个错误字段**：`validate()` 失败时滚动到首个错误 FormItem 并聚焦其控件（可聚焦时）；`scrollToField(prop)` 可单独调用；Dialog/Drawer 内滚动容器场景同样生效。
- **Drawer、Dialog 内表单联动**：Form 在 Dialog/Drawer 内校验、聚焦、滚动定位、关闭后重置正常；提供示例与 e2e。
- **新日期、上传和树形选择组件接入现有 Form 上下文**：Form/FormItem 增加 `readonly` 上下文（Form `readonly?: boolean` prop + FormItem 上下文 `readonly`）；B01–B04 日期/时间/上传组件接入 `readonly` 传导；既有带 `readonly` prop 的控件（input/textarea/input-number/select 等）一并接入；树形选择（B08，BACKLOG）待建时接入。
- 继续保留现有规则引擎与既有 API 兼容；文档 `apps/docs/components/form.md` 更新（`check:api` 0 差异）；新增示例（嵌套/数组/动态规则/关联校验/异步竞态/Dialog-Drawer 表单等）并同步 `component.meta.ts`；e2e/visual/a11y 覆盖。

## 5. C14 FitSelect 增强契约（方案 §C14）

- **远程搜索**：`remote?: boolean` 开启时不做本地过滤，输入变化发出 `search` 事件（`(query: string)`）；IME 组合期间不发出，组合结束后发出；请求、取消及迟到响应判断由业务层负责；组件维护输入法组合、键盘和选择交互。
- **Loading 与请求错误状态**：`loading?: boolean`（浮层加载态 + 本地化文案）；`error?: boolean` + `errorText?: string`（本地化默认文案）+ `retry` 事件（错误态重试按钮）；`#empty`/`#error` 插槽可选。
- **`readonly`**：可聚焦查看、不可打开/修改、隐藏清空按钮；继承 Form/FormItem `readonly` 上下文（C13）。
- **搜索防抖示例**：文档示例展示远程搜索 + 防抖（定时器清理）。
- **大列表虚拟滚动**：`virtual?: boolean` + `optionHeight?: number`（默认固定行高）；仅渲染可视区选项；与单选/多选/可搜索/远程搜索组合；键盘导航跨全量选项并滚动活动项可见；分组选项回退普通渲染并开发期告警（或支持分组，报告说明）；报告中给出大列表（如 10000 项）虚拟 vs 普通渲染对比，不改 perf 基线。
- **自定义选项及已选项展示**：`#option` 插槽（`{ option, selected, active }`）与 `#selected` 插槽（单选触发器展示 / 多选标签内容）。
- **已选项在远程结果替换后的标签保留**：维护已选值标签缓存；`options` 被远程结果替换后已选项仍显示缓存标签（新结果含同值选项时更新缓存）；从未见过的值回退显示值本身。
- **多选标签折叠**：`maxTagCount?: number`（0/缺省不限制）；超出时显示前 N 个标签 + `+M` 标签（可访问名称/提示包含隐藏项信息）。
- 既有行为（本地过滤、IME 保护、键盘 listbox、清空、Form 集成）保持兼容；文档 `apps/docs/components/select.md` 更新（`check:api` 0 差异）；新增示例并同步 `component.meta.ts`；e2e/visual/a11y 覆盖。

## 6. C15 订单管理参考应用契约（方案 §C15）

- 新增独立参考应用 `apps/admin-example/`（workspace 包 `@fit-apps/admin-example`，Vite + Vue Vapor `createVaporApp()`，无新增依赖、无路由/状态库）。
- 必须完成业务流程：订单列表 → 关键词搜索 → 日期范围筛选 → 远程客户选择 → 服务端排序及取消排序 → 分页及跨页勾选 → 批量操作 → Drawer 编辑订单 → Form 校验 → 附件上传 → 保存并刷新列表。
- 技术要求：
  - 只使用真实公开包 API（`@geniusmanyxh/fit-ui` 子路径或根入口 + `/style`）；禁止导入 `packages/*/src`、`@fit-internal/*` 或未公开工具。
  - 本地模拟数据与可控制的异步请求（可模拟延迟、失败、乱序响应）；不发起真实网络请求。
  - 覆盖正常、空数据、加载中、请求失败、重试、保存失败和请求乱序（迟到响应丢弃）。
  - 支持亮色、暗色及四档视口（desktop-1440 / laptop-1280 / tablet-768 / mobile-390）。
  - 验证一次完整流程：筛选 → 编辑 → 上传 → 保存 → 刷新。
  - 通过 tarball 独立消费验证：新增消费测试把应用复制到仓库外消费夹具，安装真实 tarball 后执行严格类型检查与生产构建（不依赖 monorepo 内部解析）。
  - 接入门禁：根脚本 `admin-example:build`（及 `admin-example:dev`），加入 `scripts/verify.mjs` 步骤并同步相关计数/步骤断言测试；e2e（新 spec，覆盖完整流程与异常态）、visual（明暗基准）、a11y（axe 零 serious/critical）。
- 该应用同时作为后续组件开发的集成回归项目。

## 7. 阶段验收

- 每任务 TDD 红→绿、两轮评审、报告 `docs/superpowers/reports/C1X-report.md`。
- 阶段集成后运行 `pnpm test:coverage`、`pnpm verify`（非浏览器步骤 + Chromium 全量 e2e/visual/a11y）、`pnpm test:perf`（环境限制如实记录）。
- 阶段总结报告 `docs/superpowers/reports/beta2-acceptance.md`。
