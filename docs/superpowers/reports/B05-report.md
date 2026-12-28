# B05 交付报告 — FitSpace 间距

## 一、任务信息

| 项目     | 内容                                                                                     |
| -------- | ---------------------------------------------------------------------------------------- |
| 任务编号 | B05（FitUI 2.0 Beta.1，基础组件能力补齐）                                                |
| 分支     | `fit2/b05-space`                                                                         |
| worktree | `F:/CodeSpace/FitUI/.worktrees/b05`                                                      |
| 基准 SHA | `ed9df363fe8808db4e58db81b3d35a99ad940f42`（`fit2/b00-integration` 验收 tip，含 B01–B04 合并） |
| 代码提交 | `428beafa2eaa9c9428fa03fc014cb3eb505e2b11`（`feat(space): 新增 FitSpace 间距组件`）      |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 `git log` 与 Captain 最终回复）                    |
| 依据     | `AGENTS.md`、`CREW.md`、ADR-009 §4/§5、`docs/superpowers/tasks/B05.md`、升级方案 §5.1/§5.4 |
| 状态     | `READY_FOR_REVIEW`                                                                       |

## 二、问题复现（TDD 红证据）

B05 目标：新增 `FitSpace` 间距组件（水平 / 垂直方向、预设与数值间距、换行、交叉轴对齐、主轴对齐、分隔符、占满整行），纯布局组件，无弹层；样式只引用 Design Tokens，支持明暗主题与 reduced-motion，并注意 Vapor 编译与插槽渲染。实现前先写失败测试并执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/space/__tests__/space.test.ts` | 组件测试套件失败：`Failed to resolve import "../space.vue"`（`space.vue` 尚未实现；1 failed suite / 0 tests） | 1 | `gate-logs/b05-tdd-red-component.log` |

实现后浏览器验收阶段复现并处理了以下现象（保留日志）：

- Chromium 161 计算样式将 `flex-start` / `flex-end` 序列化为 `flow-start` / `flow-end`；e2e 断言按实际计算值调整（非组件缺陷），定向 e2e 10/10 通过。
- 首轮全量 visual：108 passed / 2 failed，仅 `playground-light.png` / `playground-dark.png` 变化（expected 1440×4129 → actual 1440×4225，+96px = 首页新增 3 个 space 示例链接）；像素证据：light/dark 均 delta 96、diffPixels 45564/45599、diffRatio 0.0077、diffBox minX 24 / minY 2732 / maxX 239 / maxY 4128、shiftChecked 2011680、shiftMismatch 0、bottomMismatch 0；仅更新这两个 playground 基准后全量 visual 110/110 通过。

## 三、根因

1. **缺少间距组件**：既有 39 个 UI 组件无统一间距能力；需要新增 `FitSpace`（方向、间距、换行、对齐、分隔符、占满整行），纯布局、无弹层、无交互状态。
2. **Vapor 插槽渲染**：`useSlots()` 返回 VDOM 类型声明，而 Vapor 插槽函数返回 `Block`（节点 / 片段 / 组件实例 / 数组）；需要将默认插槽结果扁平化为块列表，并通过内部 `defineVaporComponent` 块渲染器渲染，不解析 VNode、不使用 `h()` / `getCurrentInstance()`。
3. **插槽只调用一次**：若在 `computed` 中调用 `slots.default()`，插槽函数同步读取响应式状态时可能触发重算并重复创建 DOM；改为 setup 中调用一次生成块列表，插槽内部响应式更新由 Vapor 自身 effect 驱动。
4. **`fill` 命名冲突**：初版 `fill` 属性与 Vue Vapor 类型推断冲突（`VaporComponent` 可赋值性检查失败）；改名为 `block`，与既有 `FitButton` 的占满整行命名保持一致。
5. **间距尺寸映射**：`size` 支持预设 `sm` / `md` / `lg`（8 / 12 / 16px）与数值像素（写入内联 `--_fit-space-gap: Npx`）；负数钳制为 0，非有限值或非法字符串回退 `'md'`；默认 `'md'`。
6. **对齐默认值**：`align` 缺省时水平方向为 `center`、垂直方向为 `stretch`；`justify` 默认 `start`；`wrap` 对应 `flex-wrap: wrap`；`block` 切换根节点为 `display: flex; width: 100%`（默认 `inline-flex`）。
7. **分隔符**：`split` 属性为字符串（空字符串不渲染），`split` 插槽可自定义内容且优先于属性；分隔符容器带 `aria-hidden="true"`，不进入无障碍树；分隔符仅渲染在顶层插槽块之间，`v-for` 子项由 `gap` 统一提供间距（已在文档与遗留风险中说明）。
8. **子项布局与条件渲染**：子项容器 `.fit-space__item` 使用 `display: contents`，使文本节点、元素、组件与 `v-for` 子项直接参与 flex 布局；条件渲染为空时通过 `:empty` 隐藏空项，并通过 `:has(+ .fit-space__item:empty)` 与 `.fit-space__item:empty + .fit-space__split` 隐藏相邻分隔符，避免多余间距。
9. **样式纪律与无障碍**：组件 CSS 仅引用 Design Tokens（间距、颜色、字体、字号、行高），明暗主题自动适配；根节点为普通 `div`，不添加多余 ARIA 角色；无动画，`prefers-reduced-motion: reduce` 下显式 `transition: none`。
10. **生成产物与断言同步**：新增组件使 UI 组件组 39 → 40、full 注册 57 → 58、样式组 45 → 46；同步 `vapor-plugin.test.ts`、`consumer/styles.test.ts`、`package/style-deps.test.ts`（no-deps 列表加 `space`）、`treeshake/style-consumption.test.ts` 计数断言（仅按新组件更新，未削弱既有断言）。
11. **playground 主题基准变化**：首页索引由 `examples.json` 驱动，新增 3 个 space 示例链接使页面变长 96px；以实际像素 diff 为依据仅更新 `playground-light.png` / `playground-dark.png` 两个基准（其余既有基准零改动）。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `packages/ui/src/space/types.ts`（新增） | `FitSpaceDirection`、`FitSpaceAlign`、`FitSpaceJustify`、`FitSpaceSize`、`FitSpaceProps`（中文 JSDoc）。 |
| `packages/ui/src/space/space.vue`（新增） | Vapor SFC 组件：`defineProps<FitSpaceProps>()`；`defineSlots<{ default?: () => Block; split?: () => Block }>()`；`useSlots()` 断言为 Vapor 块插槽；内部 `BlockRenderer`（`defineVaporComponent`）；`flattenBlocks` 与 setup 内单次调用默认插槽；`resolvedDirection` / `resolvedSize` / `resolvedAlign` / `resolvedJustify` / `hasSplit` / `rootClass` / `rootStyle`；模板 `v-for` 渲染 `.fit-space__item` 与 `.fit-space__split`；无 emits、无 expose。 |
| `packages/ui/src/space/component.meta.ts`（新增） | `name: 'FitSpace'`、`dir: 'space'`、`category: 'basic'`、`description`、`exports: ['FitSpace']`、`docs: 'components/space'`、`examples: ['basic','features','states']`、`status: 'stable'`。 |
| `packages/ui/src/space/index.ts`（新增） | 子路径入口：导入 `./style/index.css`，导出 `FitSpace` 与全部类型。 |
| `packages/ui/src/space/style/index.css`（新增） | 仅引用 Design Tokens；方向、sm/md/lg 间距、wrap/block、align/justify、子项 `display: contents` 与 `:empty`、分隔符、`:has()` 隐藏相邻分隔符、`prefers-reduced-motion` 降级；无硬编码色值。 |
| `packages/ui/src/space/examples/{basic,features,states}.vue`（新增） | basic（水平 / 垂直间距 + DemoPanel props）；features（尺寸映射、换行、五种 align、六种 justify + block、split 属性 / 垂直分隔符 / split 插槽）；states（嵌套、响应式换行、条件渲染与分隔符隐藏、空插槽 / 单子项 / 文本节点 / 自定义分隔符插槽）。 |
| `packages/ui/src/space/__tests__/`（新增） | `space.test.ts` 23 例 + `space-slot-host.vue` + `space-conditional-host.vue` + `space-reactive-host.vue`：默认渲染与类切换、size 预设/数值/边界/非法值、wrap/block、align/justify 全量值、非法运行时值回退、attrs 透传、默认插槽多子项/文本混排/空插槽/单子项/组件子项、条件渲染、v-for、响应式插槽内容、split 属性/动态切换/split 插槽优先级、样式纪律与元数据契约。 |
| `apps/docs/components/space.md`（新增） | 安装导入、基础用法、换行/对齐/分隔符、响应式/嵌套/边界场景、DemoFrame basic/features/states、DemoPanel 7 控件、Props/Events/Slots/Exposes 表、CSS Variables、无障碍、Vue 3.6 Vapor 使用说明、源码链接。 |
| `tests/e2e/components/b05.spec.ts`（新增，5 用例） | 基础水平/垂直间距与尺寸类、尺寸映射/换行/对齐/主轴对齐/分隔符、嵌套/响应式/条件渲染/边界场景、暗色主题真实配色切换、视口内布局与移动端无横向溢出；Chromium desktop-1440 + mobile-390。 |
| `tests/visual/components/b05.spec.ts`（新增，2 基准） | `b05-light.png` / `b05-dark.png`（states 示例明暗）。 |
| `tests/accessibility/components/b05.spec.ts`（新增，8 用例） | basic/features/states × 明暗 + 条件渲染隐藏中间项 × 明暗；axe 零 serious/critical。 |
| `tests/visual/__snapshots__/visual-chromium/b05-{light,dark}.png`（新增） | B05 states 示例明暗视觉基准。 |
| `tests/visual/__snapshots__/visual-chromium/playground-{light,dark}.png` | 因首页新增 3 个 space 示例链接更新（证据见 §2/§7）。 |
| `packages/ui/package.json`、`packages/ui/src/{full,index,style}.ts`、`packages/ui/src/generated/{manifest,docs-nav,examples,whitelist}` | `pnpm build:ui` 生成产物：`./space` 与 `./space/style.css` 子路径 exports、全量注册、根入口导出、样式入口、元数据/导航/示例/白名单。 |
| `tests/{consumer/styles,package/style-deps,treeshake/style-consumption,unit/vite-plugin/vapor-plugin}.test.ts` | 同步组件组 39 → 40、full 57 → 58、样式组 45 → 46、no-deps 列表加 `space` 等生成产物断言。 |
| `gate-logs/b05-*.log`（新增，强制跟踪） | TDD 红证据、各门禁、视觉基准证据与浏览器验收日志（22 个文件）。 |
| `docs/superpowers/reports/B05-report.md`（新增） | 本报告。 |

未修改：`pnpm-lock.yaml`、`pnpm-workspace.yaml`、根配置、公共 tsconfig、`AGENTS.md`、任务卡、`tests/perf/baseline.json`、其他任务 worktree；既有测试仅按新组件更新计数断言，未删除/跳过/削弱断言。

## 五、API 影响

- **新增公开组件**：`FitSpace`（子路径 `@geniusmanyxh/fit-ui/space` 与根入口导出），类型 `FitSpaceDirection`、`FitSpaceAlign`、`FitSpaceJustify`、`FitSpaceSize`、`FitSpaceProps`。
- **Props**：
  - `direction?: 'horizontal' | 'vertical'`，默认 `'horizontal'`。
  - `size?: 'sm' | 'md' | 'lg' | number`，默认 `'md'`；预设对应 8 / 12 / 16px；数值按 px 写入 `--_fit-space-gap`；负数钳制为 0；非有限值或非法字符串回退 `'md'`。
  - `wrap?: boolean`，默认 `false`（`flex-wrap: wrap`）。
  - `align?: 'start' | 'center' | 'end' | 'baseline' | 'stretch'`；缺省时水平方向 `center`、垂直方向 `stretch`。
  - `justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'`，默认 `'start'`。
  - `split?: string`；空字符串不渲染；也可经 `split` 插槽自定义内容（插槽优先）。
  - `block?: boolean`，默认 `false`；为 `true` 时根节点 `display: flex; width: 100%`，否则 `inline-flex`。
