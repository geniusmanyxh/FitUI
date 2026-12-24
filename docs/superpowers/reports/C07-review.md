# C07 独立评审报告（FitTooltip / FitPopover / FitDropdown + Menu / Item）

## 评审信息

| 项       | 内容                                                                                          |
| -------- | --------------------------------------------------------------------------------------------- |
| 评审对象 | 分支 `fit2/c07-popup`，提交范围 `6236839..2eb3534`（13 提交，52 文件 +4607/-1）               |
| Worktree | `H:\MyCodeSpace\FitUI\.worktrees\c07`                                                         |
| 评审方式 | 全新独立评审代理（与开发代理无共享上下文）：只读 diff + 旧源码对照 + 抽查复跑 + 本报告        |
| 验收权威 | `docs/superpowers/tasks/C07.md`（11 项交付 + allowed_paths + acceptance）                     |
| 契约依据 | AGENTS.md、ADR-001~005（尤其 ADR-005 §2/§6/§8）、design-system.md、migration-inventory L37-39 |
| 开发交付 | `docs/superpowers/reports/C07-report.md`                                                      |
| 评审日期 | 2026-12-24                                                                                    |
| **判决** | **ACCEPTED**（0 major / 2 minor，minor 不阻塞合入）                                           |

---

## 第一轮：需求符合性（任务卡 11 项交付逐条）

### 1. FitTooltip —— ✓ 符合

- hover/focus 触发：`tooltip.vue` L82-93（`trigger='hover'` 同时响应 focus，focus 模式不响应 hover）；`trigger='manual'` 仅受 `v-model:open`（L83/L87/L92）。
- placement 12 方位 / delay / hideDelay / disabled：`types.ts` 联合类型齐全；定时器 L63-75；disabled 关闭并清定时器 L122-130。
- `role="tooltip"`（L153）+ 触发器 `aria-describedby`（L46/L140，关闭时置 undefined 移除引用）。
- 非模态：三目录 grep 零 `useScrollLock`/焦点陷阱引用；单测断言打开后 `body.overflow` 不变（tooltip.test.ts L111-128）。
- Esc 顶层栈关闭（L102-106，复用冻结 `dialog/use-overlay.ts`）。
- 1.x 的 `mode`/`effect` 明暗双套与 `v-html content` 废弃，均在 types.ts/docstring/文档页标注并由 CSS 语义 token 承接。

### 2. FitPopover —— ✓ 符合

- click/hover/focus/manual 四触发（popover.vue L91-113）；manual 不入外部点击栈（L136），仅受 `v-model:open`。
- placement/width（number→px、string 原样，L51-53）；title/content 插槽优先于 prop（L214-219）。
- 外部点击 + Esc 仅顶层关闭（L135-147 + `use-outside-close.ts` 模块级栈，单测 4 例验证 LIFO）。
- 关闭焦点还原（L117-131）：打开时记录 `activeElement`，关闭时仅当焦点在浮层内或落在 body 才还原——不抢占外部焦点；单测 L199-247 三条路径（触发器还原/外部焦点不抢占/manual 关闭）均断言 `activeElement`。
- 嵌套层级：`useFloating` 每次打开 `nextZIndex()`，单测（popover.test.ts L165-183）与 e2e（c07.spec.ts L177-212）断言 zInner > zOuter > 2000、暗色继承、ESC/外部点击仅顶层、焦点还原链。

### 3. FitDropdown + Menu / Item —— ✓ 符合

- trigger/menu 插槽（dropdown.vue L257/L260）；`role=menu`（dropdown-menu.vue L38）/`role=menuitem`（dropdown-item.vue L31）；触发器 `aria-haspopup="menu"`/`aria-expanded`/`aria-controls`（L249-251，menu 为 v-show 常驻 DOM，aria-controls 引用恒有效）。
- 键盘：触发器 Enter/Space/ArrowDown 打开聚焦首项、ArrowUp 打开聚焦末项（L101-113）；菜单内 ArrowUp/Down 循环（模运算 L62-64）、Home/End、跳过 disabled（enabledItems 过滤 L48-52）、Tab 关闭且不抢焦点（L147-150）、Esc 顶层栈。单测 16 例 + e2e 键盘用例实测。
- item disabled（原生 disabled + 过滤）/divided（`is-divided` 上边框，item.vue L33 + CSS L103-107）。
- **禁 $el 达成**：显式 provide/inject 注册表（context.ts + dropdown.vue L39-46 + item.vue L15-17 setup 序注册、卸载注销），三目录 grep `$el` 零命中；Menu/Item 在 FitDropdown 外使用抛错（menu.vue L12-14 / item.vue L11-13，单测覆盖）。

