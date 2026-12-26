# C06 独立评审报告 — 浮层类组件（Dialog / Drawer / Loading）

## 评审信息

| 项       | 值                                                                                                                            |
| -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 评审对象 | `fit2/c06-overlay` / `.worktrees/c06`（base `09cfc86` → tip `9469485`，10 提交，47 文件 +3848：40 新增 / 7 修改均为生成产物） |
| 任务卡   | `docs/superpowers/tasks/C06.md`                                                                                               |
| 交付报告 | `docs/superpowers/reports/C06-report.md`                                                                                      |
| 评审身份 | 独立评审代理（非开发者，未改动任何源码/测试/基准/公共配置/锁文件）                                                            |
| 评审方式 | 两轮评审（需求符合性 + 工程质量）+ 全套件实际复跑                                                                             |
| 判决     | **ACCEPTED**（附 5 项 minor 与若干观察项，均不阻塞合入）                                                                      |

证据范围声明：本报告全部复跑均在 `.worktrees/c06` 内实际执行（日志存
`C:/Users/16245/AppData/Local/Temp/c06-review-*.log`）。TDD 先红后绿与他人 a11y
回归 30/30 为交付报告自报（测试与实现同提交，红绿无法从 git 独立复核），未计入
本判决的独立证据。

---

## 第一轮：需求符合性

### 任务卡逐项核对（全部通过）

| 要求                                                                                   | 结论 | 证据                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FitDialog：v-model:open / title / 宽度 / 居中 / 遮罩与 ESC 可配置 / header/footer 插槽 | ✓    | `dialog/dialog.vue`：width/top/center/fullscreen/draggable、closeOnClickOverlay/closeOnPressEscape、beforeClose、title/default/footer 插槽                                                                                   |
| Dialog a11y：role=dialog + aria-modal + aria-labelledby                                | ✓    | `dialog.vue` 面板节点；稳定 ID 经 `nextOverlayId`（禁实例 UID）                                                                                                                                                              |
| 焦点圈定 Tab 循环 + 打开聚焦 + 关闭还原触发元素                                        | ✓    | `dialog/use-overlay.ts` useFocusTrap；单测 + e2e「焦点圈定 Tab 循环」双向回卷                                                                                                                                                |
| 滚动锁 useScrollLock / Teleport body + teleportProps / z-index nextZIndex              | ✓    | 均只读消费冻结 `overlay/index.ts`；根节点绑定 `useConfig().teleportProps`                                                                                                                                                    |
| FitDrawer：v-model / 四方向 / 尺寸 / 遮罩 / ESC / 焦点同契约                           | ✓    | `drawer/drawer.vue`：position left/right/top/bottom（与旧版一致，见 minor-1）、size sm/md/lg + 数字 px、共享 use-overlay                                                                                                     |
| 嵌套 Drawer/Dialog 层级递增                                                            | ✓    | 单测 + e2e「Dialog 嵌套」：外 Dialog < 中 Drawer < 内 Dialog，均 > 2000                                                                                                                                                      |
| FitLoading 双形态（ADR-005 §4）                                                        | ✓    | 组件：spin/pulse/dots × sm/md/lg + text，独立/覆盖容器/fullscreen 三形态；`vLoading` 函数指令 `(el, value?, arg?, modifiers?) => cleanup`，内部 effect 读 value()，cleanup 停 effect + 移除 DOM + 释放锁；无 VDOM 对象式钩子 |
| 浮层集成验证（本任务独有验收）                                                         | ✓    | 嵌套 Provider 暗色浮层 / 多层 z-index 递增 / 滚动锁计数恢复 / 焦点还原链：单测 + e2e「Dialog 嵌套」逐项断言（三层叠加 overflow=hidden、逐层关闭未归零不恢复、末层还原 ''、逐层焦点还原）                                     |
| overlay 冻结模块只读                                                                   | ✓    | `git diff 09cfc86..9469485 -- v2/packages/ui/src/overlay v2/internal` 为空；共享行为提取至 `dialog/use-overlay.ts`，不重复实现冻结接口                                                                                       |
| 每组件 meta / style / examples / 单测                                                  | ✓    | 3×component.meta.ts；CSS 全 .fit- / --fit- token、明暗两套、reduced-motion；7 个 vapor 示例；单测 55 条（dialog 21 / drawer 20 / loading 8 / directive 6，指令经真实模板编译宿主验证）                                       |
| 迁移对照 19 条（3+12+4）                                                               | ✓    | 旧用例数实测吻合；交付报告映射表逐条标注「旧用例 N」，破坏性变更另列替代测试                                                                                                                                                 |
| 画廊分片 / app.vue 禁改禁提交                                                          | ✓    | `sections/c06.vue` 单根 `data-testid=gallery-c06`；diff 不含 app.vue（本次评审临时接线测毕已还原）                                                                                                                           |
| 浏览器验收 spec 入库                                                                   | ✓    | e2e 11 用例（3 浏览器 × 4 视口）、a11y 21、visual 2（locator 分片截图）；复跑全过（见下）                                                                                                                                    |
| 文档页 3 个 + loading.md 指令破坏性差异                                                | ✓    | `apps/docs/components/{dialog,drawer,loading}.md` 合计划 9.6 模板；loading.md 写明 Vapor 函数指令签名与 1.x 对象式差异                                                                                                       |
| 生成器再生 + build:ui / test:package / test:treeshake                                  | ✓    | 7 个修改文件全部为生成产物/管线同步（index/full/style/whitelist/manifest/docs-nav/package.json）；复跑通过且 build 后 git 干净                                                                                               |
| 变更范围纪律                                                                           | ✓    | 全部变更落在 allowed_paths（快照位置偏差见判定①）；锁文件/公共配置/internal 零改动；源码与 CSS 无硬编码 z-index/色值（hex 仅测试夹具）；纯 Vapor 无 VDOM 违规                                                                |

