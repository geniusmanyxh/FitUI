# D05 独立评审报告 — 在线主题编辑器

- 评审对象：分支 `fit2/d05-theme-editor`，`git diff fd92a40..f98c898`（1 提交，22 文件，
  +1971/-7，worktree `.worktrees/d05`）
- 评审代理：全新独立评审（非开发代理，零源码/测试/配置改动，仅提交本报告）
- 依据：任务卡 `docs/superpowers/tasks/D05.md`、AGENTS.md、ADR-001/003/006
  （重点 ADR-006 §6 核心契约、ADR-003 §7）、计划 9.5 / 9.7 / 第六章主题 API、
  开发自报 `D05-report.md`
- 参考基线：`v2/gate-logs/lead-d05-rerun.log`（Lead 复跑：定向单测 19/19、
  e2e 回归 348 passed / 27.4m）——仅交叉参考，本报告结论以第六节独立复跑数字为准

## 判决

**ACCEPTED**。0 major / 4 minor（均可合并后修）。开发自报五项偏差全部定性为可接受
（偏差①需 Lead 合并时追认，见第四节）。冻结协议与 playground 源码零触碰，
独立复跑全绿（单测 19/19、docs:build、e2e 全矩阵 108/108、lint/format/typecheck）。

## 一、第一轮：需求符合性（逐条对照任务卡交付项）

| #   | 交付项             | 结论 | 证据                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --- | ------------------ | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 编辑器页面         | PASS | `v2/apps/docs/theme/editor.md:6` `<ThemeEditor/>` 替换 D01 占位；品牌色 color input + 5 预设（`theme-model.ts:37-44`，含默认色、均合法 hex）、Light/Dark segment（`ThemeEditor.vue:167-190`）、尺寸 28/36/44（`theme-model.ts:34`）、圆角 range 0..16（`ThemeEditor.vue:207-221`）；变量实时生成经协议下发（偏差①见第四节）                                                                                                                                           |
| 2   | 五组件实时预览     | PASS | `theme-model.ts:46-53` 五 ID `core/{button,input,card,dialog,table}/basic`（阶段4已合并演示）；`ThemeEditor.vue:260` 五个 DemoFrame；Dialog 触发方式双处说明（`editor.md` 使用说明 + `ThemeEditor.vue:255-258`），e2e `d05.spec.ts:313-325` 实证演示内按钮触发                                                                                                                                                                                                        |
| 3   | 重置 / 复制 / 导出 | PASS | `ThemeEditor.vue:65-70` reset 后显式补发默认明暗与变量（reset 不触发 data-status 变化，注释准确）；`:82-90` clipboard 失败降级 1.5s flash（D01 copySource 先例）；`:92-103` Blob + a[download] + 1s revoke，文件名 `fit-theme-<mode>.css`（`theme-model.ts:128-130`）；e2e `:211-311` 三组用例实证                                                                                                                                                                    |
| 4   | 纯逻辑单测         | PASS | `theme-model.ts` 纯 TS（仅 import theme 包，零 vue/VitePress 依赖）；`tests/unit/theme-editor.test.ts` 19 用例（变量生成/钳制/重置默认/序列化精确 CSS 全文/props 组装）；根 vitest 配置零改动；独立复跑 19/19                                                                                                                                                                                                                                                         |
| 5   | e2e                | PASS | `tests/e2e/docs/d05.spec.ts` 9 用例覆盖任务卡全部清单：品牌色跨 frame 计算样式（`:142-160`）、明暗（`:162-186`）、尺寸/圆角（`:188-209`）、重置（`:211-236`）、复制+失败降级（`:238-287`，chromium 真实剪贴板/他浏览器 writeText 记录桩）、导出下载内容（`:289-311`）、Dialog 浮层（`:313-325`）、移动端溢出+a11y（`:327-334`）；3 浏览器×4 视口 12 项目复跑 108/108；`playwright.config.ts` 零改动；preview 5359 自管（`:29-77`，Windows taskkill /T /F 进程树清理） |
| 6   | 报告               | PASS | `D05-report.md` 含协议载荷使用清单（§协议载荷使用清单，三事件逐一列用途）、五演示 ID、两轮自检证据（§两轮自检）、5 项偏差披露（§偏差清单）                                                                                                                                                                                                                                                                                                                            |

