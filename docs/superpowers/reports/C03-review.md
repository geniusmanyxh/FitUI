# C03 独立评审报告 — 内容容器组件（Card / Empty / Skeleton / SkeletonItem / Result）

## 评审信息

| 项              | 值                                                         |
| --------------- | ---------------------------------------------------------- |
| 评审对象        | `docs/superpowers/tasks/C03.md` 交付（交付报告 C03-report.md）|
| 分支 / worktree | `fit2/c03-content` / `.worktrees/c03`（v2/）                 |
| 基准提交        | `a0d54a5`（fit2/integration 阶段 3 启动提交）                |
| 评审 tip        | `3fd9559`（5 提交：1ed01df → ba50e59 → 2056ecb → 05c4736 → 3fd9559）|
| 评审方式        | 两轮独立评审（需求符合性 + 工程质量），全部静态核对 + 门禁/浏览器独立复跑 |
| 评审纪律        | 未改任何源码/测试/基准/配置；浏览器验收仅临时接线 app.vue，完毕已 `git checkout` 还原；本报告为唯一提交 |
| 日期            | 2026-12-24                                                   |

## 判决：**NEEDS_FIXES**

1 个 major（独立 FitSkeletonItem 不可见，公开 API 的功能性缺陷，且被视觉基准固化）+ 5 个 minor。
除 major 外整体交付质量高：34 条迁移映射如实、门禁全绿、三套浏览器验收独立复跑全部通过、
四组件目录覆盖率 100%。修复 major 并重生成 c03 自有视觉基准后可进入 APPROVED。

---

## 第一轮：需求符合性评审

### 1.1 任务卡验收项逐项核对

| 验收项             | 结论 | 依据                                                                                                     |
| ------------------ | ---- | -------------------------------------------------------------------------------------------------------- |
| vapor-native       | 通过 | 四组件 + examples 均 `<script setup lang="ts" vapor>`；源码零 VDOM 专用 API                                |
| unit-tests         | 通过 | 53 条新单测（card 12 / empty 10 / skeleton 14 / skeleton-item 4 / result 13），mountVapor；独立复跑 195/195 |
| dark-mode          | 通过 | 样式全走语义 tokens（color-mix 派生），零硬编码色值；明暗视觉基准两套                                       |
| accessible         | 通过 | aria-busy/aria-live、装饰插图 aria-hidden、语义化 header/footer；axe 明暗零 serious/critical（复跑证实）    |
| automatic-css      | 通过 | 生成器再生 exports/index/full/style/generated/whitelist，纯新增；`build:ui` 后 git status 干净（幂等）      |
| browser-verified   | 通过 | e2e/visual/a11y 三套 c03 spec 独立复跑全部通过（见第二轮证据）                                             |
| documentation      | 通过 | 4 个文档页按计划 9.6 模板齐备，不适用 API 显式「无」；DemoPanel controls 与示例 props 匹配；演示 ID `core/<dir>/<name>` 正确 |
| migration-coverage | 通过（附 minor-5） | 34 条逐条抽验属实（见 1.2）；但 image/custom 形态构成变化与 Item 尺寸偏差未在对照表披露                |

其他核对：FitSkeletonItem 在 index.ts / whitelist / 43 导出清单内（计划 L793 要求）✔；
画廊 c03.vue 单根 `data-testid="c03-sections"` 供按容器截图 ✔；app.vue 提交树中未被改动（正式接线留 Lead）✔；
docs-nav.json 随生成器更新 ✔；公共文件纪律（ADR-003§7）无越界改动 ✔。

### 1.2 迁移对照 34 条逐条抽验

旧用例（主工作区 `packages/fit-ui/src/{FCard,FEmpty,FSkeleton,FResult}/__tests__/`，6+7+11+10=34 条）
已逐条与新测试及报告对照表比对，**映射如实、无虚报**：

| 旧组件    | 条数 | 抽验结论                                                                                     |
| --------- | ---- | -------------------------------------------------------------------------------------------- |
| FCard     | 6    | 全部有对应行为测试（默认渲染/header/body/shadow/bodyStyle/click）                              |
| FEmpty    | 7    | 全部有对应行为测试（默认/描述/image 属性与插槽/描述插槽/默认插槽/click）                       |
| FSkeleton | 11   | 10 条直接对应；active 一条为破坏性类名变更 `f-skeleton--active`→`is-active`，替代测试存在，标注如实 |
| FResult   | 10   | 8 条直接对应；status（error→danger，404/500 移除）与 icon（字符串→FitIconData）两条破坏性变更均有替代测试，标注如实 |

破坏性变更在 result.md L6-7、skeleton.md L122 与对照表中均有明示（但 feat 提交缺 BREAKING CHANGE 脚注，见 minor-2）。

### 1.3 Lead 三疑点判决

**疑点 1：result/icons.ts 内联图标数据（绕过 @fit-internal/icons）——可接受，列 Lead 决策项。**

