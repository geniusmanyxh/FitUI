# C06 交付报告 — 浮层类组件（Dialog / Drawer / Loading）

## 任务信息

| 项              | 值                                             |
| --------------- | ---------------------------------------------- |
| 任务卡          | `docs/superpowers/tasks/C06.md`                |
| 分支 / worktree | `fit2/c06-overlay` / `.worktrees/c06`          |
| 基准提交        | `09cfc86`（fit2/integration 阶段 3B 启动提交） |
| 最终提交        | 见下文提交记录（HEAD）                         |
| 端口            | dev 5111 / test 5331 / gallery_test 5341       |
| 状态            | **交付完成，待 Lead 评审合并**                 |

## 完成内容

1. **FitDialog**（`v2/packages/ui/src/dialog/`，FModal 迁移）
   - `v-model:open` 显隐；title/width/top/center/fullscreen、draggable（header 拖拽）；
     遮罩点击（`closeOnClickOverlay`）与 ESC（`closeOnPressEscape`）关闭；
     `beforeClose` 同步/Promise 拦截；`destroyOnClose` 关闭销毁正文（默认保留）；
     title/default/footer 插槽 + showHeader/showFooter/closable 开关。
   - `role="dialog"` + `aria-modal="true"` + `aria-labelledby` 关联标题（稳定 ID 经
     `nextOverlayId`，禁实例 UID）；**焦点圈定（Tab/Shift+Tab 循环）+ 打开聚焦面板 +
     关闭还原触发元素**（`useFocusTrap`）。
   - Teleport body + 根节点绑定 `useConfig().teleportProps`（嵌套 Provider 暗色浮层）；
     `teleport=false` 内联渲染 `is-inline`（不绑主题、不抢焦点）；z-index 经冻结
     `overlay/nextZIndex()`；滚动锁经冻结 `overlay/useScrollLock()`（计数锁）。
2. **FitDrawer**（`v2/packages/ui/src/drawer/`，FDrawer 迁移）
   - `v-model:open`、position left/right/top/bottom 四方向贴边、size sm(300)/md(500)/
     lg(700) 档位与数字自定义 px；mask/maskClosable/closable/showFooter、
     header/footer 插槽、beforeClose/destroyOnClose/teleport 同 Dialog 契约。
   - 焦点管理/ESC 顶层栈/滚动锁/主题继承与 Dialog 共享 `dialog/use-overlay.ts`
     （nextOverlayId / useEscapeStack / useFocusTrap）；嵌套 Drawer/Dialog 层级递增。
3. **FitLoading + vLoading**（`v2/packages/ui/src/loading/`，FLoading 迁移，ADR-005 第 4 节双形态）
   - 组件：spin/pulse/dots 指示器 × sm/md/lg 尺寸 + text 文案；独立形态 /
     default 插槽覆盖容器形态（业务内容保留）/ fullscreen 全屏遮罩
     （Teleport body + nextZIndex + teleportProps 主题继承 + lock 计数滚动锁）。
   - `vLoading` **Vapor 函数指令** `(el, value?: () => boolean, arg?, modifiers?) => cleanup`：
     内部自建 `watchEffect` 读取 `value()` 响应式挂/卸遮罩；宿主补 `position:relative`
     （已定位宿主保留原值）+ `aria-busy`，卸载还原；`fullscreen` 修饰符挂 body +
     nextZIndex + 滚动锁 + 主题继承；cleanup 停止 effect、移除附加 DOM、释放锁。
     无 value 恒激活；**无 VDOM 对象式钩子**。单测经真实模板编译（directive-host.vue）验证。
4. **浮层集成验证**（本任务独有验收，见下文专节）：overlay 冻结模块只读消费，
   接口敷用，无需 ADR 补记。
5. 每组件齐备 `component.meta.ts`、`style/index.css`（.fit- / --fit- / 明暗两套语义；
   遮罩/定位/动画样式归组件，overlay 模块零 CSS）、vapor `examples/` 共 7 个
   （dialog basic/custom/nested，drawer basic/directions，loading basic/directive）、
   `__tests__/` 单测 55 条。