验收标签：documentation ✓（docs:build 死链零容忍复跑通过）、browser-verified ✓
（真实浏览器 108/108，见第六节）、unit-tests ✓（19/19 复跑）。

### ADR-006 §6 冻结契约核验

- 编辑器 UI 位于 apps/docs（VitePress vue3.5 VDOM 例外边界）：`ThemeEditor.vue` 普通
  `<script setup>` SFC，无 vapor 标记，未引入任何新依赖（无 package.json 改动）。
- 预览经 DemoFrame iframe 指向 playground 既有演示：spec 经 `__FIT_DEMO_BASE__` 指向
  真实 playground webServer（`d05.spec.ts:96-99`），不 route 假演示。
- 禁新造协议事件 / 禁改 playground 路由与协议源码：diff 中
  `packages/shared/src/demo-protocol.ts`、`apps/playground/src/**` 零命中（第二节）。
- 协议载荷不足报 Lead 决策：`D05-report.md:37` 明确标注「Lead 决策项」，未私改协议
  （定性见第四节偏差①）。

## 二、第二轮：工程质量

| 检查项         | 结论            | 证据                                                                                                                                                                       |
| -------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 纯逻辑边界     | PASS            | `theme-model.ts` 零 vue import，jsdom 可测；品牌派生复用 `derivePrimaryPalette`（`:65-74`）唯一事实源，未复制派生算法；相对路径引用 theme 包有注释说明（docs 无 alias）    |
| 输入钳制       | PASS            | `clampRadius`（`theme-model.ts:55-57`）0..16 取整，滑杆与输入共用；单测覆盖负值/超界/小数                                                                                  |
| SSR 水合一致性 | PASS            | `ThemeEditor.vue:24-25` 初始恒 light 与 SSR 一致，`:105-108` onMounted 再同步站点明暗，避免水合不一致（有注释）                                                            |
| ready 竞态处理 | PASS            | `ThemeEditor.vue:109-123` MutationObserver 监听 `data-status` 变 ready 补发全量状态（attributeFilter 限定），`:130-131` 卸载 disconnect；reset 后显式补发（`:65-70`）      |
| 资源清理       | PASS（1 minor） | `:129-134` 卸载清 observer / flashTimer / exportTimer；复制降级 1.5s 复位、导出 1s revoke。缺口：卸载时未 revoke 挂起的 blob URL（minor-1）                                |
| 默认语义一致性 | PASS            | 默认品牌不覆盖变量跟随明暗语义（dark 默认 `#2dd4bf`）；导出恒含品牌四变量保证文件自包含且与预览一致（`theme-model.ts:112-125`）；单测精确断言序列化 CSS 全文               |
| a11y           | PASS            | label/for 配对、segment 与预设组 role=group + aria-pressed/aria-label；e2e `expectAccessible` 无 serious/critical（`:333`）                                                |
| 断言纪律       | PASS            | 无 test.skip / 无断言放宽 / 未用 --update-snapshots；clipboard 桩为跨浏览器实证手段（chromium 走真实剪贴板）；transition 禁用为测试侧稳定化，断言仍是最终计算样式（偏差④） |
| TDD 红绿       | PASS（1 minor） | 绿证据充分：`d05-test-unit.log` 67 files / 965 tests 全过、`d05-round2-unit.log` 定向 19/19；红证据未归档（minor-4）                                                       |
| 调试日志归档   | 1 minor         | `d05-diag.log` 为临时诊断测试 diag-temp 的调试输出（minor-2）；其余 13 个日志为规范门禁/失败证据                                                                           |
| 提交规范       | PASS            | 单提交 `f98c898 feat(docs): D05 在线主题编辑器（…）`，Conventional Commits + 中文，scope 小写                                                                              |

