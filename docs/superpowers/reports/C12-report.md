# C12 交付报告 — FitTable 企业级能力升级

## 一、任务信息

| 项目     | 内容                                                                                     |
| -------- | ---------------------------------------------------------------------------------------- |
| 任务编号 | C12（FitUI 2.0 Beta.2，企业级核心组件增强）                                              |
| 分支     | `fit2/c12-table`                                                                         |
| worktree | `F:/CodeSpace/FitUI/.worktrees/c12`                                                      |
| 基准 SHA | `a59c784a468c50318b1fe9544d0e8475368b40dd`（`fit2/c00-integration` 验收 tip）            |
| 代码提交 | `603027e643901c9339661a5b176775ab7af27be4`（`feat(table): 升级 FitTable 企业级能力`）   |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 Captain 最终回复）                                 |
| 依据     | `AGENTS.md`、`CREW.md`、ADR-010 §2/§3、`docs/superpowers/tasks/C12.md`、升级方案 §C12   |
| 状态     | `READY_FOR_REVIEW`                                                                       |

## 二、问题复现（TDD 红证据）

C12 目标：在既有 `FitTable` 上以兼容扩展方式实现 9 项企业级能力（远程排序、受控选择、固定列、列宽调整、泛型类型、树形数据、虚拟滚动、行展开、列配置），默认全部关闭，既有行为不变；同步文档、示例、单测、e2e/visual/a11y 与生成产物断言。实现前先写失败测试并执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/table/__tests__/table-sort-selection.test.ts` | 13 tests / 13 failed（`sort-change`、`update:selectedRowKeys`、`expand-change` 等尚未实现） | 1 | `gate-logs/c12-tdd-red-sort-selection.log` |
| `pnpm exec vitest run packages/ui/src/table/__tests__/table-fixed-resize.test.ts` | 12 tests / 12 failed（固定列类名/偏移、resize 手柄与事件尚未实现） | 1 | `gate-logs/c12-tdd-red-fixed-resize.log` |
| `pnpm exec vitest run packages/ui/src/table/__tests__/table-tree-expand.test.ts` | 13 tests / 13 failed（树形展开、懒加载、行展开尚未实现） | 1 | `gate-logs/c12-tdd-red-tree-expand.log` |
| `pnpm exec vitest run packages/ui/src/table/__tests__/table-virtual-config.test.ts` | 14 tests / 14 failed（虚拟滚动、列配置尚未实现） | 1 | `gate-logs/c12-tdd-red-virtual-config.log` |
| `pnpm exec vitest run tests/unit/table-types.test.ts` | 类型测试失败（泛型 `FitTableColumn<Row>` / `FitTableProps<Row>` 等尚未实现） | 2 | `gate-logs/c12-tdd-red-types.log` |

实现后浏览器验收阶段复现并处理了以下现象（保留日志）：

- 首轮全量 visual：126 passed / 2 failed，仅 `playground-light.png` / `playground-dark.png` 变化（expected 1440×4321 → actual 1440×4577，+256px = 首页新增 8 个 table 示例链接 × 32px 行高）；像素证据：light/dark 均 delta 256、diffPixels 47439/47476、diffRatio 0.0076、diffBox minX 24 / minY 3052 / maxX 282 / maxY 4320、topMismatch 0；仅更新这两个 playground 基准后全量 visual 128/128 通过。
- 首轮全量 a11y：382 passed / 3 failed；其中 1 项为 C12 新增动态用例仍按声明列宽 160 断言（改为读取实测 `aria-valuenow` 后 +10），另 2 项为既有 `q04-core` `avatar/fallback` 外部 404 图片在 5s 内未触发回退（环境网络抖动，非本次改动）；修正 C12 用例后定向重跑 83 passed，全量 a11y 385/385 通过。
- 首轮定向 e2e mobile-390：列宽调整用例断言初始宽度 ≥160，但 390 视口下自动布局将列压缩到 `minWidth` 100；改为断言 ≥100 并按实测宽度动态计算拖动/键盘/钳制事件次数后，desktop-1440 + mobile-390 共 30/30 通过。

## 三、根因

1. **既有 FitTable 能力边界**：Beta.1 的 `FitTable` 只有基础排序、选择、合并、合计、空态/加载态；缺少远程排序协议、受控选择键集合、固定列偏移、列宽调整、树形/懒加载、虚拟滚动、行展开与列配置，且类型未与行类型关联。
2. **兼容扩展设计**：新增 `FitTableEnhancement`（`remoteSort`、`selectedRowKeys`、`expandedRowKeys`、`virtual`、`rowHeight`），`FitTableProps<Row>` 继承；新增列字段 `fixed`、`resizable`、`hidden`、`type: 'expand'`；新增 props `defaultExpandedRowKeys`、`tree`、`rowExpandable`；新增事件 `sort-change`、`update:selectedRowKeys`、`expand-change`、`update:expandedRowKeys`、`column-resize`；新增 expose `setColumnVisible`、`setColumnOrder`。所有新增高级能力默认关闭，既有渲染与事件契约不变。
3. **远程排序**：`remoteSort` 开启时 `sortedRows` 与树形层级排序均跳过本地重排；表头仍按 asc → desc → 取消循环并更新 `aria-sort`；`sort-change` 在本地/远程状态变化、`sort()`/`clearSort()`、初始挂载后的 `defaultSort` 变化时发出（取消传 `null`）；`sort` 事件保持旧版行为（取消不发出）。
4. **受控选择**：`selectedRowKeys` 受控时以外部键集合驱动勾选/半选/全选；跨页键保留，`rowCache` 缓存已见行对象供 `selection-change`/`select`/`select-all` 载荷；受控与非受控模式均发出 `update:selectedRowKeys`，非受控内部 Map 行为不变。
5. **固定列与列宽调整**：固定列通过 sticky 定位 + 按列宽（调整后宽度 / 实测宽度 / 声明宽度）累加偏移实现，表头/表体对齐，边缘使用 `--fit-shadow-xs` 语义阴影；列宽调整支持指针拖动与键盘 `ArrowLeft`/`ArrowRight`（步长 10px），最小宽度取 `minWidth`（缺省 48px），手柄为 `role="separator"` + 本地化 `aria-label` + `aria-valuenow`/`aria-valuemin`，宽度变化发出 `column-resize`。
6. **泛型类型**：`FitTableColumn<Row>`、`FitTableProps<Row>`、`FitTableEmits<Row>`、`FitTableExpose<Row>`、`FitTableTreeConfig<Row>` 与行类型关联，列 `key` 约束为 `keyof Row & string`，回调与事件载荷使用 `Row`，默认 `Row = FitTableRow` 向后兼容；单测与独立消费夹具均含 `@ts-expect-error` 负向断言。
7. **树形与行展开**：`tree` 配置支持 `childrenKey`/`hasChildrenKey`/`lazy`/`load`；树形列取首个普通数据列并按层级缩进；懒加载行内 loading 态（`aria-busy` + spinner），Promise 卸载后丢弃结果；`expandedRowKeys` 受控/`defaultExpandedRowKeys` 非受控，树形与行展开共用展开键集合；`expand` 列 + `#expand` 插槽跨全部列 + `rowExpandable` 禁用；受控/默认展开键包含懒加载行时自动触发 `load`。
8. **虚拟滚动**：`virtual` + `rowHeight`（默认 44px）仅渲染可视区 + overscan 5 行，上下 spacer 撑起滚动高度；`aria-rowcount`/`aria-rowindex` 反映全量位置，根容器可聚焦并支持方向键/PageUp/PageDown/Home/End；缺少 `height`/`maxHeight`、`spanMethod`、存在展开行时开发期告警一次并回退普通渲染；`rowHeight` 非正数告警并回退 44px。
9. **列配置**：`hidden` 默认隐藏；`setColumnVisible` 动态覆盖（优先于 `hidden`）；`setColumnOrder` 按给定 key 排序并追加未列出列；示例展示显隐、顺序与 `localStorage` 持久化（仅浏览器环境读写并捕获异常）。
10. **文档与生成产物**：`apps/docs/scripts/check-api.mjs` 解析器补充泛型接口与 `extends` 继承解析（含单测），`table.md` 更新 Props/Events/Slots/Exposes/FitTableColumn/CSS Variables/无障碍/Vapor/泛型章节；`component.meta.ts` 同步 8 个新示例；`pnpm build:ui` 重新生成 `examples.json`/`manifest.json`/`docs-nav.json`（公开示例 127 → 135）。
11. **视觉基准变化**：playground 首页索引由 `examples.json` 驱动，8 个新 table 示例链接按 ID 排序与既有 table 链接交错，页面高度 +256px；以实际像素 diff 为依据仅更新 `playground-{light,dark}.png`，其余既有基准零改动；新增 16 张 `c12-*.png` 基准。
12. **性能基准**：临时 10000 行示例对比虚拟 vs 普通渲染（不修改 `tests/perf/baseline.json` / `scenarios-baseline.json`）：虚拟滚动约 22.5–23.2ms / 216 DOM 节点；普通渲染约 1591.5–1627.2ms / 140032 DOM 节点；临时示例与临时 spec 已删除，生成产物已恢复。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `packages/ui/src/table/types.ts` | 新增 `FitTableFixed`、`FitTableColumnResizePayload`、`FitTableTreeConfig<Row>`、`FitTableEnhancement`；`FitTableColumn<Row>` 增加 `fixed`/`resizable`/`hidden`/`type: 'expand'` 与泛型 `key`/回调；`FitTableProps<Row>` 继承增强属性并新增 `defaultExpandedRowKeys`/`tree`/`rowExpandable`；`FitTableEmits<Row>`/`FitTableExpose<Row>` 泛型化并新增事件/方法。 |
| `packages/ui/src/table/table.vue` | 实现 9 项能力：远程排序与 `sort-change`、受控选择与跨页键、固定列偏移/边缘类、列宽拖动/键盘/事件、树形展开/缩进/懒加载/自动加载、虚拟滚动与回退告警/键盘、行展开与 `#expand`、列显隐/顺序；清理 ResizeObserver/指针监听/定时器/卸载后异步结果。 |
| `packages/ui/src/table/style/index.css` | 固定列 sticky 与 `--fit-shadow-xs` 边缘阴影、列宽手柄、树形/展开按钮与缩进、虚拟行高/spacer、加载 spinner、reduced-motion 降级；仅引用 Design Tokens。 |
| `packages/ui/src/table/index.ts` | 导出新增类型；更新入口注释。 |
| `packages/ui/src/table/component.meta.ts` | 描述与 `examples` 同步 8 个新示例（共 12 个）。 |
| `packages/ui/src/locale/messages.ts` | 新增 `resizeColumn`/`expandRow`/`collapseRow` 中英文文案；移除未使用的 `table.loading`。 |
| `packages/ui/src/table/examples/{remote-sort,controlled-selection,fixed-columns,column-resize,tree,virtual,expand,column-config}.vue`（新增） | 8 个公开示例，含确定性 `data-testid`、定时器/加载清理、localStorage 持久化与受控 v-model 演示。 |
| `packages/ui/src/table/__tests__/{table-sort-selection,table-fixed-resize,table-tree-expand,table-virtual-config}.test.ts` + 4 个 host（新增） | 新增 64 个单测（14+16+17+17，含评审补充用例），覆盖 9 项能力、边界、回退告警、清理与无障碍属性。 |
| `tests/unit/table-types.test.ts`（新增） | 泛型正负类型断言（`@ts-expect-error`）。 |
| `tests/package/declaration-consumer.ts` | 独立消费夹具增加 FitTable 泛型正负类型断言。 |
| `apps/docs/scripts/check-api.mjs` / `.d.mts`、`tests/unit/docs-api-check/check-api.test.ts` | 解析器支持泛型接口与 `extends` 继承；新增 3 个解析测试。 |
| `apps/docs/components/table.md` | 更新 9 项能力说明、8 个 DemoFrame、泛型类型章节、Props/FitTableColumn/Events/Slots/Exposes/CSS Variables/无障碍/Vapor 章节。 |
| `packages/ui/src/generated/{examples,manifest,docs-nav}.json` | `pnpm build:ui` 生成产物：新增 8 个示例源码与元数据/导航。 |
| `tests/e2e/components/c12.spec.ts`（新增，8 用例） | 远程排序、受控选择、固定列、列宽调整、树形、虚拟滚动、行展开、列配置。 |
| `tests/visual/components/c12.spec.ts`（新增，16 基准） | 8 个新示例 × 明暗两主题基准。 |
| `tests/accessibility/components/c12.spec.ts`（新增，24 用例） | 8 个新示例 × 明暗 + 6 个动态交互态 + 画廊回归。 |
| `tests/visual/__snapshots__/visual-chromium/c12-*.png`（新增 16 张） | 新示例明暗视觉基准。 |
| `tests/visual/__snapshots__/visual-chromium/playground-{light,dark}.png` | 因首页新增 8 个示例链接更新（证据见 §2/§7）。 |
| `packages/ui/src/locale/__tests__/components.test.ts` | 新增 en-US 列宽手柄/展开收起 ARIA 断言。 |
| `gate-logs/c12-*.log`、`gate-logs/c12-visual-baseline-{before,after}.sha`（新增，强制跟踪） | TDD 红证据、各门禁、视觉基准证据与浏览器验收日志。 |
| `docs/superpowers/reports/C12-report.md`（新增） | 本报告。 |