6. **画廊**：`sections/c06.vue`（Dialog/Drawer 内联打开态 + Loading 双形态，
   单根 `div[data-testid=gallery-c06]` 供 locator 截图）。
7. **浏览器验证**：`tests/{e2e,accessibility,visual}/components/c06.spec.ts`。
8. **文档页**：`apps/docs/components/{dialog,drawer,loading}.md`（计划 9.6 模板 +
   ADR-003 第 3 节；loading.md 写明 Vapor 指令签名与 1.x 对象式指令破坏性差异）。
9. 生成器再生 ui 入口/样式/resolver/vite 产物（19 组件入册）；`build:ui` /
   `test:package` / `test:treeshake` 通过。

## 迁移对照表（旧 19 条用例 → 新行为测试 / 破坏性变更）

旧用例来源：`packages/fit-ui/src/{FModal,FDrawer,FLoading}/__tests__/`
（specs/migration-inventory.md L34-36：3 + 12 + 4 = 19 条）。
新用例位于 `v2/packages/ui/src/{dialog,drawer,loading}/__tests__/`，逐条标注「旧用例 N」。

### FModal → FitDialog（3 条）

| #   | 旧用例                                           | 新对应                                                      | 说明                                                          |
| --- | ------------------------------------------------ | ----------------------------------------------------------- | ------------------------------------------------------------- |
| 1   | emit update:modelValue when close button clicked | dialog「关闭按钮：update:open false + close(close-button)」 | **破坏性变更①**：modelValue → `v-model:open`；新增 close 事件 |
| 2   | emit confirm when confirm button clicked         | dialog「默认 footer 确认按钮：confirm + update:open false」 | confirm 保留 + update:open                                    |
| 3   | emit cancel when cancel button clicked           | dialog「默认 footer 取消按钮：cancel + update:open false」  | cancel 保留 + update:open                                     |

### FDrawer → FitDrawer（12 条）

| #   | 旧用例             | 新对应                                                                      | 说明                                                          |
| --- | ------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1   | mount with default | drawer「默认挂载：Teleport body + role=dialog + aria-modal，默认 right/md」 | **破坏性变更①**：visible → `v-model:open`；新增 ARIA/Teleport |
| 2   | position variants  | drawer「position 变体：left/top/bottom 方向类名与贴边尺寸轴」               | 方向值保留 left/right/top/bottom，类名 f-→fit-                |
| 3   | size variants      | drawer「size 档位：sm=300px、lg=700px」                                     | **破坏性变更②**：small/large → sm/lg（md 默认 500px）         |
| 4   | custom size        | drawer「自定义尺寸：数字 px」                                               | 行为保留                                                      |
| 5   | title              | drawer「title 文本与 aria-labelledby」                                      | 行为保留 + aria-labelledby                                    |
| 6   | closable           | drawer「closable：默认显示关闭按钮，false 隐藏」                            | 行为保留                                                      |
| 7   | mask               | drawer「mask：默认渲染遮罩，mask=false 不渲染」                             | 行为保留                                                      |
| 8   | mask closable      | drawer「maskClosable：点击遮罩 update:open false + close(overlay)」         | 行为保留 + close 事件                                         |
| 9   | show footer        | drawer「showFooter：默认不渲染 footer，true 渲染默认关闭按钮」              | 行为保留                                                      |
| 10  | close event        | drawer「close 事件：关闭按钮 update:open false + close(close-button)」      | 行为保留                                                      |
| 11  | header slot        | drawer「header 插槽覆盖默认头部」                                           | 行为保留                                                      |
| 12  | footer slot        | drawer「footer 插槽：未开 showFooter 也渲染，覆盖默认按钮」                 | 行为保留                                                      |

### FLoading → FitLoading（4 条）

| #   | 旧用例                      | 新对应                                              | 说明                                           |
| --- | --------------------------- | --------------------------------------------------- | ---------------------------------------------- |
| 1   | should render correctly     | loading「text 文案渲染 + role=status」              | 行为保留 + role=status/aria-live               |
| 2   | render with different sizes | loading「size 档位：sm/md/lg 指示器类名」           | **破坏性变更③**：small/medium/large → sm/md/lg |
| 3   | render with different types | loading「type 变体：spin/pulse/dots 指示器类名」    | 行为保留，类名 f-→fit-                         |
| 4   | render without text         | loading「无 text：不渲染文本节点，aria-label 兜底」 | 行为保留 + aria-label 无障碍兜底               |

