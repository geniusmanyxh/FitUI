# C02 独立评审报告 — 展示类组件（Tag / Badge / Avatar / Progress）

- 评审代理：全新独立评审（非开发者），两轮：需求符合性 + 工程质量。
- 评审对象：分支 `fit2/c02-display`，worktree `.worktrees/c02`，base `a0d54a5`，tip `eb2f521`（8 提交，58 文件 +3226）。
- 需求标准：`docs/superpowers/tasks/C02.md` + AGENTS.md + ADR-001~004 + `specs/design-system.md` + C01 冻结设计参考。
- 方法：逐文件读实际 diff（`git diff a0d54a5..HEAD`）、对照主工作区 1.x 旧源码与 42 条旧测试、复跑全部门禁与 c02 浏览器矩阵。开发者声明一律以磁盘证据 + 复跑核验。

> 判决：**NEEDS_FIXES**（1 项 major：c02 a11y 用例未入库；2 项 minor 见问题清单）。
> 组件实现本身质量良好：全部静态门禁与 c02 浏览器矩阵以最终代码复跑全绿。

## 第一轮：需求符合性

### 交付项逐条核对

| 交付项                               | 结论                         | 证据                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------ | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 FitTag                             | 符合                         | `v2/packages/ui/src/tag/tag.vue`：FitColor 全集 × FitVariant 全集 × sm/md/lg；closable 原生 `<button type="button" aria-label="关闭标签">`（L82-99），click.stop 不冒泡；disabled 守卫（L65-68）+ 根节点 aria-disabled（L75）；icon 插槽 aria-hidden（L78-80）；round/hit/customColor                                                                                                                                        |
| 2 FitBadge                           | 符合                         | `badge.vue`：数值/字符串 value、max 溢出 `${max}+`（L22）、0 照常显示、isDot aria-hidden（L43）、hidden、独立/包裹（is-wrap/is-fixed）、语义色默认 danger、数值内容 role="status"（L42）                                                                                                                                                                                                                                     |
| 3 FitAvatar                          | 符合                         | `avatar.vue`：回退链 src(未失败)→icon→text→default 插槽（L55-68）；error 事件 + 回退（L43-46）；src 变化重置错误态（L20-25）；circle/square、预设/数字尺寸（fontSize 折半）、alt 默认空串、srcSet/fit 透传。旧源码核实无 AvatarGroup，未引入合理                                                                                                                                                                             |
| 4 FitProgress                        | 符合                         | `progress.vue`：line/circle/dashboard（270° 弧 L52-62）；percentage 钳制 0-100（L23）；status success/warning/exception→danger；color 字符串/分段数组（L27-34，与旧版取段算法一致）；format/default 插槽；textInside/showText；indeterminate 无 aria-valuenow（L103）+ duration；striped/stripedFlow；role="progressbar" + aria-valuemin/max/now（L100-103，旧版无此语义，新增符合任务卡）                                   |
| 5 meta/style/examples/tests          | 符合                         | 4 份 component.meta.ts 均符合 ADR-002 契约（name/dir/category/description/exports/docs/examples/status）；style/index.css 全走语义 tokens、.fit- BEM + is-*、内部变量 --_fit- 前缀、明暗经语义变量自适应；examples 11 个（tag 3 / badge 3 / avatar 2 / progress 3）全部 `<script setup lang="ts" vapor>`（grep -L 零命中）；单测 mountVapor：tag 16 / badge 11 / avatar 13 / progress 16 = 56 条，覆盖率复跑达标（见复跑节） |
| 6 迁移对照 42 条                     | 符合（抽验通过，见下）       | 报告对照表与旧测试源码逐条核对                                                                                                                                                                                                                                                                                                                                                                                               |
| 7 画廊 sections/c02.vue              | 符合                         | 变体 × 语义色 × 尺寸 × 状态矩阵 + closable/click/max/fallback/progress 交互演示；testid 与 e2e spec 一致；未改 app.vue（diff 无该文件）                                                                                                                                                                                                                                                                                      |
| 8 浏览器验证                         | **部分不符合（见 major-1）** | e2e 7 用例 × 12 项目、visual 2 用例 × 4 section = 8 基准已入库；**a11y 本组件用例未入库**                                                                                                                                                                                                                                                                                                                                    |
| 9 文档页 4 篇                        | 符合                         | apps/docs/components/{tag,badge,avatar,progress}.md 按计划 9.6 模板（安装/基础/特性/实时调试/Props/Events/Slots/Exposes/CSS Variables/无障碍/Vapor/源码链接），DemoFrame/DemoPanel 演示 ID 均为 `core/<dir>/<name>`，不适用分类显式标"无"（Exposes 四页均"无。"）；tag.md 已同步 a11y 修复（L40-41/48/103/106/146-149 与实现一致）                                                                                           |
| 10 生成器/build:ui/package/treeshake | 符合（复跑证实）             | index/full/style/generated/whitelist 再生内容与 4 组件一致；build:ui 8 入口成功且 git status 干净；test:package 48/48、test:treeshake 8/8                                                                                                                                                                                                                                                                                    |