- **Slots**：`default`（文本节点、元素、组件或 `v-for` 列表）、`split`（自定义分隔符内容；分隔符容器带 `aria-hidden="true"`）。
- **Events / Exposes**：无。
- **CSS Variables**：公开使用 `--fit-space-8/12/16`、`--fit-color-text-primary`、`--fit-color-text-secondary`、`--fit-text-body-size/line-height`、`--fit-text-aux-size/line-height`、`--fit-font-family`；内部变量 `--_fit-space-gap` 为实现细节，不属于公开 API。
- **生成产物**：`packages/ui/package.json` 新增 `./space` 与 `./space/style.css` 导出；`full.ts` 注册 `FitSpace`；`index.ts` 导出组件与类型；`style.ts` 引入样式；`generated/*` 增加元数据/示例/导航/白名单；UI 组件入口 40 个。
- **无破坏性变更**：既有组件 API、样式、主题令牌与测试断言未削弱；仅按新组件更新计数断言。
- **无新依赖**：锁文件与 workspace catalog 零 diff。
- **行为说明**：
  - 子项容器 `.fit-space__item` 使用 `display: contents`，使插槽内容直接参与 flex 布局；消费者若编写 `.fit-space > *` 选择器会命中该包装容器而非内部内容，应使用 `.fit-space__item > *` 或内部选择器。
  - `split` 仅渲染在顶层插槽块之间；`v-for` 子项由 `gap` 统一提供间距，不在 `v-for` 内部插入分隔符（文档已说明）。
  - 条件渲染为空时通过 `:empty` 与 `:has()` 隐藏空项及相邻分隔符，依赖现代浏览器支持。

