# C09 独立评审报告 — FitTable / FitPagination + Table 性能基准

- 评审对象：分支 `fit2/c09-table`（worktree `.worktrees/c09`），base `6236839` → tip `62fa5ac`（交付报告提交）
- 评审依据：`docs/superpowers/tasks/C09.md`、计划第 762-831 行（Table 专项）/ 9.6 文档模板 / 13.7 性能场景、ADR-003/004、`specs/design-system.md`、`specs/migration-inventory.md` L43-44、旧源码主工作区 `packages/fit-ui/src/F{Table,Pagination}/`
- 评审方式：两轮独立评审（第一轮需求符合性逐项核验 + 第二轮工程质量与抽查复跑），全部结论基于源码对照与本机实测，不采信报告自述
- 最终判决：**NEEDS_FIXES**（1 major / 7 minor）

## 1. 第一轮：需求符合性逐项核验

| 任务卡要求                                                                | 结论 | 证据                                                                                                                                                                                                         |
| ------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 交付范围 / allowed_paths                                                  | ✓    | `git diff --name-status 6236839..62fa5ac` 共 43 文件全部落在 allowed_paths；benchmark 6 文件全为 A 新增（run-table.mjs / table.html / src/table-entry.ts / src/scenarios/{data,table-render,table-sort}.ts） |
| app.vue 禁改禁提交                                                        | ✓    | `git log 6236839..62fa5ac -- v2/tests/fixtures/component-gallery/src/app.vue` 为空；评审时 `git status` 干净                                                                                                 |
| 纯 Vapor SFC（vapor-native）                                              | ✓    | table.vue / pagination.vue 均 `<script setup lang="ts" vapor>`，无兼容式 API                                                                                                                                 |
| 稳定 rowKey 专项（禁 'id' 默认与索引兜底）                                | ✓    | row-key.ts：显式 rowKey 取字段值；缺省 WeakMap 对象身份键 + DEV 告警一次（`import.meta.env.DEV` 精确成员表达式）；旧版 `'id'` 默认 + 索引兜底（旧 index.vue L152 / L317-319）已移除并在报告 §3-4 披露        |
| 浅响应式纪律（交付项 2）                                                  | ✓    | table.vue：`toRaw(columns/data)` + 内部状态全 shallowRef + 排序 `[...rows].sort()` 复制；单测「更新范围」以 tr 节点 `toBe` 同一性 + Set 相等证明选中/排序不重建全表（table.test.ts L602 起）。见 MINOR-6     |
| 单列排序 asc→desc→取消、取消不 emit、aria-sort                            | ✓\*  | onSort 循环与旧版一致；aria-sort 仅可排序列。**触发区域存在未披露破坏性变更，见 MAJOR-1**                                                                                                                    |
| 选择列消费 C04 FitCheckbox（indeterminate / multiple:false / selectable） | ✓    | 表头全选 `:indeterminate="someSelected"`；单选 `multiple === false` 替换选中且表头无全选；selectable 行禁用且不参与全选；e2e 断言 `aria-checked="mixed"`                                                     |
| 空态消费 C03 FitEmpty / 加载态 FitLoading                                 | ✓    | 空态 `<FitEmpty :description="emptyText">` + empty 插槽覆盖；FitLoading 覆盖容器                                                                                                                             |
| spanMethod 元组/对象 + 0 跨隐藏                                           | ✓    | spanOf 归一两种契约；`v-if rowspan!==0 && colspan!==0` 隐藏。旧 getSpanHidden 恒 false（旧 index.vue L451-455），报告改进 #9 属实。见 MINOR-7                                                                |
| 合计行 showSummary / summaryMethod / summary 插槽                         | ✓    | tfoot 仅有数据时渲染；首列 sumText、其余按列索引；插槽覆盖含首列全部单元格（与旧版等价，报告 §3-10 表述不实，见 MINOR-1）                                                                                    |
| Pagination：nav + aria-label / aria-current / 键盘可达                    | ✓    | `<nav :aria-label>`、`aria-current="page"`、页码 `aria-label="第 N 页"`、prev/next 原生 button；e2e 键盘 Enter 用例通过                                                                                      |
| 滑窗折叠无省略号 / size-change 不重置页码 / jumper 钳制                   | ✓    | pages 滑窗算法与旧版逐行一致；onSizeChange 携带变化时当前页不重置；jumper floor + 钳制。Enter 双 emit 风险见 MINOR-2                                                                                         |
| pageCount 生效 / layout 顺序渲染（报告改进 #7/#8）                        | ✓    | 旧版声明 pageCount 但忽略、layout 仅控显隐；新版两项改进属实且已披露                                                                                                                                         |
| defineModel 受控（Vapor 赋值后读回旧值陷阱）                              | ✓    | handlePrev/Next 先算局部 next 再赋值再 emit，规避陷阱；expose-host 受控单测覆盖                                                                                                                              |
| Table + Pagination 受控组合（切片在外层）                                 | ✓    | composition.vue 外层 slice；旧 FTable 无内置分页逻辑，报告「非破坏性变更」结论属实                                                                                                                           |
| CSS：.fit- 前缀 / --fit- tokens / 明暗语义 / focus-visible                | ✓    | 两组件 style/index.css 共 30 个 token 全部在 packages/theme 中定义（脚本核验 missing: none）；无硬编码色（hex/rgb/hsl 零匹配）；.fit- BEM + is-\* 状态类；stripe nth-child(even) 与旧 rows[1] 一致           |
| component.meta.ts / examples（每组件 ≥2，ID core/<dir>/<name>）           | ✓    | table 4 例（basic/selection/advanced/composition）+ pagination 2 例（basic/full）；主演示实例 props 绑定供 DemoPanel 调试                                                                                    |
| 文档页 ×2（计划 9.6 模板 + ADR-003 §3）                                   | ✓    | 两页含介绍/安装导入/DemoFrame/DemoPanel/Props/Events/Slots/Exposes/CSS Variables/无障碍/Vapor 说明/源码链接；四 API 分类均适用，无需标「无」；Events/Slots/Exposes 表与实现逐一核对一致                      |
| 画廊 sections/c09.vue（数据克制、明暗）                                   | ✓    | 3-4 行数据；排序/半选摆拍确定性（onMounted toggleRowSelection）；主题由外层驱动                                                                                                                              |
| 浏览器验收 specs + visual 仅新增自有基准                                  | ✓    | e2e/a11y/visual c09.spec.ts 齐备；快照仅新增 c09-{light,dark}.png，未触碰他人基准                                                                                                                            |
| 性能基准（13.7：预热 3 + 正式 10、中位数/P95、隔离 Vite）                 | ✓    | run-table.mjs：WARMUP=3 / RUNS=10、median/P95、`configFile: false`、createRequire 解析依赖不新增包；数据确定性伪随机；报告 §6 附三轮本机数据                                                                 |
| 迁移对照 37 条（21+16）                                                   | ✓\*  | 旧用例数 21+16=37 证实；37 条全部逐条对照旧测试原文（超出抽查 Table≥7 / Pagination≥5 要求）。T09「等价迁移」定性不实（MAJOR-1），T05/T06/T07/P09/P10 类名改名未披露（MINOR-3）                               |
| 生成产物经管线再生成 / 提交链 Conventional Commits 中文                   | ✓    | 提交链 2637104→317b4f8→9360e24→62d578d→27a6d39→55b94f9→b33a780→59168d8→31f4c21→62fa5ac 均合规                                                                                                                |