### 4. 浮层契约（ADR-005 §2）—— ✓ 符合

- `nextZIndex()` 打开时分配（use-floating.ts L59）；`teleportProps` 展开绑定 Teleport 根（tooltip L39-45 / popover L44-50 / menu L22-28）；teleport 时根节点注入 `data-fit-theme`（themedStyle），inline 自然继承。
- 非模态不锁滚动：零 `useScrollLock` 引用（单测实测 body.overflow）。
- 清理完备：escape 栈 pop（use-overlay.ts L46 onScopeDispose）+ outside 栈 pop（use-outside-close.ts L41）+ resize/scroll 关闭与 dispose 双移除（use-floating.ts L50-53/L66/L76）；单测"卸载清理浮层与全局监听"断言卸载后 ESC/点击不抛错、popper 移除。

### 5. overlay/position.ts —— ✓ 符合

- 纯函数：仅数学运算（L112-145），无 DOM 读取、无副作用；flip（L127-134，对侧空间更大才翻）+ shift clamp（L141-142，padding 4，浮层超视口时 clamp 到 padding 边界不产生负坐标）。
- `overlay/index.ts` **零改动**：`git diff 6236839..2eb3534 -- .../overlay/index.ts` 为空，提交链无触及。
- 6 条单测覆盖四主边/四角/flip/shift/offset/超尺寸；本评审手工核算坐标（如 top: y=300-40-8=252、right: x=400+100+8=508、shift: 915→876）全部正确。

### 6. meta / style / examples / 单测 —— ✓ 符合

- 3 个 `component.meta.ts` 字段齐全（id/name/category/description/examples/props/events/slots/cssVars，ADR-002 契约）。
- CSS `.fit-` BEM + `--fit-` 语义变量，明暗经 token 切换 + 暗色阴影 color-mix 显式覆盖；9 个示例全部 `<script setup lang="ts" vapor>`（每组件 3 个 ≥2）。
- demo ID `core/<dir>/<name>`（meta.examples 与 e2e 路由一致，本评审 e2e 实测可达）；单测全部 `mountVapor`，C07 新增 54 例（tooltip 13 / popover 15 / dropdown 16 / outside-close 4 / position 6）。

### 7. 迁移对照表 17 条 —— ✓ 真实

逐条对照旧测试文件核实（只读 `packages/fit-ui/src/F{ToolTip,Popover,Dropdown}/__tests__/`）：

- 旧 Tooltip 5 例（mount with content / different positions / different modes / custom zIndex / slot content）→ 新用例名逐一吻合；mode/effect 双套废弃有 CSS 语义承接说明。
- 旧 Popover 9 例（default / visible prop / trigger variants / placement variants / width / show arrow / disabled / default slot / content slot）→ visible→`v-model:open`、disabled 移除等 8 条破坏性差异均有替代断言（如 disabled 用例改为"disabled 触发器不打开"的行为断言）。
- 旧 Dropdown 3 例（default props / trigger element / aria attributes）→ 新测试保留同名映射并扩展键盘/command。
- 报告对照表与旧用例名、新用例位置逐条一致，无虚报映射。

### 8. 画廊分片纪律 —— ✓ 符合

- `sections/c07.vue` 单根 `data-testid="gallery-c07"`；静态展示行 `:open="true"` + `:teleport="false"`（inline 展开态入基准），交互行初始关闭；明暗经 FitConfigProvider。
- `app.vue` 在提交链**零提交**（`git log 6236839..2eb3534 -- .../app.vue` 为空）；本评审为跑画廊用例临时接线，跑完 `git checkout` 还原（见复跑节）。

