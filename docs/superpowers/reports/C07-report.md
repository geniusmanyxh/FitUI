# C07 交付报告 — 弹出层组件（Tooltip / Popover / Dropdown(+Menu/Item)）

## 任务信息

| 项              | 值                                                                 |
| --------------- | ------------------------------------------------------------------ |
| 任务卡          | `docs/superpowers/tasks/C07.md`                                    |
| 分支 / worktree | `fit2/c07-popup` / `.worktrees/c07`                                |
| 基准提交        | `6236839`（fit2/integration 阶段 3B 启动提交）                     |
| 最终提交        | 见下文提交记录（HEAD）                                             |
| 端口            | dev 5113 / test 5333 / gallery_test 5343                           |
| 状态            | **评审 ACCEPTED（0 major / 2 minor），minor 已修复；集成验收 inline 视口夹取缺陷已修复（见「集成验收缺陷修复」），待 Lead 合并** |

## 完成内容

1. **共享纯函数定位**（`v2/packages/ui/src/overlay/position.ts`，新增）
   - `computePosition(anchorRect, floatingSize, placement, viewport, offset?, options?)` 返回坐标 +
     实际 placement（视口溢出自动 flip/shift），无副作用、不读 DOM；6 条单测覆盖四主侧、
     四角侧、flip/shift 与 offset。三组件经 `tooltip/use-floating.ts` 统一接线复用。
     集成验收修复追加可选 `options.clampToViewport`（默认 true 保持原契约；inline 传 false
     跳过视口适配，见「集成验收缺陷修复」）。
2. **FitTooltip**（`v2/packages/ui/src/tooltip/`，FToolTip 迁移）
   - hover/focus 触发、placement（默认 top）、delay、disabled；`role="tooltip"` +
     `aria-describedby` 关联（稳定 ID 经 `nextOverlayId`，禁实例 UID）；
     Teleport body + 根节点绑 `useConfig().teleportProps`（嵌套 Provider 暗色浮层）；
     `teleport=false` 内联渲染；z-index 经冻结 `overlay/nextZIndex()`；非模态 ESC 顶层栈
     （`dialog/use-overlay.ts useEscapeStack`），不锁滚动、不圈焦点。
3. **FitPopover**（`v2/packages/ui/src/popover/`，FPopover 迁移）
   - click/hover/focus/manual 触发、`v-model:open`、placement（默认 bottom）、width（默认 180，
     数字 px / 字符串原样）、showArrow（默认 true）、offset、delay、disabled；
     `role="dialog"` 非模态 + `aria-labelledby` 关联标题；title/content 插槽优先于 prop；
     外部点击顶层栈（`popover/use-outside-close.ts`，与 ESC 顶层栈同构，仅最顶层响应）；
     关闭焦点还原（仅焦点在浮层内或回落 body 时）；Teleport 主题继承 / 内联 / nextZIndex 同 Tooltip。
     **manual 触发不入 ESC/外部点击栈**（仅 `v-model:open` 控制，避免外部 toggle 即被关）。
4. **FitDropdown + FitDropdownMenu + FitDropdownItem**（`v2/packages/ui/src/dropdown/`，FDropdown 迁移）
   - trigger 插槽 + menu 插槽；`role="menu"/"menuitem"` + `aria-haspopup="menu"` /
     `aria-expanded` / `aria-controls`；click/hover 触发（默认 click）、`v-model:open`、
     placement（默认 bottom-start）、hideOnClick（默认 true）、disabled；
     **菜单项经 provide/inject 显式注册表导航**（setup 顺序即视觉顺序，禁 DOM 推断父子关系，
     规避旧版 `$el`）：ArrowDown/Up 循环跳过 disabled、Home/End 首末、Enter/Space 选中、
     Tab 关闭不抢焦点；`command` 事件回传命令标识；外部点击/ESC 双顶层栈关闭 + 焦点还原触发器；
     Menu/Item 脱离 FitDropdown 使用抛错。Teleport 主题继承 / 内联 / nextZIndex 同上。
5. **浮层契约**（ADR-005 第 2 节）：overlay 冻结模块（`overlay/index.ts` nextZIndex）只读消费，
   未做任何修改；非模态弹层不调 useScrollLock；卸载清理全局监听器与浮层 DOM。