## 2. 第二轮：工程质量与抽查复跑（本机实测）

静态（worktree `v2/` 下，UTF-8 环境）：

| 命令                                                               | 结果                                                         |
| ------------------------------------------------------------------ | ------------------------------------------------------------ |
| `pnpm vitest run packages/ui/src/table packages/ui/src/pagination` | **2 文件 / 68 用例全过**（table 41 + pagination 27，22.04s） |
| `pnpm lint`                                                        | 0 warnings 0 errors（446 文件 / 96 规则）                    |
| `pnpm typecheck`                                                   | 通过（vue-tsc 无错误，exit 0）                               |

浏览器（沙箱外、串行；先 `netstat` 确认 5334/5344 无 LISTENING；临时接线 `sections/c09.vue` 进 app.vue，跑完 `git checkout --` 还原并确认 `git status` 干净）：

| 命令（`v2/tests/` 下，`FIT_TEST_PORT=5334 FIT_GALLERY_TEST_PORT=5344 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts`） | 结果                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `--project=chromium-desktop-1440 e2e/components/c09.spec.ts`                                                                                                         | **7 passed**（17.8s）                          |
| `--project=a11y-chromium accessibility/components/c09.spec.ts`                                                                                                       | **14 passed**（24.3s）                         |
| `--project=visual-chromium visual/components/c09.spec.ts`                                                                                                            | **2 passed**（15.3s，threshold:0，未更新基准） |

