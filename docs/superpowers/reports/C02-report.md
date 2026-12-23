# C02 交付报告 — 展示类组件（Tag / Badge / Avatar / Progress）

## 任务信息

- 任务卡：`docs/superpowers/tasks/C02.md`；分支 `fit2/c02-display`；worktree `.worktrees/c02`。
- 基线：`a0d54a5`（fit2/integration 阶段 3 启动提交）。
- 端口：dev 5107 / test 5317 / gallery_test 5327（浏览器验证实测用 5317/5327）。
- 设计依据：C01 冻结样板（`reports/C01-report.md` 设计参考章节）+ `specs/design-system.md`，未自创视觉规范。

## 事故与恢复（必须记录）

本任务经历过一次**外部进程删除 worktree 导致的全量返工**：

1. 原实现已完成并提交 5 个提交（tip `363d83b`），全部门禁（lint / format / typecheck /
   单测 / package / treeshake / 浏览器验收）通过。
2. 其后 worktree `.worktrees/c02` 被外部进程删除，连同 `.git/worktrees/c02` 元数据
   （index 等）一并丢失；分支引用被回退到基线。
3. 恢复尝试穷尽失败：
   - `git cat-file -t 363d83b` → `fatal: Not a valid object name`（提交对象已不可达，
     本报告撰写时复核仍如此）；
   - 对备份/回收位置（`base/content/.worktrees` 等）的目录扫描仅见 c01/d01/d02/integration，
     无任何 c02 残留；
   - 回收站中仅见 `.git/worktrees/c02/index` 等元数据碎片，无源码与对象库。
4. 处置：经 Lead 派发重建 worktree（base `a0d54a5`），**完全重写**全部交付物；
   重写全程仍按 TDD 九步（先红后绿）执行，本报告所有证据均来自重写后的当前分支。

## 完成内容

1. **FitTag**（`v2/packages/ui/src/tag/`）：语义色 FitColor 全集 × 变体 FitVariant 全集 ×
   尺寸 sm/md/lg（28/36/44px）；closable 原生关闭按钮（可访问名称"关闭标签"、键盘可达、
   click.stop 不冒泡）；disabled 关闭守卫（合成 click 亦不发 close，根节点 click 保持旧行为恒发出，
   根节点输出 `aria-disabled="true"`）；round / hit / customColor（hex 底色前景按 WCAG
   相对亮度在黑/白间自适应，保证 AA）；default + icon 插槽。
2. **FitBadge**（`v2/packages/ui/src/badge/`）：数值/字符串 value、max 溢出（默认 99，
   超过显示 `${max}+`，0 照常显示）、isDot 装饰性小红点（aria-hidden）、hidden、
   语义色（默认 danger）；独立使用与包裹模式（is-wrap/is-fixed）；数值内容 `role="status"`。
3. **FitAvatar**（`v2/packages/ui/src/avatar/`）：回退链 src（未失败）→ icon → text →
   default 插槽；加载失败发 error 并回退；src 变化重置错误态；预设 sm/md/lg 与数字尺寸
   （fontSize 折半）；circle/square；srcSet/alt（默认空串装饰性）/fit 透传。
   旧版无 AvatarGroup，未引入。
4. **FitProgress**（`v2/packages/ui/src/progress/`）：line/circle/dashboard（270° 弧）；
   percentage 钳制 0-100；status success/warning/exception（映射 danger）；
   color 字符串/分段数组、backgroundColor、format、default 插槽；textInside/showText；
   indeterminate（无 aria-valuenow）+ duration；striped/stripedFlow；
   `role="progressbar"` + aria-valuemin/max/now。
5. 每组件含 `component.meta.ts`（ADR-002 契约）、`style/index.css`（.fit- 前缀、语义 tokens、
   明暗自适应）、`examples/*.vue`（vapor；tag 3 / badge 3 / avatar 2 / progress 3）、
   `__tests__/` 单测（mountVapor）。
6. 画廊分片 `sections/c02.vue`（变体 × 语义色 × 尺寸 × 状态 × 明暗矩阵 + 交互演示）；
   共享 app.vue 仅临时接线验证，验证后已 `git checkout --` 还原（正式接线归 Lead）。
