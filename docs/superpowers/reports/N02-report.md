# N02 交付报告 — 订单管理应用体验与移动端响应式修复

- **任务编号**：N02（订单管理参考应用体验与移动端响应式修复，P0，M1 RC.2）
- **分支**：`fit2/n02-admin-ux`
- **worktree**：`H:/MyCodeSpace/FitUI/.worktrees/n02`
- **基准 SHA**：`a52e956`（fit2/n00-integration tip，N00 验收后）
- **受验代码 SHA**：`631f28a`（功能与测试）/ `e0a429e`（视觉基准）；报告与证据随 docs 提交（见「Git 提交记录」）
- **状态**：READY_FOR_REVIEW
- **端口组**：Agent B（ADR-013 §2.4）FIT_PLAYGROUND_PORT=5520、FIT_DOCS_PORT=5521、FIT_TEST_PORT=5522、FIT_GALLERY_TEST_PORT=5523、FIT_ADMIN_TEST_PORT=5524、FIT_AI_WORKSPACE_TEST_PORT=5525、FIT_MIGRATION_TEST_PORT=5526、FIT_DOCS_PREVIEW_PORT=5527、FIT_AI_MOCK_PORT=5528

## 1. 任务信息

| 项 | 值 |
| --- | --- |
| 基准 | `a52e956`（`fit2/n02-admin-ux` 创建点，基线内容含 ADR-013、N02 任务卡） |
| 范围 | `apps/admin-example/**`、`tests/e2e/admin-example/**`、`tests/visual/admin-example/**`（仅本应用基准）、`tests/accessibility/admin-example/**`、`tests/unit/admin-example/**`、`docs/superpowers/reports/N02-report.md`、`gate-logs/n02-*` |
| 执行流程 | 方案 14.1 TDD：读卡与实现 → 列目标行为 → 失败测试（单元 + e2e 双层，证据 `gate-logs/n02-unit-fail.log`、`n02-e2e-mobile-ux-fail.log`、`n02-e2e-desktop-fail.log`）→ 最小实现 → 通过 → 回归 |
| 验证环境 | Windows（Git Bash）；Playwright 1.66.1 chromium/firefox/webkit；每条命令前导出任务卡端口组环境变量 |

## 2. 原始需求与复现步骤

需求来源：`docs/superpowers/tasks/N02.md` + 方案第五章 N02 段。桌面五项、移动六项、硬性断言五条、测试策略与回归范围。

复现（修复前状态，基于基准 `a52e956` 的实际观察）：

1. **抽屉表单收缩**：桌面 1440 打开「编辑订单 ORD-2026-1001」，商品名称/收货地址/备注控件实测宽度仅 181/183px，附件拖拽区 281px，而抽屉内容区约 607px；金额 150px、状态 88px、日期 128px、电话 181px，双列左右边缘参差（状态右缘 1195 vs 电话右缘 1288）。复现方式见 `gate-logs/n02-e2e-desktop-fail.log`（新 spec 断言 `Expected >= 607, Received 181`）。
2. **移动端金额/状态不可见**：390px 视口首行 bounding right 1063px > 视口 390px，表格中段（客户/商品/金额/状态/日期）被固定列 + 内部滚动吞没，用户必须横向滑动才能看到金额与状态；筛选区四个字段全部展开占满首屏。
3. **优先级无差别强调**：低/普通/高三档全部渲染语义色标签（info/neutral/danger），普通订单获得与高优先级同级视觉权重。
4. **保存期间**：保存按钮仅有 `loading` 视觉态，原生按钮未禁用（FitButton loading 只置 `aria-busy`），store 层虽有单飞守卫但按钮可重复触发并弹出「批量处理中」样式的重复校验流程。
5. **焦点链路**：校验失败后焦点停留在保存按钮（屏幕阅读器/键盘用户无法直达错误字段）；WebKit 中点击不聚焦按钮，抽屉关闭后焦点还原依赖 FocusTrap 的 `previous` 记录在 WebKit 下为空（跨引擎 e2e 实测 webkit-desktop/mobile `toBeFocused` 失败，见 `gate-logs/n02-e2e-engines-run.log`）。

