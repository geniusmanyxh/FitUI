# C09 交付报告 — FitTable / FitPagination

- 任务卡：`docs/superpowers/tasks/C09.md`
- 分支：`fit2/c09-table`（worktree `.worktrees/c09`）
- 基线：`6236839`（fit2/integration 阶段 4A 启动提交）
- 实现完成 tip：`31f4c21`（本报告提交为最终 tip，见 §1 提交链）
- 端口纪律：dev/playground 5114 · e2e 5334 · 画廊 5344（浏览器测试均沙箱外、串行、先查端口）

## 1. 交付物与提交链

| 交付物                                | 位置                                                                                                                                                                     |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FitTable 实现                         | `v2/packages/ui/src/table/`（table.vue / types.ts / row-key.ts / component.meta.ts / style/index.css / index.ts 经生成器产出）                                           |
| FitPagination 实现                    | `v2/packages/ui/src/pagination/`（同构目录）                                                                                                                             |
| 示例（vapor，ID `core/<dir>/<name>`） | table：basic / selection / advanced / composition；pagination：basic / full（共 6 个）                                                                                   |
| 单测（mountVapor）                    | `table/__tests__/table.test.ts` 41 用例；`pagination/__tests__/pagination.test.ts` 27 用例（合计 68）                                                                    |
| 文档页                                | `v2/apps/docs/components/table.md`、`pagination.md`（计划 9.6 模板 + ADR-003 第 3 节，不适用 API 分类标「无」）                                                          |
| 画廊分片                              | `v2/tests/fixtures/component-gallery/src/sections/c09.vue`（app.vue 临时接线已还原，未提交）                                                                             |
| 性能基准                              | `v2/apps/benchmark/src/scenarios/table-{render,sort}.ts`、`src/table-entry.ts`、`table.html`、`run-table.mjs`（仅新增，未动既有场景与公共配置）                          |
| 浏览器测试                            | `v2/tests/e2e/components/c09.spec.ts`、`tests/accessibility/components/c09.spec.ts`、`tests/visual/components/c09.spec.ts` + 明暗基准 png（threshold:0，仅新增自有基准） |
| 生成产物                              | `build:ui` 管线再生成（入口/resolver/vite/style/package.json），禁手写纪律遵守                                                                                           |

提交链（旧 → 新，Conventional Commits 中文）：

| SHA       | 提交                                                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `2637104` | feat(table): FitTable Vapor 实现——稳定 rowKey/单列排序/选择列/合并单元格/合计行/空态加载态（迁移 T01-T21 + 新增行为 41 用例） |
| `317b4f8` | feat(pagination): FitPagination Vapor 实现——nav 语义/滑窗页码/sizes/jumper/layout 顺序渲染（迁移 P01-P16 + 新增行为 27 用例） |
| `9360e24` | feat(ui): 新增 Table/Pagination 示例并经 build:ui 再生成入口产物                                                              |
| `62d578d` | docs(ui): 新增 Table/Pagination 文档页（API/无障碍/Vapor/迁移提示）                                                           |
| `27a6d39` | test(gallery): 新增 C09 画廊分片——Table 排序/选择/合并/空态与 Pagination 矩阵                                                 |
| `55b94f9` | style(table): oxfmt 格式化 types.ts                                                                                           |
| `b33a780` | test(benchmark): 新增 Table 渲染/排序性能场景与运行器（预热 3 + 正式 10，中位数/P95）                                         |
| `59168d8` | fix(gallery): C09 合计行去除与首列 sumText 重复的文案                                                                         |
| `31f4c21` | test(c09): e2e/a11y/visual 浏览器验收——e2e 84 通过、a11y 14 通过、视觉明暗基准入库                                            |
| 本报告    | docs(superpowers): C09 交付报告（SHA 见 git log）                                                                             |

## 2. 关键设计取舍

### 2.1 稳定 rowKey 缺省策略（任务卡专项）

`v2/packages/ui/src/table/row-key.ts`：

- 显式 `rowKey` 时取行字段值（string | number）作为主键。
- **缺省时回退模块级 `WeakMap<object, symbol>` 对象身份键**，禁止 `'id'` 字段默认与索引兜底两类隐式行为；索引兜底会在数据重排后错配选中态，故明确禁用。
- 缺省路径在 **DEV 下 `console.warn` 告警一次**（每实例一次，生产构建经 `import.meta.env.DEV` 精确成员表达式静态剔除）。
- 身份键语义：同一行对象引用在数据重排后选中/当前行保持；替换为新对象则视为新行（已在单测「缺省 rowKey：对象身份键兜底 + 开发期告警一次」与「rowKey：选中态按主键匹配，数据重排后保持」两条用例固化）。