### 9. 浏览器验证入库 —— ✓ 符合（threshold 字面差异见偏差裁定）

- e2e `tests/e2e/components/c07.spec.ts` 11 用例 × 12 项目 = 132（结构核实；本评审复跑 chromium-desktop-1440 11/11）；覆盖外部点击/Esc/嵌套/菜单键盘循环/视口贴边 flip（mobile 必跑）/hover 桥接/manual。
- a11y `tests/accessibility/components/c07.spec.ts` 27 例：9 demo × 明暗 = 18 + 打开态 3 × 明暗 = 6 + 嵌套暗色 1 + 画廊明暗 2；**展开态覆盖达标**（本评审 27/27 零重试）。
- visual 仅新增 `c07-light.png`/`c07-dark.png` 两张（diff 核实其余基准零改动，未用全页基准）；本评审不带 `--update-snapshots` 复跑 2/2，入库基准与当前渲染一致。

### 10. 文档页 —— 基本符合，2 条 minor（见问题清单）

- 三页均含 DemoFrame/DemoPanel、Props/Events/Slots/CSS Variables、无障碍、Vapor 说明、源码链接；Menu/Item 的 Events 显式标"无"（dropdown.md L116）；tooltip 废弃 `mode/effect/v-html`、dropdown `command` 语义均有说明。
- **Minor-1**：三页均缺 `## Exposes` 节（计划 9.6 L1108 模板列 Exposes 表、L1114"不适用 API 类别明确标注无"；既有 21 页均有该节，如 alert.md L90-92）。
- **Minor-2**：dropdown.md 未写"触发器插槽须为非交互元素"约束，与交付报告自述不符（报告 L50-51 声称文档含"触发器插槽非交互约束与破坏性差异"；三页 grep"非交互/1.x/迁移/差异"零命中）。

### 11. 生成产物 —— ✓ 符合

- package.json exports / index.ts / full.ts / style.ts / generated/{docs-nav,manifest,whitelist}.ts 的 diff 形态与生成器输出一致（字母序插入、无手写痕迹）；Lead 已复跑 build:ui 幂等、package 48/48、treeshake 8/8、docs:build ✓（本评审引用，不重复）。

---

## 第二轮：工程质量

| 维度              | 结论 | 证据                                                                                                                                                                                                                                                                   |
| ----------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vapor 纪律        | ✓    | 全部 SFC `<script setup lang="ts" vapor>`；三目录 grep `$el/getCurrentInstance/h(/vaporInteropPlugin/v-html/: any/as any/@ts-ignore` 零命中；`useSlots` 仅查 `slots.title` 存在性（popover.vue L54），不解析 VNode；单测用 Vapor `createComponent/createTextNode` 组装 |
| defineModel 陷阱  | ✓    | `setOpen` 先读旧值判等再赋值，赋值后无同步回读（tooltip L57-61 / popover L77-82 / dropdown L70-75）；受控回流单测断言 `update:open` 发射与父组件回流（dropdown.test.ts L356-370）                                                                                      |
| 计时器/监听器清理 | ✓    | 三组件 `clearTimers` + `onScopeDispose`；document keydown/click 栈空即移除全局监听（use-overlay.ts L34/L43、use-outside-close.ts L29/L38）；resize/scroll 关闭+dispose 双移除；disabled watcher 清定时器并关闭                                                         |
| 卸载时异步回调    | ✓    | `use-floating.ts` L61 与 `dropdown.vue` L86 的 nextTick 续体均有 `open.value` 复检守卫；同引用 listener DOM 去重，快速开合不重复注册                                                                                                                                   |
| TS strict         | ✓    | 无 any/ignore；非空断言均有边界依据（模运算索引、querySelector 前置断言）                                                                                                                                                                                              |
| CSS 纪律          | ✓    | 零硬编码色值（全部 `var(--fit-*)` 或语义 token 的 color-mix 派生）；无硬编码 z-index；`prefers-reduced-motion` 关闭过渡；`is-inline` 禁入场动画防截图中帧                                                                                                              |
| 测试质量          | ✓    | 断言真实行为（display/事件载荷/activeElement/z-index/aria/视口边界）非实现细节；outside-close 单测 `resetModules` 隔离模块栈；覆盖率抽验与报告逐格吻合（见复跑节）                                                                                                     |
| 边界条件          | ✓    | 视口溢出 flip/shift（纯函数 6 例 + e2e edge mobile）；嵌套双栈 LIFO（单测+e2e）；快速连续触发（delay 取消、浮层 mouseenter 撤销关闭、hover 桥接）；卸载异步守卫                                                                                                        |