合计 3 + 12 + 4 = **19 条**，逐条对应行为测试；破坏性变更另见下节。
1.x `vLoading` 对象式指令无独立旧单测，其能力（容器遮罩/fullscreen/响应式切换/
卸载清理）由 `loading/__tests__/directive.test.ts` 6 条 + e2e 2 条替代覆盖。

## 破坏性变更说明

1. **显隐 API**：FModal `modelValue` / FDrawer `visible` → 统一 `v-model:open`
   （`update:open`）；新增 `open` 事件与 `close(reason)` 事件
   （close-button / overlay / escape）。替代测试：dialog/drawer 受控回流单测 + e2e。
2. **Drawer 尺寸档位**：`small/large` → `sm/lg`（与 C01 设计系统统一），默认 md=500px；
   数字自定义 px 保留。替代测试：drawer size 档位单测 + e2e 四方向×档位。
3. **Loading 尺寸档位**：`small/medium/large` → `sm/md/lg`。替代测试：loading size 单测。
4. **vLoading 指令形态**（ADR-005 第 4 节）：1.x VDOM 对象式指令
   （`{ mounted, updated, unmounted }`）在 Vapor 中不被支持（运行时 warn + 跳过）；
   新版为**函数指令**，`value` 是取值函数 `() => boolean`（模板编译自动包装，
   业务写法仍 `v-loading="busy"`），cleanup 承担卸载；1.x `background`/`customClass`/
   `target` 参数移除（遮罩色走语义 token，全屏走 `fullscreen` 修饰符）。
   替代测试：directive.test.ts 真实模板编译 6 条 + e2e 响应式切换/fullscreen 2 条。
   详见 `apps/docs/components/loading.md`「vLoading 指令签名（破坏性变更）」。
5. **类名与 DOM 结构**：`f-*` → `fit-*`；Dialog/Drawer 面板新增
   `role="dialog"` + `aria-modal` + `aria-labelledby` 与焦点圈定（旧版无焦点管理）；
   快照类断言需更新。替代测试：全部单测按新结构断言 + a11y axe 验收。

## 浮层集成验证证据（本任务独有验收，计划 L1526 / L1531-1537）

overlay 冻结模块（`ui/src/overlay/index.ts`：nextZIndex / useScrollLock）**只读消费**，
未做任何修改；Dialog/Drawer 共享行为（稳定 ID / ESC 顶层栈 / 焦点圈定）位于
`dialog/use-overlay.ts`，不重复实现冻结接口。接口敷用，无需 ADR 补记。

| 场景                     | 单测证据                                                                                  | e2e 证据（3 浏览器 × 4 视口）                                                        |
| ------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 多层浮层 z-index 递增    | dialog「z-index 经 nextZIndex 分配且递增」/ drawer「嵌套 Drawer 递增」                    | 「Dialog 嵌套」：外 Dialog < 中 Drawer < 内 Dialog，均 > 2000（基数）                |
| ESC 只关最顶层（顶层栈） | dialog「ESC 只关闭最顶层浮层（嵌套栈）」/ drawer「与 Dialog 嵌套时只关最顶层」            | 「Dialog 嵌套」：三次 ESC 逐层关闭，下层保持可见                                     |
| 滚动锁计数恢复           | dialog「滚动锁计数：多层浮层叠加关闭后恢复；卸载自动解锁」/ drawer 滚动锁 / loading lock  | 「Dialog 嵌套」：三层叠加 body overflow=hidden，逐层关闭未归零不恢复，末层关闭还原'' |
| 焦点还原链               | dialog/drawer「打开聚焦面板，关闭还原触发元素」+「Tab 循环圈定」                          | 「Dialog 嵌套」：逐层关闭焦点还原各自触发按钮；「焦点圈定 Tab 循环」双向回卷         |
| 嵌套 Provider 暗色浮层   | dialog「主题继承」/ drawer「主题继承 teleportProps」/ loading fullscreen / directive 主题 | 「Dialog 嵌套」：内层 `data-fit-theme=dark`、外层无；a11y 嵌套暗色三层打开态零违规   |

