# C03 交付报告 — 内容容器组件（Card / Empty / Skeleton / Result）

## 任务信息

| 项              | 值                                            |
| --------------- | --------------------------------------------- |
| 任务卡          | `docs/superpowers/tasks/C03.md`               |
| 分支 / worktree | `fit2/c03-content` / `.worktrees/c03`（v2/）  |
| 基准提交        | `a0d54a5`（fit2/integration 阶段 3 启动提交） |
| 最终提交        | 见下文提交记录（报告提交即分支 tip）          |
| 端口            | dev 5108 / test 5318 / gallery_test 5328      |
| 状态            | **READY_FOR_REVIEW**                          |

## 完成内容

1. **FitCard**（`v2/packages/ui/src/card/`）：cover/header/extra/default/footer 五区域；
   `header` 属性、`header`/`extra` 插槽任一存在即渲染头部；阴影时机 always/hover/never
   （`fit-card--{shadow}`）、`hoverable` 抬升态（`is-hoverable`，translateY(-2px)+阴影加深）；
   `bodyStyle`/`bodyClass` 透传；语义化 `<header>`/`<footer>`；click 事件携带原生 MouseEvent。
2. **FitEmpty**（`v2/packages/ui/src/empty/`）：内置 currentColor 装饰插图
   （`aria-hidden`/`focusable=false`）、`image` 属性渲染 img（空 alt）、`imageSize` 数字 px；
   image/description/default 三插槽；默认描述「暂无数据」。
3. **FitSkeleton + FitSkeletonItem**（`v2/packages/ui/src/skeleton/`）：
   text/image/custom 三形态、rows/avatar/title/paragraph/animated/active 开关、
   `throttle` 防闪烁（单定时器，卸载清理）；加载态 `aria-busy="true"`，内容态容器
   `aria-live="polite"`；shimmer 动效走 `--fit-duration-base`，reduced-motion 自动关闭；
   SkeletonItem 独立公开导出，9 种 variant，width/height 数字转 px、字符串透传。
4. **FitResult**（`v2/packages/ui/src/result/`）：success/warning/danger/info 四状态图标
   （内置 FitIconData，见偏差 1）、title/subTitle/icon/extra/default 五插槽；
   图标浅底 12% + 前景向文字主色收敛 20%（沿用 C01 AA 规则）。
5. 每组件齐备 `component.meta.ts`、`types.ts`、`style/index.css`（.fit- / --fit- / 明暗语义、
   零硬编码色值）、vapor `examples/`（card basic/slots、empty basic/custom、
   skeleton basic/toggle/item、result basic/actions）、`__tests__/`（mountVapor，53 条）。
6. **画廊**：`v2/tests/fixtures/component-gallery/src/sections/c03.vue` 组件矩阵
   （形态×状态，单根 `data-testid="c03-sections"` 供按容器截图）；app.vue 仅临时接线
   用于浏览器验收，**提交前已还原，正式接线留 Lead**。
7. **浏览器验证**：`v2/tests/{e2e,visual,accessibility}/components/c03.spec.ts` 三套；
   visual 按 c03-sections 容器截图（stabilizeForVisual 冻结 shimmer），基准
   `c03-light.png`/`c03-dark.png` 落 `tests/visual/__snapshots__/visual-chromium/`。
8. **文档页**：`v2/apps/docs/components/{card,empty,skeleton,result}.md`，按 divider 样板
   覆盖安装导入/DemoFrame/DemoPanel/Props/Events/Slots/Exposes（无则显式「无」）/
   CSS Variables/无障碍/Vapor 说明/源码链接；侧边栏导航接线留 Lead。