未修改：`pnpm-lock.yaml`、`pnpm-workspace.yaml`、根配置、公共 tsconfig、`AGENTS.md`、任务卡、`tests/perf/baseline.json`、`tests/perf/scenarios-baseline.json`、其他任务 worktree；未删除/跳过/削弱既有测试，未扩大覆盖率排除范围。

## 五、API 影响

- **新增类型（`@geniusmanyxh/fit-ui/table` 与根入口导出）**：`FitTableEnhancement`、`FitTableTreeConfig<Row>`、`FitTableColumnResizePayload`、`FitTableFixed`；既有 `FitTableColumn<Row>`、`FitTableProps<Row>`、`FitTableEmits<Row>`、`FitTableExpose<Row>` 泛型化，默认 `Row = FitTableRow` 保持向后兼容。
- **新增 Props（默认关闭）**：
  - `remoteSort?: boolean`（默认 `false`）：仅通知业务，不本地重排。
  - `selectedRowKeys?: (string | number)[]`：受控选中键集合（`v-model:selectedRowKeys` / `update:selectedRowKeys`）。
  - `expandedRowKeys?: (string | number)[]`：受控展开键集合（树形与行展开共用）。
  - `defaultExpandedRowKeys?: (string | number)[]`：非受控展开键初始值。
  - `tree?: FitTableTreeConfig<Row>`：`childrenKey`（默认 `'children'`）、`hasChildrenKey`（默认 `'hasChildren'`）、`lazy`、`load`。
  - `rowExpandable?: (row: Row) => boolean`：行展开列是否可展开（缺省全部可展开）。
  - `virtual?: boolean`（默认 `false`）、`rowHeight?: number`（默认 `44`）。