### 破坏性变更 5 项核实

| #   | 报告声称                                                         | 核实结论                                   |
| --- | ---------------------------------------------------------------- | ------------------------------------------ |
| ①   | modelValue/visible → v-model:open + close(reason)                | ✓ 属实                                     |
| ②   | Drawer small/large → sm/lg（md 默认 500px）                      | ✓ 属实                                     |
| ③   | Loading small/medium/large → sm/md/lg                            | ✓ 属实                                     |
| ④   | vLoading 对象式 → 函数指令（background/customClass/target 移除） | ✓ 属实，ADR-005 §4 契约；loading.md 已写明 |
| ⑤   | f-* → fit-* + 新增 ARIA/焦点管理                                 | ✓ 属实                                     |

方向值核实：旧 FDrawer 本就是 left/right/top/bottom（`packages/fit-ui/src/FDrawer/index.vue`
L44/L70），任务卡所写「rtl/ltr/ttb/btt 以旧版为准」本身失实；实现正确保留旧值，
交付报告迁移表亦正确写「方向值保留」，仅源码注释失实（minor-1）。

### WebKit 焦点适配核实

交付报告称 webkit 鼠标点击不转移焦点致 4 用例失败，spec 改键盘激活统一三浏览器、
断言未放宽、组件未做平台 hack。核实：spec 确以 `trigger.focus()` + Enter 激活；
本次全矩阵复跑 **132/132 通过**（含 webkit × 4 视口），处置正确。

---

## 第二轮：工程质量

### 问题清单（分级）

**Blocker / Major：无。**

**Minor（5 项，不阻塞）：**

- **minor-1｜源码注释失实**
  `v2/packages/ui/src/drawer/types.ts:4`：「替代旧 rtl/ltr/ttb/btt」不实——旧
  FDrawer 方向值本就是 left/right/top/bottom（`packages/fit-ui/src/FDrawer/index.vue:44,70`），
  属值保留而非替换。任务卡同误，交付报告迁移表正确。建议合入时修订注释，
  避免迁移用户误判存在方向值映射变更。