9. 生成器再生 ui 产物（package.json exports、index/full/style.ts、generated/*，纯新增）；
   `build:ui` 8 组件入口，`test:package`、`test:treeshake` 通过。

## 迁移对照表（34 条旧用例逐条映射）

旧用例位于 `packages/fit-ui/src/{FCard,FEmpty,FSkeleton,FResult}/__tests__/`；
新用例位于 `v2/packages/ui/src/{card,empty,skeleton,result}/__tests__/`。

### FCard → FitCard（6 条，card.test.ts）

| #   | 旧用例               | 新用例 / 说明                                                                  |
| --- | -------------------- | ------------------------------------------------------------------------------ |
| 1   | mount with default   | 默认渲染：fit-card 根节点与 always 阴影修饰类                                  |
| 2   | header slot          | header 属性渲染标题文本；header 插槽覆盖 header 属性；extra 插槽渲染额外操作区 |
| 3   | body content         | 默认插槽内容渲染在 body 内                                                     |
| 4   | shadow variants      | shadow 变体：hover / never 修饰类（含 setProps 动态切换）                      |
| 5   | body style and class | bodyStyle / bodyClass 透传到 body                                              |
| 6   | click event          | 点击发出 click 事件并携带原生事件对象                                          |

### FEmpty → FitEmpty（7 条，empty.test.ts）

| #   | 旧用例             | 新用例 / 说明                                 |
| --- | ------------------ | --------------------------------------------- |
| 1   | mount with default | 默认渲染：fit-empty 根节点与默认描述文案      |
| 2   | custom description | description 属性自定义描述                    |
| 3   | custom image       | image 属性渲染 img 并携带 src（默认插图让位） |
| 4   | image slot         | image 插槽替换默认插图                        |
| 5   | description slot   | description 插槽替换默认描述                  |
| 6   | default slot       | default 插槽渲染操作区，缺省不出现            |
| 7   | click event        | 点击发出 click 事件并携带原生事件对象         |

### FSkeleton → FitSkeleton（11 条，skeleton.test.ts）

| #   | 旧用例                    | 新用例 / 说明                                                                                                               |
| --- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| 1   | mount with default        | 默认渲染：loading=true 显示骨架，text 修饰类                                                                                |
| 2   | loading prop              | loading=false 且无默认插槽时不渲染骨架                                                                                      |
| 3   | type variants             | type 变体：image / custom 修饰类                                                                                            |
| 4   | rows prop                 | rows 属性控制段落行数                                                                                                       |
| 5   | animated prop             | animated 开关控制动画修饰类                                                                                                 |
| 6   | avatar prop               | avatar 属性在 image 形态下渲染头像占位                                                                                      |
| 7   | title and paragraph props | title=false 且 paragraph=false 时不渲染标题与段落                                                                           |
| 8   | active prop               | **破坏性类名变更**：`f-skeleton--active` → `is-active`（状态类归 is-\* 契约）；替代测试「active 开关控制 is-active 状态类」 |
| 9   | default slot              | loading=false 时默认插槽内容包裹在 fit-skeleton 容器内                                                                      |
| 10  | template slot             | template 插槽替换默认骨架形态                                                                                               |
| 11  | click event               | 点击发出 click 事件并携带原生事件对象                                                                                       |

### FResult → FitResult（10 条，result.test.ts）

| #   | 旧用例             | 新用例 / 说明                                                                                                                         |
| --- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | mount with default | 默认渲染：fit-result 根节点与 info 状态修饰类                                                                                         |
| 2   | status variants    | **破坏性变更**：`error` 更名 `danger`（`404`/`500` 一并移除）；替代测试「status 变体：success / danger」+「warning / info 修饰类」    |
| 3   | title and subtitle | title / subTitle 属性渲染标题与副标题                                                                                                 |
| 4   | custom icon        | **破坏性变更**：`icon` 由字符串图标名改为 `FitIconData` 对象；替代测试「icon 属性接收 FitIconData 对象」（searchIcon 实数据渲染 svg） |
| 5   | icon slot          | icon 插槽替换状态图标                                                                                                                 |
| 6   | title slot         | title 插槽替换标题文本（属性标题让位）                                                                                                |
| 7   | subTitle slot      | subTitle 插槽替换副标题文本                                                                                                           |
| 8   | extra slot         | extra 插槽渲染操作区，缺省不出现                                                                                                      |
| 9   | default slot       | default 插槽渲染主要内容区，缺省不出现                                                                                                |
| 10  | click event        | 点击发出 click 事件并携带原生事件对象                                                                                                 |

新增行为测试（超出旧基线）：card 语义化结构/cover+footer 按需/仅 extra 也渲染头部/
hoverable 开关，empty imageSize/装饰性 aria/暗色容器，skeleton aria-busy↔aria-live/
throttle 延迟与取消/卸载清理定时器，skeleton-item 全 9 变体/尺寸透传/缺省不输出内联，
result 四状态内置图标/无标题不渲染区域。首轮合计新单测 **53 条**（card 12 + empty 10 +
skeleton 14 + skeleton-item 4 + result 13）；评审修复后追加 6 条 → **59 条**（见修复记录）。

### 补充披露：形态构成变化与 Item 尺寸偏差（评审 minor-5）

上表按「旧用例 → 新用例」映射，但同名 prop 下的**渲染构成与尺寸并非等价迁移**，据实披露：

**A. `type` 形态构成变化（`FitSkeleton`）**

| 形态     | 旧实现（`FSkeleton/index.vue`）                                                 | 新实现（`skeleton.vue`）                                                                             |
| -------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `text`   | `__content` 内纯 div：`__title` + rows 个 `__paragraph-item`                    | `__title` 内 `FitSkeletonItem variant="h3" width="40%"`；段落用 `variant="p"` 的 Item                |
| `custom` | **与 text 同分支**：仍渲染 title + 段落占位，**不渲染默认插槽**                 | 渲染 `__content` 包裹**默认插槽**（自定义骨架内容），不再输出 title/段落                             |
| `image`  | `__avatar` 占位 + `__image-content` 内含 title + rows 段落占位                  | `__avatar` 内 circle Item + `__image-content` 内**单个 `variant="image"` 图片占位**（无 title/段落） |
| 兜底     | `loading=false` 且无默认插槽时另有 `<template v-else><slot/></template>` 空分支 | 无该兜底分支（同为空输出，DOM 等价）                                                                 |

即：`type="custom"` 语义由「text 别名」变为「自定义骨架容器」，`type="image"` 由「头像+文本骨架」
变为「头像+图片骨架」。使用方若依赖旧构成需调整（属行为破坏性变更，已列入 BREAKING CHANGE 汇总）。

**B. `FitSkeletonItem` 变体尺寸偏差（旧硬编码 → 新 tokens）**

| variant   | 旧尺寸 / 圆角     | 新尺寸 / 圆角                                                                     | 是否等价   |
| --------- | ----------------- | --------------------------------------------------------------------------------- | ---------- |
| `text`    | 100% × 16px / 4px | 100% × `--fit-space-16`(16px) / `--fit-radius-sm`(4px)                            | 等价       |
| `p`       | 100% × 14px       | 100% × 16px（无 p 专属高度，落回基础高度）                                        | **不等价** |
| `h1`      | 60% × 24px        | 100% × `--fit-space-24`(24px)                                                     | 宽度不等价 |
| `h3`      | 50% × 18px        | 100% × `--fit-space-20`(20px)                                                     | **不等价** |
| `caption` | 40% × 12px        | 100% × `--fit-space-12`(12px)                                                     | 宽度不等价 |
| `button`  | 80 × 32px / 4px   | `--fit-space-48`(48px) × `--fit-control-height-md`(36px) / `--fit-radius-md`(6px) | **不等价** |
| `circle`  | 40 × 40px / 50%   | `--fit-space-40`(40px) 同径 / 50%                                                 | 等价       |
| `rect`    | 100% × 80px / 0   | 100% × 128px / `--fit-radius-md`(6px)                                             | **不等价** |
| `image`   | 100 × 100px / 0   | 100% 宽、`aspect-ratio: 16/9`、内含 48px 图片占位 SVG / 6px                       | **不等价** |

底色亦由旧硬编码 `#f2f2f2` 改为 `color-mix(text-primary 8%)`（激活态 12%），明暗自动适配。
宽度百分比取消是有意收敛（宽度交由使用方 `width` prop / 外层容器控制），
高度改走间距 tokens 是 P03 零硬编码要求所致；如需旧像素值，使用方可显式传 `width`/`height`。

## 测试证据（两轮自检）

### 第一轮（实现与浏览器验收阶段）

- TDD：53 条单测先红后绿；全量 `pnpm test:unit` **195/195（20 文件）**。
- `pnpm build:ui` 成功（8 组件入口），生成产物再生成后工作区无额外漂移。
- 门禁：`pnpm lint` 0 警告 0 错误（233 文件）；`pnpm format:check` 全过（315 文件，
  含新文件先经 oxfmt）；`pnpm typecheck`（vue-tsc）exit 0。
- `pnpm test:package` **48/48（5 文件）**；`pnpm test:treeshake` **8/8**。
- 浏览器验收（见下节）：e2e 首轮 83/84，Firefox 亚像素断言修正后复跑 **84/84**。

### 第二轮（还原 app.vue 后的最终树终检）

- `pnpm lint` 0 警告 0 错误；`pnpm format:check` 全过；`pnpm typecheck` exit 0。
- `pnpm test:unit` **195/195（20 文件）**。
- `pnpm build:ui` 成功（8 组件），构建后 `git status` 与构建前一致（生成产物幂等）。
- `pnpm test:package` **48/48**；`pnpm test:treeshake` **8/8**。
- 覆盖率（v8，`pnpm test:coverage`）：**card / empty / skeleton / result 四目录
  Stmts / Branch / Funcs / Lines 全部 100%**（含 skeleton-item.vue、result/icons.ts）。
  全局阈值未达（lines 73.31% < 90%）：由禁改基线 `packages/ai`（0%）、生成产物 /
  resolver / vite 插件（由 test:package 覆盖）与 CSS 文件计入所致，属基线遗留（同 C01 偏差 3）。

## 浏览器验证结果（真实浏览器，沙箱外，FIT_TEST_PORT=5318 FIT_GALLERY_TEST_PORT=5328）

| 套件   | 结果      | 说明                                                                                                                                                                                                              |
| ------ | --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| e2e    | **84/84** | 7 用例 × 12 项目（Chromium/Firefox/WebKit × 4 视口）：Card 点击计数/修饰类/完整插槽、Skeleton aria 切换与内容让位/image 形态、SkeletonItem 变体与 120×40 / circle 40 尺寸、Result 四状态图标+custom、Empty 三形态 |
| visual | **2/2**   | c03-light / c03-dark 按 c03-sections 容器截图（stabilizeForVisual 冻结 shimmer），--update-snapshots 生成基准后复跑验证稳定，maxDiffPixelRatio 0.002                                                              |
| a11y   | **2/2**   | 画廊整页（含 C03 分片）axe light+dark 零 serious/critical 违规                                                                                                                                                    |

- e2e 首轮唯一失败：Firefox 亚像素舍入致 `boundingBox()` 返回 72.0001220703125；
  尺寸断言改 `toBeCloseTo(x, 0)`（±0.5px 容差）后全矩阵复跑通过。
- FitSkeleton 双条件根（v-if 骨架 / v-else-if 内容）的 attrs fallthrough（data-testid）
  经 e2e 双态验证均正常，无需修改组件。
- 浏览器验收期间 app.vue 临时接线 C03Section；验收完成后已 `git checkout` 还原，
  未提交任何 app.vue 改动；他人 gallery-\*/playground-\* 基准零触碰（git status 佐证）。