## 测试证据（两轮自检）

### 第一轮（组件实现阶段，TDD）

- C06 单测 **55 条**先红后绿：dialog 21 / drawer 20 / loading 8 / directive 6
  （指令经真实模板编译宿主 directive-host.vue 验证）。
- `node internal/generators/bin/generate.mjs ui` 幂等再生；`pnpm build:ui` 成功；
  `pnpm test:package` **48/48**；`pnpm test:treeshake` **8/8**。
- 首轮浏览器（端口 5331/5341，沙箱外）：e2e chromium/firefox **88/88 绿**；
  webkit **16 失败**（4 用例 × 4 视口，见下「WebKit 焦点行为适配」）；
  a11y **21/21 绿**；visual c06-{light,dark}.png 基准生成并目验。

### WebKit 焦点行为适配（首轮 e2e 发现，spec 修正非组件缺陷）

**现象**：webkit 下 4 个含「关闭后焦点还原触发按钮」断言的用例失败：
`trap.previous` 记录到 `body` 而非触发按钮。

**根因**：WebKit（Safari 默认行为）**鼠标点击按钮不转移/保持焦点**——mousedown 后
activeElement 仍为 body（focus→body），组件 `useFocusTrap.activate()` 记录的
previous 因而不是触发按钮。chromium/firefox 鼠标点击会聚焦按钮，故仅 webkit 复现。
组件行为符合平台语义，非缺陷。

**修复**：spec 统一改为 `trigger.focus()` + `page.keyboard.press('Enter')` 键盘激活
（含所有重开路径），保证打开前 activeElement 恒为触发元素，三浏览器行为一致；
焦点还原断言保持严格 `toBeFocused()` 不放宽。

### 第二轮（浏览器验收与终检）

- 全量单测：**428/428 通过**（含本任务 55 条）。
- 覆盖率（v8，`pnpm test:coverage`，本任务三组件均达标）：

  | 目录    | Stmts | Branch | Funcs | Lines |
  | ------- | ----- | ------ | ----- | ----- |
  | dialog  | 96.02 | 86.25  | 100   | 100   |
  | drawer  | 98.92 | 92.3   | 100   | 100   |
  | loading | 99.02 | 93.1   | 100   | 100   |

  全局阈值（90/85/90/90）未达：由禁改基线 `packages/ai`（0%）、生成产物/
  resolver/vite 插件（由 test:package 覆盖）与 CSS 文件计入所致，属基线遗留
  （同 C01 偏差 3 / C04 偏差 4），非本任务引入。

- 门禁：oxlint **0 警告 0 错误**（352 文件）；`oxfmt --check` **全过**（456 文件）；
  `pnpm typecheck`（vue-tsc）exit 0。
- `pnpm test:package` **48/48**；`pnpm test:treeshake` **8/8**（终检复跑）。
- 浏览器复跑（修复后 spec，不带 --update-snapshots）：见下节。

## 浏览器验证结果（真实浏览器，沙箱外，FIT_TEST_PORT=5331 FIT_GALLERY_TEST_PORT=5341）

| 套件   | 结果             | 说明                                                                                                                              |
| ------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| e2e    | **132/132 通过** | 11 用例 × 3 浏览器（Chromium/Firefox/WebKit）× 4 视口 = 132；开关/ESC/遮罩/焦点圈定与还原/滚动锁/嵌套层级/暗色浮层/指令响应式切换 |
| a11y   | **21/21 通过**   | 7 示例 × 明暗 + Dialog/Drawer 打开态 × 明暗 + 嵌套暗色三层 + 画廊明暗 = 21，axe 零 serious/critical                               |
| visual | **2/2 通过**     | 画廊 c06-light/c06-dark 基准（locator 分片截图，maxDiffPixelRatio 0.002，与 c02/c03/c04 同一冻结约定）                            |

