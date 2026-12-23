# C01 交付报告 — 基础按钮与图标样板（设计参考冻结件）

## 任务信息

| 项              | 值                                            |
| --------------- | --------------------------------------------- |
| 任务卡          | `docs/superpowers/tasks/C01.md`               |
| 分支 / worktree | `fit2/c01-button` / `.worktrees/c01`          |
| 基准提交        | `beb3c80`（fit2/integration 阶段 2 启动提交） |
| 最终提交        | 见下文提交记录（HEAD）                        |
| 端口            | dev 5104 / test 5314 / gallery_test 5324      |
| 状态            | **READY_FOR_REVIEW**                          |

## 完成内容

1. **FitButton + FitButtonGroup**（`v2/packages/ui/src/button/`）
   - 变体 solid/outline/soft/ghost/text × 语义色 primary/neutral/success/warning/danger/info；
     默认 neutral/outline/md，原生 `type="button"`。
   - 尺寸 sm/md/lg = 28/36/44px；生效值优先级：显式 props > ButtonGroup 上下文 >
     ConfigProvider（仅 size）> 默认。
   - loading（`aria-busy`/`aria-disabled`、spinner 替换图标插槽、保持可聚焦、阻断点击）、
     disabled（原生属性）、block、dashed、图标插槽（`aria-hidden`）。
   - `defineExpose({ focus, blur })`；focus-visible 2px 焦点环外偏移 2px；
     hover/active 状态色经 `color-mix` 从语义变量派生，零硬编码色值。
   - ButtonGroup：`role="group"`，size/color/variant/disabled 上下文继承，
     相邻描边合并 1px 边框、两端圆角。
2. **FitIcon**（`v2/packages/ui/src/icon/`）
   - 单图标对象 `icon` 优先；字符串 `name` 仅解析显式注册表
     （`registerIcons`/`getRegisteredIcon`，未注册开发期告警，不静默回退）。
   - size 14/16/20/24（默认 16，`data-size` → `--fit-icon-size-*`）；currentColor 继承。
   - `label` → `role="img"` + `aria-label`；缺省装饰性 `aria-hidden="true"`；`focusable="false"`。
   - SVG body 白名单清洗（sanitize.ts），禁止未处理外部 HTML。
3. **FitDivider**（`v2/packages/ui/src/divider/`）
   - horizontal/vertical × solid/dashed/dotted；水平文字插槽 + left/center/right 位置；
     垂直忽略文字并标注 `aria-orientation="vertical"`；`role="separator"`。
4. **@fit-internal/icons**（`v2/packages/icons/`）
   - 22 个图标（≥12 达标），零依赖纯 ESM SVG 数据模块，统一 `0 0 24 24` viewBox、
     2px 线宽、round 端点；`./icons/*` 子路径按需导出，无全量默认入口，图标不进全局 CSS。
5. 每组件齐备 `component.meta.ts`（ADR-002）、`style/index.css`（.fit- 前缀、--fit- 变量、
   明暗语义）、vapor `examples/`（button basic/variants/sizes/loading/group，icon/divider basic）、
   `__tests__/` 单测（mountVapor）。
6. **画廊**（`v2/tests/fixtures/component-gallery/src/app.vue`）：
   Button 变体×语义色矩阵、尺寸/图标插槽、交互状态（计数/禁用/loading 切换）、
   ButtonGroup 继承、Icon 尺寸/label/注册表/图标集、Divider 全形态；
   主题切换控件 `data-testid="gallery-theme-toggle"`，初始主题读 URL `?theme=`。
7. **浏览器验证**：`tests/{e2e,accessibility,visual}/components/gallery.spec.ts` 三套
   （baseURL 覆盖画廊端口，helpers 相对导入 internal/testing barrel）。
8. **文档页**：`v2/apps/docs/components/{button,icon,divider}.md`，覆盖计划 9.6 全部验收项，
   DemoFrame/DemoPanel 按 ADR-003 第 3 节冻结契约编写。
9. 生成器再生 ui 入口/样式/resolver/vite 产物；build:ui、test:package、test:treeshake 通过。