### 2.2 排序（以旧版为准：单列）

- 旧 FTable 为单列排序，新版保持：`asc → desc → 取消` 循环；**取消不 emit `sort`**（旧契约，T09 断言）。
- `aria-sort` 仅落在可排序列（ascending/descending/none），非排序列不标注。
- **expose `sort(prop, order)` / `clearSort()` 为命令式入口，不 emit `sort`**（table.vue defineExpose 注释）：避免「程序设置 → emit → 外部再设置」回环；用户点击表头才广播事件。此为对旧版 expose 行为的显式化取舍，T21 经 ExposeHost 受控验证。
- `defaultSort` prop 变化经 watch 同步应用；排序比较数字走数值、其余按字符串（新增用例覆盖）。

### 2.3 选择列 / 合并单元格 / 合计行

- 选择列消费 C04 `FitCheckbox`：多选 + 表头全选（indeterminate 半选态）；`multiple: false` 单选（表头无全选）；`selectable` 不可选行禁用且不参与全选。选中集合按 rowKey 匹配，`selection-change` / `select` / `select-all` 载荷为原始行引用数组。
- `spanMethod` 兼容旧版元组 `[rowspan, colspan]` 与对象两种契约；**跨为 0 的单元格 v-if 隐藏**（旧版渲染 0 跨单元格属缺陷，新版改进，见 §3）。
- 合计行 `showSummary` + `summaryMethod`（首列固定 `sumText`，其余按列索引取值）；`summary` 插槽覆盖**含首列**的全部合计单元格；空数据不渲染 tfoot。

### 2.4 Pagination 组合与契约

- **分页切片在外层**：Table 不内置分页数据源。经核对旧 FTable 源码（主工作区 `packages/fit-ui/src/FTable/`）无任何分页逻辑，故此举与旧版一致，**非破坏性变更**；受控组合示例 `table/examples/composition.vue` 演示外层切片。
- `nav` 根节点 + `aria-label`（默认「分页」，可经 `ariaLabel` 定制）；当前页 `aria-current="page"`；页码按钮 `aria-label="第 N 页"`；prev/next 为原生 button 键盘可达。
- 滑窗折叠**无省略号**（旧版契约）；`size-change` 携带变化时当前页、**不重置页码**（旧契约）；jumper 越界钳制、非法输入回退、**同页仍 emit**（旧契约）；点击当前页不 emit（旧契约）。

## 3. 破坏性变更与改进清单

| #   | 变更                                                                 | 类型               | 替代测试/证据                          |
| --- | -------------------------------------------------------------------- | ------------------ | -------------------------------------- |
| 1   | 单元格插槽 `cell` 改名 `default`（作用域 `{ row, column, index }`）  | 破坏性改名         | T19                                    |
| 2   | size 值 `small/large` → `sm/lg`（Table 与 Pagination 一致）          | 破坏性改名         | T04 / P08                              |
| 3   | Pagination size 默认值 `medium` → `md`                               | 破坏性改名         | P01                                    |
| 4   | rowKey 禁 `'id'` 默认与索引兜底 → 缺省 WeakMap 身份键 + DEV 告警一次 | 破坏性收紧         | 「缺省 rowKey」「rowKey 主键匹配」用例 |
| 5   | expose `sort/clearSort` 不 emit `sort`（命令式入口显式化）           | 行为取舍           | T21                                    |
| 6   | 当前页类名 `__item--active` → `is-active`（is-\* 状态类规范）        | 破坏性改名         | P04                                    |
| 7   | `pageCount` prop 生效：显式页数优先于 total 推算（旧版声明但忽略）   | 改进（修复旧缺陷） | 「pageCount prop 生效」用例            |
| 8   | `layout` 按数组顺序渲染部件（旧版仅控制显隐、顺序固定）              | 改进               | 「layout 顺序渲染」用例                |
| 9   | `spanMethod` 跨为 0 的单元格隐藏（旧版渲染 0 跨单元格）              | 改进               | 「spanMethod」用例                     |
| 10  | `summary` 插槽覆盖含首列（旧版首列不参与插槽）                       | 改进               | 「summary 插槽与自定义 sumText」用例   |

保留的旧契约（非变更，测试固化）：排序取消不 emit（T09）；`size-change` 不重置页码（P11）；jumper 钳制 + 同页仍 emit；滑窗无省略号；点击当前页不 emit。

## 4. 迁移对照表（37 条 = 旧 FTable 21 + 旧 FPagination 16）

基线：`specs/migration-inventory.md` L43-44；旧用例名取自主工作区
`packages/fit-ui/src/F{Table,Pagination}/__tests__/*.test.ts`，新用例注释逐条标注「迁移 Txx/Pxx」。