合计 **155/155 通过**（6.4m，workers=1，`.last-run.json` status=passed）。
他人 a11y 回归（`--project=a11y-chromium`，`(c03|c04|gallery)\.spec\.ts`）：**30/30 通过**（43.8s），
确认 is-inline 动画关闭与画廊临时接线未破坏既有分片。

## 生成器改进建议（不改生成器，报 Lead 决策）

`internal/generators` 的 full.ts 模板对全部导出统一 `app.component(name, export)`：

- `vLoading` 被注册为组件 `app.component('vLoading', vLoading)`（full.ts L46），
  函数指令应走 `app.directive('loading', vLoading)` 才能以 `v-loading` 使用；
  当前全量引入用户须手动 `app.directive`。建议模板识别 `/^v[A-Z]/` 导出改走
  `app.directive`（去 v 前缀转 kebab-case）。
- 同模板把 `registerIcons`/`getRegisteredIcon` 工具函数也注册为组件，建议一并
  按导出类别分流（组件 / 指令 / 工具跳过）。

本任务按 ADR-005 以公开导出 `vLoading` 兼容 full 统一注册（ba1513a），
未改生成器；自动导入 resolver 侧不受影响。

## 偏差与说明

1. **视觉快照位置**：冻结配置 snapshotPathTemplate 落盘于
   `tests/visual/__snapshots__/visual-chromium/c06-{light,dark}.png`，在 allowed_paths
   所列 `tests/visual/components/` 之外；仅新增文件，未触碰既有基准。
2. **画廊 app.vue 临时接线**：app.vue 为 Lead 专属文件（禁提交改动）。浏览器验证
   临时 import/渲染 C06Section，测毕 `git checkout` 还原；
   **需 Lead 合并后正式接线 C06Section 与文档侧边栏（3 个新组件页）**。
3. **基准污染事故与还原（已闭环）**：首轮自检期间一次全套件
   `--update-snapshots` 运行恰逢 app.vue 临时接线，连带覆盖了他人 4 个整页基准
   （gallery-{light,dark}.png / playground-{light,dark}.png）。已立即
   `git checkout` 还原全部 4 个 PNG（git status 确认无残留改动），仅保留本任务
   新增 c06-{light,dark}.png（目验正确：明暗 Dialog/Drawer 内联打开态 + Loading
   双形态）。教训：更新基准必须限定 `c06` spec 过滤，禁全套件 -u。
4. **覆盖率全局阈值**：见上，属基线遗留，本任务三组件覆盖达标。
5. **WebKit 焦点断言**：spec 以键盘激活统一三浏览器焦点前置条件（见上），
   未放宽任何断言；组件未为 WebKit 做特殊 hack（尊重平台焦点语义）。

## 提交记录（09cfc86..HEAD）

| SHA     | 说明                                                                           |
| ------- | ------------------------------------------------------------------------------ |
| 0979e68 | feat(ui): FitDialog 模态对话框（焦点圈定/ESC 顶层栈/滚动锁/Teleport 主题继承） |
| db8c1fd | feat(ui): FitDrawer 滑出抽屉（四方向/尺寸档位/共享浮层行为）                   |
| 2ee232d | feat(ui): FitLoading 双形态与 vLoading Vapor 函数指令                          |
| ba1513a | fix(ui): vLoading 公开签名兼容 full 统一注册；严格索引断言与样式格式修复       |
| 429bde9 | feat(ui): C06 示例 7 个与画廊 c06 分片                                         |
| 1c42c4b | chore(ui): build:ui 再生成 19 组件入口与清单                                   |
| 42378b2 | fix(ui): 内联浮层关闭入场动画，避免画廊截图与 axe 扫到半透明中间帧             |
| aa0d347 | test(test): C06 e2e/a11y/visual 浏览器验收与画廊 c06 明暗基准                  |
| 2b4362e | docs(ui): dialog/drawer/loading 文档页（计划 9.6 模板与 Vapor 指令破坏性差异） |
| 本提交  | docs(superpowers): C06 交付报告                                                |

未 push、未 merge，等待 Lead 评审与串行合并。

## 修复记录（评审 ACCEPTED 后，Lead 裁决修复 minor-1/2/5）