## 六、测试命令、结果与退出码

全部在 `F:/CodeSpace/FitUI/.worktrees/b05` 内执行；`test:package`、`test:treeshake`、`test:consumer` 串行执行；浏览器端口使用任务卡 `FIT_TEST_PORT=5405` / `FIT_GALLERY_TEST_PORT=5415`，结束后确认无监听。日志位于 `gate-logs/b05-*.log`（已随代码提交归档）。

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/space/__tests__/space.test.ts`（TDD 红） | 失败：`Failed to resolve import "../space.vue"`（1 failed suite / 0 tests） | 1 | `gate-logs/b05-tdd-red-component.log` |
| `pnpm lint` | 0 warnings / 0 errors（875 文件，96 规则） | 0 | `gate-logs/b05-lint.log` |
| `pnpm format:check` | All matched files use the correct format（1064 文件） | 0 | `gate-logs/b05-format-check.log` |
| `pnpm typecheck` | `vue-tsc --noEmit -p tsconfig.json` 通过 | 0 | `gate-logs/b05-typecheck.log` |
| `pnpm test:unit` | 102 文件 / 1616 用例通过（57.79s；space 23 例） | 0 | `gate-logs/b05-test-unit.log` |
| `pnpm test:coverage` | 102 文件 / 1616 用例通过；All files 98.69% / 94.52% / 99.08% / 99.73%；`space.vue` 100 / 100 / 100 / 100；公共工具 13/13（100%）PASS | 0 | `gate-logs/b05-coverage.log` |
| `pnpm build` | `build:ui` 40 组件 + `build:ai` 6 组件通过 | 0 | `gate-logs/b05-build.log` |
| `pnpm build:ui` | 生成 40 个组件入口并构建完成 | 0 | `gate-logs/b05-build-ui.log` |
| `pnpm test:package` | 11 文件 / 93 用例通过（71.01s；124 个公开示例独立构建 + 严格类型检查通过） | 0 | `gate-logs/b05-test-package.log` |
| `pnpm test:treeshake` | 6 文件 / 37 用例通过（100.86s） | 0 | `gate-logs/b05-test-treeshake.log` |
| `pnpm test:consumer` | 串行 4 段共 35 用例通过（types 9 + styles 14 + examples 4 + size-audit 8） | 0 | `gate-logs/b05-test-consumer.log` |
| `pnpm docs:build` | VitePress 构建成功（4.24s） | 0 | `gate-logs/b05-docs-build.log` |
| `pnpm --filter @fit-apps/docs check:api` | 40 组件，缺页 0，差异 0 条 | 0 | `gate-logs/b05-check-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录：covered 35 / pending 0 / missing 0 | 0 | `gate-logs/b05-check-coverage.log` |
| `FIT_TEST_PORT=5405 FIT_GALLERY_TEST_PORT=5415 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --project=chromium-mobile-390 tests/e2e/components/b05.spec.ts` | 10 passed（5 用例 × 2 视口，16.2s） | 0 | `gate-logs/b05-e2e-chromium.log` |
| `FIT_TEST_PORT=5405 FIT_GALLERY_TEST_PORT=5415 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium tests/accessibility/components/b05.spec.ts` | 8 passed（9.1s） | 0 | `gate-logs/b05-a11y-targeted.log` |
| `FIT_TEST_PORT=5405 FIT_GALLERY_TEST_PORT=5415 pnpm test:visual` | 110 passed（1.5m；含 B05 2 个新基准与 2 个 playground 主题基准） | 0 | `gate-logs/b05-test-visual.log` |
| `FIT_TEST_PORT=5405 FIT_GALLERY_TEST_PORT=5415 pnpm test:a11y` | 353 passed（3.9m；含 B05 8 用例） | 0 | `gate-logs/b05-test-a11y.log` |
| `git diff --check` | 工作区无空白错误（归档的原始门禁日志保留命令输出中的行尾空格，与 B04 一致） | 0 | — |

