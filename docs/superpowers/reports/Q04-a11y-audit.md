# Q04 无障碍全量审计报告（WCAG 2.2 AA）

- 任务：Q04（质量工程师）；分支 `fit2/q04-quality`；worktree `.worktrees/q04`
- 方法：axe-core 4.14（`internal/testing` 的 `expectAccessible`，serious/critical 零容忍），
  Chromium（a11y-chromium 项目）；明暗两主题各扫一轮；动画统一关闭后采样（c03/c06 先例）。
- 端口：`FIT_TEST_PORT=5367`、`FIT_GALLERY_TEST_PORT=5377`；docs preview 5379
  （阶段 6 端口表外的未分配端口，D03 用 5356 的先例；偏差已在 Q04-report.md 披露）。
- 结论速览：serious/critical 缺陷 4 项立案（D1–D4，全部只立案交 Lead，未改任何组件/文档源码）；
  minor/moderate 记录 1 类（heading-order，见 §4）；其余全部通过。

## 1. 覆盖矩阵（组件 × 明暗主题 × axe 结果）

「既有」= 阶段 6 前已合并 spec（回归通过）；「Q04 新增」= 本任务补口。
✅ = serious/critical 为 0；❌ = 立案缺陷（编号见 §5）。

### 1.1 基础组件（playground 逐示例 × light/dark）

| 组件 | 示例 | 覆盖 spec | light | dark |
| --- | --- | --- | --- | --- |
| Button | basic/group/loading/sizes/variants | Q04 新增 q04-core | ✅ | ✅ |
| Icon | basic | Q04 新增 q04-core | ✅ | ✅ |
| Divider | basic | Q04 新增 q04-core | ✅ | ✅ |
| Avatar | basic/fallback | Q04 新增 q04-core（fallback 等回退完成态） | ✅ | ✅ |
| Badge | basic/dot/max | Q04 新增 q04-core | ✅ | ✅ |
| Progress | basic/circle/custom | Q04 新增 q04-core | ❌ D1 | ❌ D1 |
| Tag | basic/closable/variants | Q04 新增 q04-core | ✅ | ✅ |
| Card | basic/slots | Q04 新增 q04-core | ✅ | ✅ |
| ConfigProvider | basic/dark | Q04 新增 q04-core（heading-order moderate，§4） | ✅ | ✅ |
| Empty | basic/custom | Q04 新增 q04-core | ✅ | ✅ |
| Result | basic/actions | Q04 新增 q04-core | ✅ | ✅ |
| Skeleton | basic/item/toggle（含加载完成态） | Q04 新增 q04-core | ✅ | ✅ |
| Checkbox | basic/group/indeterminate | 既有 c04 | ✅ | ✅ |
| Radio | basic/group | 既有 c04 | ✅ | ✅ |
| Switch | basic/features | 既有 c04 | ✅ | ✅ |
| Form | basic/validate/async-validate/reset | 既有 c04 | ✅ | ✅ |
| Input | basic/features/form | 既有 c05 | ✅ | ✅ |
| InputNumber | basic/form | 既有 c05 | ✅ | ✅ |
| Textarea | basic/autosize/form | 既有 c05 | ✅ | ✅ |
| Dialog | basic/nested/custom（含打开态/嵌套暗色浮层） | 既有 c06 | ✅ | ✅ |
| Drawer | basic/directions（含打开态） | 既有 c06 | ✅ | ✅ |
| Loading | basic/directive | 既有 c06 | ✅ | ✅ |
| Tooltip | basic/placement/edge（含打开态） | 既有 c07 | ✅ | ✅ |
| Popover | basic/trigger/nested（含打开态/嵌套暗色） | 既有 c07 | ✅ | ✅ |
| Dropdown | basic/keyboard/hover（含打开态） | 既有 c07 | ✅ | ✅ |
| Alert | basic/custom | 既有 c08 | ✅ | ✅ |
| Message | basic/options | 既有 c08 | ✅ | ✅ |
| Notification | basic/position | 既有 c08 | ✅ | ✅ |
| Table | basic/selection/advanced/composition | 既有 c09 | ✅ | ✅ |
| Pagination | basic/full | 既有 c09 | ✅ | ✅ |
| Tabs | basic/card/features | 既有 c10 | ✅ | ✅ |
| Menu | basic/horizontal/collapse | 既有 c10 | ✅ | ✅ |
| Breadcrumb | basic/custom | 既有 c10 | ✅ | ✅ |
| Select | basic/multiple/filterable/form | 既有 c11 | ✅ | ✅ |
| CodeBlock | basic/languages | 既有 c11 | ✅ | ✅ |