全量门禁（unit 630 / e2e 84 / a11y 14 / visual 2 / package 48 / treeshake 8）Lead 已全量复跑全绿，本评审抽查子集与其一致。

测试质量评价：断言强度高——事件载荷 `toBe` 原始引用、精确数组断言、tr 节点同一性 + Set 相等证明更新范围、expose 经受控宿主驱动；37 条迁移用例与旧测试逐条对应属实。

已知噪音（不计问题）：format:check 报 `packages/ai/src/full.ts` 与 `generated/whitelist.ts`（基线既有）；全局 Branch 82.39% < 85%（基线遗留，C09 两目录四项指标达标）；`pnpm` "playwright not found" 为误报措辞；test:package Windows 偶发失败复跑即过；benchmark sort P95 离群疑 GC（报告 §6 已如实披露，三轮中位数稳定 ~79-82ms）。

## 3. 问题清单（分级 + 证据）

### MAJOR-1 排序触发区域破坏性变更未披露

- 旧版：`packages/fit-ui/src/FTable/index.vue` L19 `th @click="handleHeaderClick"`；L457-475 handleHeaderClick 先 emit header-click，sortable 列随即循环排序并 emit sort——**点击表头任意位置即排序**。旧 T09（`FTable/__tests__/table.test.ts` L112-129）点击 `.f-table__header-cell` 断言 sort emit。
- 新版：`v2/packages/ui/src/table/table.vue` L280 th `@click` 仅 emit header-click；排序仅由 `.fit-table__sort-trigger` 按钮触发（L294-311）。点击可排序表头的非按钮区域不再排序。
- 报告失实：§3 十条清单（C09-report.md L70-81）未列此变更；§2.2 L53「用户点击表头才广播事件」表述误导；§4.1 T09（L102）标「等价迁移 + aria 增强」，而新 T09（table.test.ts L109-124）实际点击按钮，触发契约已变。
- 影响：迁移用户沿用旧交互（点表头文字）排序静默失效；属任务卡交付项 7「破坏性变更说明 + 替代测试」的漏报。
- 修复建议（二选一）：a) 恢复 th 级点击排序（保留按钮承载 aria/focus）；b) 在报告 §3 与文档页如实披露触发区域收窄，修正 T09 定性，并补「点击表头非按钮区域不排序」的契约固化测试。

### MINOR-1 报告两处契约表述失实

- §3-10（L81）称「旧版首列不参与 summary 插槽」为假：旧 index.vue L112-131 中 `slot name="summary"`（L119）包裹全部合计单元格含首列，`colIndex === 0` 分支仅在插槽 fallback 内。新旧实为等价而非改进。
- §2.4（L66）把 jumper「非法输入回退」标为旧契约：旧 `FPagination/index.vue` L193-196 仅 floor + 上下界钳制，NaN 输入会 emit NaN、pageCount=0 时 emit 0；新版 onJumperCommit（pagination.vue L68-76）非有限值回退当前页 + `max(1, pageCount)` 钳制属改进，应归入改进清单而非旧契约。