## 偏差记录

1. **Result 状态图标消费路径（需 Lead 协调）**：任务卡要求用 `@fit-internal/icons`，
   但 ui 包未声明该依赖（锁文件冻结禁改），相对路径跨包导入又违反 ui 的
   `tsconfig.build` rootDir=src 约束——`pnpm build:ui` vue-tsc 报 **TS6059**（证据已取得）。
   回退方案：`v2/packages/ui/src/result/icons.ts` 内联 4 个 `FitIconData`
   （resultSuccessIcon=check、resultWarningIcon=warning、resultDangerIcon=danger、
   resultInfoIcon=info），与 icons 包对应单图标模块**逐字一致**，未改 icons 包。
   单测仍经相对路径消费 `searchIcon`（测试文件不进 build rootDir，与 C01 同策略）。
   **请 Lead 按 ADR-004§6 协调公开图标消费路径**（声明依赖或生成器注入），届时替换内联。
2. **覆盖率全局阈值**：四组件目录 100%，全局未达为基线遗留（见第二轮自检），不属本任务回归。
3. **Firefox 亚像素断言容差**：首轮统一 `toBeCloseTo(x, 0)`；评审 minor-3 后**收紧为精度 2
   （±0.005px）**，全矩阵 96/96 复跑通过，Firefox/WebKit 均未超差（见修复记录）。