## 3. 根因分析或设计依据

| 问题 | 根因 | 设计依据 |
| --- | --- | --- |
| 表单控件不占满 | `packages/ui` form 样式：`.fit-form-item`（顶置标签下为 column）保留 `align-items: flex-start`，`.fit-form-item__content` 子元素不拉伸，整体收缩为控件自然宽 | M1 冻结公开 API，禁止改 UI 包 → 在抽屉 scoped 样式以 `:deep()` 应用级覆盖：`.fit-form--top .fit-form-item` 与 `.fit-form-item__content` 均 `align-items: stretch` |
| 金额列不对齐 | `FitInputNumber` 根元素固定 `width: 150px` | 同上：`.order-drawer :deep(.fit-input-number) { width: 100% }`；成对字段网格 `repeat(2, minmax(0,1fr))` 不变，拉伸后左右缘自然对齐 |
| 移动端体验 | FitTable 固定列 + 9 列布局在 390px 必然内部横向滚动，中段字段不可达 | 方案 N02 段明确「<768px 订单摘要布局」：自建 `.admin-order-card` 卡片（订单号/金额/状态/编辑入口常显，客户/商品/日期/优先级折叠入 `aria-expanded` 详情），保留 FitCheckbox 选择、批量工具条、FitPagination、排序 FitSelect（业务等价：`store.setSort` 同一契约） |
| 筛选区占满 | 筛选网格无折叠态 | 移动端默认 `data-filter-collapsed`，仅关键词 + 「更多筛选」切换可见，日期/客户/刷新/重置折叠，切换按钮带 `aria-expanded`/`aria-controls`，不依赖 Hover |
| 优先级无差别强调 | 单元格无条件渲染 FitTag | 新增 `utils/format.ts priorityDisplay()`：`high` → danger 标签突出；`low/normal` → 次级文本；无法识别值 → warning 标签（异常值突出）。桌面表格与移动卡片共用同一规则 |
| 保存重复提交窗口 | 按钮非原生 disabled，视觉 loading 期间仍可触发 `handleSave` | `handleSave` 入口守卫 `store.saving` + 按钮增加 `:disabled="store.saving"`；store 单飞守卫已有单测覆盖 |
| 校验失败焦点 | `validate()` 失败仅渲染错误文本 | 新增 `utils/error-focus.ts`：容器内查首个 `.fit-form-item.is-error` 的内部控件（input/textarea/select 触发/input-number/date-picker trigger）并 `focus()`，无错误项返回 null 不动焦点 |
| WebKit 焦点还原缺失 | WebKit 点击不聚焦按钮，FocusTrap `previous` 为 null | OrdersView 显式记录 `lastEditedId`，抽屉 open true→false 后 `nextTick` 聚焦 `[data-testid="admin-edit-<id>"]`（与 FocusTrap 还原目标一致，双保险且跨引擎一致） |
| 主要操作位置稳定 | 保存按钮 loading 态出现旋转图标改变按钮宽度 | `.order-drawer__save { min-width: 88px }`，footer 右对齐不变 |

## 4. 实际修改文件

应用（`apps/admin-example/`）：

| 文件 | 变更 |
| --- | --- |
| `src/components/orders-view.vue` | 新增移动摘要卡片布局（`admin-order-card` 系列）、排序控件、筛选折叠、优先级展示规则、`FitLoading` 移动列表容器、卡片选择；表格卡类名 `admin-table-card` → `admin-list-card`；分页 767px 以下换行替代横向滚动 |
| `src/components/order-drawer.vue` | 顶置标签占满样式（`align-items: stretch` + InputNumber 满宽）、保存入口守卫与原生 disabled、校验失败聚焦首个错误字段、保存失败 Alert 增加显式「重试」按钮（`admin-save-retry`）、保存按钮 `min-width: 88px` |
| `src/styles.css` | `.admin-list-card` 选择器同步重命名 |
| `src/utils/format.ts` | 新增 `priorityDisplay()` 与 `PriorityDisplay` 类型（应用内部工具，非公开包 API） |
| `src/utils/error-focus.ts` | 新增：错误字段聚焦目标选择与 `focusFirstErrorField()` |