6. 每组件齐备 `component.meta.ts`、`style/index.css`（.fit- / --fit- / 明暗两套语义）、
   vapor `examples/` 共 9 个（tooltip basic/edge/placement，popover basic/nested/trigger，
   dropdown basic/hover/keyboard）、`__tests__/` 单测。
7. **画廊**：`sections/c07.vue`（Tooltip 方位矩阵 / Popover / Dropdown 内联打开态与交互行，
   单根 `div[data-testid=gallery-c07]` 供 locator 截图）。
8. **浏览器验证**：`tests/{e2e,accessibility,visual}/components/c07.spec.ts`。
9. **文档页**：`apps/docs/components/{tooltip,popover,dropdown}.md`（仿 dialog.md 模板：
   DemoFrame/DemoPanel、Props/Events/Slots/Exposes/CSS Variables、无障碍与 Vapor 说明、
   源码链接；三组件均无 defineExpose，Exposes 节显式标注「无」）。
   **勘误**：初版文档未含 Exposes 节，dropdown 触发器插槽非交互约束也仅记载于
   style/index.css 注释——本报告原措辞声称文档已含该约束，属超实况声明；两项均已在
   合并前评审 minor 修复轮补齐（dropdown.md 增「触发器插槽必须放非交互元素」警示与
   正确用法，三页增 Exposes 节），现与实况一致。
10. 生成器再生 ui 入口/样式/清单产物（28 组件入册）；`build:ui` 幂等零漂移；
    `test:package` / `test:treeshake` / `docs:build` 通过。

## 迁移对照表（旧 17 条用例 → 新行为测试 / 破坏性变更）

旧用例来源：`packages/fit-ui/src/{FToolTip,FPopover,FDropdown}/__tests__/`
（specs/migration-inventory.md L37-39：5 + 9 + 3 = 17 条）。
新用例位于 `v2/packages/ui/src/{tooltip,popover,dropdown}/__tests__/`，逐条标注「旧用例 N」。

### FToolTip → FitTooltip（5 条）

| #   | 旧用例                      | 新对应                                                                                    | 说明                                                                           |
| --- | --------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1   | mount with content          | tooltip「打开渲染：content + role=tooltip + aria-describedby + Teleport body + 主题继承」 | content 渲染保留；新增 role/aria/Teleport/主题继承                             |
| 2   | renders different positions | tooltip「四主侧 placement 均可渲染并标注实际方位」                                        | **破坏性变更①**：`position` → `placement`（默认 left → top）+ 实际方位标注     |
| 3   | renders different modes     | tooltip「打开渲染…主题继承」（替代）                                                      | **破坏性变更②**：`mode`(dark/light/custom) 移除，暗色经 teleportProps 主题继承 |
| 4   | applies custom zIndex       | tooltip「关闭态…z-index 经 nextZIndex 分配递增」（替代）                                  | **破坏性变更③**：`zIndex` prop 移除，统一 `nextZIndex()`（基数 2000）          |
| 5   | renders with slot content   | tooltip「default 插槽触发器渲染于 wrapper 内」                                            | 行为保留                                                                       |

### FPopover → FitPopover（9 条）

| #   | 旧用例             | 新对应                                                                               | 说明                                                                       |
| --- | ------------------ | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| 1   | mount with default | popover「打开渲染：Teleport body + role=dialog 非模态 + aria-labelledby + 主题继承」 | **破坏性变更④**：`visible` → `v-model:open`；`.f-popover` → `.fit-popover` |
| 2   | visible prop       | 同上（v-model:open 受控回流）                                                        | **破坏性变更④**：`visible` → `v-model:open`                                |
| 3   | trigger variants   | popover「default 插槽渲染于触发器 wrapper 内」+ click/hover/focus/manual 触发用例    | 触发器 wrapper 保留；默认 trigger 仍为 click（新旧一致）                   |
| 4   | placement variants | popover「placement 可配置并标注实际方位」                                            | 行为保留 + 实际方位标注                                                    |
| 5   | width prop         | popover「width：默认 180px，数字为 px、字符串原样」                                  | 行为保留（默认 180px）                                                     |
| 6   | show arrow         | popover「showArrow：默认显示箭头，false 移除」                                       | 行为保留                                                                   |
| 7   | disabled state     | popover「disabled：触发无效；打开中置 disabled 立即关闭」                            | 行为保留 + 打开中置 disabled 立即关闭                                      |
| 8   | default slot       | popover「default 插槽渲染于触发器 wrapper 内」                                       | 行为保留                                                                   |
| 9   | content slot       | popover「title/content 插槽优先于 prop」                                             | 行为保留 + title 插槽                                                      |

