# C12 评审报告 — FitTable 企业级能力升级

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-28
- 被评审分支：`fit2/c12-table`（tip `4fa69d1`，代码 `603027e`，基准 `a59c784`）
- 合并提交：见 `git log`（`--no-ff` 合并入 `fit2/c00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/c12` 复跑 15 项检查全部通过，含 visual 128、a11y 385、定向 Chromium e2e 16）

## 一、需求符合性评审

| 任务卡 C12 / ADR-010 §3 / 方案 §C12 要求 | 判定 | 证据 |
|---|---|---|
| 远程排序（`remoteSort`、`sort-change` 载荷 `FitTableSortState \| null`、保留 `sort`、不本地重排） | ✅ | `table.vue` `sortedRows` 跳过本地重排；`sort-change` 在本地/远程、`sort()`/`clearSort()`、`defaultSort` 变化时发出（取消传 `null`）；`sort` 事件保持旧行为；单测 + e2e 通过 |
| 受控选择（`selectedRowKeys` + `update:selectedRowKeys`、跨页勾选、既有事件保留） | ✅ | 受控键集合驱动勾选/半选/全选；`rowCache` 保留跨页行引用；`selection-change`/`select`/`select-all` 保留；非受控行为不变；单测 + e2e 通过 |
| 固定列（`fixed: 'left' \| 'right'`、sticky + 偏移、表头/表体对齐、分隔阴影） | ✅ | sticky 定位 + 列宽累加偏移；表头/表体对齐；`--fit-shadow-xs` 语义阴影；与选择列/序号列组合；e2e 横向滚动通过 |
| 列宽调整（`resizable`、拖动、`minWidth` 缺省 48px、`column-resize`、可访问手柄） | ✅ | 指针拖动 + 键盘 ArrowLeft/Right（10px）；`role="separator"` + 本地化 `aria-label`/`aria-valuenow`；`column-resize` 载荷 `{ key, width }`；单测 + e2e 通过 |
| 泛型类型（`FitTableColumn<Row>`/`FitTableProps<Row>`/`FitTableEmits<Row>`/`FitTableExpose<Row>`，默认 `FitTableRow` 兼容，负向断言） | ✅ | `types.ts` 泛型化 + `key: keyof Row & string`；`tests/unit/table-types.test.ts` 与 `tests/package/declaration-consumer.ts` 含 `@ts-expect-error` 负向断言；`test:consumer:types` 通过 |
| 树形数据（`tree` 展开/缩进/懒加载/加载态、`expandedRowKeys` 受控 + `expand-change`） | ✅ | `FitTableTreeConfig<Row>`（childrenKey/hasChildrenKey/lazy/load）；懒加载行内 loading + 卸载后丢弃结果；受控/默认展开键自动触发 load；单测 + e2e 通过 |
| 虚拟滚动（`virtual`/`rowHeight` 固定行高、可视区 + overscan、回退告警、键盘/选择/固定列/排序正确、性能对比） | ✅ | 仅渲染可视区 + overscan 5 行；缺 `height`/`maxHeight`、`spanMethod`、展开行时告警并回退普通渲染；`aria-rowcount`/`aria-rowindex` + 键盘导航；报告 10000 行对比：虚拟 22.5–23.2ms / 216 DOM 节点 vs 普通 1591.5–1627.2ms / 140032 节点；未改 perf 基线 |
| 行展开（`type: 'expand'`、`#expand` 插槽跨列、`rowExpandable`、受控/非受控） | ✅ | `defaultExpandedRowKeys` + 受控 `expandedRowKeys` + `expand-change`；`#expand` 跨全部列；`rowExpandable` 禁用；单测 + e2e 通过 |
| 列配置（`hidden`、`setColumnVisible`/`setColumnOrder`、持久化示例） | ✅ | 列 `hidden` + expose 方法；`column-config.vue` 示例含 localStorage 持久化；单测 + e2e 通过 |
| `FitTableEnhancement` 接口与默认关闭新增高级功能 | ✅ | `FitTableProps<Row> extends FitTableEnhancement`；全部新能力默认关闭；C09 回归 e2e/a11y/visual 通过 |
| 文档/示例/生成产物/测试/消费 | ✅ | `apps/docs/components/table.md` 更新（`check:api` 41 组件 0 差异，解析器支持泛型/extends）；8 个新示例（公开示例 127 → 135）；16 张新视觉基准；e2e 16、a11y 385、visual 128；`test:package` 93、`test:treeshake` 37、`test:consumer` 35 |