### MINOR-2 jumper Enter 双 emit 风险

- `pagination.vue` L137-138 同时绑定 `@change` 与 `@keydown.enter` 到 onJumperCommit。真实浏览器中 Enter 提交脏值 number 输入：keydown 处理器先执行（钳制 + emit current-change），随后原生 change 提交再次触发处理器（同值再 emit）——一次 Enter 双发 current-change。旧版仅 `@change`（旧 FPagination L49）。
- 覆盖缺口：jsdom 单测不触发原生 change；e2e jumper 用例（c09.spec.ts L122-144）fill+Enter 后仅断言页码文本，双 emit 不可观测。对按事件计数/去重的消费方（请求触发、埋点）有实际影响。
- 建议：移除 `@keydown.enter`（原生 change 已覆盖 Enter），或提交前比对上次提交值去重；补真实浏览器单次 Enter 单 emit 断言。

### MINOR-3 状态类改名披露不全

- 旧 `f-table--stripe/border/fit`（旧 index.vue L172-174）→ 新 `is-striped/is-bordered/is-fit`；旧 `f-pagination--background/--disabled`（旧 FPagination L135-136）→ 新 `is-background/is-disabled`。
- 报告 §3-6 仅披露 `__item--active → is-active`；T05/T06/T07（L98-100）、P09/P10（L128-129）标「等价迁移」。依赖旧类名做 CSS 覆盖/选择器的消费方会静默失效，应并入破坏性改名清单。

### MINOR-4 无变化 emit 抑制未披露

- 旧 clearSelection 恒 emit `selection-change([])`（旧 index.vue L534-537）；旧 handleRowSelection/handleSelectAll 集合无变化也 emit（L354-370 / L372-394，如重复勾选已选行）。
- 新 applySelection（table.vue L199-210）无变化不 emit，clearSelection（L236-238）经其走。属合理改进但为可观测行为变更，报告 §3 未列。

### MINOR-5 index 列失去单元格插槽覆盖

- 旧版 index 列单元格经 `cell` 插槽可覆盖（旧 index.vue L90-94）；新版 index 列直接渲染 indexText，无插槽（table.vue L345-347），default 插槽仅适用普通数据列。能力收窄未披露。

### MINOR-6 浅响应式单测未直接覆盖 toRaw 剥代理路径

- table.test.ts L591-600 以普通数组挂载，`isReactive(data[0]) === false` 平凡成立；props 源为深层 reactive 时经 toRaw 剥代理、载荷仍为原始引用的关键路径未被直接断言。建议以 `reactive()` 包裹 data/columns 挂载并断言载荷 `toBe(toRaw(row))`。

### MINOR-7 spanOf 每单元格模板调用 4 次

- table.vue L327-333：v-if 两个条件 + `:rowspan` + `:colspan` 各调用一次 spanOf，即 spanMethod 每单元格每渲染执行 4 次（旧版约 2 次）。spanMethod 含副作用或开销较大时被放大。建议每单元格求值一次（如按行缓存 span 结果）。

## 4. 最终判决

**NEEDS_FIXES**。实现质量整体扎实：纯 Vapor、浅响应式纪律、rowKey 专项、选择/合并/合计/分页契约、tokens 纪律、测试强度与迁移对照均达标，抽查复跑全绿。但 MAJOR-1（排序触发区域破坏性变更漏报 + T09 定性失实）违反任务卡「破坏性变更说明 + 替代测试」的硬性要求，须修复（恢复旧触发区域，或如实披露 + 修正定性 + 补契约测试）后方可 APPROVED。7 条 minor 建议随修复一并处理（其中 MINOR-1/3/4/5 为报告准确性补正，MINOR-2 建议改代码消除双 emit）。