### FDropdown → FitDropdown（3 条）

| #   | 旧用例                                     | 新对应                                                                                                    | 说明                                                                                               |
| --- | ------------------------------------------ | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1   | should render correctly with default props | dropdown「打开渲染：trigger/menu 插槽 + role=menu/menuitem + aria-haspopup/expanded/controls + 主题继承」 | **破坏性变更⑤**：`.dropdown_wrapper` → `.fit-dropdown`；default 插槽 → menu 插槽 + FitDropdownItem |
| 2   | should have trigger element                | 同上                                                                                                      | **破坏性变更⑤**：`.dropdown_trigger` → `.fit-dropdown__trigger`                                    |
| 3   | should have correct aria attributes        | 同上                                                                                                      | **破坏性变更⑥**：`aria-haspopup` listbox → menu；`role="button"` 保留                              |

合计 5 + 9 + 3 = **17 条**，逐条对应行为测试；破坏性变更另见下节。

## 破坏性变更说明

1. **Tooltip 方位 API**：`position`（默认 left）→ `placement`（默认 top，含四角侧），
   并标注实际方位（flip/shift 后）。替代测试：tooltip 四主侧 placement 单测 + e2e 方位矩阵。
2. **Tooltip 主题模式**：`mode`(dark/light/custom) 与 `modeTextColor`/`modeBgColor` 移除；
   暗色统一经 `useConfig().teleportProps` 主题继承（嵌套 Provider）。替代测试：tooltip 主题继承单测 + a11y 嵌套暗色。
3. **Tooltip z-index**：`zIndex` prop（旧默认 1001）移除，统一冻结 `overlay/nextZIndex()`（基数 2000，递增）。
   替代测试：tooltip「z-index 经 nextZIndex 分配递增」+ e2e 嵌套层级。
4. **Popover 显隐 API**：`visible` → `v-model:open`（`update:open`），新增 `open`/`close(reason)`
   事件（outside/escape/trigger）。`hideAfter`/`showAfter` → 统一 `delay`；
   `transition`/`popperClass`/`popperStyle`/`persistent`/`tabindex` 移除。默认 trigger 仍为 click（新旧一致）。
   替代测试：popover 受控回流单测 + e2e。
5. **Dropdown 结构与显隐**：`.dropdown_wrapper`/`.dropdown_trigger` → `.fit-dropdown`/`.fit-dropdown__trigger`；
   default 插槽 → `menu` 插槽 + `FitDropdownItem`（显式注册表导航，移除旧版 `$el` DOM 推断）；
   `defaultOpen` → `v-model:open`；`visible-change` 事件移除（保留 open/close/command）；
   `contextmenu`/`splitButton`/`type`/`size`/`menuWidth`/`maxHeight`/`popperClass`/`clickOutside`/
   `showTimeout`/`hideTimeout` 移除。**默认 trigger hover → click**；**teleported 默认 false → teleport 默认 true**。
   替代测试：dropdown 打开渲染/键盘导航/command 单测 + e2e。
6. **Dropdown ARIA**：`aria-haspopup` listbox → menu，`role="option"` → `role="menuitem"`，
   新增 `aria-expanded`/`aria-controls`。替代测试：dropdown 打开渲染单测 + a11y axe。
7. **类名与触发器插槽约束**：`f-*`/`dropdown_*` → `fit-*`；Dropdown 触发器 wrapper 为
   `role="button"`，其插槽**不得嵌可聚焦后代**（axe nested-interactive，负 tabindex/aria-hidden 无效）——
   示例与画廊触发器由 FitButton 改为非交互 span，wrapper 补齐按钮样式。替代测试：a11y 27 条零 serious/critical。
8. **Tooltip 内容渲染**：旧 `rawContent`（v-html）移除，content 仅文本渲染（消除 XSS 面）；
   `maxWidth`/`popperClass`/`persistent` 移除。替代测试：tooltip content 渲染单测。

## 浮层集成验证证据（本任务独有验收）