测试：

| 文件 | 变更 |
| --- | --- |
| `tests/unit/admin-example/ux.test.ts` | 新增：priorityDisplay 四分支 + error-focus 选择器 jsdom 测试 |
| `tests/unit/admin-example/app-source.test.ts` | 新增 N02 结构断言（移动布局/抽屉/占满）；`ALLOWED_FIT_UI_SUBPATHS` 增补公开子路径 `@geniusmanyxh/fit-ui/checkbox` |
| `tests/e2e/admin-example/admin-ux.spec.ts` | 新增 11 个 e2e：视口分支断言（无横向滚动、首条记录金额状态、卡片摘要/详情/选择/批量、筛选折叠、排序等价、优先级规则、抽屉占满与双列对齐、非法电话聚焦、Esc 焦点还原、单列抽屉、保存防重复）。不使用 skip：同一测试在全部 12 个项目执行并按视口断言 |
| `tests/e2e/admin-example/admin-example.spec.ts` | 视口等价改造：`rows()`/`openApp()`/`rowCheckbox()` 按 <768px 切换到卡片等价断言，桌面分支断言原文保留；排序测试移动分支走排序控件；日期/客户/刷新/重置交互前经 `ensureFiltersVisible()`（桌面空操作）。未删除任何测试 |
| `tests/accessibility/admin-example/admin-example.spec.ts` | `openApp` 移动分支断言 5 张卡片，桌面表格断言保留 |

视觉基准（`tests/visual/admin-example/` 对应基准目录）：

| 基准 | 变更 | 理由 |
| --- | --- | --- |
| `visual-chromium/admin-example-light.png` | 更新（before sha `f4fe42cf…` → after `f70248f0…`，RGB 级差异 3245px / 0.2504%） | 优先级列：普通/低订单由 info/neutral 标签改为次级文本（仅高优先级/异常值突出） |
| `visual-chromium/admin-example-dark.png` | 更新（before `177447dd…` → after `957af310…`，3248px / 0.2506%） | 同上（暗色） |

其余 167 个基准零改动（`gate-logs/n02-visual-final.log` 169 passed；before/after sha 清单 `gate-logs/n02-visual-baseline-before.sha`、`n02-visual.sha`；前后截图见提交记录附带的评审材料与 `~/.capy/artifacts/captain-fitui/renders/n02/`）。

## 5. API 与兼容影响

- **公开包 API：零变更**。全部修改限于 `apps/admin-example` 应用代码与测试；`pnpm check:api-freeze` 差异 0（`gate-logs/n02-api-freeze.log`：fit-ui 55 组件/179 类型/89 子路径/80 公开值，fit-ai 15/37/35/19，与冻结基线一致）。
- 应用内新增 `priorityDisplay`/`focusFirstErrorField` 为应用私有工具（`src/utils/`），不进入包导出。
- 对 `@geniusmanyxh/fit-ui` 仅样式消费级覆盖（scoped `:deep()`），不改组件行为、默认值与 DOM 语义。
- e2e 断言兼容性：桌面视口全部原有断言保留并通过（12 个既有测试 × chromium-desktop-1440 全绿）；移动视口改为等价业务断言（卡片计数/同一 `admin-status-*`、`admin-edit-*` testid、同一批量/分页交互），无 skip/todo/only。

## 6. 失败与通过测试证据

失败证据（TDD 红阶段，全部命令先导出端口组 B 环境变量）：