补充说明：

- 新增测试无 `.skip` / `.todo` / `.only`；各测试日志无 skipped。
- `pnpm test:package` 与 `pnpm test:treeshake` 未并行；`test:consumer` 串行执行。
- 未运行 `pnpm test:perf`（不在 B05 任务卡门禁清单内，且未修改性能基线）；体积证据见 §8。
- 全量 e2e（12 项目）未运行；按任务卡要求执行定向 Chromium（desktop-1440 + mobile-390）。
- 结束后确认 5143 / 5405 / 5415 / 5383 无 LISTENING 进程（仅 TIME_WAIT 残留）。

## 七、浏览器验证

- **环境**：Playwright 1.66.1，Chromium headless shell（本机已安装 chromium-1260）；端口 5405（playground）/ 5415（gallery），运行后已停止并确认无监听。
- **e2e（10/10 通过）**：
  - 基础水平/垂直间距与尺寸类：`space-basic` 具备 `fit-space--horizontal` / `fit-space--md` / `fit-space--align-center` / `fit-space--justify-start`，`column-gap: 12px`、`align-items: center`，3 个按钮且相邻间距 12px；`space-basic-vertical` 具备 `fit-space--vertical` / `fit-space--sm` / `fit-space--align-stretch`，`row-gap: 8px`，3 个按钮且相邻间距 8px。
  - 尺寸映射、换行、对齐、主轴对齐与分隔符：sm/md/lg/数值列间距分别为 8/12/16/24px；`wrap` 具备 `is-wrap` 与 `flex-wrap: wrap`，6 个标签换行（末项 y 大于首项 y）；五种 align 计算值正确（Chromium 161 为 `flow-start` / `center` / `flow-end` / `baseline` / `stretch`），center 行三个盒子垂直中心一致；六种 justify 配合 `block` 计算值正确且 `space-features-justify-between` 宽度 > 200px；split 示例 3 个标签 + 2 个分隔符，分隔符文本 `/`、`aria-hidden="true"`、颜色 `rgb(82, 101, 99)`、标签与分隔符间距各 8px；垂直分隔符 `row-gap: 8px`、文本 `·`；split 插槽示例 2 个自定义分隔符。
  - 嵌套、响应式、条件渲染与边界场景：嵌套垂直容器 `row-gap: 12px`、3 行，首行水平容器含 3 个标签；响应式容器 `is-wrap`、6 个标签换行、宽度 ≤ 320px；条件渲染点击切换后中间项 `:empty` 为 true、相邻两个分隔符隐藏、可见标签 2 个且间距 8px，再次点击恢复；空插槽 0 子项 / 0 分隔符；单子项 1 子项 / 0 分隔符；文本节点示例 3 子项（文本一 / 徽标 / 文本二）+ 2 个分隔符 `·`；自定义分隔符插槽 2 个自定义分隔符。
  - 暗色主题：`.fit-config-provider` `data-fit-theme="dark"`，根节点颜色 `rgb(232, 239, 238)` 与亮色 `rgb(24, 35, 34)` 不同；分隔符颜色暗色 `rgb(161, 177, 175)` 与亮色 `rgb(82, 101, 99)` 不同。
  - 视口与移动端：states / features 示例不超出视口，响应式容器宽度不超出视口，切换按钮高度 ≥ 24px，页面无横向溢出（`scrollWidth - clientWidth ≤ 1`）。