依据：`docs/superpowers/reports/C06-review.md`（b978e64，ACCEPTED，0 major / 5 minor）。

### 修复项与提交

| 项      | 修复内容                                                                                                                                                                                               | 提交    |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| minor-1 | `drawer/types.ts:4` 注释更正：旧 FDrawer 方向值本就是 left/right/top/bottom，属值保留而非替换（原「替代旧 rtl/ltr/ttb/btt」失实）                                                                      | fae35be |
| minor-2 | `dialog.vue` / `drawer.vue` requestClose 加 try/catch/finally：beforeClose reject 视为取消关闭（与库内 FitSwitch beforeChange 既有惯例一致），closing 必复位，不再产生未处理 rejection、不中断后续开关 | fae35be |
| minor-5 | `loading.vue` 覆盖容器形态补 `:aria-busy="loading ? 'true' : undefined"`，与 vLoading 指令形态对齐                                                                                                     | fae35be |
| 单测    | dialog/drawer 各补 1 条「beforeClose reject 视为取消、closing 复位后可再次正常关闭」；loading 覆盖容器用例补 aria-busy true/移除断言                                                                   | 6d9431a |

TDD 证据：先写测试定向复跑旧实现——3 文件 12 failed + 2 个 Unhandled Rejection
（正是 minor-2 的运行时实证）；修复后同命令 51/51 绿（dialog 22 / drawer 21 / loading 8）。

### 延后项（Lead 裁决延后，本轮不改）

- **minor-3**：焦点圈定 FOCUSABLE_SELECTOR 未过滤 display:none / visibility:hidden
  可聚焦元素（常规浮层内容无此场景，边缘缺口）——Lead 裁决延后。
- **minor-4**：vLoading fullscreen 遮罩主题仅创建时绑定一次，激活期间主题切换不响应，
  与组件形态不一致（边缘场景）——Lead 裁决延后。

### 复跑证据（修复后全部在 `.worktrees/c06/v2` 实际执行）

| 套件        | 命令                                                           | 结果                                                                           |
| ----------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 单测        | `pnpm test:unit`                                               | **430/430**（36 文件；较评审时 428 新增 2 条 reject 用例）                     |
| Lint        | `pnpm lint`                                                    | 0 warnings / 0 errors（352 文件）                                              |
| 类型        | `pnpm typecheck`                                               | vue-tsc exit 0                                                                 |
| 格式        | `pnpm format:check`                                            | 全部通过（456 文件；改动文件已先 `pnpm exec oxfmt <绝对路径>`）                |
| 构建        | `pnpm build:ui`                                                | 19 组件构建成功；随后 git status 仅本任务 7 个改动文件，生成产物零漂移（幂等） |
| e2e 定向    | playwright `e2e/components/c06.spec.ts`，chromium-desktop-1440 | **11/11**（30.1s）                                                             |
| a11y        | `pnpm test:a11y`（a11y-chromium 全项目）                       | **57/57**（57.7s，含他人 30 条与 c06 21 条）                                   |
| visual 全量 | `pnpm test:visual`（visual-chromium 全项目）                   | **9 过 + 4 败**：4 败恰为画廊/playground 明暗整页基准（已知预期漂移，不立案）  |
| visual 定向 | playwright `components/c06.spec.ts`，visual-chromium           | **c06 明暗 2/2**（17.5s）——三项修复零像素影响，未重生成任何基准                |

浏览器环境：沙箱外，`FIT_PLAYGROUND_PORT=5111 FIT_TEST_PORT=5331 FIT_GALLERY_TEST_PORT=5341`
（执行前后 netstat 确认无 LISTENING），三套件串行（workers=1），同 worktree 无并发浏览器进程。
a11y/visual 所需画廊接线为临时在 `component-gallery/src/app.vue` import 并渲染 C06Section，
测毕已 `git checkout --` 还原（未提交该文件）。全程未使用 `--update-snapshots`，基准 PNG 零改动。
visual 全量收尾的 pnpm `Command "playwright" not found` 为结果输出后的非零退出误报（已知现象）。

修复提交：fae35be（fix）→ 6d9431a（test）→ 本提交（docs）。未 push，等待 Lead 合并。