overlay 冻结模块（`ui/src/overlay/index.ts`：nextZIndex）**只读消费**，未做任何修改；
共享定位 `overlay/position.ts` 为新增纯函数；ESC 顶层栈复用 `dialog/use-overlay.ts useEscapeStack`，
外部点击顶层栈 `popover/use-outside-close.ts` 与之同构。非模态弹层不调 useScrollLock。接口敷用，无需 ADR 补记。

| 场景                     | 单测证据                                                                              | e2e 证据（3 浏览器 × 4 视口）                                         |
| ------------------------ | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 多层浮层 z-index 递增    | tooltip/popover/dropdown「z-index 经 nextZIndex 递增」                                | 嵌套打开态外层 < 内层，均 > 2000（基数）                              |
| ESC 只关最顶层（顶层栈） | popover/dropdown「Esc 仅关最顶层，嵌套 z-index 递增」                                 | 嵌套浮层逐层 ESC 关闭，下层保持可见                                   |
| 外部点击只关最顶层       | popover/dropdown「外部点击 close(outside)；浮层内点击不关」+ outside-close 嵌套栈单测 | 点击另一弹层触发器不被下层误判外部连锁关闭                            |
| 焦点还原链               | popover/dropdown「关闭后焦点还原触发器」                                              | 键盘激活打开 → ESC 关闭焦点还原触发元素（focus()+Enter 统一三浏览器） |
| 嵌套 Provider 暗色浮层   | tooltip/popover/dropdown「主题继承 teleportProps」                                    | 内层 `data-fit-theme=dark`、外层无；a11y 嵌套暗色打开态零违规         |
| 非模态不锁滚动           | tooltip/popover/dropdown「非模态不锁滚动」                                            | 打开态 body overflow 不变                                             |

## 测试证据（两轮自检）

### 第一轮（组件实现阶段，TDD）

- C07 单测先红后绿：tooltip 12 / popover 13 / dropdown 14 / position 6（实现期）。
- `node internal/generators/bin/generate.mjs ui` 幂等再生；`pnpm build:ui` 成功（28 组件）；
  `pnpm test:package` **48/48**；`pnpm test:treeshake` **8/8**。
- 首轮浏览器（沙箱外）：e2e 全矩阵 **132/132 绿**（触发器改动前）；a11y 首轮发现
  **10 条 nested-interactive 失败**（见下「nested-interactive 适配」）；visual c07-{light,dark}.png 基准生成并目验。

### nested-interactive 适配（首轮 a11y 发现，示例/画廊修正非组件缺陷）

**现象**：Dropdown 触发器 wrapper（`role="button"`）内嵌可聚焦 FitButton，axe 报
`nested-interactive`(serious) 10 条。

**根因**：ARIA 规范禁止 role=button 容器内有可聚焦后代；实证 `tabindex=-1` / `aria-hidden`
均无效（axe 明确负 tabindex 仍可被 AT 聚焦）。组件 wrapper 语义正确，问题在示例插槽用了交互元素。

**修复**：示例与画廊 Dropdown 触发器插槽由 FitButton 改为非交互 `span`，wrapper 补齐
neutral-outline-md 按钮样式（高度/内边距/边框/圆角/明暗 hover-active/focus-visible 环/aria-disabled 半透明）；
e2e 焦点定位改 wrapper。修复后 a11y **27/27 绿**。

### popover manual 语义修复（首轮 e2e 发现，组件缺陷）

**现象**：manual 触发由外部按钮 toggle 打开后立即被关闭。

**根因**：外部按钮 click 冒泡到 document，被 outside 顶层栈判为「外部」立即关闭。

**修复**：manual 触发打开时不入 escape/outside 栈（仅 `v-model:open` 控制）。单测 + e2e 复绿。

### 第二轮（浏览器验收与终检）

- 全量单测：**616/616 通过**（49 文件；含本任务 54 条：tooltip 13 / popover 15 / dropdown 16 /
  outside-close 4 / position 6；较第一轮补 5 条分支覆盖单测 + 4 条 outside-close 栈单测）。