- **视觉（110/110 通过）**：
  - 新增基准：`tests/visual/__snapshots__/visual-chromium/b05-light.png`、`b05-dark.png`（已查看确认嵌套、响应式换行、条件渲染与边界场景明暗配色正确）。
  - 更新基准：`playground-light.png` / `playground-dark.png`（首页新增 `core/space/{basic,features,states}` 3 个链接，尺寸 1440×4129 → 1440×4225，+96px = 3 × 32px；像素证据：light/dark 均 delta 96、diffPixels 45564/45599、diffRatio 0.0077、diffBox minX 24 / minY 2732 / maxX 239 / maxY 4128、shiftChecked 2011680、shiftMismatch 0、bottomMismatch 0；`gate-logs/b05-visual-theme-baseline-update.log` 记录再生成，明暗差异像素 6084000；仅更新这两个 playground 基准，其余既有基准零改动）。
- **无障碍（353/353 通过）**：B05 定向 8 用例（basic/features/states × 明暗、条件渲染隐藏中间项 × 明暗）axe 零 serious/critical；全量 a11y 353 用例通过。
- **截图**：视觉基准 PNG 即浏览器截图证据，位于 `tests/visual/__snapshots__/visual-chromium/`；e2e 失败 trace 已清理，不提交 `test-results/`。

