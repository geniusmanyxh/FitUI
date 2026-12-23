# C04 交付报告 — 表单基础组件（Checkbox / Radio / Switch / Form）

## 任务信息

| 项              | 值                                            |
| --------------- | --------------------------------------------- |
| 任务卡          | `docs/superpowers/tasks/C04.md`               |
| 分支 / worktree | `fit2/c04-form` / `.worktrees/c04`            |
| 基准提交        | `a0d54a5`（fit2/integration 阶段 3 启动提交） |
| 最终提交        | 见下文提交记录（HEAD）                        |
| 端口            | dev 5109 / test 5319 / gallery_test 5329      |
| 状态            | **ACCEPTED，3 项 minor 已修复，待 Lead 合并** |

## 完成内容

1. **FitCheckbox + FitCheckboxGroup**（`v2/packages/ui/src/checkbox/`）
   - 原生 `<input type="checkbox">` 语义 + 自定义视觉；v-model boolean / 组数组；
     indeterminate（原生属性 + `aria-checked="mixed"`）、disabled（原生）、readonly
     （`aria-readonly` 阻断但可聚焦）、size/status/border、trueValue/falseValue。
   - 组：`role="group"`、min/max 选中数量截断、size/disabled 上下文继承（显式 props 优先，
     boolean casting 回归覆盖）；value 缺省回退 label。
   - Space 走原生 input click 冒泡，Enter 由 label keydown 补齐；`defineExpose({ focus, blur })`。
2. **FitRadio + FitRadioGroup**（`v2/packages/ui/src/radio/`）
   - 原生 `<input type="radio">`；v-model 与 value 全等比较；组内自动唯一 name 承载原生
     方向键互斥；`role="radiogroup"`；disabled/readonly/size/status；已选中再点击 no-op。
3. **FitSwitch**（`v2/packages/ui/src/switch/`）
   - 原生 `<button type="button" role="switch">` + `aria-checked`；Space/Enter 原生激活；
     loading（`aria-busy`/`aria-disabled`、spinner、保持可聚焦、阻断）、beforeChange
     同步/异步钩子（pending 阻断、resolve false / reject 取消、卸载丢弃未决结果）、
     activeValue/inactiveValue、activeText/inactiveText、动画走 tokens。
4. **FitForm + FitFormItem**（`v2/packages/ui/src/form/`）
   - 独立类型安全 Symbol 注入键（`FORM_CONTEXT_KEY` / `FORM_ITEM_CONTEXT_KEY`，
     `hasInjectionContext()` 守卫，禁 getCurrentInstance，不改公共 composables）。
   - 同步 + 异步校验（`FitFormRule` 公开导出，`validateRule` 纯函数公开）；
     validate/validateField/clearValidate/resetFields 经 `defineExpose()` 公开；
     FormItem 独立公开导出，validate/resetField/clearValidate 公开。
   - **防过期异步结果**：字段级校验序号，await 后序号不符丢弃（专门单测 + e2e）。
   - label/required/error 插槽（error 作用域 message）；错误 `<p role="alert">`，
     仅有错时经唯一 id 由控件 `aria-describedby` 关联；size/disabled 继承 ConfigProvider。
5. 每组件齐备 `component.meta.ts`、`style/index.css`（.fit- / --fit- / 明暗）、
   vapor `examples/`（checkbox basic/group/indeterminate，radio basic/group，
   switch basic/features，form basic/validate/async-validate/reset）、`__tests__/`。
6. **画廊**：`sections/c04.vue` 状态×尺寸矩阵 + 交互（全选/异步开关）+ 错误态表单。
7. **浏览器验证**：`tests/{e2e,visual,accessibility}/components/c04.spec.ts`。
8. **文档页**：`apps/docs/components/{checkbox,radio,switch,form}.md`（计划 9.6 模板，
   form.md 含异步校验与重置示例）。
9. 生成器再生 ui 入口/样式/resolver/vite 产物；build:ui / test:package / test:treeshake 通过。

## 迁移对照表（旧 48 条用例 → 新行为测试 / 破坏性变更）

旧用例来源：`packages/fit-ui/src/{FCheckbox,FRadio,FSwitch,FForm}/__tests__/`。
新用例位于 `v2/packages/ui/src/{checkbox,radio,switch,form}/__tests__/`。

