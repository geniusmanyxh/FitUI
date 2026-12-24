# C10 交付报告 — 导航类组件（FitMenu / FitTabs / FitBreadcrumb）

- 分支：`fit2/c10-nav`（worktree `.worktrees/c10`，base `6236839`）
- 任务卡：`docs/superpowers/tasks/C10.md`
- 端口纪律：dev 5115 / FIT_TEST_PORT 5335 / FIT_GALLERY_TEST_PORT 5345

## 1. 交付清单

| 组件 | 源码 | 单测 | 示例 | 文档 |
| --- | --- | --- | --- | --- |
| FitTabs + FitTabPane | `v2/packages/ui/src/tabs/`（tabs.vue / tab-pane.vue / context.ts / icons.ts / types.ts / style / meta） | `__tests__/tabs.test.ts` 24 例 | basic / card / features | `apps/docs/components/tabs.md` |
| FitMenu + FitMenuItem + FitSubMenu | `v2/packages/ui/src/menu/`（menu.vue / menu-item.vue / sub-menu.vue / menu-items.vue / context.ts / icons.ts / types.ts / style / meta） | `__tests__/menu.test.ts` 33 例 | basic / horizontal / collapse | `apps/docs/components/menu.md` |
| FitBreadcrumb + FitBreadcrumbItem | `v2/packages/ui/src/breadcrumb/`（breadcrumb.vue / breadcrumb-item.vue / context.ts / types.ts / style / meta） | `__tests__/breadcrumb.test.ts` 23 例 | basic / custom | `apps/docs/components/breadcrumb.md` |

- 画廊分片：`v2/tests/fixtures/component-gallery/src/sections/c10.vue`
  （Tabs line/card/stretch × Menu vertical/horizontal/collapse × Breadcrumb 默认/自定义分隔符，
  全静态摆拍保证基准稳定；`app.vue` 仅临时接线自检，交付前已还原，未提交）。
- 浏览器测试：`tests/e2e/components/c10.spec.ts`（13 用例 × 3 浏览器 × 4 视口）、
  `tests/accessibility/components/c10.spec.ts`（20 用例）、
  `tests/visual/components/c10.spec.ts`（明暗 2 基准，threshold: 0）。
- 生成产物：经 `pnpm build:ui` 管线再生成（index/full/style/theme/generated/resolver/vite/package.json），未手写。

## 2. 关键设计决策

### 2.1 Tabs 父子注册与 lazy 策略

- FitTabPane 经 `hasInjectionContext()` 守卫的 provide/inject 注册进 FitTabs 注册表
  （`shallowRef` 数组，卸载即注销），不做 VNode 插槽解析；数据模式（`tabs` prop）
  以与 `name` 同名的具名插槽渲染面板。
- **lazy 策略**：`lazy` 面板首次激活前完全不渲染（`v-if`），首次激活后**保持挂载**，
  后续切换用 `v-show` 显隐（不销毁、不重复挂载）。注册模式由 FitTabPane 自持
  `activated` ref；数据模式由 FitTabs 维护 `activated: Set<FitTabName>`。
  未激活过的 lazy 标签不设置 `aria-controls`（避免关联不存在的面板 id）。
- 键盘：roving tabindex（激活 0 / 其余 -1），Left/Right 循环（跳过 disabled）、
  Home/End 首尾、Delete/Backspace 移除可关闭标签；切换同时移动焦点。
- `beforeLeave` 切换守卫支持同步/异步返回 false 阻断；pending 期间忽略重复切换。

### 2.2 Menu 语义选型：nav + list + button（非 role="menu"）

- 选型：`nav aria-label` + `ul role="list"` + 原生 `<button>` 菜单项，
  **不采用** `role="menu"/"menuitem"`。理由：
  1. 本组件面向页面导航（nav 地标语义），而非应用命令菜单；WAI-ARIA APG 的
     menu/menuitem 模式适用于命令菜单（如编辑器右键菜单），导航场景使用
     disclosure navigation（button + aria-expanded + 列表）更符合语义。
  2. `role="menu"` 要求 roving tabindex + 菜单项脱离 Tab 序列，与导航链接式
     交互预期冲突；button 保留 Tab 逐项可达与原生 Enter/Space 激活，
     屏幕阅读器行为可预期，axe 明暗两主题零 serious/critical 违规。
- **焦点管理非 roving**：所有可见可用项保持原生 Tab 可达（tabindex 不设 -1），
  Arrow 键在可见可用项间循环**移动焦点**（vertical Up/Down、horizontal Left/Right），
  展开 vertical Right / horizontal Down，收起 vertical Left / horizontal Up
  （子项收起最近父级并聚焦父标题），Home/End 首尾。选择理由：导航菜单项数量
  有限且需要 Tab 快速扫读，Arrow 导航作为增强而非替代；与 2.2-1 的 nav 语义一致。