### 越界与冻结核查

`git diff --name-status fd92a40..f98c898` 全集 22 文件：allowed_paths 内 8 文件
（editor.md、index.ts、theme-editor/ 三新文件、单测、d05.spec、D05-report.md）+
`v2/gate-logs/d05-*.log` 14 文件（先例 D04-review 专项 a 的证据归档边界，其中
d05-diag.log 例外见 minor-2）。冻结清单核查**零命中**：
`packages/shared/src/demo-protocol.ts`、`apps/playground/src/**`、
`packages/{theme,ui,ai,shared}/**`、pnpm-lock.yaml、根 package.json、
`playwright.config.ts`、vitest 根配置、`.vitepress/config.ts`、他人文档。
`.vitepress/theme/index.ts` 仅 +2 行（import + enhanceApp 注册 ThemeEditor），
未触碰分类隔离与他人配置。

## 三、问题清单

### major（阻断合并）

无。

### minor（可合并后修）

1. **exportCss 的 blob URL 在组件卸载时未 revoke**
   - 证据：`v2/apps/docs/.vitepress/theme/theme-editor/ThemeEditor.vue:101-102`
     导出后设 1s 延时 `URL.revokeObjectURL(url)`；`:129-134` onBeforeUnmount 仅
     `clearTimeout(exportTimer)`，未 revoke 该 URL。
   - 影响：导出后 1s 内 SPA 导航离开编辑器页，计时器被清而 revoke 永不执行，
     blob URL 泄漏至整页卸载。单个小 CSS blob 实害有限，不阻断；但与 AGENTS
     「资源须清理」的精神有缺口。
   - 建议：记录 pending URL，onBeforeUnmount 中 clearTimeout 的同时
     `URL.revokeObjectURL(pendingUrl)`。
2. **gate-logs/d05-diag.log 属调试日志，超出证据归档边界**
   - 证据：`v2/gate-logs/d05-diag.log:24` 用例名 `diag-temp`（临时诊断 spec，现已
     删除，仓库无对应源码），内容为 DOM 链/变量值诊断 dump（`:9-23`）。
     AGENTS §7 禁止调试日志入库；D04-review 专项 a 确立的例外仅覆盖
     「门禁/红绿/e2e 结果证据」，不含一次性诊断 dump。
   - 影响：单文件 26 行，无敏感信息；其证明的节流结论已由
     `d05-e2e-throttle-fix.log` 与最终全矩阵绿覆盖。
   - 建议：交 Lead 裁决删除或个案豁免（本评审无权改源码/日志，仅记录）。
3. **editor.md「演示组件默认 md 档」措辞不精确**
   - 证据：`v2/apps/docs/theme/editor.md:12`；对照
     `v2/packages/ui/src/input/examples/basic.vue:12-14`，Input 演示含显式
     `size="sm"/"md"/"lg"` 实例，这些实例不受 `--fit-control-height-md` 影响，
     「默认 md」表述以偏概全。
   - 建议：改为「演示中未显式指定 size 的实例默认 md 档，显式指定 size 的实例
     不受尺寸调整影响」。与偏差②同源，属文档措辞修正。
4. **TDD 红证据未归档，自报「红→绿证据留存」不完全属实**
   - 证据：`D05-report.md:64` 声称先红
     `Failed to resolve import .../theme-model`，§两轮自检称「TDD 红→绿证据留存」；
     但 grep 全部 `d05-*.log` 无该失败记录（`d05-test-unit.log` 为全量绿跑，
     `d05-round2-unit.log` 为定向绿跑）。实现与测试同提交，红态无法从仓库复核。
   - 影响：绿证据充分且本评审独立复跑证实测试真实有效（精确 CSS 全文断言），
     不构成断言造假嫌疑；属证据留存纪律缺口（对照 D04 红绿双日志归档先例）。
   - 建议：Lead 要求后续任务红跑日志随 gate-logs 一并归档，或修正报告措辞。