## 八、性能与体积

- **构建产物**（`pnpm build` 后 `packages/ui/dist/`）：
  - `space-CxWR1VoH.js`：3,438 B raw / 1,230 B gzip（组件逻辑，无图标依赖）。
  - `space/style.css`：2,390 B raw / 889 B gzip。
  - `space/index.js`：97 B raw（仅导出与样式导入）。
  - `dist/style-deps.json`：`space` 的 `direct: []`（无组件样式依赖），`styles: ['space']`。
- **Tree Shaking**：`test:treeshake` 6 文件 / 37 用例通过；`test:consumer` 的 `size-audit` 8 用例通过（未修改体积基线）。
- **性能基线**：未修改 `tests/perf/baseline.json`；`pnpm test:perf` 不在 B05 门禁清单内，未执行。
- **构建幂等**：`pnpm build` 后生成产物与提交内容一致，无额外 diff；`pnpm build:ui` 生成 40 个组件入口。

## 九、两轮评审发现与修复

### 第一轮：需求符合性

1. **发现**：初版 `fill` 属性与 Vue Vapor 类型推断冲突（`VaporComponent` 可赋值性检查失败）。
   **修复**：改名为 `block`，与既有 `FitButton` 的占满整行命名保持一致；同步类型、样式、示例、文档、单测与 e2e。
2. **发现**：`useSlots()` 返回 VDOM 类型声明，默认插槽实际返回 Vapor `Block`，直接调用无法通过类型检查且不能用 VNode 解析。
   **修复**：将 `slots` 断言为 `{ default?: () => Block; split?: () => Block }`，内部通过 `defineVaporComponent` 的 `BlockRenderer` 渲染块，不解析 VNode；单测覆盖元素、文本节点、组件子项、条件渲染与 `v-for`。