### 42 条迁移对照抽验（对照旧测试源码）

旧用例实数核对：FTag 10 / FBadge 8 / FAvatar 11 / FProgress 13 = 42，与 migration-inventory 第 19-22 行一致。

- FTag#2 types→新「语义色全集」：type→color、default→neutral 映射成立（旧测试断言 `tag-${type}-dark`，新断言 `fit-tag--${color}` + solid 默认）。
- FTag#3 sizes 4 档并 3 档：破坏性说明合理（mini/small→sm）。
- FTag#5 disabled cannot be closed：新单测双保险（原生 disabled + 合成 click 守卫，tag.test.ts L82-89），click 仍发出保持旧行为（旧源码 handleClick 无守卫，核实一致）。
- FTag#9 color→customColor：旧断言 background-color 存在；新断言 rgb 归一化值 + 前景自适应，覆盖更强。
- FBadge#3 max：旧 value=150/max=99→99+；新单测 100→99+、自定义 max=10→10+，e2e 亦覆盖。
- FBadge#4 dot：旧断言 dot 类 + 无 value；新断言 is-dot + aria-hidden + 空文本，覆盖更强。
- FAvatar#5 image source：旧 alt 默认 'avatar'→新默认 ''（装饰性），对照表已注明；srcSet/fit 透传断言一致。
- FAvatar#6 icon 字符串→FitIconData：破坏性说明合理（与 FitIcon 契约一致，ADR-004 第 6 节图标消费决策支持）。
- FAvatar#9 error：旧仅断言 emitted；新断言 error + img 消失 + text/icon 回退 + e2e 真实 404，覆盖更强。
- FProgress#5 stroke width：新环形用例内 strokeWidth=10→track stroke-width 断言（progress.test.ts L139-142），属实。
- FProgress#9 gradient colors：旧源码 getStrokeColor 即按段取色（floor(p/100*(len-1))），新算法一致且加 index 上界保护，"行为一致"声明属实。
- FProgress#3 dashboard：旧版有刻度/刻度标签/指针（旧 index.vue L62-94），新版简化为 270° 弧；破坏性说明 + 替代测试（0.75 周长 dasharray/dashoffset 断言）符合迁移规则"破坏性变更说明+替代测试"，判可接受。
- FProgress#10 backgroundColor 默认 #e5e7eb→var(--fit-color-border)：明暗自适应改进，说明合理。

### Lead 疑点查实