- 覆盖率（v8，`pnpm test:coverage`，本任务三组件目录均达标）：

  | 目录 / 文件                  | Stmts | Branch | Funcs | Lines |
  | ---------------------------- | ----- | ------ | ----- | ----- |
  | tooltip                      | 97.52 | 86.53  | 96.87 | 98.98 |
  | popover                      | 96.77 | 86.66  | 100   | 100   |
  | dropdown                     | 96.72 | 89.53  | 97.91 | 99.35 |
  | overlay/position.ts          | 100   | 100    | 100   | 100   |
  | tooltip/use-floating.ts      | 93.54 | 85.71  | 83.33 | 96.29 |
  | popover/use-outside-close.ts | 92.3  | 81.25  | 100   | 100   |

  全局阈值（90/85/90/90）分支未达（82.97）：由禁改基线 `packages/ai`（0%）、生成产物/
  resolver/vite 插件（由 test:package 覆盖）与 CSS 文件计入所致，属基线遗留
  （同 C06 偏差 4 / C01 偏差 3 / C04 偏差 4），非本任务引入。
  `use-outside-close.ts` 余 3 分支（空栈守卫 / 非 Node target / index<0）为公共 API 不可达的
  防御守卫；`dialog/use-overlay.ts`（75.75）滚动锁分支仅模态 Dialog/Drawer 使用，C07 非模态不覆盖
  （同 C06 口径，计入所属目录聚合达标）。

- 门禁：oxlint **0 警告 0 错误**（454 文件）；`oxfmt --check` **全过**（576 文件）；
  `pnpm typecheck`（vue-tsc）exit 0。
- `pnpm build:ui` 28 组件成功，git status 生成产物零漂移（幂等）；
  `pnpm test:package` **48/48**；`pnpm test:treeshake` **8/8**；`pnpm docs:build` 成功（10.11s）。
- 浏览器复跑（修复后 spec，不带 --update-snapshots）：见下节。

## 浏览器验证结果（真实浏览器，沙箱外，FIT_TEST_PORT=5333 FIT_GALLERY_TEST_PORT=5343）

| 套件   | 结果             | 说明                                                                                                                                                                 |
| ------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| e2e    | **132/132 通过** | 11 用例 × 3 浏览器（Chromium/Firefox/WebKit）× 4 视口 = 132；hover/focus/click/manual 触发、外部点击/ESC 顶层栈、键盘导航、嵌套层级、暗色浮层、disabled 守卫（6.4m） |
| a11y   | **27/27 通过**   | 9 示例 × 明暗 + 3 打开态 × 明暗 + 嵌套暗色 + 画廊明暗 = 27，axe 零 serious/critical（34.7s）                                                                         |
| visual | **2/2 通过**     | 画廊 c07-light/c07-dark 基准（locator 分片截图，maxDiffPixelRatio 0.002，与 c02-c06 同一冻结约定，17.2s）                                                            |

合计 **161/161 通过**（workers=1，`.last-run.json` status=passed）。

## 偏差与说明

1. **视觉快照位置**：冻结配置 snapshotPathTemplate 落盘于
   `tests/visual/__snapshots__/visual-chromium/c07-{light,dark}.png`，在 allowed_paths
   所列 `tests/visual/components/` 之外；仅新增文件，未触碰既有基准（更新基准限定 c07 过滤，禁全量 -u）。
2. **画廊 app.vue 临时接线**：app.vue 为 Lead 专属文件（禁提交改动）。浏览器验证
   临时 import/渲染 C07Section，测毕 `git checkout` 还原（git status 确认无残留）；
   **需 Lead 合并后正式接线 C07Section 与文档侧边栏（3 个新组件页）**。
3. **生成产物**：dist 被 gitignore；本任务提交的是生成入口/样式/清单（package.json/full.ts/
   generated/{docs-nav,manifest,whitelist}/index.ts/style.ts，edde8de）。运行时逻辑与 CSS 内容
   修复不影响入口/清单，终检 build:ui 幂等零漂移；跨分支产物冲突由 Lead 合并后统一重生成。
4. **覆盖率全局阈值**：见上，属基线遗留，本任务三组件目录覆盖达标。
5. **焦点断言**：e2e 以 `focus()` + `Enter` 键盘激活统一三浏览器焦点前置条件（WebKit 鼠标点击
   不转移焦点），未放宽任何断言；组件未为 WebKit 做特殊 hack（尊重平台焦点语义）。
6. **环境清理**：首轮浏览器曾因残留 Vite dev 进程（Vite 8 command-lock 按项目检测）拒绝启动，
   清理残留进程后复跑全绿；浏览器测试显式 `FIT_TEST_PORT=5333 FIT_GALLERY_TEST_PORT=5343`、
   同 worktree 串行（workers=1）、执行前后 netstat 确认无 LISTENING。
   套件收尾的 pnpm `Command "playwright" not found` 为结果输出后的非零退出误报（已知现象，同 C06）。