- 递归子菜单：FitSubMenu 向子级 provide 层级上下文（level/visible），
  注册表扁平收集全部条目，键盘导航按 DOM 顺序排序可见可用项。
  禁运行时 require：图标为结构化 `FitIconData` 静态导入。
- hover 触发仅 horizontal 生效：mouseenter 立即展开、mouseleave 300ms 延迟收起。
- horizontal 模式选中菜单项后自动收起全部已展开子菜单（浏览器验证发现下拉残留
  会遮挡后续内容并拦截 hover，修复于 select()；vertical 不受影响）。
- horizontal 顶级下拉为页内绝对定位浮层：层级经冻结 overlay 模块 `nextZIndex()`
  每次展开分配并内联（与 dialog/drawer/loading 先例一致，禁硬编码 z-index，
  ADR-005§2；页内更高 stacking 内容不再遮挡下拉）。
- 折叠态（collapse=true）open() 直接守卫返回：展开键/点击/hover 均不展开、
  不 emit open，事件与视觉状态一致（评审 minor-4 修复，附回归单测）。
- collapse：仅图标窄条 + 原生 `title` 提示（任务卡"折叠 tooltip 提示可选"，
  采用零依赖原生 title 方案），子菜单内容整体隐藏。

### 2.3 Breadcrumb 路由集成

- 禁全局 Router 访问：路由能力经可选 `router` prop 注入（契约 `{ push, replace }`，
  兼容 vue-router 实例）。`to` 字符串直接渲染 `href`；`to` 对象含 `path` 时
  派生 `href`（真实锚点，可中键/新标签打开）；点击在有 router 时 `preventDefault`
  并调用 push/replace（`replace: true` 走 replace），无 router 时降级为纯文本。
  SSR / 无路由环境安全。
- 对象 `to` 无 `path`（如仅 `{ name }`）时无法派生 href：锚点补
  `role="link"` + `tabindex="0"`，Enter 合成 click 保持
  `click(item, index)` 与 router 导航契约（数据模式与注册模式一致）。
- `nav aria-label="面包屑"` + `ol role="list"`；末项 `aria-current="page"`；
  分隔符 `aria-hidden`；disabled 项 `aria-disabled` + 链接 `tabindex=-1`。
- separator 插槽经 `defineVaporComponent` 包装后由 item 内 `<component :is>` 渲染
  （旧 `separatorIcon` 移除的替代路径）。

## 3. 迁移对照表（20 条旧用例逐条对应）

旧源码：主工作区 `packages/fit-ui/src/F{Menu,Tabs,Breadcrumb}/__tests__/`；
新测试：`v2/packages/ui/src/{menu,tabs,breadcrumb}/__tests__/`（测试名内含"迁移 xx#N"标注）。

**全局破坏性变更（适用所有 20 条，逐行不再重复）**：
- **类名体系整体更换**：旧 `f-menu--*` / `f-breadcrumb__*--disabled` / `tabs_wrapper` /
  `tabs_nav_item(_active)` / `tabs_panel(_active)` 等全部改为 `.fit-` BEM + `is-*` 状态类
  （如 `f-menu--collapse`→`is-collapsed`、`tabs_nav_item_active`→`is-active`、
  `f-menu__item--disabled`→`is-disabled`）。依赖旧类名做样式覆盖/选择器的代码必须改写。
- **触发区域元素更换**：Menu 项由旧 `li.f-menu__item`（div 语义）改为原生
  `<button class="fit-menu__item">`（disabled 走原生属性，旧版仅类名 + 内部守卫）；
  Tabs 标签由旧 div 改为原生 `<button role="tab">`。事件委托/选择器需随之调整。
- **旧 Menu `router: boolean` prop 移除**（旧实现经运行时 `require('vue-router')` +
  `useRouter()` 全局访问，违反 2.0 禁运行时 require / 禁全局 Router 契约）：
  导航改由使用方监听 `select(key)` 自行调用 router，替代测试为
  "点击菜单项发出 select"（menu#5）与 e2e 选中跟踪用例。
- **旧 Menu `uniqueOpened` 语义收窄**：旧版展开时关闭**所有**已展开子菜单（跨层级），
  新版仅关闭**同级**（同 parent）其他子菜单（对齐 Element Plus 语义）。
  替代测试："uniqueOpened 展开时关闭同级其他子菜单"。