## Lead 接线项

1. `component-gallery/src/app.vue` 接线 C03Section（import + `<C03Section />`）；
   接线后整页 gallery-light/dark 基准将随新分片漂移，需 Lead 统一重生成并复跑整页 visual。
2. playground 首页若纳入 C03 演示矩阵，相应基准由 Lead 重生成。
3. docs 侧边栏导航接入 4 个新文档页（docs-nav.json 已随生成器更新）。
4. 公开图标消费路径协调（偏差 1），落地后 result/icons.ts 内联可替换为 icons 包消费。

## 评审修复记录（评审报告 C03-review.md @ fd62df9，判决 NEEDS_FIXES）

### MAJOR-1：独立使用的 FitSkeletonItem 背景透明不可见（已修）

- **根因**：`skeleton/style/index.css` 把 `--_fit-skeleton-bg` / `-bg-active` / `-shimmer` /
  `-radius` 四个内部变量只定义在 `.fit-skeleton` 上，而 `.fit-skeleton-item` 直接消费这些变量。
  FitSkeletonItem 是**公开导出组件**，脱离 FitSkeleton 使用时变量未定义 → `background` 与
  `border-radius` 在计算值阶段失效 → 占位块完全透明。
- **修复**：变量下沉到共同选择器 `.fit-skeleton, .fit-skeleton-item`（同一份 tokens 派生值），
  `.fit-skeleton` 仅保留 `box-sizing`/`width`。嵌套用法计算值不变（同名变量、同值、同 tokens 来源），
  已由单测「嵌套激活态底色 12% > 独立非激活态 8%」与视觉基准结构区零差异佐证。