7. 浏览器 spec：`tests/e2e/components/c02.spec.ts`（7 用例 × 3 浏览器 × 4 视口）、
   `tests/visual/components/c02.spec.ts`（light/dark × 4 section = 8 张基准）；
   a11y 复用既有画廊 light+dark 整页 axe spec（接线后覆盖 c02 分片）。
8. 文档页 4 篇（`v2/apps/docs/components/{tag,badge,avatar,progress}.md`），
   DemoFrame/DemoPanel 演示 ID `core/<dir>/<name>`，不适用 API 分类显式标"无"。
9. 生成器再生 ui 产物（index/full/style/generated）；`build:ui` 8 组件入口成功。

## 测试证据（两轮自检）

### 第一轮（组件实现阶段，TDD）

- 新增单测：tag 13、badge 11、avatar 13、progress 16，共 **53 条**，全绿（先红后绿）。
- 覆盖率（v8）：tag / badge / avatar 目录四项 100%；progress 目录
  Stmts 100 / Branch 92.1 / Funcs 100 / Lines 100。
- `node internal/generators/bin/generate.mjs ui` 幂等再生；`pnpm build:ui` 成功（8 组件入口）。
- `pnpm test:package` **48/48**（5 文件）；`pnpm test:treeshake` **8/8**（1 文件）。

### 第二轮（浏览器验收与终检，本阶段）

- 单测全量：**202/202 通过**（19 文件；含 progress 环形 stroke-width 迁移补强断言，
  及 a11y 缺陷修复新增 3 条回归：disabled aria-disabled 输出、customColor 前景自适应、
  非 hex 自定义色回归；tag 单测 13→16，第一轮历史数字保留见上。评审修复阶段再增
  size 继承 4 条：tag 16→18、avatar 13→15，第二轮交付时历史数字为 198/198，
  见「评审修复记录」）。
- 门禁：`pnpm lint`、`pnpm format:check`、`pnpm typecheck`（vue-tsc）全部 exit 0。
- 全局 `pnpm test:coverage` 阈值失败系既有基线（resolver/vite 插件 0%，由 test:package
  集成覆盖），非本任务引入，详见偏差 2。

## 浏览器验证结果（真实浏览器，沙箱外，FIT_TEST_PORT=5317 FIT_GALLERY_TEST_PORT=5327）