- 任务卡原文允许「缺图标时在报告中申请由 Lead 协调，禁改 icons 包」，报告偏差 1 已如实申请。
- 客观约束成立：ui 的 `tsconfig.build.json` rootDir=src、exclude `__tests__`/examples，跨包相对导入必报 TS6059；
  ui package.json 无 icons 依赖且锁文件冻结禁改（pnpm 严格隔离下无法解析）。
- C01 先例一致：button.vue 内联 SVG spinner、icon/types.ts 本地 FitIconData；C01-report 设计参考 §6 明文
  「组件源码/examples 不 import icons 包」；ADR-004§6 阶段 3-5 维持现状。
- 已逐字比对：result/icons.ts 四个 FitIconData 与 icons 包 check/warning/danger/info 模块**逐字一致**，未改 icons 包。
- 遗留 DRY 漂移风险列 minor-1（建议加同步对照单测），最终消费路径由 Lead 按 ADR-004§6 协调。

**疑点 2：Result 破坏性 API 变更（error/404/500 移除、icon 类型变更）——合理。**

旧 Result.ts 确有 error/404/500 状态与字符串 icon；新 API 收敛为四状态 + FitIconData 属计划内 API 规范，
迁移表与文档均如实标注替代测试。程序性缺口见 minor-2（提交脚注）。

**疑点 3：e2e 尺寸断言 `toBeCloseTo(x, 0)` 容差偏松——可接受，列 minor-3。**

精度 0 即 ±0.5px，不掩盖 ≥1px 级缺陷；实测 Firefox 亚像素偏差约 0.00012px，用精度 2 亦可通过。
属可收紧项而非缺陷掩盖。

---

## 第二轮：工程质量评审（独立复跑）

### 2.1 门禁复跑（cwd `.worktrees/c03/v2`，串行）

| 门禁            | 结果      | 说明                                                                                       |
| --------------- | --------- | ------------------------------------------------------------------------------------------ |
| `pnpm lint`     | **通过**  | 0 警告 0 错误（233 文件，96 规则）                                                          |
| `pnpm format:check` | **通过** | 315 文件全部格式正确；再生 whitelist 亦通过，无需基线豁免                                    |
| `pnpm typecheck` | **通过** | vue-tsc exit 0                                                                              |
| `pnpm test:unit` | **通过**  | **195/195（20 文件）**                                                                      |
| `pnpm build:ui` | **通过**  | 8 组件入口；**构建后 git status 干净**（生成产物幂等，无漂移）                                |
| `pnpm test:package` | **通过** | **48/48（5 文件）**；本次未出现 Windows 偶发失败，无需复跑                                   |
| `pnpm test:treeshake` | **通过** | **8/8**                                                                                 |
| `pnpm test:coverage` | 全局阈值失败（基线既有） | **card / empty / skeleton（含 skeleton-item.vue）/ result（含 icons.ts）四目录 Stmts/Branch/Funcs/Lines 全 100%**；全局 lines 73.31%<90% 由禁改基线 packages/ai（0%）、generated/resolver/vite（由 test:package 覆盖）与 CSS 文件计入所致，与 C01 偏差 3 同源，不属本任务回归 |

### 2.2 浏览器复跑（真实浏览器，沙箱外，串行，FIT_TEST_PORT=5318 FIT_GALLERY_TEST_PORT=5328）

跑前确认 5318/5328 无 LISTENING；临时接线 app.vue（import C03Section + 渲染），跑毕 `git checkout` 还原，
`git status --porcelain` 为空，未提交接线、未重生成任何基准。

| 套件                          | 结果       | 说明                                                             |
| ----------------------------- | ---------- | ---------------------------------------------------------------- |
| e2e c03.spec.ts + smoke.spec.ts | **96/96** | c03 7 用例 × 12 项目（3 引擎 × 4 视口）=84 + smoke 1×12=12，3.4m |
| visual c03.spec.ts            | **2/2**    | c03-light / c03-dark 基准比对通过（stabilizeForVisual 冻结 shimmer）|
| accessibility c03.spec.ts     | **2/2**    | axe 明暗两套零 serious/critical                                   |

注：收件箱中 integration worktree 全量 e2e 492 passed 为 Lead/其他会话运行结果，与本评审无关，仅作背景知悉。

### 2.3 代码质量核对（通过项）

- Vapor 纯度：四组件与 examples 无 VDOM 专用 API；throttle 单定时器、卸载清理，无泄漏。
- tokens 纪律：全部样式走 `--fit-` 语义变量与 color-mix 派生，零硬编码色值；shimmer 时长走
  `--fit-duration-base`，prefers-reduced-motion 关闭。
- 生成产物：package.json exports / index / full / style / generated / whitelist / docs-nav 纯新增且互相一致。
- 测试质量：53 条单测断言行为而非快照类名堆砌；throttle 延迟/取消、卸载清理、aria 切换均有专测。