### FCheckbox（9 条）

| #   | 旧用例                          | 新对应                                                                              | 说明                                                              |
| --- | ------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1   | renders checkbox                | checkbox「默认渲染：label 根 + 视觉隐藏原生 input + md 尺寸」                       | ARIA 语义由 label 根移到原生 input（破坏性变更①）                 |
| 2   | renders label slot              | checkbox「label 属性与默认插槽渲染标签文本（插槽优先）」                            | 行为保留                                                          |
| 3   | disabled state                  | checkbox「disabled：is-disabled、aria-disabled、原生 disabled」                     | 类名 f-→fit-，新增原生 disabled                                   |
| 4   | emits change on click           | checkbox「点击发出 update:modelValue 与 change（受控回流后视觉同步）」              | change 保留，新增 update:modelValue                               |
| 5   | does not emit when disabled     | checkbox「disabled 点击不发出事件」                                                 | 行为保留                                                          |
| 6   | keyboard enter                  | checkbox「Enter 键切换（原生 checkbox 不响应 Enter，组件补齐）」                    | 行为保留                                                          |
| 7   | accessibility role/aria-checked | checkbox「原生语义：input type=checkbox 承载选中态」                                | **破坏性变更①**：role/aria-checked 由 label 根移到原生 input 语义 |
| 8   | indeterminate                   | checkbox「indeterminate：is-indeterminate、原生 indeterminate、aria-checked=mixed」 | 行为保留 + 原生属性                                               |
| 9   | border prop                     | checkbox「border：is-bordered 状态类」                                              | 类名 f-→fit-                                                      |

### FRadio（7 条）

| #   | 旧用例                          | 新对应                                                                 | 说明                                              |
| --- | ------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------- |
| 1   | renders radio                   | radio「默认渲染：label 根 + 视觉隐藏原生 radio + md 尺寸」             | ARIA 语义由 label 根移到原生 input（破坏性变更①） |
| 2   | renders label slot              | radio「label 属性与默认插槽渲染标签文本（插槽优先）」                  | 行为保留                                          |
| 3   | disabled state                  | radio「disabled：is-disabled、aria-disabled、原生 disabled」           | 类名 f-→fit-                                      |
| 4   | emits change on click           | radio「点击发出 update:modelValue 与 change（值为选项 value）」        | change 保留 + update:modelValue                   |
| 5   | does not emit when disabled     | radio「disabled 点击不发出事件」                                       | 行为保留                                          |
| 6   | checked state                   | radio「value === modelValue 时选中（is-checked + 原生 checked）」      | 行为保留                                          |
| 7   | accessibility role/aria-checked | radio「原生语义：input type=radio 承载选中态；已选中再点击不发出事件」 | **破坏性变更①**：原生 radio 语义                  |

### FSwitch（9 条）

| #   | 旧用例                          | 新对应                                                                                | 说明                                                                    |
| --- | ------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | renders switch                  | switch「默认渲染：button role=switch、aria-checked=false、md 尺寸」                   | 根由 div 改为原生 button（破坏性变更②）                                 |
| 2   | activeText/inactiveText         | switch「activeText/inactiveText 渲染当前态文本」                                      | 行为保留                                                                |
| 3   | disabled state                  | switch「disabled：is-disabled、aria-disabled、原生 disabled」                         | 类名 f-→fit- + 原生 disabled                                            |
| 4   | emits change on click           | switch「点击发出 update:modelValue 与 change（受控回流后 aria-checked 同步）」        | change 保留 + update:modelValue                                         |
| 5   | does not emit when disabled     | switch「disabled 点击不发出事件」                                                     | 行为保留                                                                |
| 6   | keyboard enter                  | switch「键盘语义：原生 button 承载 Space/Enter 激活」+ e2e 真实 Space/Enter           | **破坏性变更②**：旧 Enter keydown 单测改为原生 button 语义 + 浏览器真键 |
| 7   | accessibility role/aria-checked | switch「默认渲染…」/「modelValue=true 时 aria-checked=true」                          | role=switch 保留于原生 button                                           |
| 8   | loading state                   | switch「loading：is-loading、aria-busy/aria-disabled、spinner、保持可聚焦、拦截点击」 | 行为保留                                                                |
| 9   | custom active/inactive values   | switch「activeValue/inactiveValue 自定义值」                                          | 行为保留                                                                |