## 测试证据（两轮自检）

### 第一轮（组件实现阶段，TDD）

- 单测：button 13、icon 15、divider 5、icons 4，全绿（先红后绿）。
- `node internal/generators/bin/generate.mjs ui` 幂等再生；`pnpm build:ui` 成功。
- `pnpm test:package` 48/48；`pnpm test:treeshake` 8/8
  （场景 5：单图标 check 在、close 零残留；主题标记仅 1 次）。

### 第二轮（浏览器验收与终检，本阶段）

- 单测全量：**124/124 通过**（含新增 focus/blur expose 回归）。
- 覆盖率（v8，`pnpm test:coverage`）：
  - button 目录：Stmts 100 / Branch 92.59 / Funcs 100 / Lines 100；
  - icon、divider 目录与 icons 全部模块：四项 100%。
  - 全局阈值未达（67.68% lines）：由禁改基线 `packages/ai`（0%）、D01 进行中的
    `shared/demo-protocol`（0%）、生成产物/resolver/vite 插件（由 test:package 覆盖）
    与 CSS 文件计入所致，属基线遗留，详见偏差 3。
- CSS 修复后复跑：`pnpm build:ui`、`pnpm test:package` 48/48、`pnpm test:treeshake` 8/8 全绿。
- 门禁：oxlint 本任务目录 0 警告 0 错误；`oxfmt --check` 本任务目录全过；
  `pnpm typecheck`（vue-tsc）exit 0。

## 浏览器验证结果（真实浏览器，沙箱外，FIT_TEST_PORT=5314 FIT_GALLERY_TEST_PORT=5324）