- **minor-2｜beforeClose 拒绝路径不健壮**
  `dialog/dialog.vue:84-90`、`drawer/drawer.vue:59-66`：requestClose 中
  `closing = true; await beforeClose(); closing = false` 无 try/finally。
  beforeClose() reject 时 closing 永卡 true（该实例后续关闭全部失效）且产生
  未处理 rejection（调用侧 void）。建议 try/finally 复位 closing。
- **minor-3｜焦点圈定未过滤隐藏元素**
  `dialog/use-overlay.ts:50-51,77-79`：FOCUSABLE_SELECTOR 结果仅排除
  disabled/aria-hidden，未排除 display:none / visibility:hidden 的可聚焦元素，
  极端内容下 Tab 循环可能指向不可见元素。常规浮层内容无此场景，边缘缺口。
- **minor-4｜vLoading fullscreen 主题非响应式**
  `loading/directive.ts:31-45`：fullscreen 遮罩主题仅在创建时绑定一次
  （mountMask 对已存在遮罩早退），激活期间主题切换不反映；组件形态
  （`loading.vue:23-30` computed）是响应式的，双形态行为不一致。
- **minor-5｜FitLoading 覆盖容器形态缺 aria-busy**
  `loading/loading.vue:56-61`：覆盖容器形态未在容器上设 aria-busy（指令形态
  `directive.ts:50` 有），AT 无法感知容器忙碌态。建议补齐对齐双形态。

**观察项（记录备查，不计问题）：**

- destroyOnClose 能力范围收窄：旧 FModal 在根节点 v-if 销毁整个 modal_wrapper
  （含 header/footer，`packages/fit-ui/src/FModal/index.vue:4`）；新版仅销毁 body。
  交付报告如实描述新行为（「关闭销毁正文」）但未显式标注相对旧版的收窄；
  任务卡要求「以旧版能力为准」，建议 Lead 确认接受或令报告补记。
- 指令内用 watchEffect（`directive.ts:67`）而非任务卡字面 renderEffect：
  ADR-005 §4 允许 renderEffect/watch，合规。
- visual 判决参数：spec 用共享冻结 `VISUAL_MAX_DIFF_PIXEL_RATIO = 0.002`
  （`internal/testing/src/playwright/visual.ts:5`），无 threshold:0 覆盖，与
  c02/c03/c04 完全一致；任务卡「判决 threshold:0」字面与冻结基线约定不符，
  属基线约定问题非 C06 引入，留 Lead 统一裁量。
- TDD 红绿与他人 a11y 回归 30/30 为报告自报，无法从 git 独立复核（见证据范围声明）。

### 偏差判定（4 项）

- **偏差①（可接受）｜视觉快照落盘位置**：`tests/visual/__snapshots__/visual-chromium/c06-{light,dark}.png`
  在 allowed_paths 所列 `tests/visual/components/` 之外，由冻结配置
  snapshotPathTemplate 决定（`internal/testing/src/playwright/config.ts:53`，
  diff 零改动），与 C01-review 先例同判；纯新增，未触碰他人基准。
- **偏差②（可接受）｜覆盖率全局阈值未达**：复跑证实全局 86.81/78.3/93.38/86.68
  未达 90/85/90/90，缺口归因 packages/ai（0%）与 generated/resolver/vite/style
  （0%，由 test:package 覆盖）及 CSS 计入，属基线遗留（ADR-002 §3 豁免，同
  C01 偏差 3 / C04 偏差 4）。本任务三组件复跑实测均达标：dialog
  96.02/86.25/100/100、drawer 98.92/92.3/100/100、loading 99.02/93.1/100/100。
- **偏差③（合理建议，不阻塞）｜生成器 full.ts 把 vLoading/registerIcons 注册为组件**：
  交付报告建议模板按 `/^v[A-Z]/` 分流 app.directive、工具函数跳过，合理。
  C06 以交叉类型兼容签名（`directive.ts:85-90`）通过统一注册的类型检查，
  未改生成器，符合公共纪律；留 Lead 阶段 4+ 决策。
