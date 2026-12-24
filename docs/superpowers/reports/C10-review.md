# C10 独立评审报告 — 导航类组件（FitMenu / FitTabs / FitBreadcrumb）

- 评审对象：`fit2/c10-nav`，base `6236839` → tip `08c5f7e`（全链 8 提交，含死亡代理
  e25f322 / c2f8b39 / 1f48cd6 三个功能提交，接管代理 50c54d3 修复提交，全部独立复核）
- 评审方式：两轮（需求符合性 + 工程质量），实际读源码 / 旧源码对照 / 复跑门禁取证
- 评审依据：任务卡 C10、AGENTS.md、ADR-001~005、specs/design-system.md、C01 冻结样板、
  migration-inventory L45-47、计划 3.3 / 4.x / 9.6 / 13.4-13.6
- 交付报告：`docs/superpowers/reports/C10-report.md`（先读后核验）

## 0. 范围与提交链核验

- `git diff --name-only 6236839..08c5f7e` = **57 文件**，逐一对照任务卡 allowed_paths：
  三组件目录 43 + 生成产物 7（index/full/style/generated×3/package.json，均经管线再生成）
  - 测试 5（e2e/a11y/visual spec + 画廊分片 + 2 张 c10 基准 PNG）+ 文档 3 + 报告 1，
    **全部在范围内，无越界**。
- `git log 6236839..08c5f7e -- .../component-gallery/src/app.vue` 为空：**app.vue 未入提交链** ✓。
- 无 coverage-tmp / 调试日志 / 临时产物入库；`git diff --check` 干净；工作区干净。
- 视觉基准仅新增 `c10-light.png` / `c10-dark.png` 两张，未触碰他人基准 ✓。
- 生成产物抽查：whitelist.ts 含 FitMenu/FitMenuItem/FitSubMenu/FitTabs/FitTabPane/
  FitBreadcrumb/FitBreadcrumbItem 全部 7 个导出映射 ✓；meta 三件 category=nav、
  examples 与磁盘文件一致 ✓。

## 1. 第一轮：需求符合性逐项核验