- **TDD 证据**：先加测试后修 CSS。修复前 `skeleton-item.test.ts` 新用例失败，实测
  `alphaOf(getComputedStyle(item).backgroundColor) === 0`；修复后转绿。
- **新增测试**：
  - 单测 2 条（`skeleton-item.test.ts`）：注入真实 `primitive.css` + `semantic.css` + 组件 CSS
    （`readFileSync(..., 'utf-8')`），断言独立 item 明暗两套**计算背景 alpha > 0、圆角 > 0**；
    并断言嵌套激活态底色深于独立非激活态（保证嵌套像素不变）。jsdom 31.3 已支持 `var()` 与
    `color-mix()` 计算（实测返回 `color(srgb 0 0 0 / 0.08)`），故为真实计算样式断言而非源码字符串匹配。
  - e2e 1 条（`tests/e2e/components/c03.spec.ts`）：`SkeletonItem 独立使用底色可见（明暗两套）`，
    对 text/h1/button/circle/rect 五个独立 item 断言 `getComputedStyle` 背景非
    `rgba(0, 0, 0, 0)`/`transparent` 且圆角 > 0，明暗各一轮 → 12 项目共 12 次执行。

### 视觉基准重生成说明（缺陷曾固化入基准）

- **旧基准确已固化缺陷**：`c03-light.png` 的「SkeletonItem 变体与尺寸」整段为空白（已肉眼核验）。
- **为何原基准比对还能通过**：Playwright 默认 per-pixel `threshold: 0.2`，而 8% 淡灰底与白底的
  色差低于该阈值 → 被判为同色像素。实测把 `threshold` 与 `maxDiffPixelRatio` 临时设为 0 后比对，
  报 **23758 像素不同（占全图 1%）**，即修复前后的真实差异量化值（临时参数已还原为约定 0.002）。
- **重生成方式**：Playwright 1.66 的 `--update-snapshots` 在容差内通过时**不重写**基准，
  故先删除本任务自己的 `c03-light.png` / `c03-dark.png`（git 跟踪，可回溯），再以
  `--update-snapshots` 重新写入（日志 `A snapshot doesn't exist ..., writing actual`）。
  新基准：light 78492 B（原 77219 B）、dark 79115 B（原 77824 B）；重生成后无更新复跑 **2/2 通过**。
- **范围**：`git status` 仅这两张 PNG 变更，`gallery-*` / `playground-*` 及他人基准零触碰。
- **防线结论**：淡色差异对默认视觉阈值不敏感，故可见性主防线交由上述单测 + e2e 计算样式断言，
  视觉基准仅作整体回归；未改动全仓统一的 0.002 容差约定（避免单任务引入跨引擎抖动风险）。

### minor-1：内联图标同步对照测试（已补）

新增 `packages/ui/src/result/__tests__/icons.test.ts`（4 条）：经相对路径按需导入 icons 包的
`check` / `warning` / `danger` / `info` 单图标模块，与 `result/icons.ts` 内联数据逐项比对
（`viewBox`、`body` 及整体 `toEqual`），防 DRY 漂移。测试文件不进 build rootDir，不触发 TS6059。
内联方案本身按 Lead 判定维持现状。

### minor-2：BREAKING CHANGE 脚注（已补）

不改写历史；在修复提交 `fix(ui)` 的信息正文补 `BREAKING CHANGE:` 脚注，汇总
result `error`→`danger`（含 404/500 移除）、result `icon` 字符串→`FitIconData`、
skeleton `f-skeleton--active`→`is-active`，并追加本次披露的 `type=custom`/`image` 构成变化。