**疑点 1（a11y 用例未入库）——查实，成立，判 major-1（NEEDS_FIXES 项）**：
`git diff a0d54a5..HEAD --stat` 无任何 `tests/accessibility/` 文件。既有 `v2/tests/accessibility/components/gallery.spec.ts` 为整页 axe 扫描（L7-17），而本分支 tip 的 `app.vue` 未接线 c02（接线归 Lead，diff 亦无 app.vue）——**以入库代码复跑 a11y 套件不会触达任何 c02 组件**。开发报告自述"a11y 复用既有画廊 light+dark 整页 axe spec（接线后覆盖 c02 分片）"，即其 7/7 证据来自临时接线、验证后还原，c02 的 axe light+dark 验证在入库树中不可复现。任务卡 allowed_paths 明列 `v2/tests/accessibility/components/`，验收项 accessible+browser-verified 要求本组件 axe 零严重违规可复验。评审以临时接线复跑确认当前实现零违规（a11y 7/7，见复跑节）；随后 `git checkout` 还原 app.vue 再以**入库态**复跑画廊 a11y 3 用例仍 3/3 全绿——证明入库 a11y 套件对 c02 零覆盖、c02 回归不会被门禁拦截。实现无缺陷，但验证不可从入库树复现，判需修复（补 c02 专属 a11y 用例入库，如 `tests/accessibility/components/c02.spec.ts`，或画廊 spec 增加 c02 section 定向断言）。

**疑点 2（e2e 全量跑于修复前代码）——属实，评审已以最终代码复跑 c02 全矩阵**：报告自述 576/576 跑于 a11y 修复前、仅 c02 分片 84/84 以最终代码复跑。评审以 tip `eb2f521` 代码复跑 c02 e2e 全矩阵 **84/84 全绿**（3 浏览器 × 4 视口，见复跑节），疑点消除。

**疑点 3（customColor 前景择优 / disabled aria-disabled）——数学与语义核实正确**：

- `tag.vue` L37-52：sRGB 线性化分段（0.04045 阈值）正确；亮度阈值 `sqrt(1.05*0.05)-0.05 ≈ 0.1791` 恰为白/黑对比度曲线交点，任意 hex 色择优后对比度 ≥ 1.05/0.2291 ≈ 4.58:1 ≥ AA 4.5。单测验证 #409eff（L≈0.328）→黑字（7.55:1）、#1f2d3d→白字、#fff→黑、#000→白，与数学一致。局限：仅 hex 生效，非 hex（如 rebeccapurple）保持变体前景（单测 L149-154 固化该行为），文档已注明，判可接受。
- disabled 根节点 `aria-disabled="true"`（L75）：aria-disabled 为 ARIA 全局状态，span 上合法；关闭按钮另用原生 disabled（键盘不可聚焦、点击吞掉），根节点 click 恒发出为旧行为保持（旧源码核实）。axe 对比度豁免依赖该属性，评审复跑 a11y 验证。

### 偏差清单判定（开发报告偏差 1-7）

1. 视觉基准落盘 `tests/visual/__snapshots__/visual-chromium/`（allowed_paths 之外）：冻结配置所致，与 C01 偏差 4 同性质，仅新增 8 张未触碰他人基准——**可接受**。
2. 全局 coverage 阈值失败：禁改生成产物/ai 空基线拉低，按任务指示不计问题；分组件覆盖率复跑达标（复跑节第 5 项）——**可接受**。
3. ui/package.json exports 同步：internal/build 管线产物（C01 已核实该机制），build:ui 幂等复跑后工作区干净（复跑节第 6 项）——**可接受**。
4. 再生成产物提交：符合 ADR-004 第 3 节——**可接受**。
5. app.vue 临时接线已还原：diff 证实无 app.vue——**可接受**；但由此产生 major-1（a11y 用例未入库）。
6. 整页视觉基准留待 Lead 接线后重生成：符合 ADR-004 第 2 节——**可接受**。
7. DemoPanel 联调留待 Lead：符合 ADR-003 第 3 节先例——**可接受**。

## 第二轮：工程质量