| 套件               | 结果        | 说明                                                                                                                                                                                                                 |
| ------------------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test:e2e`    | **576/576** | 8 个 spec 文件 × 3 浏览器（Chromium/Firefox/WebKit）× 4 视口；c02 占 84（7 用例 × 12 项目）：Tag 关闭/disabled 守卫/click 计数/尺寸高度、Badge max 溢出/小红点装饰语义、Avatar 加载失败回退链、Progress 更新与 clamp |
| `pnpm test:a11y`   | **7/7**     | 画廊 light/dark/按钮对比度 3 条 + playground 4 条，axe 零 serious/critical；首轮 5/7，修复下述两缺陷后全绿                                                                                                           |
| `pnpm test:visual` | **2/2**     | c02 亮/暗 2 用例 × 4 section = 8 张基准 `c02-{tag,badge,avatar,progress}-{light,dark}.png`（--update-snapshots 生成后复跑验证稳定）                                                                                  |

**a11y 首轮发现并修复的真实缺陷**（首轮 5/7，画廊 light/dark 各 1 处
color-contrast serious 违规，均出自 c02 分片）：

1. **customColor 对比度不足**：示例 `customColor="#409eff"` 沿用 solid 白字前景，
   light 下仅 2.78:1。修复：hex 自定义底色按 WCAG 相对亮度在黑/白间择优前景
   （阈值取白/黑对比度曲线交点 `sqrt(1.05*0.05)-0.05`），任意 hex 色明暗两态均
   ≥4.5:1；非 hex 值保持变体前景（旧行为）。
2. **disabled tag 对比度豁免未生效**：根 span 仅有 `is-disabled` 类、无 aria 语义，
   axe 不按禁用元素豁免（light 2.52:1 / dark 2.42:1）。修复：disabled 时根节点输出
   `aria-disabled="true"`，对比度规则按规范豁免，辅助技术亦可感知禁用态。

修复按 TDD 先红后绿落地，新增 3 条回归单测（tag 13→16）；`tag.md` 已同步
（变体节、可关闭节、Props 表 disabled/customColor 行、无障碍节）。修复后复跑：
a11y **7/7**；c02 e2e 以最终代码复跑 **84/84**（全量 576/576 跑于 a11y 修复前代码，
修复仅涉 tag aria 属性与 customColor 前景，c02 分片已在最终代码上复跑全绿）；
visual 8 张基准于最终代码生成并复跑稳定；`build:ui` 8 入口以最终代码复跑成功。

## 迁移对照表（42 条旧用例 → 新测试/说明）

旧用例来源：主工作区 `packages/fit-ui/src/F*/__tests__/`（Tag 10 / Badge 8 / Avatar 11 / Progress 13）。
新单测路径前缀：`v2/packages/ui/src/<comp>/__tests__/<comp>.test.ts`；
e2e：`v2/tests/e2e/components/c02.spec.ts`。

### FTag（10 条）

| #   | 旧用例                         | 新测试/说明                                                                                                               |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| 1   | mount with default props       | 单测「默认渲染：span 根节点、neutral/solid/md、label 文本」                                                               |
| 2   | renders different types        | 单测「语义色全集…类切换」。映射 type→color、default→neutral；旧默认 dark 底→新默认 variant=solid                          |
| 3   | renders different sizes        | 单测「尺寸档位 sm/md/lg 类切换」+ e2e「Tag 尺寸档位高度」。映射 mini/small→sm、medium→md、large→lg（4 档并 3 档，破坏性） |
| 4   | closable tag emits close event | 单测「closable：原生关闭按钮可访问名称，点击发出 close 且不冒泡 click」+ e2e「Tag 关闭…」                                 |
| 5   | disabled tag cannot be closed  | 单测「disabled：…close 不发出；click 仍发出（旧行为）」与「disabled 守卫：合成 click…」+ e2e disabled 吞点击              |
| 6   | round prop adds round class    | 单测「round 添加 is-round 类」                                                                                            |
| 7   | click event                    | 单测「click 事件携带原生 MouseEvent」+ e2e「Tag 根节点 click 事件计数」                                                   |
| 8   | hit prop adds hit class        | 单测「hit 添加 is-hit 类（高亮边框）」                                                                                    |
| 9   | color prop sets custom color   | 单测「customColor 设置自定义背景与边框色」。破坏性：旧 color 自定义色串→新 customColor；color 改为 FitColor 语义色        |
| 10  | renders with slot content      | 单测「default 插槽覆盖 label；icon 插槽装饰性渲染」。旧 label 插槽→新 default 插槽                                        |

### FBadge（8 条）

| #   | 旧用例             | 新测试/说明                                                                                            |
| --- | ------------------ | ------------------------------------------------------------------------------------------------------ |
| 1   | mount with default | 单测「独立模式：默认 danger 色，数值内容 role=status 可读」                                            |
| 2   | value display      | 同上（value=5 文本断言）+ 单测「数值响应式更新」                                                       |
| 3   | max value          | 单测「max 溢出：默认 99，超过显示 99+；自定义 max 生效」+ e2e「Badge 数值溢出：max 生效（99+ / 10+）」 |
| 4   | dot mode           | 单测「isDot：小红点无文本、装饰性 aria-hidden」+ e2e「Badge 小红点为装饰语义」                         |
| 5   | hidden state       | 单测「hidden：不渲染徽标内容」                                                                         |
| 6   | type variants      | 单测「语义色全集类切换」。映射 type→color                                                              |
| 7   | click event        | 单测「click 事件携带原生 MouseEvent」                                                                  |
| 8   | slot content       | 单测「包裹模式：default 插槽内容渲染，徽标 is-fixed 定位」                                             |

### FAvatar（11 条）

| #   | 旧用例             | 新测试/说明                                                                                                  |
| --- | ------------------ | ------------------------------------------------------------------------------------------------------------ |
| 1   | mount with default | 单测「默认渲染：span 根节点、circle/md，default 插槽兜底」。旧 default 尺寸档→新 md                          |
| 2   | size classes       | 单测「预设尺寸档位 sm/lg 类切换（数字 size 不加档位类）」。映射 small→sm、large→lg                           |
| 3   | custom size        | 单测「数字 size：width/height 像素值，fontSize 为一半」                                                      |
| 4   | shape variants     | 单测「默认渲染…circle」+「shape square 类切换」                                                              |
| 5   | image source       | 单测「src 渲染 img：alt 默认空串（装饰性）、object-fit 默认 cover」+「srcSet/alt/fit 透传」                  |
| 6   | icon               | 单测「icon 直接渲染（无 src）」。破坏性：旧字符串图标名→新 FitIconData 对象（经 FitIcon 渲染 svg）           |
| 7   | text               | 单测「text 回退渲染文字」                                                                                    |
| 8   | fit mode           | 单测「srcSet/alt/fit 透传」（contain 断言）                                                                  |
| 9   | error event        | 单测「加载失败：发出 error 并回退到 text」「加载失败回退到 icon」+ e2e「Avatar 加载失败回退链：文字 / 图标」 |
| 10  | click event        | 单测「click 事件携带原生 MouseEvent」                                                                        |
| 11  | default slot       | 单测「默认渲染…default 插槽兜底」+「回退链优先级：src > icon > text > default 插槽」                         |

### FProgress（13 条）

| #   | 旧用例                  | 新测试/说明                                                                                                                 |
| --- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 1   | mount with default      | 单测「默认线形：progressbar 语义、0% 宽度与文本」                                                                           |
| 2   | percentage display      | 单测「percentage 更新：宽度、aria-valuenow、文本联动」+ e2e「Progress 更新与 0-100 clamp」                                  |
| 3   | type variants           | 单测「环形：svg viewBox、宽度、dashoffset 按周长比例」「仪表盘：270° 弧…」。dashboard 简化无刻度指针（破坏性，见下）        |
| 4   | status variants         | 单测「status 类切换：success/warning/exception」（exception 保留，映射 danger 语义色）                                      |
| 5   | stroke width            | 单测「环形：svg viewBox、宽度、dashoffset 按周长比例」内 strokeWidth=10 → track stroke-width 断言（本轮补强）               |
| 6   | text inside             | 单测「textInside：文本置于进度条内部」                                                                                      |
| 7   | show text               | 单测「showText=false 隐藏文本」                                                                                             |
| 8   | custom color            | 单测「color 字符串设置进度条颜色」                                                                                          |
| 9   | gradient colors         | 单测「color 数组按百分比取段」（旧版即按段取色，非真渐变；行为一致）                                                        |
| 10  | custom background color | 单测「backgroundColor 设置轨道色（线形 outer / 环形 track）」。默认值 #e5e7eb→var(--fit-color-border)（破坏性，明暗自适应） |
| 11  | circle width            | 单测「环形：svg viewBox、宽度、dashoffset 按周长比例」（width 200 断言）                                                    |
| 12  | default slot            | 单测「default 插槽覆盖显示文本」                                                                                            |
| 13  | click event             | 单测「click 事件携带原生 MouseEvent」                                                                                       |

## 破坏性变更说明

1. **FitTag**：`type`→`color`（`default`→`neutral`）；`mode`（dark/light/plain）→`variant`
   （solid/soft/outline，另增 ghost/text）；尺寸 mini/small/medium/large → sm/md/lg
   （mini/small 并入 sm）；自定义色 `color` 字符串→`customColor`；`label` 插槽→`default` 插槽；
   移除 `bgColor`/`textColor`/`borderColor` 三个任意样式注入 prop（底色走 `customColor`
   或语义 tokens，文字/边框色不再单独开放）；移除 `close` 插槽（关闭图标固定内置，
   经原生关闭按钮渲染，不再可替换）。
2. **FitBadge**：`type`→`color`（FitColor）；移除 `offset`/`badgeClass`/`badgeStyle`
   （定位与配色统一走语义 tokens，不再开放任意样式注入）；移除 `showZero`（0 恒显示，
   即旧默认行为）；默认色 danger；移除旧自定义底色 `color` prop（该名字改为 FitColor
   语义色，任意底色注入不再支持）；数值字符串不再参与 max 溢出——旧版对 value 做
   `Number(value)` 强转后比较，新版仅 `typeof value === 'number'` 时应用 max
   （字符串 value 原样显示，不做溢出截断）。
3. **FitAvatar**：`icon` 由字符串图标名改为 `FitIconData` 对象（与 FitIcon 契约一致，
   字符串名须显式 registerIcons 的注册表机制不适用于头像回退）；移除 `gap`；
   旧版无 AvatarGroup，未引入组展示。
4. **FitProgress**：dashboard 形态简化为 270° 弧（无刻度/指针），替代测试按 0.75 周长
   断言 dasharray/dashoffset；`backgroundColor` 默认值由硬编码 `#e5e7eb` 改为
   `var(--fit-color-border)`（明暗主题自适应）；`status=exception` 保留并映射 danger；
   `textInside` 现受 `showText` 约束（旧版 textInside 独立生效，新版须
   `showText && textInside` 才内嵌文本）。