- **新增列字段**：`fixed?: 'left' | 'right'`、`resizable?: boolean`、`hidden?: boolean`、`type` 增加 `'expand'`；`key` 类型为 `keyof Row & string`。
- **新增事件**：`sort-change(state: FitTableSortState | null)`、`update:selectedRowKeys(keys)`、`expand-change(keys, row, expanded)`、`update:expandedRowKeys(keys)`、`column-resize({ key, width })`；既有 `sort`/`selection-change`/`select`/`select-all`/`row-*`/`header-click`/`cell-click` 行为保持。
- **新增 Slots**：`expand`（`{ row, index }`，跨全部列）。
- **新增 Exposes**：`setColumnVisible(key, visible)`、`setColumnOrder(keys)`；既有 `sort`/`clearSort`/`toggleRowSelection`/`clearSelection`/`toggleAllSelection`/`setCurrentRow` 保持。
- **兼容性**：所有新增高级能力默认关闭；既有示例与 C09 回归 e2e/a11y/visual 全部通过；`FitTableColumn` 默认泛型保持 `FitTableRow` 兼容；无依赖变更。

## 六、测试命令、结果与退出码

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm lint` | 0 warnings / 0 errors（910 files） | 0 | `gate-logs/c12-lint.log` |
| `pnpm format:check` | All matched files use the correct format（1101 files） | 0 | `gate-logs/c12-format-check.log` |
| `pnpm typecheck` | vue-tsc 通过 | 0 | `gate-logs/c12-typecheck.log` |
| `pnpm test:unit` | 108 files / 1708 tests passed | 0 | `gate-logs/c12-test-unit.log` |
| `pnpm test:coverage` | 108 files / 1708 tests passed；All files 98.78% stmts / 94.51% branches / 99.14% funcs / 99.74% lines；`table.vue` 99.77% / 94.89% / 100% / 99.85%；公共工具 100% | 0 | `gate-logs/c12-test-coverage.log` |
| `pnpm build` | UI 41 组件 + AI 6 组件构建完成 | 0 | `gate-logs/c12-build.log` |
| `pnpm test:package` | 11 files / 93 tests passed | 0 | `gate-logs/c12-test-package.log` |
| `pnpm test:treeshake` | 6 files / 37 tests passed | 0 | `gate-logs/c12-test-treeshake.log` |
| `pnpm test:consumer` | types 2 files/9 tests；styles 4/14；examples 1/4（公开示例 135）；size-audit 1/8；全部通过 | 0 | `gate-logs/c12-test-consumer.log` |
| `pnpm docs:build` | VitePress 构建完成 | 0 | `gate-logs/c12-docs-build.log` |
| `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 条 | 0 | `gate-logs/c12-check-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录 covered 35 / pending 0 / missing 0 | 0 | `gate-logs/c12-check-coverage.log` |
| `pnpm test:visual` | 128 passed（含 16 张新 c12 基准与更新后的 playground 基准） | 0 | `gate-logs/c12-test-visual.log` |
| `pnpm test:a11y` | 385 passed（含 C12 24 用例与既有全量） | 0 | `gate-logs/c12-test-a11y.log` |
| `FIT_TEST_PORT=5407 FIT_GALLERY_TEST_PORT=5417 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --project=chromium-mobile-390 tests/e2e/components/c12.spec.ts tests/e2e/components/c09.spec.ts` | 30 passed（C12 8×2 + C09 7×2） | 0 | `gate-logs/c12-e2e.log` |

补充说明：

- `test:package` 与 `test:treeshake` 串行执行，未并行；共享消费夹具串行。
- 首轮全量 a11y 的 `q04-core` `avatar/fallback` 两项失败为外部 404 图片回退超时（环境网络抖动），定向重跑与全量重跑均通过；未修改该既有测试。
- 首轮全量 visual 的 2 项失败仅 `playground-{light,dark}.png`，已按像素证据更新；`gate-logs/c12-visual-baseline-before.sha` 与 `after.sha` 对比确认既有基准仅这两个文件哈希变化。

## 七、浏览器验证与截图

- **定向 e2e（Chromium desktop-1440 + mobile-390）**：`tests/e2e/components/c12.spec.ts` 8 用例 × 2 视口 + `c09.spec.ts` 7 用例 × 2 视口 = 30 passed。覆盖：
  - 远程排序：loading 期间不本地重排、asc → desc → 取消、`sort-change(null)`、`sort` 取消不发出。
  - 受控选择：`v-model:selectedRowKeys`、跨页勾选保持、外部键集合更新、清空。
  - 固定列：横向滚动、sticky 偏移、表头/表体对齐、边缘阴影类、固定选择列勾选。
  - 列宽调整：指针拖动 +40px、键盘 ±10px、`minWidth` 钳制、`column-resize` 事件与 `aria-valuenow`。
  - 树形：静态子节点展开/缩进、懒加载 `aria-busy` + spinner、收起保留子键、可见行选择。
  - 虚拟滚动：`aria-rowcount=1001`、仅渲染可视区、spacer 高度、键盘 End/Home、选择、排序、固定列。
  - 行展开：`#expand` 跨 5 列、`rowExpandable` 禁用、受控展开键与 `expand-change`。
  - 列配置：显隐切换、顺序调整、`localStorage` 刷新恢复、重置清除。