### 1.2 AI 组件（playground 逐示例 × light/dark + 动态态）

| 组件 | 示例/状态 | 覆盖 spec | light | dark |
| --- | --- | --- | --- | --- |
| Markdown | basic/code/security | 既有 a01 | ✅ | ✅ |
| Bubble | roles/slots；streaming 动态 | 既有 a01 | ✅ | ✅ |
| Sender | basic/conversation | 既有 a02 | ✅ | ✅ |
| Prompts | basic/groups | 既有 a02 | ✅ | ✅ |
| BubbleList | basic/follow（role=log live region） | 既有 a03 | ✅ | ✅ |
| Chat | basic/full-chat（streaming/cancelled/error/completed 四态） | 既有 a03 + ai/ai.spec | ✅ | ✅ |

### 1.3 画廊 / Playground 壳 / 文档站

| 对象 | 覆盖 spec | light | dark |
| --- | --- | --- | --- |
| 画廊整页 + C02/C03/C06…C11 分片 | 既有 gallery/c02…c11 | ✅ | ✅ |
| Playground 壳（导航/主题切换） | 既有 playground.spec | ✅ | ✅ |
| docs 首页 | Q04 新增 q04-docs | ❌ D2 | ❌ D2 |
| docs 快速开始 | Q04 新增 q04-docs | ✅ | ✅ |
| docs 基础组件总览 | Q04 新增 q04-docs | ✅ | ✅ |
| docs Button 文档页 | Q04 新增 q04-docs | ❌ D3 | ✅ |
| docs AI 组件总览 | Q04 新增 q04-docs | ❌ D3 | ✅ |
| docs 主题编辑器 | Q04 新增 q04-docs | ✅ | ✅ |

docs 扫描口径：演示 iframe 经 `__FIT_DEMO_BASE__` 指向真实 playground 测试服务（d05 先例），
跨源 iframe 不在 axe 扫描范围（iframe 内示例已由 §1.1/§1.2 逐示例覆盖）；壳层等待全部
演示离开 loading 中间态后扫描（c02 稳定态先例）。loading 占位自身的对比度缺陷独立立案 D4。

## 2. 手工核查项清单（计划 13.6，程序化取证于 q04-manual.spec.ts）

| 核查项 | 取证方式 | 结果 |
| --- | --- | --- |
| 对比度抽测：主按钮文本/正文 4.5:1 | 计算样式前景/背景 + `meetsContrast`（button/basic，明暗） | ✅ |
| 对比度抽测：输入框边界或底色 vs 页面背景 3:1 | input/features 包裹层 borderColor/backgroundColor（明暗） | ✅ |
| 可见焦点：键盘 Tab 聚焦按钮/输入框呈现焦点环 | outline/boxShadow 计算样式断言（明暗） | ✅ |
| Dialog 焦点圈闭与关闭后焦点恢复（暗色补口） | 面板聚焦→Shift+Tab 回卷→Tab 回卷→关闭后触发器复焦（明暗） | ✅ |
| Drawer 焦点圈闭与关闭后焦点恢复（暗色补口） | 面板内连续 Tab 不逸出→Escape 关闭→触发器复焦（明暗） | ✅ |
| FitForm 错误 aria-describedby 关联 | 画廊 c05 form-error 分片：`#gallery-c05-name` 的 describedby 指向 role=alert 错误文本，修正后解除 | ✅ |
| Message live region + 关闭图标可访问名称 | options 示例常驻消息 role=alert；关闭按钮可命名「关闭消息」并可点击关闭 | ✅ |
| 可点击图标可访问名称（Tag 关闭） | 「关闭标签」按钮键盘 Enter 删除标签 | ✅ |
| BubbleList live region（role=log aria-live=polite） | 既有 ai/ai.spec 覆盖（回归通过） | ✅ |
| Dialog/Drawer 亮色焦点链与滚动锁 | 既有 e2e/c06 三浏览器覆盖（回归口径）+ Q04 移动端专项 | ✅ |