### FForm（form.test.ts：FForm 9 + FFormItem 9 = 18 条）

| #   | 旧用例                         | 新对应                                                                                 | 说明                                              |
| --- | ------------------------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 1   | FForm mount with default       | form「默认渲染：form 元素 + novalidate + right 标签位」                                | 旧根即 form，仅新增 novalidate（破坏性变更③）     |
| 2   | FForm label position           | form「labelPosition：left/top 状态类」                                                 | 类名 f-→fit-                                      |
| 3   | FForm inline mode              | form「inline/disabled 状态类」                                                         | 行为保留                                          |
| 4   | FForm disabled state           | form「inline/disabled 状态类」                                                         | 行为保留                                          |
| 5   | FForm size classes             | form「size 状态类（sm/lg）与 ConfigProvider 继承、显式优先」                           | **破坏性变更④**：small/large→sm/lg                |
| 6   | FForm validate method          | form「validate：失败返回 false 并发出 validate 事件（含 invalidFields）」              | 行为保留 + validate 事件                          |
| 7   | FForm resetFields method       | form「resetFields：恢复注册时快照并清除错误」                                          | **破坏性变更⑤**：恢复快照而非删除 model 键        |
| 8   | FForm clearValidate method     | form「clearValidate：仅清错误不改数据」                                                | 行为保留                                          |
| 9   | FForm validateField method     | form「validateField：单字段与数组」                                                    | 行为保留 + 数组支持                               |
| 10  | FFormItem mount with default   | form-item「默认渲染：fit-form-item + 标签文本，未显式 for 时不渲染 for」               | **破坏性变更⑥**：label for 仅显式 for prop 才渲染 |
| 11  | FFormItem required asterisk    | form-item「required 星号：is-required + aria-hidden；hideRequiredAsterisk 仅隐藏星号」 | 行为保留                                          |
| 12  | FFormItem error state          | form-item「error 属性：is-error + role=alert 文案，响应式更新与清除」                  | 行为保留 + role=alert                             |
| 13  | FFormItem label width          | form-item「labelWidth：项级优先于 Form；labelSuffix 同理」                             | 行为保留                                          |
| 14  | FFormItem size classes         | form-item「size 状态类：项级 sm/lg 与 Form 上下文回退」                                | **破坏性变更④**：small/large→sm/lg                |
| 15  | FFormItem validate method      | form-item「validate：项级规则失败显示错误，修正后通过」                                | 行为保留                                          |
| 16  | FFormItem clearValidate method | form-item「clearValidate：清除外部 error 展示」                                        | 行为保留                                          |
| 17  | FFormItem resetField method    | form-item「resetField：恢复注册时快照并清错误」                                        | **破坏性变更⑤**：恢复快照而非删除 model 键        |
| 18  | FFormItem label suffix         | form-item「labelWidth：项级优先于 Form；labelSuffix 同理」                             | 行为保留                                          |

### FFormItem（form-item.test.ts：5 条）

| #   | 旧用例            | 新对应                                                     | 说明            |
| --- | ----------------- | ---------------------------------------------------------- | --------------- |
| 1   | required asterisk | form-item「required 星号…」/「required 由规则推导」        | 行为保留        |
| 2   | error state       | form-item「error 属性：is-error + role=alert 文案」        | 行为保留        |
| 3   | validate method   | form-item「validate：项级规则失败显示错误，修正后通过」    | 行为保留        |
| 4   | resetField method | form-item「resetField：恢复注册时快照并清错误」            | **破坏性变更⑤** |
| 5   | label suffix      | form-item「labelWidth：项级优先于 Form；labelSuffix 同理」 | 行为保留        |

合计 9 + 7 + 9 + 18 + 5 = **48 条**，逐条对应行为测试或破坏性变更说明 + 替代测试。

## 破坏性变更说明

1. **checkbox/radio 根语义**：旧版根即 `label`，其上挂 `role="checkbox|radio"` + `aria-checked`；
   新版保留 label 根（包裹视觉隐藏原生 `<input>` + 自定义视觉），ARIA 语义由 label 根
   移到原生 input 承载，读屏与键盘走原生。替代测试：原生语义单测 + e2e Space/方向键。