- **视觉基准**：新增 16 张 `tests/visual/__snapshots__/visual-chromium/c12-{remote-sort,controlled-selection,fixed-columns,column-resize,tree,virtual,expand,column-config}-{light,dark}.png`；全量 visual 128/128 通过。playground 基准更新证据见 `gate-logs/c12-visual-theme-baseline-evidence.log`（1440×4321 → 1440×4577，delta 256 = 8 × 32px；light diffPixels 47439 / dark 47476，diffRatio 0.0076，diffBox 仅链接列表列 x 24–282 / y 3052–4320，topMismatch 0）。
- **无障碍**：`tests/accessibility/components/c12.spec.ts` 24 用例（8 示例 × 明暗 + 远程排序 loading、树形展开/懒加载、虚拟滚动、行展开、列配置切换、列宽手柄键盘聚焦 + 画廊回归），axe 零 serious/critical；全量 a11y 385/385 通过。
- **文档站**：`docs:build` 成功；`check:api` 0 差异；`check:coverage` 35/35 覆盖。

## 八、性能与体积

- **10000 行渲染对比**（临时示例 + 临时 Playwright spec，Chromium desktop-1440，`performance.now()` 包住数据赋值 + `nextTick`，DOM 节点数统计 `[data-testid="bench-table"] *`；临时文件已删除，未修改 perf 基线）：
  - 虚拟滚动（`virtual` + `rowHeight=40` + `height=320`）：22.5ms / 23.2ms，216 DOM 节点。
  - 普通渲染：1591.5ms / 1627.2ms，140032 DOM 节点。
  - 结论：虚拟滚动渲染耗时约降低 98.6%，DOM 节点数约减少 99.85%，收益显著。