### 观察项（不计缺陷）

- `d05.spec.ts:46-50` `spawn(..., { shell: true })` 触发 DEP0190 告警，沿袭
  docs.spec / global-setup 既有模式（Q01/D04 评审已记），非本次引入。
- `d05-e2e-chromium-desktop.log:129-134` 尾附 `Command "playwright" not found`
  为同日志内后续误执行命令的残留输出，失败主体（剪贴板 quirk，1 failed / 8 passed）
  与报告调试记录一致，证据有效。
- 长期建议：attrs fallthrough 承载变量依赖「演示单根 + 无 inheritAttrs:false」的
  隐式约定，Lead 宜评估协议扩展（size 上下文 / 变量载荷）或将该约定制度化。

## 四、五项偏差定性（对照 D05-report.md §偏差清单）

### ① 变量集经 demo:update-props 的 style 下发 —— **可接受（需 Lead 合并时追认）**

- 协议合法性：`packages/shared/src/demo-protocol.ts:36-42`
  `FitDemoUpdatePropsEvent.props: Record<string, unknown>`，style 键属合法载荷，
  未新造事件、未改协议形状。
- 落点核实：`apps/playground/src/app.vue:76-77` 将 props 合并进 overrides，
  `:119` `v-bind="overrides"` 绑到演示组件；grep `inheritAttrs` 全 packages
  **零命中**；五演示均单根（button/input/card 根为 div，table 根 FitTable，
  dialog 根 FitConfigProvider → `config-provider.vue:79` 单根 div），
  style 经 fallthrough 落演示根。
- 实证：`d05.spec.ts:150-157` 跨 frame 计算样式 `rgb(3, 105, 161)` +
  `--fit-color-primary` 计算值 `#0369a1`，本评审 12 项目复跑通过。
- 程序合规：任务卡要求「载荷不足报 Lead 决策，不得私改协议」——报告已列
  「Lead 决策项」且协议零改动，符合程序。定性**可接受**，Lead 合并时追认该处置。
- 长期风险：fallthrough 依赖隐式单根约定，未来多根/禁继承演示会静默丢变量
  （见观察项制度化建议）。

### ② 尺寸仅写 --fit-control-height-md —— **可接受（最小实现 + 已披露）**

- 替代路径核验：五演示根中仅 Table（FitTable）与 Dialog（FitConfigProvider）声明
  size prop，Button/Input/Card 演示根无 size prop，统一下发 size 不可行；
  改演示源码补 size 属越界（冻结禁改）。
- 现实现：所选档位高度写入 `--fit-control-height-md`（`theme-model.ts:81-93`），
  md 档实例真实响应；`editor.md:12` 与报告均披露 sm/lg 档不体现。
- 实证：`d05.spec.ts:193-198` md 按钮高度 44/28/36px 三档切换。
- 定性**可接受**；伴随文案不精确列 minor-3；长期建议 Lead 评估协议扩展。

### ③ Teleport 浮层仅继承品牌四变量 —— **可接受（组件既有行为）**

- `packages/ui/src/config-provider/config-provider.vue:52-57` teleportProps
  仅携带 brandStyle（品牌四变量）+ data-fit-theme，为 P02 既有行为，本 diff
  组件零改动；`theme-model.ts:100-106` dialog 自定义品牌时追加 primaryColor
  prop 使浮层拿到品牌色。
- 披露：`editor.md:20` + `ThemeEditor.vue:255-258`；实证：`d05.spec.ts:313-325`
  浮层确认钮计算背景 `rgb(3, 105, 161)`。定性**可接受**。

### ④ 两处测试侧 quirk 稳定化 —— **可接受（非断言放宽）**