| 套件               | 结果        | 说明                                                                                                                                                                                                                                                           |
| ------------------ | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test:e2e`    | **132/132** | 3 浏览器（Chromium/Firefox/WebKit）× 4 视口；含点击计数、键盘 Enter+Space、disabled 阻断、loading aria/spinner/合成 click 阻断、主题切换（属性+真实配色变化）、URL ?theme=dark 初始暗色、图标对象/注册表/label/尺寸、尺寸档位 28/36/44、分组继承、Divider 语义 |
| `pnpm test:a11y`   | **5/5**     | 画廊 light+dark axe 零 serious/critical；primary solid 对比度 WCAG AA 通过                                                                                                                                                                                     |
| `pnpm test:visual` | **4/4**     | gallery-light/gallery-dark 基准（--update-snapshots 生成后复跑验证稳定）                                                                                                                                                                                       |

**a11y 首轮发现并修复的真实缺陷**：light 主题 soft 变体 success（4.27:1）与
warning（4.25:1）低于 AA 4.5:1。修复：soft 前景向 `--fit-color-text-primary` 收敛 20%
（`color-mix`），常态与 hover/active 背景下均 ≥4.5:1（提交 24cf744），复跑全绿。

## 设计参考（供后续组件任务引用，验收后由 Lead 冻结）

1. **目录与接线**：标准目录（index/vue/types/meta/style/examples/`__tests__`）；
   全局入口一律经生成器再生，禁手写；meta 契约见 ADR-002 与 button/component.meta.ts。
2. **类名契约**：块 `.fit-<comp>`，修饰 `.fit-<comp>--{color|variant|size|direction|lineStyle}`，
   状态 `is-*`（is-loading/is-block/is-dashed/is-with-text），元素 `__icon/__spinner/__text`。
3. **尺寸与控件**：`--fit-control-height-sm/md/lg` = 28/36/44；默认 md；
   size 回退链 props > 分组上下文 > ConfigProvider > 默认。
4. **配色纪律**：只引用语义 token（`--fit-color-*`），禁硬编码；交互态用
   `color-mix` 派生（hover 85%/active 70%）：success/warning/danger/info 向
   `var(--fit-color-text-primary)` 收敛，neutral 基色（text-primary）反向向
   `var(--fit-color-bg-surface)` 收敛（用于 solid 反转配色，见
   button/style/index.css L8-19）；
   浅色底变体（soft 类）前景须向文字主色收敛（本样板 20%）以保证 AA——
   后续组件凡 12% 量级浅色底 + 语义色前景一律套用此规则并用 axe 验证。
5. **焦点**：`:focus-visible` outline `var(--fit-focus-ring-width)`（2px）+
   offset `var(--fit-focus-ring-offset)`（2px），颜色随语义色。
6. **图标消费**：`@fit-internal/icons/<name>` 单模块按需导入（**仅限仓库内部**：
   该包 private 未发布，外部消费者须自备 `FitIconData` 对象），命名 `<name>Icon`
   小写驼峰 + Icon 后缀；组件源码/examples 不 import icons 包（examples 内联对象）；
   字符串名必须显式 registerIcons。
7. **Vapor 陷阱（必须遵守）**：
   - boolean prop 需分组回退时显式 `default: undefined` 绕过 Vue Boolean casting
     （button.vue 有回归测试）；
   - Vapor 模板 ref 在 post-render 队列写入，依赖 ref 的 watchEffect 须
     `{ flush: 'sync' }`（icon.vue），否则首帧空白；
   - inject 前用 `hasInjectionContext()` 守卫；禁 h()/VNode/getCurrentInstance。
8. **测试接线**：单测 mountVapor 相对路径导入；浏览器 spec 于 components/ 子目录
   `test.use({ baseURL: 画廊端口 })`，helpers 相对导入
   `internal/testing/src/playwright/index`；视觉基准经 URL `?theme=` 初始化 +
   `stabilizeForVisual` 同步 html 属性。
9. **无障碍基线**：原生元素优先（button/separator）；loading 用 aria-disabled 而非原生
   disabled（保持可聚焦）；装饰性内容 aria-hidden；纯图标按钮必须 aria-label。

## 偏差与说明

1. **`v2/packages/ui/package.json` 出现在提交 2424f3a**：不在 allowed_paths 字面清单，
   但它是 **internal/build 构建管线的 exports 同步产物**（`v2/internal/build/src/index.ts`
   第 204-243 行：`build:ui` 时写入 dev→src / publishConfig→dist 并校验），生成器本身
   不写 package.json；非手写修改，build:ui 幂等复跑后工作区干净。
   （初版报告误写为"生成器产物"，经 Lead 核实后更正措辞。）
2. **`pnpm format:check` 全仓失败**：基线遗留 `packages/ai/src/full.ts` 与
   `packages/ai/src/generated/whitelist.ts` 格式不符（禁改路径，integration 分支
   a415a95 已修复，合并后自然消解）。初版交付时另有本任务 3 个文档页
   （apps/docs/components/{button,icon,divider}.md）格式不符——当时仅对组件/测试目录
   跑了 `oxfmt --check`，未覆盖文档页，报告"本任务目录全过"声明不准确；
   经 Lead 复跑发现后，已用 `pnpm exec oxfmt` 写入模式修复（仅 Markdown 表格
   对齐填充，无语义变化），现 format:check 只剩上述 2 个基线文件失败。
3. **`pnpm test:coverage` 全局阈值失败**：124/124 测试全过；本任务四组件行/函数/语句
   覆盖 100%（button 分支 92.59%）。全局数字被禁改的 packages/ai（0%）、D01 进行中的
   shared/demo-protocol（0%）、生成产物与 vite 插件（由 test:package 集成覆盖）及
   CSS 文件拉低，属基线遗留，非本任务引入。
4. **视觉快照位置**：冻结的 playwright 配置 snapshotPathTemplate 将快照落盘于
   `tests/visual/__snapshots__/visual-chromium/gallery-{light,dark}.png`，在
   allowed_paths 所列 `tests/visual/components/` 之外；仅新增文件，未触碰 D02 既有基准。
5. **画廊图标经相对路径消费**：画廊 package.json 未声明 @fit-internal/icons 依赖且
   锁文件冻结，故 app.vue 以相对路径按需导入单图标模块（与单测同策略），仍满足
   禁止全量导入约束。
6. **DemoPanel 实时调试待联调**：页面按 ADR-003 冻结契约编写；playground 侧
   `demo:update-props` 由 D01/D02 并行实现中，渲染联调按任务卡约定由 Lead 合并后验收。

## Lead 核验与修复

Lead 已对 tip `cfee425` 完成全部门禁复跑，结果全部通过：

| 检查                    | 结果                         |
| ----------------------- | ---------------------------- |
| unit                    | 124/124                      |
| lint（oxlint）          | 0 警告 / 0 错误              |
| typecheck（vue-tsc）    | ✓                            |
| build:ui                | ✓（4 组件）                  |
| test:package            | 48/48                        |
| test:treeshake          | 8/8                          |
| e2e（沙箱外 5314/5324） | 132/132（3 浏览器 × 4 视口） |
| a11y                    | 5/5                          |
| visual                  | 4/4                          |

Lead 发现两处报告问题，本次修复：

1. **3 个文档页格式不符**：`pnpm format:check` 实报 5 个文件（2 个基线 + 3 个本任务
   md 页），与初版偏差 2 声明不符。已在 v2/ 内运行
   `pnpm exec oxfmt apps/docs/components/button.md apps/docs/components/divider.md apps/docs/components/icon.md`
   写入修复；逐一检查 diff（64 insertions / 64 deletions，完全对称），改动全部为
   Markdown 表格列宽对齐填充，DemoFrame/DemoPanel 代码块、props 表格内容、
   计划 9.6 章节结构均完整保留，无任何语义变化。
   修复后 format:check 输出摘要：`Format issues found in above 2 files`
   （仅 packages/ai/src/full.ts、packages/ai/src/generated/whitelist.ts，
   242 文件检查，170ms），只剩禁改基线文件。
2. **偏差 1 措辞更正**：ui/package.json 的 exports 同步来自 internal/build 构建管线
   （internal/build/src/index.ts 第 204-243 行），非生成器；偏差实质不变。

本次修复仅触碰 3 个 md 文档页与本报告，未运行 playwright/vitest/build 等
（Lead 已完成全部复跑，md 格式修复不影响其行为），未 push、未 merge、未重生成视觉基准。

## 评审 minor 修复（ACCEPTED 后，评审报告 C01-review.md）

两轮独立评审结论 ACCEPTED（01b3541 + 325eec2），3 项 minor 修复如下：

1. **minor-1（报告措辞）**：设计参考第 4 条原写 "active 75%" 且混合方向表述不完整。
   经对照 button/style/index.css 核实：hover 85% / active **70%**（L10-19、L51-78）；
   success/warning/danger/info 向 `--fit-color-text-primary` 收敛，neutral 基色
   （text-primary）反向向 `--fit-color-bg-surface` 收敛（L8-19，用于 solid 反转配色）。
   已修正措辞，CSS 未动（70% 为已验收视觉基准现状）。
2. **minor-2（代码，提交 c9ffd81，最终实现 50a4785）**：icon/registry.ts
   `getRegisteredIcon` 的 console.warn 加 `import.meta.env.DEV` 守卫（生产静默）；
   既有告警单测不受影响（vitest DEV=true），新增单测以 `vi.stubEnv('DEV', false)`
   验证生产静默返回 undefined 且不告警，实测通过（全量单测 125/125）。
   实现要点（50a4785 修正）：必须使用规范 `import.meta.env.DEV` 成员表达式——
   vitest 仅对该精确形式做运行时 env 注入，`(import.meta as ...).env` 断言转译后
   绕过注入会使 stubEnv 单测失效（中间版本实证）；tsconfig.build.json（d.ts 产出）
   不含 vite/client 类型，裸写法会报 TS2339，故在 registry.ts 顶部补
   `/// <reference types="vite/client" />`（已验证该引用不泄漏进产出的 d.ts，
   不强制消费者具备 vite 类型；未改任何公共配置）。