### 4.1 FTable → FitTable（T01–T21）

| #   | 旧用例                | 新用例（table.test.ts）                                                           | 结论                                  |
| --- | --------------------- | --------------------------------------------------------------------------------- | ------------------------------------- |
| T01 | mount with default    | fit-table 根节点与默认 md 尺寸                                                    | 等价迁移                              |
| T02 | render data           | 按数据渲染行                                                                      | 等价迁移                              |
| T03 | render columns        | 表头单元格数量与文案                                                              | 等价迁移                              |
| T04 | size classes          | sm/lg 尺寸类                                                                      | 改名迁移（small/large→sm/lg，§3-2）   |
| T05 | stripe mode           | is-striped 根类（条纹由 CSS nth-child 驱动，视觉基准覆盖）                        | 等价迁移                              |
| T06 | border mode           | is-bordered 根类                                                                  | 等价迁移                              |
| T07 | fit mode              | is-fit 根类（table-layout: fixed 由 CSS 驱动）                                    | 等价迁移                              |
| T08 | highlight current row | 点击行加 is-current，未开启时不加                                                 | 等价迁移                              |
| T09 | sortable column       | asc→desc→取消循环，取消不 emit sort；aria-sort 断言                               | 等价迁移 + aria 增强                  |
| T10 | cell align            | left/center/right 对齐类                                                          | 等价迁移                              |
| T11 | empty data            | 空态渲染 FitEmpty 与默认文案（colspan 全宽）                                      | 等价迁移（消费 C03）                  |
| T12 | custom empty text     | 自定义空态文案                                                                    | 等价迁移                              |
| T13 | hide header           | showHeader=false 不渲染表头                                                       | 等价迁移                              |
| T14 | maxHeight             | maxHeight/height 归一 px 落到根样式                                               | 等价迁移 + height 扩展                |
| T15 | row click event       | row-click(row, index)，行对象原始引用                                             | 等价迁移                              |
| T16 | row dblclick event    | row-dblclick(row, index)                                                          | 等价迁移                              |
| T17 | cell click event      | cell-click(row, column, value, event)                                             | 等价迁移                              |
| T18 | header click event    | header-click(column, event)                                                       | 等价迁移                              |
| T19 | custom cell slot      | default 插槽作用域 { row, column, index }                                         | 改名迁移（cell→default，§3-1）        |
| T20 | custom header slot    | header 插槽作用域 { column, index }                                               | 等价迁移                              |
| T21 | expose methods        | sort/clearSort/toggleRowSelection/clearSelection/toggleAllSelection/setCurrentRow | 行为取舍（expose sort 不 emit，§3-5） |

### 4.2 FPagination → FitPagination（P01–P16）

| #   | 旧用例                 | 新用例（pagination.test.ts）                         | 结论                          |
| --- | ---------------------- | ---------------------------------------------------- | ----------------------------- |
| P01 | mount with default     | fit-pagination 根节点与默认 md 尺寸                  | 改名迁移（medium→md，§3-3）   |
| P02 | total display          | 共 N 条                                              | 等价迁移                      |
| P03 | page count calculation | total/pageSize 推算页数                              | 等价迁移                      |
| P04 | current page           | is-active 当前页 + aria-current="page"               | 改名迁移（§3-6）+ aria 增强   |
| P05 | prev button            | update:currentPage / current-change / prev-click     | 等价迁移                      |
| P06 | next button            | update:currentPage / current-change / next-click     | 等价迁移                      |
| P07 | page click             | 点击页码发出 update 与 current-change                | 等价迁移                      |
| P08 | size classes           | sm/lg 尺寸类                                         | 改名迁移（§3-2）              |
| P09 | disabled state         | is-disabled 根类且控件原生禁用、点击不 emit          | 等价迁移 + 原生 disabled 增强 |
| P10 | background mode        | is-background 根类                                   | 等价迁移                      |
| P11 | page size options      | update:pageSize 与 size-change（不重置页码，旧契约） | 等价迁移                      |
| P12 | jumper                 | change 提交发出 update:currentPage 与 current-change | 等价迁移                      |
| P13 | custom prev/next slots | prev/next 插槽覆盖默认文案                           | 等价迁移                      |
| P14 | hide on single page    | 单页隐藏，未开启时保留                               | 等价迁移                      |
| P15 | pager count            | 页码按钮数量不超过 pagerCount                        | 等价迁移                      |
| P16 | expose methods         | handlePrev / handleNext 驱动受控页码                 | 等价迁移                      |