### minor-3：e2e 尺寸断言精度收紧（已修）

三处 `toBeCloseTo(x, 0)` → `toBeCloseTo(x, 2)`（±0.005px）。全矩阵复跑 **96/96 通过**，
Firefox 亚像素（如 72.0001220703125）在精度 2 下仍成立，无需放宽。

### minor-4：skeleton.md 无障碍描述与实现对齐（已修，选择「以实际实现为准修正文档」）

原文称「占位元素均为纯装饰 div / SVG（`aria-hidden="true"`）」，但实现中只有
`skeleton-item.vue` 内层图片占位 SVG 带 `aria-hidden`/`focusable`，外层 item `div` 无该属性。
选择改文档而非给 div 补属性：item div 无文本、不可聚焦，读屏本无内容可读，补属性无实质收益，
且会改动 DOM 契约与既有 a11y/视觉基线。现描述为「无文本内容的纯装饰 div（不可聚焦、不进入 Tab
序列）；`variant="image"` 内层 SVG 显式 `aria-hidden="true"` + `focusable="false"`」。

### minor-5：迁移披露补充（已补）

见上文「补充披露：形态构成变化与 Item 尺寸偏差」两张表。

### 修复后复跑证据（还原 app.vue 后的最终树）

| 门禁 / 套件              | 结果                                            |
| ------------------------ | ----------------------------------------------- |
| `pnpm lint`              | 0 警告 0 错误（234 文件）                       |
| `pnpm format:check`      | 全过（316 文件，新文件先经 oxfmt）              |
| `pnpm typecheck`         | vue-tsc exit 0                                  |
| `pnpm test:unit`         | **201/201（21 文件）** = 原 195 + 新增 6        |
| `pnpm build:ui`          | 成功（8 组件入口），构建后工作区无生成产物漂移  |
| `pnpm test:package`      | **48/48**                                       |
| `pnpm test:treeshake`    | **8/8**                                         |
| c03 e2e（3 引擎×4 视口） | **96/96**（8 用例 × 12 项目，含新增可见性用例） |
| c03 visual               | **2/2**（重生成后的新基准，无更新复跑）         |
| c03 a11y                 | **2/2**（明暗零 serious/critical）              |

### 修复期端口偏差（须知）

任务卡分配 `FIT_GALLERY_TEST_PORT=5328`，但复跑前 netstat 发现 **5328 已被另一 worktree
（`.worktrees/c02/...` 的 gallery vite，PID 15396）占用**。不杀他人进程；若沿用 5328，
Playwright `reuseExistingServer` 会复用 c02 的画廊（无 C03 分片）导致验收失真。
故本轮改用空闲端口 **`FIT_TEST_PORT=5318 FIT_GALLERY_TEST_PORT=5338`** 串行复跑，
基准内容与端口无关，不影响基准有效性。建议 Lead 复核各 worktree 端口分配是否串号。

## 提交记录（中文 Conventional Commits，base a0d54a5）

| SHA       | 提交                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------- |
| `1ed01df` | feat(ui): C03 内容容器组件——FitCard/FitEmpty/FitSkeleton(+Item)/FitResult 源码与 53 条单测        |
| `ba50e59` | build(ui): 生成器再生 C03 四组件入口、样式与生成产物（8 组件）                                    |
| `2056ecb` | test(fixtures): C03 画廊分片与 e2e/visual/a11y 三套验收 spec 及明暗视觉基准                       |
| `05c4736` | docs(docs): FitCard/FitEmpty/FitSkeleton/FitResult 四组件文档页                                   |
| `3fd9559` | docs(superpowers): C03 交付报告——34 条迁移对照、两轮自检证据与偏差记录                            |
| `fd62df9` | 评审报告 C03-review.md（独立评审代理提交，非本任务改动）                                          |
| 修复提交  | fix(ui): 修复独立 FitSkeletonItem 占位不可见 + 图标同步/可见性回归测试（含 BREAKING CHANGE 脚注） |
| 修复提交  | test(fixtures): c03 e2e 尺寸精度收紧与独立 item 可见性用例，重生成 c03 明暗基准                   |
| 修复提交  | docs(docs): skeleton 无障碍描述与实现对齐                                                         |
| 分支 tip  | docs(superpowers): C03 报告补评审修复记录与迁移披露                                               |