取证说明：playground form 示例使用原生 input（不消费表单上下文），错误关联取证改取
画廊 c05「Form 错误态」分片（FitUI 控件经 FORM_ITEM_CONTEXT 实现关联）；Message 关闭按钮
取 options 示例常驻消息（duration=0 → 队列默认 showClose=true）。

## 3. 移动端无障碍专项（WCAG 2.2 AA 2.5.8）

390px×844 视口 × 3 浏览器（chromium/firefox/webkit-mobile-390，spec 级 `hasTouch:true`），
spec：`v2/tests/e2e/mobile/q04-mobile.spec.ts`（12 用例 × 3 浏览器 = 36 例）。

- 触控目标尺寸审计（6 例/浏览器）：button/sizes、tag/closable、pagination/basic、
  select/basic、ai/sender/basic、dialog/basic 打开态（含关闭图标按钮）。
  判定：目标 ≥24×24，或满足间距豁免（欠尺寸目标中心 24px 直径圆互不相交）；
  嵌套交互元素只计最外层。**三浏览器全部通过，无 2.5.8 违规。**
- 交互专项（6 例/浏览器）：Dialog/Drawer 滚动锁定（body overflow:hidden 合约，
  滚轮不移动文档）与触控关闭后恢复、Select/Dropdown 触控展开选择与外部点击收起、
  Table 横向滚动收敛于容器、Sender 输入布局与软键盘视口收缩模拟（390×500）。
- 移动端交互缺陷 D5（WebKit 触控外部收起失效）与 D6（FitTable minWidth 窄视口失守）
  立案于 Q04-report.md 缺陷清单（禁改组件源码，保持测试红交 Lead）；
  逐浏览器结果与证据见 Q04-report.md 移动端章节。

## 4. minor/moderate 记录（不阻塞，供 Lead 排期）

| 规则 | 级别 | 位置 | 说明 |
| --- | --- | --- | --- |
| heading-order | moderate | playground config-provider/basic、config-provider/dark 示例（明暗共 4 例，各 1 节点） | 示例标题层级跳级（演示页 h 级别不连续），属示例排版问题，非组件缺陷 |

其余全部扫描点 minor/moderate 均为 0（`[q04-audit]` 日志行见 gate-logs/q04-a11y-final.log）。

## 5. serious/critical 缺陷立案（禁改源码，交 Lead 处置）

### D1（serious·组件）FitProgress role=progressbar 无可访问名称

- 规则：`aria-progressbar-name`（wcag2a / 4.1.2）；影响 6 例：
  progress/basic、progress/circle、progress/custom × light/dark。
- 复现：`FIT_TEST_PORT=5367 pnpm --filter @fit-internal/testing exec playwright test
  --config=../../playwright.config.ts --project=a11y-chromium tests/accessibility/components/q04-core.spec.ts`
  或直接访问 `/demo/core/progress/basic?theme=light` 跑 axe。