3. **minor-3（文档）**：icon.md 原指导消费者 `import ... from '@fit-internal/icons/check'`，
   但该包 `private: true` 未发布（packages/icons/package.json L4），外部无法安装。
   契约依据：计划 6.5（FitIcon 接收单个图标对象、显式注册表、禁全量导入）、
   任务卡 C01 第 4 条与 ADR-003 第 7 节（icons 为内部数据包）；各契约均**未定义
   公开图标数据消费路径**（ui 包 exports 亦无 ./icons 子路径）。文档已改为契约内
   公开方式：消费者自备 `FitIconData` 对象（`{ viewBox, body }`）经 `icon` prop 或
   `registerIcons` 消费，并如实说明内部包未发布现状。
   **遗留决策项（提请 Lead）**：是否发布公开图标数据集（独立公开包或 ui 包
   ./icons 子路径导出）待后续决策，本任务未自创 API、未改包发布配置。

修复后门禁复跑（v2/ 内，全部测于最终代码 50a4785；浏览器套件沙箱外串行，
端口按 internal/testing playwright 配置默认 5303，未改配置、未重生成基准）：

| 检查         | 结果                                                                        |
| ------------ | --------------------------------------------------------------------------- |
| test:unit    | 125/125（14 文件，含新增生产静默单测）                                      |
| lint         | 0 警告 / 0 错误（181 文件）                                                 |
| typecheck    | ✓                                                                           |
| format:check | 仅剩 packages/ai/src/full.ts、generated/whitelist.ts 两基线文件（242 文件） |
| test:e2e     | 132/132（5.1m）                                                             |
| test:a11y    | 5/5（25.0s）                                                                |
| test:visual  | 4/4（26.5s）                                                                |