3. **发现**：复核 `size` 默认值需显式声明并与文档一致，避免 `check:api` 默认值差异。
   **修复**：恢复 `size: sizeProp = 'md'`；文档 Props 默认值 `'md'`；`check:api` 40 组件 0 差异。
4. **发现**：Chromium 161 计算样式将 `flex-start` / `flex-end` 序列化为 `flow-start` / `flow-end`，e2e 初版断言与实际计算值不符。
   **修复**：e2e 按实际计算值断言；定向 e2e 10/10 通过。
5. **发现**：首轮全量 visual 中 `playground-light.png` / `playground-dark.png` 因首页新增 3 个 space 示例链接而变化（1440×4129 → 1440×4225，+96px；差异区域行 2732–4128、列 24–239；公共区域差异像素 45564 / 45599；下移 96px 后逐像素一致，底部 96 行一致）。
   **修复**：确认实际截图仅新增 3 条示例链接及其下方位移后，以 `--update-snapshots` 仅更新两个 playground 主题基准并记录日志；全量 visual 110/110 通过；未触碰其他既有基准。
6. **发现**：文档需与实现一致（Props/Events/Slots/Exposes/CSS Variables/无障碍/Vapor 说明）。
   **修复**：补齐 `apps/docs/components/space.md` 全部表格与说明；`check:api` 40 组件 0 差异；`check:coverage` 35 目录 covered 35 / pending 0 / missing 0。

### 第二轮：工程质量

1. **发现**：`blocks` 初版为 `computed(() => flattenBlocks(slots.default?.()))`；若插槽函数同步读取响应式状态，computed 失效重算可能重复调用插槽并创建重复 DOM。
   **修复**：改为 setup 中调用一次 `const blocks = flattenBlocks(slots.default?.())`；新增 `space-reactive-host.vue` 与单测「响应式插槽内容：父级 props 更新时子项不重复且内容同步」（按钮 disabled/文本、span 文本/title 更新，子项数保持 2、分隔符保持 1）；space 单测 23 例通过。
2. **发现**：生成的 `space.vue.d.ts` 初版仅声明 `split` 插槽，缺少 `default` 插槽（默认插槽经 `useSlots()` 访问，模板未写 `<slot>`）。
   **修复**：增加 `defineSlots<{ default?: () => Block; split?: () => Block }>()`；重新构建后 `space.vue.d.ts` 的 `__VLS_Slots` 同时声明 `default` 与 `split` 且返回 `Block`；`typecheck`、`test:package`、`test:consumer` 严格类型检查通过。
3. **发现**：运行时非法值（非法 `size` 字符串、非法 `direction` / `align` / `justify`）缺少显式回归用例。
   **修复**：补充 `size: 'xl'` 回退 `md` 与非法 `direction` / `align` / `justify` 回退默认的断言；space 单测 23 例通过。
4. **复核**：空文本节点 `:empty` 行为（jsdom 验证空文本节点仍匹配 `:empty`，不会留下多余分隔符；空白文本节点由 Vapor 编译器压缩）；条件渲染隐藏中间项时 `:empty` 与 `:has()` 隐藏相邻分隔符（单测 + e2e + a11y 覆盖）。
5. **复核**：`split` 与 `v-for` 组合——分隔符仅渲染在顶层插槽块之间，`v-for` 子项由 `gap` 提供间距；已在文档与 §10 遗留风险中如实说明，单测断言 `v-for` 子项渲染在同一个插槽块内。
6. **复核**：`BlockRenderer` 在 setup 内按实例定义，与既有 `breadcrumb.vue` 的 `defineVaporComponent` 模式一致，无额外问题；`split` 插槽存在但渲染为空时会保留空分隔符容器（边缘情况，见 §10）。
7. **复核**：`pnpm build` 后生成产物无额外 diff；5143 / 5405 / 5415 / 5383 无 LISTENING 进程；原始门禁日志已归档。
8. **复核**：最终复跑 `pnpm lint`（875 文件 0/0）、`pnpm format:check`（1064 文件）、`pnpm typecheck`、`pnpm test:unit`（102/1616）、`pnpm test:coverage`（102/1616，`space.vue` 100/100/100/100，公共工具 100%）、`pnpm build`（40+6）、`pnpm build:ui`（40）、`pnpm test:package`（11/93）、`pnpm test:treeshake`（6/37）、`pnpm test:consumer`（35）、`pnpm docs:build`（4.24s）、`check:api`（40 组件 0 差异）、`check:coverage`（35/35）、定向 Chromium e2e（10/10）、定向 a11y（8/8）、`pnpm test:visual`（110/110）、`pnpm test:a11y`（353/353），全部退出码 0；`git diff --check` 工作区无空白错误。