- axe 证据（gate-logs/q04-a11y-final.log；error-context 归档 gate-logs/q04-evidence/）：
  `aria-label attribute does not exist or is empty`；元素 HTML：
  `<div role="progressbar" aria-valuemin="0" aria-valuemax="100" class="fit-progress fit-progress--line" aria-valuenow="80">`
  （circle/dashboard/indeterminate 各形态同样缺名，共 14 种形态 HTML 见日志）。
- 修复建议：组件为 progressbar 提供默认 `aria-label`（如「进度」）并允许透传覆盖，
  或支持 `aria-labelledby` 关联外部标签；示例侧补 label 只能治标，建议组件级修复。

### D2（serious·文档站）首页 hero 主按钮对比度 2.48 < 4.5

- 规则：`color-contrast`（wcag2aa / 1.4.3）；影响 2 例：docs 首页 light/dark。
- 证据：`a.VPButton.brand`（「基础组件」按钮）前景 `#ffffff` on 背景 `#14b8a6`，
  对比度 2.48，要求 4.5:1（14px normal）。
  HTML：`<a class="VPButton no-icon medium brand" href="/components/">基础组件</a>`。
- 修复建议：docs 主题 brand 按钮底色加深（如 `#0f766e` 级）或改深色文字；
  属 docs 主题变量（`--vp-button-brand-bg`），非组件包。

### D3（serious·文档站）light 表格内联 code 对比度 4.49 < 4.5

- 规则：`color-contrast`（wcag2aa / 1.4.3）；影响 2 例：Button 文档页 light、AI 组件总览 light。
- 证据：表格单元格内联 `code` 前景 `#0f766e` on 背景 `#e7e9ec`，对比度 4.49（12.25px normal），
  差 0.01 达标。示例节点：`table:nth-child(27) td code`（`'solid' | 'outline' | …`、
  `'button' | 'submit' | 'reset'`、`boolean` 等）；AI 总览为 ai/bubble、ai/sender、ai/prompts 链接表。
- 修复建议：docs light 主题 inline code 前景微调加深（如 `#0d6963`）或底色减淡，
  属 VitePress 主题变量（`--vp-code-color` / 表格底色）。

### D4（serious·文档站演示壳）loading 占位文本对比度不足

- 规则：`color-contrast`（wcag2aa / 1.4.3）；影响演示加载中间态（基础组件总览、Button 文档页、
  主题编辑器等含演示 iframe 的页面）。
- 证据：`.fit-demo-frame__loading`「演示加载中…」light 前景 `#929295` on `#ffffff` = 3.1；
  dark 前景 `#6a6a71` on `#1b1b1f` = 3.19（13px normal，均 < 4.5）。
- 口径说明：稳定态扫描已按 c02 先例等待 loading 结束（等待后上述页面通过），
  但加载中间态对真实用户可见，缺陷仍立案。
- 修复建议：docs 演示壳 loading 文本用 `--vp-c-text-2` 级颜色（light `#5c5c61`、dark `#9e9ea6` 以上）。

## 6. 门禁执行证据

- 最终全量：`FIT_TEST_PORT=5367 FIT_GALLERY_TEST_PORT=5377 pnpm test:a11y`
  → **284 passed / 10 failed（10.8m）**，gate-logs/q04-a11y-final.log。
  失败 10 例 = D1×6 + D2×2 + D3×2，与立案一一对应，无其他失败；
  既有 212 例全部回归通过。日志尾部 `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL
  Command "playwright" not found` 为 pnpm 递归 exec 在摘要输出后的无害杂音
  （摘要与退出码均已正常产生，不影响结果判定）。
- 首跑与修复过程：gate-logs/q04-a11y.log（277 过/17 败，其中 docs loading 中间态误报
  与手工取证示例选点问题已修测试）、gate-logs/q04-a11y-fix1.log（定向复跑 18 过/5 败，
  5 败均为立案缺陷）。
- 失败现场归档：gate-logs/q04-evidence/（test-results error-context.md 副本）。