2. **switch 根语义与键盘**：旧版根 `div role="switch"` + Enter keydown 单测；
   新版原生 `<button role="switch">`，Space/Enter 由原生按钮语义触发，
   单测改为断言原生语义，真实按键由 e2e 覆盖。
3. **form 根元素**：旧版根即 `<form>` 且 `@submit.prevent` 拦截原生提交；
   新版 `<form novalidate>` 同样拦截 submit，实际差异仅新增 `novalidate`
   （关闭浏览器原生校验气泡，统一走组件校验与可访问错误提示）。
4. **size 档位**：`small/large` → `sm/lg`（与 C01 设计系统统一），状态类
   `fit-*--sm/lg`。替代测试：size 状态类单测。
5. **resetFields/resetField 语义**：旧版删除 model 键（`model.x = undefined`）；
   新版恢复 FormItem **注册时 structuredClone 初始值快照**并清除校验状态。
   替代测试：form/form-item 重置单测（断言恢复初始值而非 undefined）+ e2e 重置。
6. **label for**：旧版无条件渲染 `for`；新版仅显式传入 `for` prop 才渲染，
   避免误关联到非标签化控件。替代测试：form-item「未显式 for 时不渲染 for」/「显式 for 关联」。
7. **校验规则 type**：删除旧版 `enum`/`hex`（旧引擎对其恒判失败，属缺陷）；
   `number` 型 min/max 改为**数值比较**（旧版按 String 长度比较属缺陷）。
   替代测试：validate.test.ts 内置类型与 min/max 数值比较单测。

## 真实浏览器缺陷修复（本阶段首轮 e2e 发现）

**现象**：checkbox/radio 在真实浏览器中用 Space/方向键激活后，模型已更新但视觉隐藏
原生 input 的 `checked` 与模型脱节（jsdom 不复现）。

**根因**：组件以 `@click.prevent` 受控承载切换。真实浏览器对原生键盘激活执行
"pre-click 翻转 checked → 派发 click → preventDefault 后回滚 checked"，且该回滚
发生在模型回流的微任务**之后**（探针实证：microtask 时 checked 为新值，macrotask
时被回滚为旧值），把原生 input.checked 拨回旧值。radio 同名组的方向键激活会同时
影响组内各 input，故各兄弟节点也需对齐。

**修复**：checkbox.vue / radio.vue 增加 `watch(checked, …)`，受控值变化后于下一任务
（setTimeout 0，晚于浏览器回滚）将原生 input.checked 重新对齐 `checked.value`。
视觉勾选框/圆点由 `is-checked` 类驱动不受回滚影响，故无可见闪烁；jsdom 单测路径
（受控未回流时 checked 保持旧值）不受影响，103 条 C04 单测全绿。
e2e 复跑 chromium 16/16 通过，探针确认 final checked 与模型一致。

## 无障碍缺陷修复（本阶段首轮 a11y 发现）

**现象**：radio/basic 明暗两主题 axe 报 `aria-allowed-attr(critical)`——
原生 `<input type="radio">`（role=radio）不支持 `aria-readonly`。

**修复**：移除 radio input 的 `aria-readonly` 绑定；只读语义改由 `is-readonly`
状态类标识，选择阻断仍由 click 守卫承载、保持可聚焦。同步更新 radio 单测
（断言 `is-readonly` + 无 aria-readonly + 可聚焦）、e2e 断言与 radio.md 文档。
checkbox（role=checkbox 支持 aria-readonly）与 switch（role=switch 支持）不受影响。
复跑 a11y **25/25** 零 serious/critical，radio 单测 18/18 全绿。

## 偏差与说明

1. **画廊分片单根包裹**：`sections/c04.vue` 用单根 `div[data-testid=gallery-c04]`
   包裹（不同于 C01 的 fragment），供 visual 以 locator 截图，避免其他任务分片接入
   导致整页基准漂移。
2. **画廊 app.vue 临时接线**：app.vue 为 Lead 专属文件（禁提交改动）。本阶段浏览器
   验证临时 import/渲染 C04Section（替换 C01），测毕 `git checkout` 还原；
   **需 Lead 合并后正式接线 C04Section 与文档侧边栏**。