- **体积**：`packages/ui/src/table/style/index.css` 8,957 B raw / 2,163 B gzip；无新增依赖；`test:package`、`test:treeshake`、`test:consumer` 体积/摇树/消费审计全部通过。
- **运行时开销**：虚拟滚动仅渲染可视区 + overscan 5 行；固定列偏移/列宽测量使用 ResizeObserver 并在卸载时断开；树形懒加载 Promise 卸载后丢弃结果；列宽拖动监听在 pointerup/pointercancel/卸载时清理。

## 九、两轮评审发现与修复

### 第一轮（契约与需求对照）

| 编号 | 发现 | 修复 |
| --- | --- | --- |
| R1-1 | 受控/默认 `expandedRowKeys` 包含懒加载行时未自动触发 `tree.load`，行显示已展开但无子节点/加载态 | 新增展开键/树配置/数据 watcher 自动加载（置于 `rowCache` 初始化之后避免 TDZ）；补失败测试后转绿（`table-tree-expand.test.ts` 17 tests） |
| R1-2 | `height` 为 `NaN` 或 `'0px'` 时被当作有效滚动容器，虚拟滚动未回退 | 修正 `hasSizeProp` 数值/px 解析校验；补失败测试后转绿（`table-virtual-config.test.ts` 17 tests） |
| R1-3 | 固定列边缘阴影使用自定义 `color-mix` 内部变量，违反 CSS 纪律测试「阴影一律引用 `--fit-shadow-*` 语义令牌」 | 改用 `var(--fit-shadow-xs)`；重生成 fixed-columns/virtual 视觉基准；`component-states.test.ts` 17 tests 通过 |
| R1-4 | 自动布局下列宽调整以声明宽度而非实测宽度起算，拖动会先跳变/收缩列；`aria-valuenow` 与视觉宽度不一致 | `currentWidthOf` 优先 `resizedWidths ?? measuredWidths ?? width ?? minWidth ?? 120`；`lastWidth` 取整避免零位移事件；e2e/a11y 改为按实测宽度动态断言 |
| R1-5 | 新增 `table.loading` 语言文案未被使用；测试文件存在未使用 helper 导致 lint 失败 | 移除未使用文案与 helper；`pnpm lint` 0 errors |