## 提交记录（6236839..HEAD）

| SHA     | 说明                                                                                                        |
| ------- | ----------------------------------------------------------------------------------------------------------- |
| 2de3ef5 | feat(overlay): 新增纯函数定位工具 computePosition（flip/shift，弹出层三组件共用）                           |
| 62b8a0a | feat(tooltip): FitTooltip 文字提示（hover/focus 触发、共享定位接线、非模态 ESC 与主题继承）                 |
| ce50290 | feat(popover): FitPopover 气泡卡片（click/hover/focus/manual 触发、外部点击顶层栈、焦点还原与嵌套主题继承） |
| 4d21379 | feat(dropdown): FitDropdown/Menu/Item 下拉菜单（显式注册导航、command 事件、双顶层栈关闭与焦点还原）        |
| a9f9c23 | fix(ui): dropdown-item 注入上下文用中间变量规避提升函数的 TS 收窄失效                                       |
| edde8de | build(ui): 重新生成 C07 组件入口/样式/清单产物                                                              |
| 984e36a | test(gallery): 新增 C07 分片（Tooltip 方位矩阵/Popover/Dropdown 内联打开态与交互行）                        |
| 5435de3 | fix(popover): manual 触发不加入 ESC/外部点击顶层栈，外部 toggle 打开不再被立即关闭                          |
| 84a61dc | fix(dropdown): 触发器插槽改用非交互元素并补齐按钮样式，消除 axe nested-interactive                          |
| 96489e0 | test(ui): 补 C07 分支覆盖单测（tooltip focus/dropdown 键盘/outside-close 栈）                               |
| f0df479 | test(test): C07 e2e/a11y/visual 浏览器验收与画廊 c07 明暗基准                                               |
| ea706f4 | docs(ui): 新增 Tooltip/Popover/Dropdown 组件文档页                                                          |
| 2eb3534 | docs(superpowers): C07 交付报告                                                                             |
| 3a3a5b7 | docs(superpowers): C07 独立评审报告（ACCEPTED，0 major / 2 minor）                                          |
| 84e1030 | docs(ui): 补齐三文档 Exposes 节与 dropdown 触发器约束警示（评审 minor 修复）                                |
| 74ad7c8 | fix(ui): inline 浮层跳过视口夹取，修复折叠线下方浮层飞页顶（含回归测试）                                    |
| 本提交  | docs(superpowers): C07 报告勘误披露 inline 视口夹取缺陷与修复证据                                           |

未 push、未 merge；独立评审 ACCEPTED（0 major / 2 minor），minor 已修复；集成验收 inline 视口夹取缺陷已按 TDD 修复（74ad7c8），等待 Lead 串行合并。

## 集成验收缺陷修复（inline 视口夹取，TDD 勘误）

Lead 集成分支整页视觉验收发现 C07 内联浮层真实缺陷，本节修复已按 TDD 完成并复跑门禁。

### 缺陷与根因

- 现象：整页画廊（fullPage、未滚动）中 c07 inline（teleport=false）打开态浮层飞到整页页顶而非 c07 分片内。Lead 探针（chromium 1440x900）：wrapper.y=9081、popper.y=1006、popper style.top=-8074.95px、position=absolute、offsetParent=`fit-tooltip is-inline`。
- 根因：`tooltip/use-floating.ts` 的 `update()` 先调 `computePosition`（`overlay/position.ts`，内含 flip + 夹取进视口 padding4），inline 分支再减锚原点转相对坐标。视口夹取只对标 teleport(fixed) 有意义；inline 锚在折叠线下方（top≈9081 > 视口高 900）时 y 先被夹到 ≈[4,869] 再减 rect.top → 巨大负 top。
- 自身基准未暴露原因：locator 截图先 scrollIntoView 触发 scroll 重算使锚进入视口；fullPage 不滚动故暴露。（勘误补充：locator 对高于视口的分片居中滚动时首行触发器仍会越视口顶，旧 clamp 对其生效——见下文 visual 漂移。）

### 修复方案（方案A，向后兼容）

