# U04 评审报告 — 修复 FitTable 核心状态管理

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-27
- 被评审分支：`fit2/u04-table-state`（tip `ab0d58a`，代码 `08bf0ea`/`94601e4`/`1e3db90`，基准 `776e111`）
- 合并提交：`d6439e0`（`--no-ff` 合并入 `fit2/u00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 复跑全绿）

## 一、需求符合性评审

| 任务卡/ADR-007 §3 要求 | 判定 | 证据 |
|---|---|---|
| 当前行按稳定行键管理，不依赖行对象引用 | ✅ | `currentKey` + `activeCurrentKey`；`rowClass` 按 `rowKeyOf(row) === activeKey` 判定 |
| 设置 `currentRowKey` 时以受控主键为准（点击/`setCurrentRow` 不覆盖） | ✅ | `controlledCurrentKey` 优先；`onRowClick`/`setCurrentRow` 受控时早退；单测覆盖 |
| 同主键替换对象保持高亮；数据为空不显示、主键再现恢复；异步加载定位 | ✅ | 单测：同主键刷新、异步加载、主键不存在与再现 |
| 无 `rowKey` 保留 WeakMap 对象身份 + 开发期警告；非受控点击与 `setCurrentRow` 可用 | ✅ | `row-key.ts` 未改；单测覆盖 |
| 选中集合按行键索引，保留原始行对象作为事件载荷 | ✅ | `selectionMap`（`Map<FitTableRowKey, FitTableRow>`）；事件载荷 `[...next.values()]` |
| 重复选中/取消幂等且不重复发事件；同主键刷新静默更新引用；跨页保留；当前页全选合并/取消仅影响当前页；`clearSelection()` 清空；单选替换；禁用行不可新增 | ✅ | `table-state.test.ts` 23 条；`syncSelectionReferences`（`flush: 'sync'`）；`toggleAllSelection` 合并/仅删当前页 |
| 集合未变化不重复发 `selection-change`/`select`/`select-all` | ✅ | `sameSelectionKeys` 比较；单测覆盖 |
| 保留 `ascending → descending → 取消`，取消时旧 `sort` 事件静默 | ✅ | 既有排序逻辑未改；单测 + e2e 覆盖 |
| 浅响应式数据契约文档化（`shallowRef` 数组替换；原地修改/`push()` 不支持） | ✅ | `table.md` 新增「数据更新契约」「当前行」章节；`types.ts` JSDoc 同步 |
| 回归测试覆盖 4.4 全部条目 | ✅ | 23 条单测 + 2 条 e2e（跨页全选合并/取消保留其他页；排序后选择随行移动与取消排序静默） |
| 保留现有公开接口和排序事件契约 | ✅ | `FitTableProps/Emits/Expose/Column` 类型签名未变；`row-key.ts`/`index.ts`/`examples/`/`style/` 未改 |

## 二、工程质量评审

- 改动范围：7 文件，全部在任务卡 `allowed_paths` 内（`packages/ui/src/table/{table.vue,types.ts,__tests__/*}`、`apps/docs/components/table.md`、`tests/e2e/integration/table-pagination.spec.ts`、报告）。
- 未改 `row-key.ts`、`index.ts`、`component.meta.ts`、`examples/`、`style/`、`pnpm-lock.yaml`、依赖版本、既有测试断言。
- 测试：新增 23 条单测 + 2 条 e2e；TDD 红 13 failed / 52 passed → 67 passed；`test:unit` 995→1018；`table.vue` 覆盖率 99.62/93.61/100/100；全量覆盖率 93.11/85.97/96.64/93.49（较基线略升）。
- 两轮自评审发现并修复：不可达分支移除、全选载荷最新引用与跨页返回引用更新断言、e2e 回归补充、受控键简化、未使用测试按钮、lint 报错、超契约同 tick 测试移除。
- 性能说明（接受，不阻塞）：
  - 线程在低负载时段测得 Table 单场景 render 45.8ms / sort 47ms，低于基线 68.5/110.7ms；`pnpm test:perf` 全量 8 场景超基线 10%，其中 6 个为本次未改动组件（button/input/bubble-list/streaming/dialog），基线环境为 AMD Ryzen AI 9 365 / node v24.12.0，本机为 Intel i9-14900HX / node v24.11.1 且共享机器负载高——判定为环境/基线不一致噪声，非 U04 回归；未修改 `tests/perf/baseline.json`。
  - 本机已安装 Playwright `chromium-1260` + `chromium_headless_shell-1260` + `ffmpeg-1013`（仅浏览器缓存，未改仓库依赖）；官方 `table-pagination` 命令 3/3 通过。
- 遗留说明（接受，不阻塞）：
  1. 动态切换 `rowKey` 字段名不在本次契约内（与既有实现一致）。
  2. 跨页保留语义：业务切换查询条件或删除行后需调用 `clearSelection()`，文档已说明。
  3. 未运行 visual/a11y 全量套件（本次未改模板/样式/ARIA；C09 浏览器用例 7/7 通过）。

## 三、Lead 复跑验证（.worktrees/integration，合并后）

日志：`gate-logs/u04-lead-verify.log`（2026-12-27 11:23–11:31 +08:00）

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `pnpm lint` | 0 | 通过 |
| `pnpm format:check` | 0 | 通过 |
| `pnpm typecheck` | 0 | 通过 |
| `pnpm build` | 0 | Core 35 + AI 6 构建通过；构建后 `git status` 干净（幂等） |
| `pnpm test:package` | 0 | 10 文件 / 88 用例通过 |
| `pnpm test:treeshake` | 0 | 6 文件 / 37 用例通过 |
| `pnpm test:unit` | 0 | 71 文件 / 1018 用例通过 |
| `pnpm test:coverage` | 0 | 71 文件 / 1018 用例；93.11% stmts / 85.97% branches / 96.64% funcs / 93.49% lines |
| `pnpm --filter @fit-apps/docs check:api` | 0 | 35 组件，缺页 0，差异 0 |
| `FIT_TEST_PORT=5384 FIT_GALLERY_TEST_PORT=5394 ... --project=chromium-desktop-1440 table-pagination` | 0 | 3 passed（30.0s） |

## 四、决定

- 合并入 `fit2/u00-integration`（`d6439e0`），U04 状态置 `ACCEPTED`。
- 下一步：从集成 tip 创建 `.worktrees/u05`（`fit2/u05-consumer`），派发 U05（真实发布包消费验收体系 + 本地候选 alpha.2）。