- **Vapor 纯度**：4 组件 SFC + examples + 画廊分片均 `<script setup lang="ts" vapor>`；无 getCurrentInstance/h/VDOM/运行时模板编译；useSlots 仅判存在性（不解析 VNode），合规。本批组件无双向绑定需求，未用 defineModel，陷阱 1 不适用。
- **TS 质量**：strict + noUncheckedIndexedAccess 下无 any/@ts-ignore；`import type` 规范；公开 API 中文 JSDoc 齐全；FitProgressType/Status 独立导出。
- **样式 tokens**：颜色全走 `--fit-color-*` 语义变量，交互/派生色用 color-mix（soft 前景 80% 语义 + 20% 文字主色，与 C01 冻结规则一致）；条纹高光由 on-primary 透明混合派生；明暗经语义变量自动切换，无硬编码色值。动画受 theme base.css 全局 prefers-reduced-motion 降级覆盖。
- **可访问性**：关闭按钮原生 button + aria-label；装饰性 icon/dot aria-hidden；badge 数值 role=status；progress role=progressbar + aria 三件套、indeterminate 省略 valuenow；画廊 progress 均带 aria-label。
- **测试质量**：断言真实（rgb 归一化值、dashoffset 数值closeTo、事件载荷 instanceof、合成 click 守卫），无恒真断言；无跳过/删测试迹象。
- **tree-shaking**：组件级 index 副作用仅自身 css；barrel 经生成器；test:treeshake 复跑验证。

### 问题清单（定稿）

- **major-1（需修复）**：c02 a11y 用例未入库。diff 无 `tests/accessibility/` 文件；入库态画廊 a11y 3/3 全绿但不触达 c02（app.vue 未接线），c02 的 axe light+dark 验证仅存在于临时接线态，入库树不可复现、门禁无法拦截 c02 a11y 回归。证据：`git diff a0d54a5..HEAD --stat`（58 文件无 accessibility）；`v2/tests/accessibility/components/gallery.spec.ts` L7-17 整页扫描；还原后复跑 3/3（复跑节第 9 项）。修复建议：新增 `tests/accessibility/components/c02.spec.ts`（画廊侧 baseURL 覆盖，c02 section 定向 axe light+dark；若需独立于 Lead 接线，可自建最小 c02 夹具页或以 section 存在性前置断言明确依赖）。
- **minor-1（建议修复，不阻断）**：破坏性变更文档缺漏——FTag 旧 `bgColor/textColor/borderColor` 三 prop 与 `close` 插槽移除（旧 index.vue L88-102/L5-7）、FBadge 旧自定义底色 `color` prop 移除与"数值字符串不再参与 max 溢出"（旧 Badge 逻辑 Number(value) 强转，新 badge.vue L22 仅 typeof number）、FProgress textInside 现受 showText 约束（旧版 textInside 独立生效），均未列入报告破坏性变更清单。42 条旧用例未覆盖这些行为，迁移对照仍成立，但迁移文档完整性有缺，建议补记。
- **minor-2（可接受偏差，记录）**：Tag/Avatar 的 size 未接 ConfigProvider/分组上下文回退链（C01 设计参考第 3 条，button.vue L22-28 有实现），仅 props 默认 md。展示类组件任务卡未显式要求上下文继承，判可接受；建议后续阶段统一。
- 其余工程质量未发现需修复问题：Vapor 纯度、TS、tokens、tree-shaking、测试断言有效性、文档一致性均核验通过（见第二轮各条）。

## 复跑验证（评审实际执行，tip eb2f521）

静态门禁（cwd `.worktrees/c02/v2`，沙箱内，LANG/LC_ALL=en_US.UTF-8）：