---

## 问题清单

### Major（契约违反 / 功能缺陷 / 测试造假）：0 条

### Minor（可改进，不阻塞）：2 条

**Minor-1 三文档页缺 `## Exposes` 节（不适用应显式标"无"）**

- 证据：`v2/apps/docs/components/{tooltip,popover,dropdown}.md` 章节列表均无 Exposes；计划 L1108 模板含"Exposes 表"、L1114"不适用 API 类别明确标注无"，ADR-003 §3 与任务卡交付 10 重申；既有 21 个组件页均有该节（alert.md L90-92 标"无"）。
- 裁定依据：C06 的 dialog/drawer/loading 页同样缺该节且 C06 评审判"符合模板"已合入——C07 与既成先例一致，属模板执行的存量口径偏差而非 C07 新引入的契约违反。建议后续统一补齐（含 C06 三页）。

**Minor-2 dropdown.md 未记载触发器非交互约束，交付报告自述与文档实况不符**

- 证据：交付报告 L50-51 声称文档含"触发器插槽非交互约束与破坏性差异"；实际三页 grep"非交互/嵌套/1.x/迁移/差异"零命中。约束仅见于 CSS 注释（`dropdown/style/index.css` L10-11）与报告破坏性差异 #7。
- 影响：用户照文档在 trigger 插槽放 FitButton 会复现 axe `nested-interactive`（开发期示例/画廊曾因此返工，报告已述）；文档缺该警示有实际误导风险。建议 dropdown.md 基础用法/无障碍节补一句"触发器插槽内容须为文本/图标等非交互元素"。报告表述精度问题一并记录，非功能缺陷。

### 观察项（不计问题，供后续参考）

1. **tooltip.test.ts L277 注释与实现机制不符**：注释称"focusout 的 relatedTarget 仍在 wrapper 内 → 不关闭"，但 `tooltip.vue` onFocusout（L91-93）无 relatedTarget 检查；hideDelay=0 时实际机制是 focusout 关闭→focusin 立即重开（终态断言仍成立，会多发一对 close('blur')/open 事件）。默认 hideDelay=200 下 scheduleOpen 清除待关定时器，无副作用。建议修正注释或补 relatedTarget 守卫。
2. **aria-describedby 挂在 wrapper span**（generic 容器）而非插槽内可聚焦元素：满足任务卡字面与 axe，但 AT 聚焦内部按钮时未必朗读描述；可评估后续转发到可聚焦子元素。
3. **use-floating.ts 置于 tooltip/ 目录**被 popover/dropdown 跨目录引用（`../tooltip/use-floating`）：在 allowed_paths 内，同 C04 form/context 先例，treeshake 8/8 通过；C11 若复用建议 Lead 评估迁中性位置。

---

## 偏差裁定（交付报告"偏差与说明"逐条）

| 报告偏差                                 | 裁定                                                                                                                                                                                                      |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| visual 基准落盘在 allowed_paths 字面之外 | **可接受**：冻结 `config.ts` L53 snapshotPathTemplate 决定落盘位置，c02-c08 同先例；diff 核实仅新增 c07 两张、其余基准零改动                                                                              |
| app.vue 临时接线（已还原）               | **符合纪律**：提交链零触及（git log 核实）；本评审复跑亦临时接线并还原                                                                                                                                    |
| 生成产物随提交                           | **已核实**：diff 形态与生成器一致；Lead 复跑 build:ui 幂等/package 48/treeshake 8                                                                                                                         |
| 覆盖率全局阈值 82.97 为基线遗留          | **沿 C06 先例接受**；本评审抽验三目录分支 86.53/86.66/89.53 ≥85，与报告表逐格吻合                                                                                                                         |
| 焦点断言用 focus()+Enter 替代 click      | **合理**：WebKit 平台焦点语义差异，断言未放松（仍验 activeElement 还原链）                                                                                                                                |
| visual "threshold:0" 字面                | **沿 C06/C08 裁定接受**：冻结 helper 仅 `maxDiffPixelRatio=0.002`（visual.ts L9），无 per-pixel threshold 覆写；c02-c08 完全一致，C08-review L100-103 已判"建议任务卡措辞引用冻结常量"，非 C07 新引入偏差 |