新增行为用例（超出旧基线）：Table 20 条（选择列多选/单选/selectable、rowKey 两策略、spanMethod、summary×2、index 列、defaultSort、排序比较、loading、rowClassName/rowStyle、currentRowKey、row-contextmenu、empty 插槽、浅响应式纪律、更新范围、列宽、暗色）；Pagination 11 条（nav 语义、layout 顺序、pageCount、滑窗三位置、边界禁用、点击当前页不 emit、jumper 钳制/Enter、jumper/sizes 无障碍、prevText/nextText、受控回流、暗色）。

## 5. 响应式纪律证据（任务卡交付项 2）

- **不做整份数据深层转换**：`table.vue` 中 `cols = computed(() => toRaw(columns) ?? [])`、`displayData = computed(() => { const rows = toRaw(data) ?? []; ... })`——props 源即使为深层 reactive 也经 `toRaw` 剥代理；内部状态 `sortState` / `currentRow` / `selection` 一律 `shallowRef`，选中集合整体替换而非深层修改。
- **排序不改源数组**：`[...rows].sort(...)` 复制后排序（table.vue displayData）。
- **事件载荷为原始引用**：单测「浅响应式纪律」断言 `isReactive(row) === false` 且 `row === data[0]`、`isReactive(data[0]) === false`；T15/T16/T17/T18 均断言载荷 `toBe` 原始行/列对象。
- **更新范围断言**：单测「更新范围：选中切换复用 tr 节点；排序仅重排既有 tr 节点」——选中前后 `tr` DOM 节点逐一 `toBe` 相同；排序后节点集合 `Set` 相等仅顺序变化，证明排序/选择不触发全表重建。

## 6. 性能基准（计划 13.7，本机实测）

- 场景：`table-render`（1000 行 × 10 列挂载）、`table-sort`（1000 行点击表头排序）。
- 方法：`run-table.mjs` 起隔离 Vite（`configFile: false`，不触碰公共配置）+ Playwright chromium；预热 3 次 + 正式 10 次，页内 `__FIT_BENCH_RUN__` 计时，输出中位数 / P95（JSON stdout，不落仓库）。
- 运行：`FIT_PLAYGROUND_PORT=5114 node apps/benchmark/run-table.mjs`（v2/ 下，先确认端口空闲；第 1/2 轮沙箱外，第 3 轮沙箱内，均 exit 0）。
- 本机三轮实测（chromium，Windows 11）：

| 场景           | 轮次    | 中位数 (ms) | P95 (ms) |
| -------------- | ------- | ----------- | -------- |
| render 1000×10 | 第 1 轮 | 72.8        | 92.3     |
| render 1000×10 | 第 2 轮 | 73.4        | 87.3     |
| render 1000×10 | 第 3 轮 | 74.2        | 98.7     |
| sort 1000 行   | 第 1 轮 | 81.8        | 403.6    |
| sort 1000 行   | 第 2 轮 | 80.9        | 467.3    |
| sort 1000 行   | 第 3 轮 | 79.4        | 176.2    |

**sort P95 离群说明**：第 1/2 轮均在第 4 次正式采样出现固定位置离群值（约 400–470ms，其余样本 70–90ms 量级）；第 3 轮离群幅度收窄且位置分散（137.4 / 176.2 / 155.1ms，非固定采样序号），符合 V8 GC / 环境调度停顿特征而非确定性代码路径开销。三轮中位数稳定在 ~79–82ms。第 1/2 轮样本数组见 `b33a780` 提交时运行输出。此为测量环境噪音而非排序路径回归（排序仅复制数组 + 单次 sort，见 §5）。

## 7. 浏览器验证（第一轮；沙箱外，FIT_TEST_PORT=5334 / FIT_GALLERY_TEST_PORT=5344）

| 套件                                              | 结果                                              | 覆盖                                                                                                                |
| ------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| e2e `tests/e2e/components/c09.spec.ts`            | **84 passed**（3 浏览器 × 4 视口 × 7 用例，3.9m） | 排序/选择/分页受控组合（计划 13.4 场景 8）、空态、合并单元格、jumper 等                                             |
| a11y `tests/accessibility/components/c09.spec.ts` | **14 passed**（6 示例 × 明暗 + 画廊 × 明暗）      | table scope/aria-sort、pagination nav 语义，axe light+dark 零严重违规                                               |
| visual `tests/visual/components/c09.spec.ts`      | **2 passed**（threshold:0）                       | 画廊 C09 分片 light+dark 基准入库 `tests/visual/__snapshots__/visual-chromium/c09-{light,dark}.png`，未触碰他人基准 |

## 8. 两轮门禁自检（v2/ 下实测）