## 二、工程质量评审

- 改动范围：78 文件，全部在任务卡 allowed paths 内（`packages/ui/src/table/`、locale、生成产物、`apps/docs/components/table.md`、`apps/docs/scripts/check-api.mjs`、`tests/**`、报告、`gate-logs/` 证据）；`pnpm-lock.yaml`、`pnpm-workspace.yaml` 零 diff；未新增依赖。
- TDD：红证据 `gate-logs/c12-tdd-red-*.log`（exit 1）→ 实现后绿。
- 视觉基准：新增 16 张 `c12-*.png`（8 示例 × 明暗）；更新 2 张既有 `playground-{light,dark}.png`（首页新增 8 个 table 示例链接，+256px = 8×32px；before/after sha 证明其余既有基准零改动）。Lead 复核渲染图（`c12-fixed-columns-light`、`c12-virtual-dark`）：固定列左右 sticky 与分隔、虚拟滚动 1000 行渲染正确；接受。
- 公共 API：新增 `FitTableEnhancement`、`FitTableTreeConfig<Row>`、`FitTableColumnResizePayload`、`FitTableFixed`；`FitTableColumn<Row>`/`FitTableProps<Row>`/`FitTableEmits<Row>`/`FitTableExpose<Row>` 泛型化（默认 `FitTableRow` 兼容）；新增 props/events/slots/expose 均为兼容扩展；无破坏性变更。
- 两轮自评审发现并修复：展开键自动触发懒加载、`height` 非法值回退、固定列阴影改用语义令牌、自动布局列宽以实测宽度起算、`tree.lazy` 无 `load` 时展开按钮、固定列示例宽度、en-US ARIA 断言、`check-api` 解析器支持泛型/extends、playground 基准证据、临时基准文件清理。
- 遗留说明（接受，不阻塞）：
  1. 虚拟滚动首版仅支持固定行高；`spanMethod`、展开行、缺 `height`/`maxHeight` 时回退普通渲染并开发期告警。
  2. 受控选择载荷行对象来自已见行缓存；从未加载过的键无法构造行对象（键集合仍正确）。
  3. 树形懒加载失败清理 loading 并允许重试，暂无错误占位/重试按钮 UI。
  4. 固定列阴影使用语义 `--fit-shadow-xs`（全向柔和阴影）。
  5. 本机仅 Chromium；Firefox/WebKit 与 tablet/laptop 视口未运行（全量跨浏览器矩阵由 CI 夜间/发布候选 workflow 覆盖）。
  6. `pnpm test:perf` 不在 C12 门禁清单，未改性能基线；10000 行对比为临时基准（文件已清理）。

## 三、Lead 复跑验证（.worktrees/c12，合并前）

日志：`gate-logs/c12-lead-verify.log`（2026-12-28 20:21–20:36 +08:00；首次运行因电脑更新重启中断，重启后完整重跑）

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm test:unit` | PASS（108 文件 / 1708 用例） |
| `pnpm test:coverage` | PASS（108 文件 / 1708 用例；Statements 98.78% / Branches 94.51% / Functions 99.14% / Lines 99.74%；公共工具 13/13 100%） |
| `pnpm build` | PASS（41 UI + 6 AI） |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（41 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| 定向 e2e（`tests/e2e/components/c12.spec.ts`，chromium-desktop-1440 + mobile-390） | PASS（16 passed，25.4s） |
| `pnpm test:visual` | PASS（128 passed，1.7m） |
| `pnpm test:a11y` | PASS（385 passed，3.7m） |

## 四、结论

ACCEPTED。C12 状态 ACCEPTED。下一任务 C13（FitForm 表单能力增强）从 `fit2/c00-integration` 最新 tip 创建 worktree `.worktrees/c13` 派发。