## 偏差与说明

1. **视觉基准落盘路径**：冻结的 playwright 配置 snapshotPathTemplate 将基准落于
   `v2/tests/visual/__snapshots__/visual-chromium/c02-*.png`（8 张），在 allowed_paths
   所列 `tests/visual/components/` 之外；仅新增文件，未触碰既有基准（与 C01 偏差 4 同性质）。
2. **全局 `pnpm test:coverage` 阈值失败**：202/202 测试全过；本任务四组件覆盖率见上。
   全局数字被禁改的生成产物/resolver/vite 插件（0%，由 test:package 集成覆盖）拉低，
   属基线遗留，非本任务引入。
3. **`v2/packages/ui/package.json` 变更**：build:ui 构建管线的 exports 同步产物
   （同 C01 偏差 1），非手写修改，幂等复跑后工作区干净。
4. **再生成产物提交**：`src/{index,full,style}.ts` 与 `src/generated/{docs-nav.json,manifest.json,whitelist.ts}`
   经生成器再生并提交；与其他任务合并冲突时由 Lead 统一重生成。
5. **app.vue 临时接线已还原**：浏览器验证期间临时 import/渲染 C02Section，验证完成后
   `git checkout -- tests/fixtures/component-gallery/src/app.vue` 还原，提交不含该文件。