## 提交记录（beb3c80..HEAD）

| SHA        | 说明                                                                               |
| ---------- | ---------------------------------------------------------------------------------- |
| 3020a44    | feat(icons): 新增 @fit-internal/icons 独立 ESM SVG 数据包（22 个统一线宽图标）     |
| f291a9a    | feat(ui): 新增 FitButton/FitButtonGroup 纯 Vapor 样板                              |
| 0e591c8    | feat(ui): 新增 FitIcon 纯 Vapor 样板                                               |
| f69cb03    | feat(ui): 新增 FitDivider 纯 Vapor 样板                                            |
| 2424f3a    | chore(ui): 生成器再生入口/样式/resolver/vite 产物                                  |
| 24cf744    | fix(ui): soft 变体前景向文字主色收敛 20% 修复 WCAG AA 对比度                       |
| a1f391b    | feat(test): 画廊样板矩阵与 e2e/a11y/visual 三套浏览器验收                          |
| 23909d8    | docs(ui): button/icon/divider 文档页（计划 9.6 模板与冻结演示契约）                |
| c558259    | test(ui): 补充 FitButton focus/blur expose 单测（测试宿主 SFC）                    |
| cfee425    | docs(superpowers): C01 交付报告（两轮自检/浏览器验收/设计参考/偏差说明）           |
| 08109ba    | style(docs): oxfmt 格式化 button/icon/divider 文档页并修正交付报告偏差措辞         |
| c9ffd81    | fix(ui): FitIcon 未注册告警加 DEV 守卫并补生产静默单测（评审 minor-2）             |
| 4564693    | docs(ui): icon.md 改为公开消费方式并修正报告 minor-1 措辞与遗留决策项              |
| 50a4785    | fix(ui): 修正 FitIcon DEV 守卫为规范 import.meta.env 语法并补 vite/client 类型引用 |
| 617c847    | docs(superpowers): 报告 minor-2 补充最终实现要点与提交记录                         |
| （本提交） | docs(superpowers): 门禁表更新为最终代码实测数字（浏览器套件复跑确认）              |

注：全部门禁已在最终代码 50a4785 上独立复验通过。e2e 首轮因与并发实例的
浏览器运行争用端口出现 3 条 firefox 用例 flaky（重试后通过，129 passed），
端口释放后干净复跑 132/132；另经 `vue-tsc -p tsconfig.build.json --noEmit`
验证构建类型通过，且产出 d.ts 不含三斜线类型引用。

未 push、未 merge，等待 Lead 评审与串行合并。

**READY_FOR_REVIEW**