| 命令 | 结果 | 证据 |
| --- | --- | --- |
| `pnpm exec vitest run --maxWorkers=2 tests/unit/admin-example/` | exit 1：3 失败（缺 `priorityDisplay` 导入、缺移动布局结构、缺抽屉结构） | `gate-logs/n02-unit-fail.log` |
| `playwright test --project=chromium-mobile-390 tests/e2e/admin-example/admin-ux.spec.ts` | exit 1：10/10 失败，失败点均为 `admin-order-card` 计数 0（目标行为缺失） | `gate-logs/n02-e2e-mobile-ux-fail.log` |
| `playwright test --project=chromium-desktop-1440 tests/e2e/admin-example/` | exit 1：新 spec 2 失败（优先级普通行仍有标签；商品控件宽 181 < 607），既有 spec 12 测试全绿（证明桌面断言改造未破坏基线） | `gate-logs/n02-e2e-desktop-fail.log` |
| `playwright test --project=firefox-desktop-1440 --project=firefox-mobile-390 --project=webkit-desktop-1440 --project=webkit-mobile-390 tests/e2e/admin-example/` | exit 1：webkit 两视口 Esc 焦点还原失败（`toBeFocused` inactive），暴露 WebKit 点击不聚焦按钮问题 | `gate-logs/n02-e2e-engines-run.log` |

通过证据（最终代码）：