- **旧 Menu `defaultActive` prop 更名 `modelValue`**（旧 FMenu/index.vue L62，初始激活项）：
  2.0 统一 v-model 契约（`modelValue ?? localActive`），受控回流替代测试
  "modelValue 受控激活"（menu.test.ts）。
- **旧 Menu `ellipsis` prop 移除**（旧 L73）：新版 `.fit-menu__label` 恒省略号
  （menu/style/index.css），无开关；长标签截断行为由样式恒定保证。
- **旧 Menu `icon` 字符串图标名改结构化 `FitIconData`**（旧 `icon: 'home'` 字符串注册名）：
  2.0 禁运行时 require/字符串图标注册表，图标为静态内联结构化数据（menu/icons.ts，
  ADR-004§6），使用方经 `icon` prop / `#icon` 插槽传入 `FitIconData`。
- **Tabs 单项 closable 语义增强**：旧版关闭图标需全局 `closable=true` 且单项
  `closable !== false`（旧 FTabs/index.vue L41）；新版 `tab.closable ?? (closable || editable)`
  允许单项 `closable: true` 在全局 false 时独立启用（增强型差异，非等价；
  文档 tabs.md 已同步说明）。

### FMenu（7 条）

| # | 旧用例 | 新测试 | 说明 |
| --- | --- | --- | --- |
| menu#1 | mount with default | 默认渲染：vertical 类与 nav+list 语义 | 行为保留；**破坏**：`theme="light"` 默认主题类移除，明暗由容器 `data-fit-theme` 决定 |
| menu#2 | mode variants | mode=horizontal 渲染 horizontal 类 | 行为保留 |
| menu#3 | theme variants | theme prop 移除（替代测试）：明暗由容器 data-fit-theme 决定 | **破坏**：`theme` prop 及自定义颜色 props 移除；替代方案为容器主题属性，替代测试断言组件不设主题类 |
| menu#4 | collapse mode | collapse 渲染 is-collapsed 类并给按钮原生 title 提示 | 折叠行为保留；类名 `f-menu--collapse`→`is-collapsed`（见全局说明）；**增强**：新增原生 title 提示（旧版折叠无任何提示）；**破坏**：`collapseTransition` prop 移除（2.0 过渡统一走 tokens） |
| menu#5 | menu item click | 点击菜单项发出 select 并标记 active + aria-current | **破坏**：`select` 回调由 `(key, item)` 改为仅 `(key)`；item 对象不再随事件携带 |
| menu#6 | submenu toggle | 子菜单标题点击展开/收起，发出 open/close | 行为保留；open/close 回调同样仅携带 key |
| menu#7 | disabled item | disabled 项：is-disabled 类 + 原生 disabled，点击不发出 select | 行为保留（新增原生 disabled 与 aria 语义） |

### FTabs（8 条）

| # | 旧用例 | 新测试 | 说明 |
| --- | --- | --- | --- |
| tabs#1 | should render correctly with default props | 默认渲染：2 个导航项与 2 个面板 | 行为保留 |
| tabs#2 | should activate the first tab by default | 默认激活首个标签 | 行为保留 |
| tabs#3 | should activate the specified tab when activeKey is provided | modelValue 指定激活项 | **破坏**：`activeKey` 更名 `modelValue`（v-model）；`key` 字段移除，以 `name` 为唯一标识 |
| tabs#4 | should emit update:activeKey event when tab is clicked | 点击发出 update:modelValue 与 change | **破坏**：`update:activeKey`→`update:modelValue`；`tab-change`→`change` |
| tabs#5 | should emit tabClick event when tab is clicked | 点击发出 tab-click；重复点击不重复 change | **破坏**：`tabClick` 更名 `tab-click`（kebab-case 统一） |
| tabs#6 | should render scrollable tabs when scrollable prop is true | scrollable 渲染滚动容器类 | 行为保留（`is-scrollable` 类 + overflow-x） |
| tabs#7 | should handle keydown events correctly | ArrowRight/ArrowLeft 循环切换，跳过 disabled | 行为保留并扩展 Home/End/Delete |
| tabs#8 | should handle tabs without keys correctly | 无 key 场景在新 API 下不适用（name 必填，key 移除由 tabs#3 覆盖）；保留渲染冒烟测试 | **破坏**：`default` 型更名 `line`；`border-card` 型与 `tabPosition` 移除（2.0 视觉规范仅 line/card 两型，两型渲染由"type=card 与 stretch 样式类"专测覆盖） |

### FBreadcrumb（5 条）