6. **整页视觉基准不在本任务复跑**：c02 分片接线后 gallery-light/dark 整页基准与
   playground 首页索引基准必然变化，属预期；本任务仅新增/复跑自己的 8 张 section 基准，
   整页基准由 Lead 接线后统一重生成。
7. **DemoPanel 实时调试联调**：页面按 ADR-003 冻结契约编写，渲染联调由 Lead 合并后验收
   （同 C01 偏差 6）。

## 评审修复记录（判决 NEEDS_FIXES → 修复复验）

依据 `reports/C02-review.md`（评审 tip `eb2f521`，判决 NEEDS_FIXES：major-1 + 两 minor），
按 Lead 决定逐项修复如下。

### major-1：c02 a11y 用例入库（阻断项）

- 新增 `v2/tests/accessibility/components/c02.spec.ts`（提交 `239f8d0`）：light/dark 各
  1 条 axe 用例，`expectAccessible` 以 include 限定四个 c02 section
  （`gallery-c02-section-{tag,badge,avatar,progress}`），不依赖整页其余分片。
- 用例前置断言四 section 存在性——显式声明对 Lead 接线 app.vue 的依赖，未接线时
  失败而非静默跳过；另含确定性等待（成功头像 img 渲染完成、两个 404 头像回退完成
  img 消失），避免 axe 扫到加载中间态。
- 本地验证按既有流程临时接线 app.vue（import/渲染 C02Section），测毕
  `git checkout --` 还原，提交不含 app.vue。

### minor-1：破坏性变更清单补漏

「破坏性变更说明」已补记评审指出的三处缺漏：FTag `bgColor/textColor/borderColor`
三 prop 与 `close` 插槽移除；FBadge 旧自定义底色 `color` prop 移除、数值字符串不再
参与 max 溢出（旧 `Number(value)` 强转 → 新仅 typeof number）；FProgress `textInside`
现受 `showText` 约束。

### minor-2：Tag/Avatar size 接入 ConfigProvider 回退链

- `tag.vue`/`avatar.vue` 参照 button 实现：`hasInjectionContext` +
  `inject(CONFIG_CONTEXT_KEY)`（`@fit-internal/composables`），size 回退链
  **prop > config.size > 'md'**（提交 `b441ae5`）。