- 剪贴板：`d05.spec.ts:259-268` 对两侧做行尾空白/CRLF 归一化后仍**全文逐行相等**
  （toBe）断言，且 chromium 读真实剪贴板；Windows CF_UNICODETEXT 行尾补空格
  有失败日志实证（`d05-e2e-chromium-desktop.log:101-115`）。
- 过渡禁用：`d05.spec.ts:112-120` 仅向演示 frame 注入
  `transition/animation: none`（测试侧注入，产品代码零改动），断言仍是最终
  计算样式；诊断实证变量已更新、仅 offscreen iframe 动画帧不推进
  （节流修复后 `d05-e2e-throttle-fix.log` 6/6、全矩阵终轮全绿）。
- 定性**可接受**：两处均为确定性稳定化而非绕过验证。

### ⑤ 明暗单向同步（站点→编辑器） —— **可接受（合理边界）**

- `ThemeEditor.vue:24-25` 初始恒 light（SSR 水合一致）、`:105-108` onMounted
  同步站点明暗、`:127` `watch(isDark)` 单向；编辑器内切换不回写站点主题
  （回写会污染全站导航体验）。报告已披露。定性**可接受**。

## 五、开发自报偏差披露核验

报告 §偏差清单 5 项全部属实（逐项源码核实见第四节），无未披露偏差。
归档日志数字交叉核验：`d05-test-unit.log:196-197` 67 files / 965 tests passed、
`d05-e2e-full-matrix.log:356` 324 passed（25.2m）、`d05-round2-unit.log` 19/19，
与自报一致；Lead 基线（19/19、348 passed）与上述无矛盾。
唯一披露瑕疵为「红→绿证据留存」中红证据缺失（minor-4）。

## 六、评审代理独立复跑（真实执行，非转录日志）

环境：Git Bash / Windows，cwd `v2/`，`LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8`；
浏览器命令沙箱外执行；运行前 `netstat -ano` 确认 5364/5374/5359 无 LISTENING；
同 worktree 串行；未使用 --update-snapshots。

| #   | 命令（cwd v2/）                                                                                                                                                                                                                           | 结果                                                       |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| 1   | `pnpm exec vitest run tests/unit/theme-editor --project unit`                                                                                                                                                                             | exit 0，**19/19 passed**（25.82s）                         |
| 2   | `pnpm docs:build`                                                                                                                                                                                                                         | exit 0（13.55s，死链零容忍）                               |
| 3   | `FIT_TEST_PORT=5364 FIT_GALLERY_TEST_PORT=5374 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-* --project=firefox-* --project=webkit-* 'd05\.spec\.ts'`（12 项目全矩阵） | **108/108 passed**（9.8m，0 failed / 0 flaky / 0 skipped） |
| 4   | `pnpm lint`                                                                                                                                                                                                                               | exit 0，0 warnings / 0 errors（621 files）                 |
| 5   | `pnpm format:check`                                                                                                                                                                                                                       | exit 0，769 files 全部符合                                 |
| 6   | `pnpm typecheck`                                                                                                                                                                                                                          | exit 0（vue-tsc）                                          |

e2e 数字取自本次运行生成的 playwright 产物（`test-results/.last-run.json`
status=passed / failedTests=[]；HTML 报告 report.json：total=108 / expected=108 /
unexpected=0 / flaky=0 / skipped=0，projectNames 覆盖 chromium/firefox/webkit ×
desktop-1440/laptop-1280/tablet-768/mobile-390 共 12 项目，duration≈585.5s）。
复跑后 netstat 复核 5359/5364/5374 零残留监听，无残留测试 node 进程。

## 七、结论

**ACCEPTED**：任务卡六项交付全部达成且经真实浏览器（12 项目全矩阵）与单测复跑
证实；ADR-006 §6 冻结契约零违例；五项偏差全部定性可接受（①需 Lead 合并时追认
update-props style 处置）。4 条 minor（blob URL 卸载 revoke、diag 日志归档边界、
尺寸措辞、TDD 红证据留存）均可合并后修复，不阻断集成。