| # | 旧用例 | 新测试 | 说明 |
| --- | --- | --- | --- |
| breadcrumb#1 | mount with default | 默认渲染：nav+ol 语义与 aria-label | 行为保留（新增 aria-current/aria-hidden 语义） |
| breadcrumb#2 | custom separator | 自定义 separator=">"；默认 "/"；末项无分隔符 | 行为保留 |
| breadcrumb#3 | item click | 点击项发出 click[item, index]，携带原 item 对象 | 行为保留 |
| breadcrumb#4 | disabled item | disabled 项：is-disabled 类 + aria-disabled + tabindex=-1，点击阻断且不发出 | 行为保留 |
| breadcrumb#5 | item slot | item 作用域插槽自定义内容（经宿主 #item="{ item }"） | **破坏**：`separatorIcon` prop 移除，改用 `separator` 插槽（custom 示例与 e2e 覆盖箭头插槽替代路径） |

## 4. 两轮自检证据

两轮均为 3 bug 修复后的最终代码全量实测（日志落盘于本机临时目录
`c10-*-r1c.log` / `c10-*-r2.log` 等）。

### 第一轮

| 门禁 | 结果 |
| --- | --- |
| `pnpm lint` | 0 warnings / 0 errors（459 文件） |
| `pnpm typecheck`（vue-tsc） | 0 错误 |
| `pnpm format:check` | 581 文件全部通过 |
| `pnpm test:coverage` | 47 测试文件 / **640/640 通过**（tabs 24 / menu 31 / breadcrumb 23） |
| 覆盖率（Stmts/Branch/Funcs/Lines） | 全局 91.21 / 84.04 / 95.94 / 91.17；breadcrumb 100 / 94.79 / 100 / 100；menu 100 / 94.89 / 100 / 100；tabs 98.75 / 92.4 / 100 / 100 |
| 覆盖率阈值 | 全局 Branch 84.04% < 85%，vitest 以阈值错误退出码 1（既有组件基线噪音，见 §5.2；C10 三目录全部达标） |
| `pnpm build:ui` | 28 组件入口再生成，`git status` 生成产物零 diff（幂等） |
| `pnpm test:package` | 5 文件 / 48/48 通过 |
| `pnpm test:treeshake` | 1 文件 / 8/8 通过 |
| `pnpm docs:build` | 通过（13.97s） |
| e2e `c10.spec.ts` | **156/156 通过**（13 用例 × 3 浏览器 × 4 视口，5.3m，FIT_TEST_PORT=5335 / FIT_GALLERY_TEST_PORT=5345） |
| a11y `c10.spec.ts` | **20/20 通过**（axe 明暗零 serious/critical，24.3s） |
| visual `c10.spec.ts` | 首跑 `--update-snapshots` 仅生成 `c10-light.png` / `c10-dark.png`（未触碰他人基准），复跑 **2/2 通过**（threshold: 0，13.3s） |

### 第二轮（全部提交落定后复跑）

| 门禁 | 结果 |
| --- | --- |
| `pnpm lint` | 0 warnings / 0 errors |
| `pnpm typecheck`（vue-tsc） | 0 错误 |
| `pnpm format:check` | 全部通过 |
| `pnpm test:coverage` | 47 测试文件 / **640/640 通过** |
| 覆盖率（Stmts/Branch/Funcs/Lines） | 全局 91.21 / 84.04 / 95.94 / 91.17；breadcrumb 100 / 94.79 / 100 / 100；menu 100 / 94.89 / 100 / 100；tabs 98.75 / 92.4 / 100 / 100（与第一轮一致） |
| 覆盖率阈值 | 全局 Branch 84.04% < 85%，退出码 1（同第一轮，基线噪音披露见 §5.2） |
| `pnpm build:ui` | 再生成后生成产物零 diff（幂等） |
| `pnpm test:package` | 48/48 通过 |
| `pnpm test:treeshake` | 8/8 通过 |
| `pnpm docs:build` | 通过（9.31s） |
| e2e `c10.spec.ts` | **156/156 通过**（5.2m） |
| a11y `c10.spec.ts` | **20/20 通过**（29.5s） |
| visual `c10.spec.ts` | **2/2 通过**（threshold: 0，16.2s，基准零改动，未触碰他人基准） |

### 评审修复后复跑（6 条 minor 处置后，最终代码）