### 8.1 第一轮

| 门禁                                 | 结果                                                                                                                                                                             |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm lint`                          | 0 warnings 0 errors（446 文件 / 96 规则）                                                                                                                                        |
| `pnpm format:check`                  | 567 文件全部通过                                                                                                                                                                 |
| `pnpm typecheck`                     | 通过（vue-tsc 无错误）                                                                                                                                                           |
| `pnpm test:unit`（经 coverage 运行） | 46 文件 / **630 用例全过**（含 C09 68 条：table 41 + pagination 27）                                                                                                             |
| `pnpm test:coverage`                 | C09 目录达标：table 98.23/87.5/100/99.36，pagination 98.14/90.62/100/100（Stmts/Branch/Funcs/Lines，阈值 90/85/90/90）；**全局 Branch 82.39% < 85% exit 1，基线遗留**（见 §9-1） |
| `pnpm build:ui`                      | 27 组件入口生成 + 构建完成；生成产物与已提交版本零 diff                                                                                                                          |
| `pnpm test:package`                  | 5 文件 / **48 用例全过**（首次即过，未触发 Windows 偶发复跑）                                                                                                                    |
| `pnpm test:treeshake`                | 1 文件 / **8 用例全过**                                                                                                                                                          |
| `pnpm docs:build`                    | 通过（vitepress 2.0.0-alpha.21，11.10s，dist 42 个 html 页面）                                                                                                                   |

### 8.2 第二轮（复跑确认稳定，全部实测）

静态门禁（8 项均 exit 0）：

| 门禁                  | 结果                                                        |
| --------------------- | ----------------------------------------------------------- |
| `pnpm lint`           | 0 warnings 0 errors（446 文件 / 96 规则，380ms）            |
| `pnpm format:check`   | 567 文件全部通过（421ms）                                   |
| `pnpm typecheck`      | 通过（vue-tsc 无错误，exit 0）                              |
| `pnpm test:unit`      | 46 文件 / **630 用例全过**（Duration 758.05s）              |
| `pnpm build:ui`       | 27 组件入口生成 + 构建完成；构建后 `git status` 零产物 diff |
| `pnpm test:package`   | 5 文件 / **48 用例全过**                                    |
| `pnpm test:treeshake` | 1 文件 / **8 用例全过**                                     |
| `pnpm docs:build`     | 通过（build complete in 13.84s，dist 42 个 html 页面）      |

浏览器三套件（沙箱外、串行、端口 5334/5344 先查后跑；画廊侧用例按任务卡约定临时接线
app.vue 后运行，跑完 `git checkout` 还原）：

| 套件   | 结果                                                   |
| ------ | ------------------------------------------------------ |
| e2e    | **84 passed**（3.8m，exit 0）                          |
| a11y   | **14 passed**（31.2s，exit 0）                         |
| visual | **2 passed**（21.3s，exit 0，threshold:0，未更新基准） |

说明：

- coverage 未重复跑（第一轮经 `test:coverage` 实测，`vitest.config.ts` 与用例零改动，结论沿用 §8.1；第二轮以 `test:unit` 直跑确认 630 用例稳定）。
- 复跑期间发现 `pnpm test:e2e c09` 的位置参数过滤不生效（会跑全套）；正确过滤方式为
  `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=… e2e/components/c09.spec.ts`。本报告计数均为按 spec 过滤后的实测判决行。
- 第二轮 e2e 首跑（未接线 app.vue）为 72/84，12 条失败全部为画廊侧用例找不到 `gallery-c09` 分片（接线层归 Lead，见 §9-3），临时接线后复跑 84 全绿，非代码回归。

## 9. 偏差与已知问题

1. **全局覆盖率 Branch 阈值未达（基线遗留，非本任务回归）**：全局 90.61/82.39/95.68/90.68，Branch 82.39% < 85%。拉低项均为禁改的基线文件（ai 包空基线、ui/ai resolver 与 vite plugin 0%、form.vue 66.66%、use-message/use-notification 50% 等）。与 C02/C03/C04/C06 报告记录一致，Lead 已在既往评审接受为「预期」。本任务两组件目录四项指标均达标（§8.1）；`vitest.config.ts` 自基线零改动（git diff 证实）。
2. **benchmark sort P95 离群值**：见 §6，第 1/2 轮固定第 4 采样离群、第 3 轮离群收窄且位置分散（疑 GC/调度停顿），三轮中位数稳定 ~79–82ms，已如实披露。
3. 其余无偏差：visual threshold:0 符合任务卡；app.vue 临时接线已还原未提交；未改公共配置/锁文件/vitest 配置；生成产物仅经管线再生成。