---

## 问题清单

### MAJOR-1：独立使用的 FitSkeletonItem 背景透明（不可见）——公开 API 功能性缺陷

- **位置**：`v2/packages/ui/src/skeleton/style/index.css` L8-11 将
  `--_fit-skeleton-bg / -bg-active / -shimmer / -radius` 只定义在 `.fit-skeleton` 作用域；
  L18-25 `.fit-skeleton-item` 直接消费这些变量且无 `var()` fallback。
- **后果**：FitSkeletonItem 是公开导出组件（index.ts / whitelist / 43 清单），examples/item.vue、
  画廊 c03.vue「SkeletonItem 变体与尺寸」段、docs skeleton.md「独立使用」章节均演示脱离
  FitSkeleton 的独立用法——此时四个 `--_fit-skeleton-*` 变量未定义，背景/圆角解析失败，
  占位块**完全透明不可见**。
- **证据**：视觉基准 `v2/tests/visual/__snapshots__/visual-chromium/c03-light.png` 中
  「SkeletonItem 变体与尺寸」整段空白（已目视核验 PNG）；旧 FSkeletonItem 自带 scoped 背景，
  属迁移回归。e2e 仅断言类名与尺寸（宽高照常布局），故 84/84 通过捕获不到；
  **视觉基准把缺陷固化为「正确」外观**。
- **修复建议**：将四个 `--_fit-skeleton-*` 变量定义下沉到 `.fit-skeleton-item`
  （`.fit-skeleton` 保留或继承），或在消费处加 `var(--_fit-skeleton-bg, <token 派生 fallback>)`；
  修复后重生成 c03 自有明暗基准，并补一条断言独立 Item 计算背景非透明的测试
  （单测 computed style 或 e2e evaluate）。

### MINOR-1：result/icons.ts 内联数据无同步保障（DRY 漂移风险）

内联四图标当前与 icons 包逐字一致，但无机制防止未来 icons 包更新后静默漂移。
建议加一条同步对照单测（测试文件可相对导入 icons 包，与 searchIcon 消费同策略），
最终按 ADR-004§6 由 Lead 协调公开消费路径后移除内联。

### MINOR-2：feat 提交 1ed01df 缺 BREAKING CHANGE 脚注

Result status 收敛（error/404/500 移除）、icon 类型变更、skeleton active 类名变更均属破坏性变更，
文档与迁移表已标注，但按 AGENTS§7 约定 feat 提交正文应含 BREAKING CHANGE 脚注。
后续修复提交可一并补记（不改写历史）。

### MINOR-3：e2e 尺寸断言精度可收紧

`toBeCloseTo(x, 0)`（±0.5px）偏松；实测跨引擎偏差 <0.001px，建议统一收紧到精度 2，
提高对亚像素级回归的敏感度（不阻塞）。

### MINOR-4：skeleton.md 无障碍描述与实现不符

文档 L115 称占位 div 带 `aria-hidden`，实际 `skeleton-item.vue` 仅内层 SVG 有
`aria-hidden`/`focusable=false`，外层 div 未设置。空 div 无内容实际影响极小，
但文档应与实现一致（改文档或补属性二选一）。

### MINOR-5：迁移对照表未披露形态构成与尺寸偏差

- 旧 image 形态 = avatar + 标题段落行；新 image = avatar + 16:9 图块，且忽略 title/paragraph/rows。
- 旧 custom 形态 = text 变体；新 custom = 默认插槽替换。
- SkeletonItem 尺寸偏差：h1 宽 60%→100%、h3 高 18→20、rect 高 80→128、button 80×32→48×36 等。

以上属计划内视觉规范收敛，但对照表宣称「以旧版能力为准」处应如实披露构成/尺寸变化，
避免迁移方误以为像素级等价。建议补记于 C03-report.md 对照表附注。

---

## Lead 决策项

1. **result 图标消费路径**（疑点 1 判决可接受）：按 ADR-004§6 协调声明依赖或生成器注入，
   落地后替换 result/icons.ts 内联；在此之前建议采纳 minor-1 的同步对照单测。
2. MAJOR-1 修复后需重生成 c03 明暗基准；正式接线 app.vue 时整页 gallery 基准漂移由 Lead 统一重生成
   （交付报告 Lead 接线项 1-3 照单执行）。

## 修复后复审范围

仅需：skeleton/style/index.css 变量作用域修复 + 新增可见性测试 + 重生成的 c03 明暗基准 +
（可选）minor 项处置说明；其余门禁与浏览器证据本报告已固化，无需全量重跑。

## 评审结论

**NEEDS_FIXES** —— 修复 MAJOR-1（独立 FitSkeletonItem 不可见）并重生成 c03 基准后可批准合入。
minor 1-5 不阻塞，建议随修复提交顺带处置或留 Lead 排期。