- `computePosition` 新增可选第 6 参 `options: FitPositionOptions`（`{ clampToViewport?: boolean }`，默认 true 保持原契约，既有 position.test.ts 全绿）。
- `clampToViewport=false` 跳过视口适配（不 flip、不夹取），返回相对锚的原始方位坐标。
- `use-floating.ts` 传 `{ clampToViewport: teleport() }`：inline=false 跳过、teleport=true 完全不变。
- flip 一并跳过的理由：inline 浮层处于文档流、随文档滚动、与视口无关；保留 flip 会使画廊 bottom-start 面板误翻到 top 并被 c07-stage `overflow:hidden` 裁切，且使 inline 坐标随滚动抖动。跳过后相对坐标恒为小量且滚动不变。
- ADR-005 契约扩展由 Lead 补记（本任务不改 ADR）。

### 回归测试（TDD：修复前 FAIL → 修复后 PASS）

- `overlay/__tests__/position.test.ts` › 「clampToViewport=false：跳过 flip 与视口夹取（inline 文档流定位，坐标不受视口约束）」：修复前 FAIL（bottom 被 flip+clamp 成 top/y856，期望 bottom/y9139）；修复后 PASS；并断言显式 true 与默认契约一致。
- `tooltip/__tests__/tooltip.test.ts` › 「teleport=false 锚在折叠线下方：inline 相对坐标保持小量（不受视口夹取，浮层紧贴锚）」：mock 视口 1440x900、锚 top=9081、浮层 40x30；修复前 FAIL style.top=-8215px（期望 -34px）；修复后 PASS top=-34px / left=10px / data-placement=top。
- 红→绿：修复前两文件 2 failed → 修复后 21/21 绿；全量 unit 618/618。

### 浏览器证据（chromium 1440x900，整页画廊未滚动 scrollY=0）

- 修复后探针：c07 分片 pageY=8972.95（高 1136）；tipWrapper pageY=9080.95（与 Lead ≈9081 一致）；tipPopper pageY=9050.95、style.top=-30px、position=absolute、offsetParent=`fit-tooltip is-inline` → 紧贴触发器、落在分片内（修复前 Lead 实测 popper.y=1006 / top=-8074.95px 飞页顶）。
- popover 面板 pageY=9452.95 / top=40px、dropdown 菜单 pageY=9780.95 / top=40px，均在分片内；verdict 三项全 true。
- 整页截图与探针 JSON 存系统临时目录 c07-evidence/（不入库）；临时接线 app.vue 验证后已 git checkout 还原，无残留服务进程。

### 门禁复跑（修复时）

| 门禁 | 结果 |
| --- | --- |
| lint | ✅ 0 warning / 0 error（454 文件） |
| format:check | ✅ 576 文件全过 |
| typecheck | ✅ exit 0 |
| test:unit（全量） | ✅ 618/618（49 文件；616 基线 + 2 回归） |
| build:ui（幂等） | ✅ 28 组件；生成产物零漂移 |
| test:package / test:treeshake（串行） | ✅ 48/48 · 8/8 |
| e2e c07 定向（3 浏览器 × 4 视口） | ✅ 132/132（含贴边 flip，teleport 零回归） |
| a11y c07 定向 | ✅ 27/27 |
| visual c07 定向 | ⚠️ 2 失败＝预期漂移（见下，非回归） |

### visual c07 漂移披露（基准再生交由 Lead）

- 修复后 visual c07 2 失败（71277 / 65151 像素）。对照实验：暂存修复两文件以旧代码复跑 → 2/2 绿，确证漂移 100% 由「移除 inline clamp」引起，非接线/滚动差异。
- 机制：locator 截图把高于视口（900）的分片（1136）居中滚动，首行触发器越视口顶；旧代码把越顶 inline 浮层夹回视口（与触发器重叠＝旧基准编码的 clamp 伪影）；新代码按语义不再夹取，浮层回自然方位。diff 集中于首行 top/left/right/top-start/top-end，bottom 方位不变。
- 新渲染经探针与 actual 截图目验正确（各方位紧贴触发器、无重叠）。
- c07 基准 PNG 位于 `tests/visual/__snapshots__/visual-chromium/`，在本修复任务 allowed_paths 之外，不擅自重生成；**交由 Lead 合并后再生 c07 基准**（限定 c07 过滤，禁全量 -u）。属修复的预期视觉变化，非回归。