- **偏差④（确认闭环）｜基准污染事故**：交付报告自报首轮全套件 `--update-snapshots`
  曾覆盖他人 4 个整页基准并已还原。复核 `git diff 09cfc86..9469485 -- v2/tests/visual`
  仅 3 个新增文件（c06 spec + 2 PNG），他人基准与整页基准零改动，确认闭环；
  教训（更新基准必须限定 spec 过滤）已记录。

### 亮点

- overlay 冻结模块零改动只读消费；Dialog/Drawer 共享行为（稳定 ID/ESC 顶层栈/
  焦点圈定）提取 `dialog/use-overlay.ts`，不重复实现冻结接口，接口敷用无需 ADR 补记。
- ESC 顶层栈幂等 push/pop + scope dispose 自动出栈；滚动锁计数锁多层叠加安全，
  e2e 以三层嵌套逐层关闭实证。
- WebKit 焦点平台语义处置克制：修 spec 前置条件而非 hack 组件，断言不放宽。
- 基准污染事故主动自报、即时还原并记录教训，交付报告诚实度高。

---

## 复跑证据（全部在 `.worktrees/c06/v2` 实际执行）

| 套件       | 命令                                                             | 结果                                                                                                                                                            |
| ---------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lint       | `pnpm lint`                                                      | 0 warnings / 0 errors（352 文件）                                                                                                                               |
| 格式       | `pnpm format:check`                                              | 全部通过（456 文件）                                                                                                                                            |
| 类型       | `pnpm typecheck`                                                 | vue-tsc exit 0                                                                                                                                                  |
| 单测       | `pnpm test:unit`                                                 | **428/428**（36 文件；C06 55 条全过）                                                                                                                           |
| 覆盖率     | `pnpm test:coverage`                                             | 测试 428/428；三组件达标（见偏差②）；全局阈值未达 exit 1（基线遗留，预期）                                                                                      |
| 构建       | `pnpm build:ui`                                                  | 19 组件构建成功；随后 `git status` 干净（生成产物无漂移）                                                                                                       |
| 打包       | `pnpm test:package`                                              | **48/48**（5 文件）                                                                                                                                             |
| 摇树       | `pnpm test:treeshake`                                            | **8/8**                                                                                                                                                         |
| e2e 单项目 | playwright `e2e/components/c06.spec.ts`，chromium-desktop-1440   | **11/11**（28.1s）                                                                                                                                              |
| e2e 全矩阵 | 同 spec，chromium/firefox/webkit × 4 视口                        | **132/132**（5.7m，含 WebKit 焦点用例）                                                                                                                         |
| a11y       | playwright `accessibility/components/c06.spec.ts`，a11y-chromium | **21/21**（23.1s）                                                                                                                                              |
| visual     | playwright `--project=visual-chromium` 全项目                    | **9 过 + 4 败**：c06 明暗 2/2 过（未重生成任何基准）；4 败恰为画廊/playground 明暗整页基准——C06 分片接线与新增示例导致的预期漂移，Lead 合并后统一重生成，不立案 |

浏览器测试环境：`FIT_TEST_PORT=5331`、`FIT_GALLERY_TEST_PORT=5341`（执行前 netstat
确认无 LISTENING），沙箱外、三套件串行（workers=1）。visual/a11y 所需画廊接线为
临时在 `v2/tests/fixtures/component-gallery/src/app.vue` import 并渲染 C06Section，
测毕已 `git checkout` 还原，工作树确认干净，未提交该文件。全程未使用
`--update-snapshots`，未删除/重生成任何 PNG。

---

## 判决

**ACCEPTED** —— 需求符合性全部达标（含浮层集成验证独有验收），工程质量良好，
全套件复跑零意外失败（visual 4 败为已知预期整页漂移）。5 项 minor（注释失实、
beforeClose 拒绝路径、焦点圈定隐藏元素、指令 fullscreen 主题响应性、覆盖容器
aria-busy）建议合入后跟进修复；destroyOnClose 范围收窄与 threshold:0 字面偏差
留 Lead 裁量。均不阻塞合入。

评审提交：仅本文件（见 git log 本报告提交）。