| 门禁 | 结果 |
| --- | --- |
| `pnpm lint` | 0 warnings / 0 errors（459 文件） |
| `pnpm typecheck`（vue-tsc） | 0 错误 |
| `pnpm format:check` | 通过 |
| `pnpm test:unit` 全量 | 47 测试文件 / **642/642 通过**（menu 33 / tabs 24 / breadcrumb 23 = 80，较修复前 +2 回归例） |
| `pnpm build:ui` | 再生成后生成产物零 diff（幂等） |
| `pnpm test:package` | 48/48 通过 |
| `pnpm test:treeshake` | 8/8 通过 |
| e2e `c10.spec.ts`（chromium-desktop-1440 + firefox-desktop-1440） | **26/26 通过**（1.3m）。首跑 collapse 用例失败：原断言依赖"折叠态点击仍记录展开意图"的旧行为，与 minor-4 修复语义冲突；更新断言为"折叠态点击不展开、还原后需再次点击"后复跑通过 |
| a11y `c10.spec.ts`（a11y-chromium 全量） | **20/20 通过**（29.8s） |
| visual `c10.spec.ts`（visual-chromium 全量） | **2/2 通过**（17.0s，未加 --update-snapshots，入库基准直接命中，零基准改动；下拉层级变更不影响静态摆拍） |

## 5. 偏差与遗留

### 5.1 浏览器验证发现并修复的 3 个真实 bug（均附回归单测）

1. **FitTabPane closable 继承失效**：Vue 对 boolean prop 缺省铸造 `false`，
   覆盖了 FitTabs `closable=true` 的继承契约，导致注册模式关闭图标与 Delete
   移除失效。修复：`closable = undefined` 显式缺省禁用铸造
   （`tabs/tab-pane.vue`）；回归：tabs.test.ts 注册模式编辑态例
   （宿主 `tabs-editable-host.vue`）。
2. **FitMenu horizontal 下拉残留**：选中子菜单项后下拉不收起，绝对定位残留
   遮挡后续内容并拦截 hover。修复：horizontal 模式 select() 后收起全部已展开
   子菜单（`menu/menu.vue`）；回归：menu.test.ts "horizontal 选中后收起"例。
3. **FitBreadcrumb 无 href 锚点不可键盘激活**：对象 `to` 无 `path` 时无 href，
   浏览器不将其纳入 Tab 序列且 Enter 不触发 click。修复：`breadcrumbHref`
   支持对象 `to.path` 派生 href；无 href 时补 `role="link"` + `tabindex=0` +
   Enter 合成 click（breadcrumb.vue / breadcrumb-item.vue / context.ts），
   docs/components/breadcrumb.md 已补行为说明；回归：breadcrumb.test.ts
   无 path 对象 to Enter 激活例。

三处修复经定向 e2e（chromium-desktop-1440 上 3 个原失败用例）复跑全部通过。

### 5.2 已知偏差

- **全局 Branch 阈值**：`test:coverage` 全局分支覆盖低于 85% 阈值
  （既有组件基线噪音，非 C10 引入；C10 三目录分支覆盖见 §4，均达标），
  vitest 以阈值错误退出码 1，两轮均如实披露，不视为 C10 阻塞项。
- 旧 API 破坏性变更（theme/router/activeKey/separatorIcon 等移除或更名）
  已在 §3 逐条说明并给出替代测试，无假等价。
- `app.vue` 仅临时接线自检，交付前已 `git checkout` 还原，未提交。

### 5.3 独立评审（ACCEPTED，0 major / 6 minor，C10-review.md @ b5b45fd）修复记录

| minor | 处置 |
| --- | --- |
| minor-1 迁移披露缺口 | §3 全局破坏性清单补 3 项：`defaultActive`→`modelValue`、`ellipsis` 移除、`icon` 字符串→结构化 `FitIconData`（均附替代路径说明） |
| minor-2 Tabs 单项 closable 语义差异 | §3 全局清单补增强型差异说明；docs/components/tabs.md 同步补一句（保留新语义：增强行为已有测试，回退旧语义成本高且倒退） |
| minor-3 下拉硬编码 z-index:10 | 改用冻结 overlay `nextZIndex()` 每次展开分配并内联（对照 dialog/drawer/loading 先例）；CSS 移除硬编码并注释；补单测断言 ≥2001 且重开递增、vertical 不内联 |
| minor-4 折叠态仍 emit open | menu.vue open() 增加 collapse 守卫；补单测（折叠态展开键/点击不 emit，解除折叠恢复） |
| minor-5 tabs#8 替代测试断言弱 | 采纳评审建议：§3 对照表该行改为"场景在新 API 下不适用，key 移除由 tabs#3 覆盖"，两型渲染由专测覆盖（不改测试） |
| minor-6 sub-menu 注销风格不一致 | 统一为 `if (menu)` 内成对注册/注销（与 menu-item/breadcrumb-item/tab-pane 一致），timer 清理独立 onUnmounted，功能不变 |

修复后复跑证据见 §4"评审修复后复跑"。