- TDD 先红后绿：新增 4 条继承单测（tag 16→18、avatar 13→15，各含「继承 config.size」
  与「显式 prop 优先于 config」），先确认 2 条继承用例红，实现后全绿。
- `types.ts` JSDoc 与 `tag.md`/`avatar.md` Props 表 size 行已注明回退链。
- 画廊 c02 分片所有 tag/avatar 均显式 size 且无 ConfigProvider 包裹，预期零像素
  变化——visual 复跑比对既有 8 张基准通过证实，**未重生成任何基准**
  （gallery-_/playground-_ 基准未触碰）。

### 修复后复跑证据（最终代码，沙箱外，FIT_TEST_PORT=5317 FIT_GALLERY_TEST_PORT=5328，串行）

| 套件/门禁                       | 结果        | 说明                                                                          |
| ------------------------------- | ----------- | ----------------------------------------------------------------------------- |
| `pnpm test:a11y`（接线态）      | **9/9**     | 既有画廊 3 + playground 4 + 新增 c02 light/dark 2 条，axe 零 serious/critical |
| c02 e2e 全矩阵                  | **84/84**   | `pnpm test:e2e c02.spec.ts`，7 用例 × 3 浏览器 × 4 视口                       |
| c02 visual                      | **2/2**     | `pnpm test:visual c02.spec.ts`，比对既有 8 张基准零像素差异，未重生成         |
| `pnpm test:unit`                | **202/202** | 19 文件（tag 18 / badge 11 / avatar 15 / progress 16 等）                     |
| lint / format:check / typecheck | exit 0      | 含 oxfmt 格式化本次全部改动文件（9 文件）                                     |
| `pnpm build:ui`                 | 成功        | 8 组件入口；复跑后 `git status` 无额外改动                                    |
| `pnpm test:package`             | **48/48**   | 5 文件                                                                        |
| `pnpm test:treeshake`           | **8/8**     | 1 文件                                                                        |

浏览器验证后 app.vue 已还原，入库树不含该文件；a11y 新用例在 Lead 接线后即可复跑。

## Lead 接线与后续事项

1. `app.vue`：import `./sections/c02.vue` 并在 `<C01Section />` 后渲染 `<C02Section />`。
2. docs 侧边栏：新增 `components/{tag,badge,avatar,progress}` 四项（侧边栏配置归 Lead）。
3. 接线后复跑整页视觉基准（gallery-light/dark；playground 首页索引如受影响一并重生成）。
4. 生成产物合并冲突统一重生成。

## 提交记录

基线 `a0d54a5`，按主题共 12 个提交（Conventional Commits，pre-commit/commitlint hooks 全过）：

| #   | SHA       | 主题                                                                                    |
| --- | --------- | --------------------------------------------------------------------------------------- |
| 1   | `174f52a` | feat(ui): FitTag 标签——语义色×变体×尺寸、closable/disabled 守卫、customColor 前景自适应 |
| 2   | `0963099` | feat(ui): FitBadge 徽标——数值/max 溢出/小红点，独立与包裹模式                           |
| 3   | `a87b7f3` | feat(ui): FitAvatar 头像——src/icon/text/插槽回退链与加载失败回退                        |
| 4   | `af7296a` | feat(ui): FitProgress 进度条——line/circle/dashboard、状态色与 indeterminate/条纹        |
| 5   | `adfa318` | build(ui): 生成器再生 C02 四组件入口与产物                                              |
| 6   | `3f1b090` | feat(tests): C02 画廊分片与 e2e/visual 浏览器验收（含 8 张 section 基准）               |
| 7   | `d872b3f` | docs(ui): C02 四组件文档页（tag/badge/avatar/progress）                                 |
| 8   | `eb2f521` | docs(superpowers): C02 交付报告——两轮自检、a11y 缺陷修复与迁移对照 42 条                |
| 9   | `376a6d1` | docs(superpowers): C02 独立评审报告——两轮评审与判决 NEEDS_FIXES                         |
| 10  | `b441ae5` | fix(ui): Tag/Avatar size 接入 ConfigProvider 回退链（prop > config.size > md）          |
| 11  | `239f8d0` | test(tests): C02 专属 axe 用例入库（light/dark 定向扫描四个 c02 section）               |
| 12  | 本提交    | docs(superpowers): C02 评审修复记录（分支 tip）                                         |