### 第二轮（工程、边界、无障碍与文档）

| 编号 | 发现 | 修复 |
| --- | --- | --- |
| R2-1 | `tree.lazy: true` 但未提供 `load` 时，`hasChildren` 行仍渲染可点击展开按钮但永远无子节点 | `hasTreeChildren` 要求 `typeof tree.load === 'function'` 才按懒加载标记显示展开按钮 |
| R2-2 | 固定列示例根容器未限宽，视觉基准含大量空白且与其它示例宽度不一致 | 根容器 `max-width: 560px`，内层滚动容器 `max-width: 100%`；重生成 fixed-columns 基准 |
| R2-3 | 新增列宽手柄/展开收起按钮的 en-US ARIA 文案缺少回归断言 | 在 `locale/__tests__/components.test.ts` 增加 en-US 断言（23 tests 通过） |
| R2-4 | `check-api` 解析器不支持泛型接口与 `extends` 继承，`FitTableProps` 继承 `FitTableEnhancement` 后无法核对文档 | 更新解析器（`extractExtendsClause` + 泛型头部匹配）与 `.d.mts`，新增 3 个解析测试；`check:api` 0 差异 |
| R2-5 | 新增 8 个示例会改变 playground 首页基准；需证明其余既有基准零改动 | 记录 before/after sha 与像素 diff 证据，仅更新 `playground-{light,dark}.png`；全量 visual 128 passed |
| R2-6 | 列宽实测宽度修复后，a11y 动态用例仍断言固定 170；全量 a11y 首轮另遇既有 avatar 外链超时 | 改为动态读取初始 `aria-valuenow` +10；全量 a11y 重跑 385 passed；未改既有测试 |
| R2-7 | 临时 10000 行基准文件需清理，避免进入生成产物/提交 | 删除临时示例与 spec，重新 `build:ui` 确认 `examples.json` 无 bench 条目；perf 基线未改 |