| 验证 | 命令 | 结果 | 证据 |
| --- | --- | --- | --- |
| 单测 | `pnpm exec vitest run --maxWorkers=2 tests/unit/admin-example/` | exit 0，4 文件 48/48 | `gate-logs/n02-unit-after2.log` |
| e2e 四视口 | `playwright test --project=chromium-desktop-1440 --project=chromium-laptop-1280 --project=chromium-tablet-768 --project=chromium-mobile-390 tests/e2e/admin-example/` | exit 0，92/92 | `gate-logs/n02-e2e-chromium-final.log` |
| 跨引擎 | 同上 + firefox/webkit 桌面与移动 | exit 0，92/92 | `gate-logs/n02-e2e-engines-final.log` |
| 最终全量 | 四视口 e2e + a11y | exit 0，92/92 + 8/8 | `gate-logs/n02-e2e-a11y-final2.log`、`n02-a11y-final2.log` |
| a11y | `--project=a11y-chromium tests/accessibility/admin-example/` | exit 0，8/8（含移动 390 主视图与抽屉 axe） | `gate-logs/n02-a11y-final2.log` |
| visual | `--project=visual-chromium tests/visual/`（全量） | exit 0，169/169（含 admin 明暗新基准与明暗差异自检） | `gate-logs/n02-visual-final.log` |
| 构建 | `pnpm admin-example:build` | exit 0 | `gate-logs/n02-build.log` |
| 静态 | `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | 全部 exit 0 | `n02-lint.log`、`n02-format.log`、`n02-typecheck2.log` |
| API 冻结 | `pnpm check:api-freeze` | exit 0，差异 0 | `gate-logs/n02-api-freeze.log` |

单测 `maxWorkers=2`、Playwright `workers=1` 全程遵守。

## 7. 浏览器与视觉证据

真实浏览器验证（Playwright chromium，非仅编译通过）：

- **桌面 1440 抽屉**（修复后截图 `after-drawer-desktop.png`）：商品名称/收货地址/备注/附件占满内容区（≥95%），金额/状态、优先级/日期、联系人/电话双列左右缘对齐（±2px 内，e2e 断言）；保存按钮 88px 固定宽。
- **移动 390**（`after-mobile-main.png`、`after-mobile-detail.png`）：文档无横向滚动（`scrollWidth 390 ≤ clientWidth 390`，无 overflow-x 可滚动元素）；首条订单卡片 订单号/¥3,200.00/待付款/编辑 全部在首屏视口内；详情展开显示 客户/商品/下单日期/优先级(高 danger 标签)；筛选默认仅关键词 + 更多筛选；抽屉单列。
- **交互链路**：非法电话 `123` 保存 → 错误文本渲染且焦点回到电话输入框；Esc 关闭 → 焦点回到 `admin-edit-ORD-2026-1001`（chromium/firefox/webkit 三引擎实测）；1200ms 延迟下保存期间按钮 disabled + `aria-busy`，重复点击不产生第二次请求（`admin-stats-saves = 1`）。
- **视觉基准**：仅 admin-example-light/dark 两基准更新，前后截图与像素 diff（3245/3248 px，0.2504%/0.2506%，差异区域为优先级列普通/低两行）已归档；其余基准 before/after sha 清单零差异。

## 8. 性能与体积变化

`pnpm admin-example:build` 产物对照（基线 `a52e956` 于独立临时目录构建，本分支同命令）：

| 产物 | 基线 | 本分支 | 变化 |
| --- | --- | --- | --- |
| JS | 269.50 kB（gzip 87.52） | 275.48 kB（gzip 88.86） | +5.98 kB（gzip +1.34） |
| CSS | 177.42 kB（gzip 21.13） | 180.85 kB（gzip 21.55） | +3.43 kB（gzip +0.42） |

来源为移动卡片模板/样式与排序控件（含 `FitCheckbox`/`FitLoading` 按需引入），无新增依赖。运行时行为无重计算热点（视口宽度 ref + computed，resize 监听沿用既有 `useViewportWidth` 并在卸载移除）。

## 9. 两轮评审结果

- 第一轮（需求符合性）：待 Lead。逐条对照任务卡验收 1–5 与方案第五章 N02 段，硬性断言 5 条均有对应 e2e（`admin-ux.spec.ts`），四视口 + 三引擎通过。
- 第二轮（工程质量）：待 Lead。建议复跑：`pnpm exec vitest run tests/unit/admin-example/`、`--project=chromium-mobile-390 tests/e2e/admin-example/admin-ux.spec.ts`、`pnpm check:api-freeze`。

## 10. 未解决风险

1. **移动卡片布局为自建 DOM**（非 FitTable）：桌面表格能力（表头排序触发器、固定列）在移动端由排序下拉等价承接；若后续任务要求移动端复用 FitTable 摘要形态，需在 M2+ 另行设计（超出本卡范围）。
2. **应用级 `:deep()` 覆盖 UI 包内部类**（`.fit-form-item__content`、`.fit-input-number`、`.fit-form--top .fit-form-item`）：若 V01–V05 视觉精修改动这些类名，本应用样式需同步（已按 BEM 现行类名书写，改动集中在 `order-drawer.vue` 单文件）。
3. **视觉基准容差 0.002 与新基准的间隙**：更新后基准与当前渲染完全一致；后续若优先级规则再调整，必须重新走「前后截图 + diff + 人工评审」流程，禁止依赖容差静默通过。
4. **真机软键盘/触屏**未验证（本任务与 N03 一样，浏览器模拟不作为真机证据）；390px 视口行为以 Playwright 移动仿真为准。
5. **FitTable 选择列与卡片 FitCheckbox 并存**：同一 `store.selectedRowKeys` 承载，桌面/移动互斥渲染不存在双份选择 UI；若未来在 >768px 引入卡片将出现重复，当前结构不展示。

## 11. Git 提交记录

提交前检查 `git status --short`、`git diff --check`、lint/format/typecheck 均通过；Conventional Commits 中文描述：

| 提交 | 内容 |
| --- | --- |
| `631f28a` | feat(admin-example): 订单管理移动摘要布局与抽屉表单体验修复（10 文件，+1051/−29：应用 5 文件 + 测试 5 文件） |
| `e0a429e` | test(visual): 更新 admin-example 明暗视觉基准（优先级展示规则，仅 2 张受影响基准） |
| docs 提交 | docs(report): 新增 N02 交付报告与门禁证据（本报告 + gate-logs/n02-*，`*.log`/`*.sha` 按 D03/Q01/D04/A03 先例 `git add -f` 归档） |

## 12. 最终状态

READY_FOR_REVIEW。范围、验收项、回归与冻结约束全部满足；无新增依赖、无推送远程、无 tag/发布/合并；gate-logs 仅含本任务证据（`n02-*`），未触碰他人证据文件。