| 任务卡要求                                         | 结论                                           | 证据                                                                                                                                                                                      |
| -------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tabs 父子注册 provide/inject，禁 VNode 插槽解析    | ✓                                              | tabs.vue L30-43/L140-150 shallowRef 注册表；tab-pane.vue L15/L39-42 hasInjectionContext 守卫注入、onUnmounted 注销；grep 三目录无 `slots.default()` / VNode 解析                          |
| Tabs v-model 激活名                                | ✓                                              | modelValue ?? localName ?? 首项（tabs.vue L46-49）；受控回流单测 tabs.test.ts L49-74                                                                                                      |
| Tabs type line/card 对照旧版                       | ✓                                              | 旧 default→line、border-card/tabPosition 移除已披露（报告 tabs#8）；两型渲染单测 L132-140 + e2e card 用例                                                                                 |
| Tabs closable/addable 对照旧版                     | ✓（一处语义差异未披露，见 minor-2）            | showClose = `tab.closable ?? (closable \|\| editable)`（tabs.vue L84-86）；旧版为 `closable && tab.closable !== false`（旧 FTabs/index.vue L41）                                          |
| closable 继承缺陷修复正确性                        | ✓                                              | tab-pane.vue L11 `closable = undefined` 显式缺省禁用 boolean 铸造；回归单测"注册模式编辑态"（tabs.test.ts L294-314，宿主 tabs-editable-host.vue）断言 Delete 移除与关闭图标移除，断言有效 |
| lazy 策略报告写明                                  | ✓                                              | 报告 §2.1：首激活前 v-if 不渲染、激活后 v-show 保持挂载；数据模式 Set + 注册模式自持 activated ref，与源码一致；单测 L228-244/L266-281 + e2e 双模式 lazy 用例                             |
| Tabs 键盘 Left/Right/Home/End                      | ✓                                              | tabs.vue L100-138：循环、跳过 disabled、Home/End、Delete/Backspace 移除；切换同步移焦 L136；单测 L92-130/L182-200 + e2e 焦点跟随断言                                                      |
| Tabs role/aria/roving tabindex                     | ✓                                              | tablist/tab/tabpanel + aria-selected/aria-controls/aria-labelledby；roving 0/-1（L171-173）；未激活 lazy 不设 aria-controls（L172）；单测 L246-262 + e2e                                  |
| 激活指示器明暗                                     | ✓                                              | line 型 per-tab ::after scaleX 过渡（style/index.css L76-89），颜色走 `--fit-color-primary` 随 data-fit-theme 明暗切换；报告/文档如实写明"明暗两套通用，颜色随语义 tokens"                |
| Menu vertical/horizontal/collapse                  | ✓                                              | menu.vue L174-184 + CSS 三态；collapse 仅图标 + 原生 title（任务卡"tooltip 可选"，选型已写明）；单测/e2e 覆盖                                                                             |
| Menu 递归子菜单                                    | ✓                                              | sub-menu.vue 向子级 provide level/visible（L50-51）；menu-items.vue 显式自导入递归；三级嵌套单测 L239-251 + 注册模式嵌套 L422-433                                                         |
| Menu active v-model / disabled                     | ✓                                              | modelValue ?? localActive（L28-29）；disabled 原生属性 + select/open 双守卫；受控回流单测 L137-146                                                                                        |
| Menu 禁运行时 require                              | ✓                                              | grep 三目录 `require(` 零命中；图标为结构化 FitIconData 静态内联（icons.ts，先例 alert/icons.ts，ADR-004§6 合规）                                                                         |
| Menu 键盘 Arrow/Enter/Space                        | ✓                                              | menu.vue L96-151：vertical Up/Down、horizontal Left/Right、展开/收起键、Home/End、子项收起聚焦父标题；Enter/Space 走原生 button；单测 L264-327 + e2e L142-171                             |
| Menu 语义选型理由 + axe 零严重                     | ✓                                              | 报告 §2.2 nav+list+button（disclosure navigation）理由充分（导航非命令菜单、保留 Tab 扫读）；a11y spec 20 用例含下拉开启动态态，复跑通过（见 §4）                                         |
| Breadcrumb separator 插槽/prop                     | ✓                                              | prop 默认 '/'；插槽经 defineVaporComponent 包装 + `<component :is>`（breadcrumb.vue L27/L108）；单测双模式 + e2e                                                                          |
| Breadcrumb 禁全局 Router                           | ✓                                              | grep 三目录 vue-router/useRouter/useRoute/getCurrentInstance 零命中；router 经可选 prop 注入（types.ts FitBreadcrumbRouter 契约）                                                         |
| to/href 缺省 a/span                                | ✓                                              | isBreadcrumbLink/breadcrumbHref（context.ts L22-38）：href > to 字符串 > to.path 派生；无 router 对象 to 降级 span；单测 L81-94/L191-200                                                  |
| 无 href 锚点键盘可达（接管修复）                   | ✓                                              | role=link + tabindex=0 + Enter 合成 click（breadcrumb.vue L87-90、breadcrumb-item.vue L55-58/L40-44）；双模式回归单测 L129-142/L303-329 断言 router.push 与 click 上抛，修复正确          |
| nav aria-label + 末项 aria-current                 | ✓                                              | nav aria-label="面包屑" + ol role=list；末项 aria-current="page"（数据/注册/独立三模式单测覆盖）；v-if 注销后 isLast 重算单测 L231-244                                                    |
| 每组件 meta/style/examples≥2/**tests**             | ✓                                              | meta 3 件契约完整；examples 3+3+2=8 个全 vapor，ID core/<dir>/<name> 经 meta examples 生成；单测 31+24+23=78 例全 mountVapor                                                              |
| 文档 3 页按 9.6 + ADR-003§3                        | ✓                                              | 三页均含介绍/导入/基础/交互演示/DemoFrame（明暗/源码/复制/独立打开）/DemoPanel/Props/Events/Slots/**Exposes（不适用标"无"**）/CSS Variables/无障碍/Vapor 说明/源码链接                    |
| 画廊 sections/c10.vue                              | ✓                                              | Tabs line/card/stretch × Menu vertical/horizontal/collapse × Breadcrumb 默认/自定义，全静态摆拍；vapor、图标相对路径单图标导入（ADR-004§2）                                               |
| a11y 入库 / visual threshold:0                     | ✓                                              | tests/accessibility/components/c10.spec.ts 20 用例（8 示例×明暗 + 2 动态态 + 画廊明暗）；visual spec threshold:0 + 全局比例常量（与 c04-c08 先例一致），按分片 locator 截图避免跨任务漂移 |
| 浏览器验证 3 浏览器×4 视口                         | ✓（抽查 1 项目复跑，全矩阵采信报告+Lead 终验） | e2e 13 用例 × 12 项目 = 156（报告自报，抽查 chromium-desktop-1440 复跑 13/13，见 §4）                                                                                                     |
| 生成器再生成 / build:ui / test:package / treeshake | ✓（产物一致性抽查）                            | whitelist/manifest/index/full/style/package.json 均含三组件且与 meta 一致；报告两轮 48/48、8/8                                                                                            |

## 2. 20 条迁移对照逐条核验（对照旧源码实际读取）

旧用例实读：主工作区 `packages/fit-ui/src/F{Menu,Tabs,Breadcrumb}/__tests__/`（7+8+5=20 ✓）；
旧实现实读：FMenu/index.vue、FTabs/index.vue、FBreadcrumb/index.vue + BreadcrumbItem.vue。
新测试逐条定位（测试名含"迁移 xx#N"标注），断言强度均为行为断言（非空壳）。

| #            | 报告定性                                                      | 核验结论                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| menu#1       | 等价+theme 类破坏披露                                         | ✓ 旧断言 f-menu--vertical/--light；新断言 vertical 类+nav 语义，theme 移除已披露                                                                                                         |
| menu#2       | 等价                                                          | ✓ horizontal 类对应                                                                                                                                                                      |
| menu#3       | 破坏+替代测试                                                 | ✓ theme prop 移除，替代断言组件不设主题类（menu.test.ts L63-69）                                                                                                                         |
| menu#4       | 等价+collapseTransition 破坏                                  | ✓ is-collapsed + title 断言；旧 collapseTransition prop 实证存在（旧 L72）                                                                                                               |
| menu#5       | 破坏（select 仅 key）                                         | ✓ 旧 emit('select', key, item)（旧 L149）实证；新仅 key，断言有效                                                                                                                        |
| menu#6       | 等价（open/close 仅 key）                                     | ✓ 旧 open/close(key, item)（旧 L200/215）实证；新断言展开/收起+事件                                                                                                                      |
| menu#7       | 等价+原生 disabled 增强                                       | ✓ 旧仅类名+内部守卫（旧 L146）；新类+原生属性+双守卫单测                                                                                                                                 |
| tabs#1       | 等价                                                          | ✓ 2 导航项+2 面板+内容断言                                                                                                                                                               |
| tabs#2       | 等价                                                          | ✓ 首标签激活（类+aria+面板显隐）                                                                                                                                                         |
| tabs#3       | 破坏（activeKey→modelValue，key 移除）                        | ✓ 旧 activeKey='2' 按 key 激活实证；新按 name，受控回流断言                                                                                                                              |
| tabs#4       | 破坏（update:activeKey→update:modelValue；tab-change→change） | ✓ 旧 emits 实证（旧 L179/183）；新断言两事件                                                                                                                                             |
| tabs#5       | 破坏（tabClick→tab-click）                                    | ✓ 旧 tabClick 实证（旧 L180）；新含"重复点击不重复 change"差异披露（旧版每次点击都发 tab-change，新版仅实际切换发 change——已如实披露）                                                   |
| tabs#6       | 等价                                                          | ✓ 旧 tabs_nav_scrollable 仅 overflow-x:auto（旧 _tabs.scss L11-18，无滚动按钮），新 is-scrollable + overflow-x:auto 行为等价                                                             |
| tabs#7       | 等价+扩展                                                     | ✓ 旧 Left/Right 循环（不跳 disabled）；新循环+跳过 disabled+Home/End/Delete，扩展已写明                                                                                                  |
| tabs#8       | 破坏（key 移除/default→line/border-card/tabPosition 移除）    | ✓ 旧 props 实证（旧 L136/161）；但替代测试与 tabs#1 几乎相同（见 minor-5）                                                                                                               |
| breadcrumb#1 | 等价+语义增强                                                 | ✓ 旧 div 根仅存在断言；新 nav+ol+aria-label（增强已写明）                                                                                                                                |
| breadcrumb#2 | 等价                                                          | ✓ separator='>' + 默认 '/' + 末项无分隔符                                                                                                                                                |
| breadcrumb#3 | 等价（携带原 item 对象）                                      | ✓ 数据模式 toRaw 后 === 原对象（breadcrumb.test.ts L51）；旧父级 emit('click', item, index)（旧 index.vue L51）实证等价；触发区域旧 span 包裹内容→新 a/span 内容区，点击可达范围实质一致 |
| breadcrumb#4 | 等价+aria 增强                                                | ✓ is-disabled + aria-disabled + tabindex=-1 + defaultPrevented 断言                                                                                                                      |
| breadcrumb#5 | 破坏（separatorIcon 移除）                                    | ✓ 旧 separatorIcon prop 实证（旧 index.vue L21/47）；item 作用域插槽经宿主断言 + separator 插槽替代路径（custom 示例 + e2e）                                                             |

**结论**：11 条"等价"定性经旧源码逐条对照**均属实**，未发现 C09 先例中的假等价；
9 条破坏性变更替代测试真实存在且断言有效；4 条全局披露（类名体系/触发元素/router 移除/
uniqueOpened 收窄）与旧源码实证一致（旧 uniqueOpened 关闭全部已展开：旧 FMenu L203-212 ✓；
旧 router 运行时 require('vue-router')：旧 L84 ✓）。
但发现 **3 处旧 API 变更未入对照表**（minor-1）与 **1 处语义差异未披露**（minor-2）。

## 3. 第二轮：工程质量

- **纯 Vapor**：三目录 20 个 .vue 全部 `<script setup lang="ts" vapor>`（grep 计数核对）；
  grep 无 createApp/h()/render()/runtime-dom/getCurrentInstance/$el/vaporInteropPlugin/
  slots.default() 命中；测试辅助用 createComponent/defineVaporComponent（Vapor 合法 API）。
- **types.ts 集中**：三组件 Props/Emits 相关类型齐全、中文 JSDoc 完整；Slots 经 defineSlots
  （breadcrumb）或模板契约；无 Exposes（文档如实标"无"）。注入键类型安全 Symbol ✓。
- **测试断言强度**：78 例均行为断言（事件载荷/类/aria/DOM 显隐/焦点/toRaw 引用相等），
  无空壳；守卫路径经注入探针覆盖（menu.test.ts L168-199）；hover 定时器用 fake timers
  断言 299/300ms 边界与卸载清理。
- **三任代理交接一致性**：命名/风格/注释密度整体一致；死亡代理三个功能提交经接管代理
  修复后无半成品残留（closable 铸造/horizontal 下拉残留/无 href 键盘可达三处修复均验证
  正确且附回归）；唯一风格不一致见 minor-6。无死代码、无未用导出（index.ts 导出与
  whitelist 一致）。
- **键盘焦点管理**：Tabs roving tabindex 正确（激活 0/其余 -1，切换同步移焦，e2e 断言
  toBeFocused）；Menu 非 roving 选型已在报告 §2.2 论证（nav 语义 + Tab 扫读），Arrow 在
  可见可用项间按 DOM 顺序（compareDocumentPosition 排序）循环，展开态焦点进入/收回
  父标题正确；折叠态子项不参与导航（单测 L253-262）。
- **CSS 对照 tokens**：三组件样式零硬编码色值（颜色全走 --fit- 语义变量/color-mix 派生），
  .fit- BEM + is-* 状态类 ✓；prefers-reduced-motion 由 theme/base.css 全局降级覆盖 ✓；
  唯一硬编码 z-index 见 minor-3。
- **报告数据可信度**：单测 31/24/23=78、e2e 13 用例、a11y 20、visual 2 与磁盘一致；
  三处缺陷修复记录与 50c54d3 diff 一致；全局 Branch 84.04% 基线噪音如实披露。

## 4. 抽查复跑证据（评审代理实际执行）

静态（worktree v2/ 内，沙箱内）：

| 命令                                                                                   | 结果                                                                 |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `pnpm vitest run packages/ui/src/menu packages/ui/src/tabs packages/ui/src/breadcrumb` | **3 文件 / 78/78 通过**（menu 31 / tabs 24 / breadcrumb 23，29.66s） |
| `pnpm lint`                                                                            | **0 warnings / 0 errors**（459 文件）                                |
| `pnpm typecheck`（vue-tsc）                                                            | **0 错误**                                                           |

浏览器（沙箱外，FIT_TEST_PORT=5335 / FIT_GALLERY_TEST_PORT=5345，先查端口无 LISTENING，
临时接线 sections/c10.vue 入 app.vue，跑完 `git checkout` 还原）：

| 命令                                                                            | 结果                                                                                       |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| e2e `--project=chromium-desktop-1440 ../../tests/e2e/components/c10.spec.ts`    | **13/13 通过**（23.3s，含画廊分片明暗切换用例）                                            |
| a11y `--project=a11y-chromium ../../tests/accessibility/components/c10.spec.ts` | **20/20 通过**（31.2s，8 示例×明暗 + 2 动态交互态 + 画廊明暗，axe 零 serious/critical）    |
| visual `--project=visual-chromium ../../tests/visual/components/c10.spec.ts`    | **2/2 通过**（16.9s，threshold: 0，未加 --update-snapshots，入库基准直接命中，零基准改动） |

还原核验：跑完 `git checkout -- v2/tests/fixtures/component-gallery/src/app.vue` 后
`git status --porcelain` 仅剩 `?? docs/superpowers/reports/C10-review.md`（本报告），
app.vue 零残留 ✓；HEAD 仍为 08c5f7e。

## 5. 问题清单

**major：0**

**minor：6**

1. **minor-1 迁移对照披露不全（报告缺口）**：旧 FMenu 的 `defaultActive` prop（旧
   FMenu/index.vue L62，初始激活项）更名为 `modelValue`、`ellipsis` prop（旧 L73）移除
   （新版 .fit-menu__label 恒省略号，menu/style/index.css L81-86）、`icon` 由字符串图标名
   （旧 L15 `:icon="item.icon"`，icon: 'home'）改为结构化 `FitIconData`——三处均为旧 API
   破坏性变更，新 menu/types.ts L9/L23/L31 注释已承认，但报告 §3 对照表与全局披露均未
   列入（任务卡 migration-coverage 要求破坏性变更说明；C09 先例要求差异必须披露）。
   建议报告补 3 行披露（不影响代码行为，v-model/图标替代路径均有测试）。
2. **minor-2 Tabs 单项 closable 语义差异未披露**：旧版关闭图标需全局 `closable=true`
   且单项 `closable !== false`（旧 FTabs/index.vue L41）；新版 `tab.closable ?? (closable || editable)`
   （tabs.vue L84-86）允许单项 `closable: true` 在全局 false 时独立启用。属增强型行为
   差异，报告 tabs#4/#5 及文档均未写明（文档只写"可被单项 closable 覆盖"）。建议报告/
   文档补一句语义说明。
3. **minor-3 Menu horizontal 下拉硬编码 z-index:10**（menu/style/index.css L127）：
   ui/src 全部组件中唯一硬编码 z-index（grep 实证）。该下拉为非 Teleport 的页内绝对定位
   浮层，ADR-005§2 分配器契约严格适用于 Teleport 浮层，故不判违规；但页内更高 stacking
   内容可遮挡下拉，且与"浮层禁硬编码 z-index"的项目精神不一致。建议后续统一走
   nextZIndex() 内联或在报告写明选型理由。
4. **minor-4 折叠态展开键仍发 open 事件**：collapse=true 时按 ArrowRight（vertical）/
   ArrowDown（horizontal）仍走 open() 并 emit('open')（menu.vue L120-127 未检查 collapse；
   sub-menu contentVisible 恒 false），事件与视觉状态不一致（e2e L200-201 实证点击后
   列表保持隐藏）。边缘场景，建议 open() 增加 collapse 守卫或报告写明。
5. **minor-5 tabs#8 替代测试断言弱**：新 API 中 name 必填，"无 key"场景不复存在，替代
   测试（tabs.test.ts L110-115）与 tabs#1 几乎相同，未覆盖旧场景独有语义。破坏已披露、
   line/card 两型渲染另有专测，可接受；建议报告将该行说明改为"场景在新 API 下不适用，
   key 移除由 tabs#3 覆盖"。
6. **minor-6 交接风格不一致（功能等价）**：sub-menu.vue 注销在独立 onUnmounted 中无条件
   `menu?.unregister(entry)`（L75-78），而 menu-item.vue 在 `if (menu)` 内成对注册/注销
   （L27-30）；breadcrumb-item/tab-pane 同后者。功能安全（filter 不存在的条目为 no-op），
   属三任代理交接残留的风格差异，建议统一。

**观察项（不计问题）**：Tabs 注册模式 pane 顺序=注册顺序，v-for 重排序时导航序不随 DOM
重排（现有用例未覆盖重排场景）；Breadcrumb separator 插槽组件在 setup 期一次性捕获，
插槽动态增删不响应（静态使用场景无影响）。

## 6. 最终判决

**ACCEPTED（通过）** — major 0 / minor 6。

- 两轮核验（需求符合性逐项 + 工程质量）与全部抽查复跑（单测 78/78、lint 0/0、
  typecheck 0 错误、e2e 13/13、a11y 20/20、visual 2/2）全绿；范围 57 文件零越界，
  app.vue 未入提交链，生成产物与 meta 一致，视觉基准仅新增本任务两张。
- 20 条迁移对照经旧源码逐条实证均属实，未发现假等价；三处死亡代理缺陷的接管修复
  均正确且附有效回归测试。
- 6 条 minor 均为披露缺口（minor-1/2/5）、边缘行为（minor-3/4）与交接风格（minor-6）
  类问题，不阻塞合入；建议随后续小改补齐报告披露（尤以 minor-1 三项旧 API 破坏性
  变更为优先）并统一注销风格。
- 全矩阵（3 浏览器 × 4 视口 156 e2e）与覆盖率门禁采信交付报告自报数据 + Lead 终验，
  本评审按任务卡抽查 1 项目复跑取证。