| #   | 命令                                                                      | 结果                                                                                                                                                                                                   |
| --- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `pnpm lint`                                                               | exit 0，0 警告 / 0 错误（231 文件）                                                                                                                                                                    |
| 2   | `pnpm format:check`                                                       | exit 0，313 文件全部格式正确（含本分支再生的 whitelist.ts；基线 ai 格式问题已在 base 消解，未出现）                                                                                                    |
| 3   | `pnpm typecheck`（vue-tsc）                                               | exit 0                                                                                                                                                                                                 |
| 4   | `pnpm test:unit`                                                          | **198/198**（19 文件），与报告一致                                                                                                                                                                     |
| 5   | 四组件覆盖率（vitest --coverage，include 限定 tag/badge/avatar/progress） | 56/56；tag.vue / badge.vue / avatar.vue 四项 **100%**；progress.vue Stmts 100 / **Branch 92.1** / Funcs 100 / Lines 100（未覆盖分支 L44/89/130：环形 indeterminate 路径），≥90/85 阈值达标，与报告一致 |
| 6   | `pnpm build:ui` + `git status --short`                                    | exit 0，8 组件入口；工作区干净（仅评审报告未跟踪），exports 同步幂等                                                                                                                                   |
| 7   | `pnpm test:package`                                                       | **48/48**（5 文件），首跑即过（未触发 Windows 偶发失败）                                                                                                                                               |
| 8   | `pnpm test:treeshake`                                                     | **8/8**（1 文件）                                                                                                                                                                                      |

浏览器（沙箱外，串行，显式 `FIT_TEST_PORT=5317 FIT_GALLERY_TEST_PORT=5327`；跑前 netstat 确认两端口无 LISTENING；visual/a11y 经临时接线 app.vue import+渲染 C02Section，完毕 `git checkout --` 还原，未提交该文件；**未重生成任何基准**）：

| #   | 套件                                                                                        | 结果                                                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 9a  | c02 e2e 全矩阵（`--project=chromium-* --project=firefox-* --project=webkit-* c02.spec.ts`） | **84/84**（7 用例 × 12 项目，3.3m），最终代码证实                                                                                                               |
| 9b  | c02 visual（`--project=visual-chromium c02.spec.ts`）                                       | **2/2**，8 张既有基准（light/dark × 4 section）比对通过，零重生成                                                                                               |
| 9c  | a11y 全套（`--project=a11y-chromium`，临时接线态）                                          | **7/7**：画廊 light/dark 整页 axe（含 c02 分片）零 serious/critical + 按钮对比度 + playground 4 条；证实 customColor 前景择优与 disabled aria-disabled 豁免生效 |
| 9d  | smoke（`smoke.spec.ts` × 12 项目）                                                          | **12/12**                                                                                                                                                       |
| 9e  | 还原 app.vue 后入库态画廊 a11y（`gallery.spec.ts`）                                         | **3/3** 全绿——反证入库 a11y 套件不覆盖 c02（major-1 证据）                                                                                                      |

跑毕净检：netstat 确认 5317/5327 无 LISTENING（无残留服务）；`git status --short` 仅 `?? docs/superpowers/reports/C02-review.md`；`git diff` 为空（app.vue 已还原、基准零触碰）。

## 判决

**NEEDS_FIXES**。

- 组件实现、样式、测试、文档、生成产物质量良好：交付项 1-7、9、10 全部符合，42 条迁移对照抽验成立，全部静态门禁与 c02 浏览器矩阵（e2e 84/84、visual 2/2、a11y 接线态 7/7、smoke 12/12）以最终代码复跑全绿；Lead 三疑点中疑点 2、3 消除。
- 唯一阻断项 **major-1**：任务卡验收项 accessible+browser-verified 要求本组件 axe light+dark 零严重违规**可复验**，而 c02 a11y 用例未入库（allowed_paths 明列 `tests/accessibility/components/`），入库态门禁对 c02 a11y 零覆盖。补交 c02 专属 a11y 用例（入库、可在 Lead 接线后复跑）即可转 ACCEPTED；minor-1 建议随修复一并补记破坏性变更，minor-2 记录为可接受偏差。