两轮评审后无未解决的高/中严重度问题；所有修复均有对应测试或证据日志。

## 十、遗留风险

1. **虚拟滚动首版限制**：仅支持固定行高；`spanMethod`、存在展开行或缺少 `height`/`maxHeight` 时回退普通渲染并开发期告警一次；不定高行需业务改用普通渲染或分页。
2. **受控选择载荷边界**：`selection-change`/`select`/`select-all` 的行对象来自已见行缓存；若受控 `selectedRowKeys` 包含从未加载过的键，事件载荷无法构造对应行对象（键集合仍保持正确）。
3. **树形懒加载失败**：加载失败会清理 loading 态并允许再次展开重试，但暂无错误占位/重试按钮 UI；业务可通过数据刷新或重新展开重试。
4. **固定列阴影**：为满足 CSS 纪律使用语义 `--fit-shadow-xs`（全向柔和阴影），未使用自定义方向性阴影；视觉上为固定列边缘提供分隔。
5. **列宽自动布局**：自动布局下以实测宽度起算，浏览器已验证；jsdom 无布局时回退声明宽度（单测覆盖声明宽度路径）。
6. **浏览器覆盖**：按任务卡执行 Chromium desktop-1440 + mobile-390 定向 e2e；Firefox/WebKit 未在本次任务中运行。
7. **既有环境抖动**：全量 a11y 首轮 `q04-core` `avatar/fallback` 因外部 404 图片回退超时失败一次，重跑通过；与本任务改动无关。

## 十一、提交记录

| 提交 | 说明 |
| --- | --- |
| `603027e643901c9339661a5b176775ab7af27be4` | `feat(table): 升级 FitTable 企业级能力`（实现、类型、样式、示例、单测、e2e/visual/a11y、文档、生成产物、视觉基准与门禁证据） |
| 本文件所在提交 | `docs(table): 补充 C12 交付报告`（最终 SHA 见 Captain 最终回复） |

## 十二、状态

`READY_FOR_REVIEW`

- 9 项企业级能力全部实现并默认关闭，兼容既有行为。
- 交付门禁全部通过：lint、format:check、typecheck、test:unit、test:coverage、build、test:package、test:treeshake、test:consumer、docs:build、check:api、check:coverage、test:visual、test:a11y、定向 Chromium e2e（desktop-1440 + mobile-390）。
- 10000 行虚拟 vs 普通渲染基准已记录，未修改性能基线；视觉基准仅按证据更新 playground 两张并新增 16 张 c12 基准。
- 无待 Captain 决策的阻塞项；等待评审与集成。