## 十、遗留风险

1. **`split` 与 `v-for`**：分隔符仅渲染在顶层插槽块之间；`v-for` 列表子项由 `gap` 统一提供间距，不在 `v-for` 内部插入分隔符。若业务需要逐项分隔符，需显式包裹每个子项或后续扩展实现。
2. **空 `split` 插槽**：`split` 插槽存在但渲染为空时仍会生成空分隔符容器（占用 gap）；属边缘情况，未做内容探测（避免重复渲染插槽）。
3. **`:empty` / `:has()` 与 `display: contents`**：条件渲染空项隐藏依赖现代浏览器对 `:empty` / `:has()` 的支持；`display: contents` 包装容器使 `.fit-space > *` 命中包装容器而非内部内容，消费者样式应使用 `.fit-space__item > *` 或内部选择器。
4. **分隔符无障碍语义**：分隔符容器固定 `aria-hidden="true"`，装饰性分隔符不会被屏幕阅读器朗读；若 `split` 插槽放入有意义的交互内容，也会被隐藏，应仅用于装饰性分隔符。
5. **全量 e2e 未执行**：按任务卡要求仅执行定向 Chromium（desktop-1440 + mobile-390）；Firefox / WebKit 与 tablet / laptop 视口未跑，Lead 集成阶段可在 `pnpm verify` 中覆盖。
6. **性能基线未跑**：`pnpm test:perf` 不在 B05 门禁清单内，未修改 `tests/perf/baseline.json`；如需性能回归证据由 Lead 在集成环境执行。
7. **视觉基准平台**：B05 2 个新基准与 playground 主题基准在 Windows Chromium 生成；仓库既有基准同为跨平台无后缀命名，若 CI 字体渲染差异导致像素比超阈值，需在 CI 环境复核（`maxDiffPixelRatio=0.002`）。
8. **playground 主题基准更新**：`playground-light/dark.png` 因首页示例链接增加而更新；若其他并行任务也新增示例，集成时可能再次需要合并更新该基准（属预期变化，非组件视觉回归）。
9. **原始门禁日志行尾空格**：归档的 `gate-logs/b05-*.log` 保留命令输出原貌（覆盖率表格对齐空格、空行等），与 B04 归档日志一致；工作区 `git diff --check` 退出码 0。
10. **未推送 / 未合并**：所有提交仅在本地分支 `fit2/b05-space`，未 push、未合并、未发布、未打 tag；由 Captain 集成。

## 十一、提交记录

| SHA | 提交 |
| --- | --- |
| `428beaf`（`428beafa2eaa9c9428fa03fc014cb3eb505e2b11`） | `feat(space): 新增 FitSpace 间距组件`（组件、类型、元数据、样式、示例、文档、生成产物、单测、e2e/visual/a11y、视觉基准、断言同步、门禁日志） |
| 本报告提交（分支 tip） | `docs(report): 添加 B05 交付报告` |

## 十二、状态

`READY_FOR_REVIEW`

- 已完成：`FitSpace` 组件与类型、元数据、样式、示例、文档、生成产物、单测（23 例）、e2e（10 例）、视觉（2 基准 + playground 主题基准更新）、a11y（8 例 + 全量 353）、两轮评审与修复、全部门禁通过。
- 待 Captain 决策/执行：审阅报告与 diff；合并 `fit2/b05-space` 到集成分支（本任务未合并、未推送、未发布、未打 tag）；确认 `split` 仅作用于顶层插槽块（`v-for` 子项仅 gap）是否符合预期，或安排后续增强。