3. **视觉快照位置**：冻结配置 snapshotPathTemplate 将快照落盘于
   `tests/visual/__snapshots__/visual-chromium/c04-{light,dark}.png`，在 allowed_paths
   所列 `tests/visual/components/` 之外；仅新增文件，未触碰既有基准。
4. **覆盖率全局阈值**：见下文测试证据；本任务四组件覆盖达标，全局数字受禁改基线
   （packages/ai 等）拉低，属基线遗留。

## 测试证据（两轮自检）

### 第一轮（组件实现阶段，TDD）

- C04 单测 **103 条**先红后绿：checkbox 24 / radio 18 / switch 16 / form 45
  （validate 18 + form 14 + form-item 13）；含防过期异步校验专门单测。
- `node internal/generators/bin/generate.mjs ui` 幂等再生；`pnpm build:ui` 成功。
- `pnpm test:package` **48/48**；`pnpm test:treeshake` **8/8**。

### 第二轮（浏览器验收与终检，本阶段）

- 全量单测：**245/245 通过**（21 文件，含本任务 103 条）。
- 覆盖率（v8，`pnpm test:coverage`，本任务四组件均达标）：

  | 目录     | Stmts | Branch | Funcs | Lines |
  | -------- | ----- | ------ | ----- | ----- |
  | checkbox | 100   | 91.66  | 100   | 100   |
  | radio    | 97.1  | 87.5   | 100   | 100   |
  | switch   | 100   | 94.64  | 100   | 100   |
  | form     | 98.1  | 92.3   | 97.29 | 98.19 |

  全局阈值（90/85/90/90）未达：全局 79.48 / 73.55 / 87.08 / 80.08，由禁改基线
  `packages/ai`（0%）、生成产物/resolver/vite 插件（由 test:package 覆盖）与 CSS
  文件计入所致，属基线遗留（同 C01 偏差 3），非本任务引入。

- 门禁：oxlint **0 警告 0 错误**（247 文件）；`oxfmt --check` **全过**（329 文件）；
  `pnpm typecheck`（vue-tsc）exit 0；`build:ui` 幂等复跑后工作区干净。

## 浏览器验证结果（真实浏览器，沙箱外，FIT_TEST_PORT=5319 FIT_GALLERY_TEST_PORT=5329）

| 套件   | 结果        | 说明                                                                                                                                                                          |
| ------ | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| e2e    | **192/192** | 16 用例 × 3 浏览器（Chromium/Firefox/WebKit）× 4 视口；勾选/互斥/切换、Space/Enter/方向键、表单校验失败与成功、重置、中文输入法组合输入、防过期异步结果、画廊错误态与异步开关 |
| a11y   | **25/25**   | 11 示例 × 明暗 + 表单错误态 + 画廊明暗，axe 零 serious/critical                                                                                                               |
| visual | **2/2**     | 画廊 c04-light/c04-dark 基准（--update-snapshots 生成后复跑稳定）                                                                                                             |

首轮发现并修复两处真实缺陷：① checkbox/radio 键盘激活后原生 checked 回滚脱节
（见上「真实浏览器缺陷修复」）；② radio aria-readonly 触发 axe aria-allowed-attr
（见上「无障碍缺陷修复」）。修复后三套复跑全绿。

## 评审修复记录（ACCEPTED 后，合并前修复全部 3 项 minor）

依据 `C04-review.md`（提交 57e6485）判决 ACCEPTED，Lead 要求合并前修复全部 3 项 minor。

1. **minor-1 对齐计时器清理**（checkbox.vue / radio.vue）：`watch(checked)` 的 setTimeout
   增加句柄 `alignTimer`，连续变化先 `clearTimeout` 旧句柄再排新任务，`onUnmounted` 清理
   （先例：switch.vue / form-item.vue）。各补 1 条 fake-timer 单测：连续两次受控变化后仅
   1 个待执行计时器、卸载后 `vi.getTimerCount() === 0`。连续快速按键行为无回归（e2e 全矩阵复跑）。