---

## 独立复跑验证（本评审亲测，非引用）

环境：Git Bash（Windows），`LANG/LC_ALL=en_US.UTF-8`；浏览器项沙箱外执行，`FIT_TEST_PORT=5333 FIT_GALLERY_TEST_PORT=5343`，同 worktree 串行；跑前跑后 netstat 确认 5333/5343 无 LISTENING 残留。

### 1. 定向单测 + 覆盖率抽验

```text
pnpm vitest run --project unit packages/ui/src/tooltip packages/ui/src/popover \
  packages/ui/src/dropdown packages/ui/src/overlay --coverage \
  --coverage.include='packages/ui/src/{tooltip,popover,dropdown}/**' \
  --coverage.include='packages/ui/src/overlay/position.ts'
→ Test Files 6 passed (6)；Tests 61 passed (61)（48.50s）
```

61 = C07 新增 54 + overlay 目录命中的 C06 既有 overlay.test.ts 7 例（同绿）。覆盖率实测与报告表**逐格吻合**：

| 目录/文件            | Stmts | Branch | Funcs | Lines |
| -------------------- | ----- | ------ | ----- | ----- |
| tooltip/             | 97.52 | 86.53  | 96.87 | 98.98 |
| popover/             | 96.77 | 86.66  | 100   | 100   |
| dropdown/            | 96.72 | 89.53  | 97.91 | 99.35 |
| overlay/position.ts  | 100   | 100    | 100   | 100   |
| use-floating.ts      | 93.54 | 85.71  | 83.33 | 96.29 |
| use-outside-close.ts | 92.3  | 81.25  | 100   | 100   |

三目录分支均 ≥85 ✓（use-floating 函数 83.33、outside-close 分支 81.25 为单文件值，目录聚合达标，与报告披露一致）。

### 2. 浏览器抽查（临时接线 sections/c07.vue 入 app.vue）

```text
pnpm --filter @fit-internal/testing exec playwright test \
  --config=../../playwright.config.ts --project=chromium-desktop-1440 c07.spec
→ 11 passed (25.2s)

--project=a11y-chromium c07.spec
→ 27 passed (42.8s)（零重试；含打开态 6 + 嵌套暗色 1 + 画廊明暗 2）

--project=visual-chromium c07.spec（不带 --update-snapshots）
→ 2 passed (22.5s)（入库基准与当前渲染一致）
```

跑完 `git checkout -- .../app.vue` 还原，`git status --short` 干净，端口无残留。

### 3. 引用 Lead 已核实项（不重复）

静态全绿：lint 0/0、format ✓、typecheck ✓、unit 616/616、build:ui 幂等、package 48/48、treeshake 8/8、docs:build ✓；浏览器全矩阵 e2e 132 / a11y 27 / visual 2（临时接线后已还原）。

---

## 结论

**ACCEPTED**。11 项交付逐条达标：三组件 API/行为完整、浮层契约与清理完备、position.ts 纯函数且 overlay/index.ts 零改动、17 条迁移映射经旧测试逐条核实为真、画廊分片纪律遵守、a11y 展开态覆盖、visual 仅新增自身基准。复抽查全绿（单测 61/61、e2e 11/11、a11y 27/27、visual 2/2），覆盖率声明逐格吻合，无测试造假迹象。0 major；2 minor（文档 Exposes 节缺失、触发器非交互约束未入文档且报告自述略超实况）不阻塞合入，建议随后续文档批次统一补齐。