2. **minor-2 radio 只读传达**：readonly 时 input 增加 `aria-disabled="true"`（role=radio
   支持该属性；`aria-readonly` 不被支持）。取舍：辅助技术播报"不可用"近似只读语义；
   不设原生 `disabled`，保持可聚焦、值可被读取；axe 对 aria-disabled 元素豁免
   color-contrast，但 `is-readonly` 仅 cursor:default、无降透明/变色，无被掩盖的对比度问题。
   不采用 group 级方案：radio/basic 示例只读项是独立同名组（非 RadioGroup），组级属性覆盖不到。
   连带同步：radio 单测（断言 aria-disabled 且解除只读后移除）、e2e（Playwright 视
   aria-disabled 控件为 disabled，原 `toBeEnabled` 断言改为 aria-disabled 属性 + focus 后
   `toBeFocused` 保持可聚焦验证；`readonly.click` 需 `force: true`——Playwright 将
   aria-disabled 控件的 label 也视为 disabled，force 保留真实指针点击语义）、radio.md
   （Props 表 + 无障碍节取舍说明）。checkbox/switch 的 `aria-readonly` 合法，保持不变。
3. **minor-3 报告措辞修正**：核对旧源码，FCheckbox/FRadio 根即 `label`（非 div）、
   FForm 根即 `<form @submit.prevent>`（非 div）；修正破坏性变更①③措辞与迁移对照表
   3 处「根由 div 改为…」（FForm 行改为「旧根即 form，仅新增 novalidate」）。
   FSwitch 旧根确为 div，②无需修正。

修复后复跑证据（全部真实执行，端口 5319/5329，沙箱外串行）：

- oxlint **0 警告 0 错误**（247 文件）；`oxfmt --check` **329 文件全过**；typecheck 通过。
- 单测 **247/247**（21 文件；本任务 105 条：checkbox 25 / radio 19 / switch 16 / form 45，
  新增 2 条计时器清理单测）。
- `build:ui` 幂等复跑后工作区干净（无产物漂移）；`test:package` **48/48**；
  `test:treeshake` **8/8**。
- e2e **192/192**（16 用例 × 3 浏览器 × 4 视口）。首轮 radio basic 12 失败系 e2e 点击/断言
  方式未适配 aria-disabled（非组件缺陷），按上述修正后定向 12/12、全矩阵 192/192。
- a11y **25/25** 零 serious/critical；visual **2/2**（无像素变化，未重生成基准）。
- 画廊 app.vue 临时接线 C04Section，测毕 `git checkout` 还原，未进入任何提交。

## 提交记录（a0d54a5..HEAD）

| SHA        | 说明                                                                     |
| ---------- | ------------------------------------------------------------------------ |
| 77cfa55    | feat(ui): 新增 FitCheckbox/FitCheckboxGroup 纯 Vapor 表单复选组件        |
| 3f35cf6    | feat(ui): 新增 FitRadio/FitRadioGroup 纯 Vapor 表单单选组件              |
| 7335feb    | feat(ui): 新增 FitSwitch 纯 Vapor 开关组件                               |
| 32e3c8f    | feat(ui): 新增 FitForm/FitFormItem 类型安全表单上下文与校验              |
| e19a569    | chore(ui): 生成器再生入口/样式/清单产物并同步包 exports                  |
| 82e7e83    | feat(test): C04 画廊分片与 e2e/visual/a11y 浏览器验收                    |
| 82b52fa    | docs(ui): checkbox/radio/switch/form 文档页（计划 9.6 模板）             |
| 0e4daa3    | docs(superpowers): C04 交付报告（迁移对照/两轮自检/浏览器验收/偏差）     |
| 57e6485    | docs(superpowers): C04 独立评审报告——两轮评审与判决                      |
| 27c55f4    | fix(ui): checkbox/radio 受控对齐计时器句柄清理，卸载与连续变化不残留回调 |
| 8ff5d12    | fix(ui): radio 只读经 aria-disabled 传达，同步单测/e2e 与文档取舍说明    |
| （本提交） | docs(superpowers): C04 报告评审修复记录与破坏性变更措辞修正              |

**需 Lead 接线**：画廊 `app.vue` 正式 import/渲染 `C04Section`（本阶段临时接线已
`git checkout` 还原，未提交改动）；文档站侧边栏纳入四个新组件页。

未 push、未 merge。评审判决 ACCEPTED（`C04-review.md`），3 项 minor 已全部修复并复跑全门禁
（见「评审修复记录」），等待 Lead 串行合并。

**READY_FOR_MERGE**
