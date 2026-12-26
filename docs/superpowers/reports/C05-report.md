# C05 交付报告 — FitInput / FitInputNumber / FitTextarea

- 分支：`fit2/c05-input`（worktree `.worktrees/c05`，base 09cfc86）
- 组件目录：`v2/packages/ui/src/{input,input-number,textarea}/`
- 权威依据：任务卡 `docs/superpowers/tasks/C05.md`、计划 API/视觉规范、ADR-001~005、C01 样板与 C04 FormItem 集成模式。

## 一、交付清单

每组件含 `types.ts` / `<name>.vue` / `index.ts` / `component.meta.ts` / `style/index.css` / `examples/` / `__tests__/`：

| 组件           | 示例                    | 单测数 | 说明                                                                            |
| -------------- | ----------------------- | ------ | ------------------------------------------------------------------------------- |
| FitInput       | basic / features / form | 29     | 受控 v-model、IME、清空、密码切换、字数统计、formatter/parser、前后缀           |
| FitInputNumber | basic / form            | 28     | 步进/键盘、min/max clamp、stepStrictly、precision、valueOnClear、空值 aria 语义 |
| FitTextarea    | basic / autosize / form | 22     | 受控 v-model、IME、字数统计、resize、autosize(minRows/maxRows)、原生长度绑定    |

配套交付：

- 画廊分片 `v2/tests/fixtures/component-gallery/src/sections/c05.vue`（单根 `gallery-c05`，类型 × 尺寸 × 状态矩阵 + 挂载即校验错误态表单）。
- 浏览器测试：`tests/e2e/components/c05.spec.ts`（17 用例，含修复期新增的空值语义用例；首轮 16 用例曾跑 3 浏览器 × 4 视口 = 192，修复后复跑范围见修复记录）、`tests/accessibility/components/c05.spec.ts`（8 示例 × 明暗 + 错误态 + 画廊明暗 = 19，按当前共享配置仅 chromium 引擎；input-number/basic 示例含空值实例，覆盖空值态）、`tests/visual/components/c05.spec.ts`（画廊明暗基准 `c05-light.png` / `c05-dark.png`，visual-chromium）。
- 文档：`v2/apps/docs/components/{input,input-number,textarea}.md`（安装导入 / DemoFrame / DemoPanel / Props / Events / Slots / Exposes / CSS Variables / 无障碍 / Vapor 说明 / 源码链接；不适用分类显式"无"）。
- 生成产物仅经 `pnpm build:ui` 再生成（19 个组件入口）；共享 `app.vue` 临时接线自检后已 `git checkout` 还原，未提交。

## 二、关键实现决策

1. **纯 Vapor**：`<script setup lang="ts" vapor>`，无 `h()`/VNode/`getCurrentInstance()`/实例 UID；稳定 id 由模块级计数器生成（`fit-input-N` / `fit-input-number-N` / `fit-textarea-N`），显式 `id` 优先。
2. **上下文回退**：`hasInjectionContext()` 守卫注入 `FORM_ITEM_CONTEXT_KEY` / `CONFIG_CONTEXT_KEY`；生效值优先级 显式 props > FormItem > ConfigProvider（仅 size）> 默认；需要回退的 boolean prop 显式 `default: undefined` 绕过 Boolean casting。
3. **IME 组合保护**：`compositionstart` 置位后 `input` 不更新 model、不触发校验；`compositionend` 一次性提交（Input/Textarea 单测 + e2e 均覆盖）。
4. **显式输入状态（InputNumber）**：`userInput` 标记输入中不 clamp、不 emit、不被外部 model 回流打断；blur 一次性提交（clamp → stepStrictly 取整 → precision 四舍五入）。
5. **校验回报**：input/change/commit → `validate('change')`，blur → `validate('blur')`，受 `validateEvent`（默认 true）门控；`aria-invalid` + `aria-describedby`：Input/InputNumber 合并自身 describedBy 与 FormItem 错误 id；仅 Textarea 额外合并计数 id（Input 的计数 span 无 id，不参与合并）。
6. **样式全 tokens**：无硬编码色值；暗色由 `data-fit-theme` 驱动 token 自动切换；InputNumber 用 grid-template-areas 实现两侧 / 右侧竖排（上加下减）/ 无按钮三态布局。
7. **内置按钮无障碍**：清空/密码/加减按钮为原生 `<button type="button" tabindex="-1">` + 中文 `aria-label`，行内 SVG `aria-hidden`；清空/密码按钮 `mousedown.prevent` 保持输入焦点。

## 三、破坏性变更与旧版缺陷修正

| 变更                                       | 说明                                                                                                                                |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `type="textarea"` 移除                     | FitInput 不再承载多行，改用 FitTextarea（rows/计数用例随之迁移）                                                                    |
| `invalid: boolean` → `status`              | 统一 `'error' \| 'success' \| 'warning'`，可继承 FormItem                                                                           |
| `describedby` → `describedBy`              | camelCase 规范化                                                                                                                    |
| 图标 props `string` → `FitIconData`        | ADR-004 §6 禁字符串图标名，经 FitIcon 渲染                                                                                          |
| 尺寸命名 `small/medium/large` → `sm/md/lg` | 类名 `f-*` → `fit-*`，状态类统一 `is-*`                                                                                             |
| InputNumber `change` 仅值实际变化时触发    | 旧版同值提交也发 change（缺陷修正）                                                                                                 |
| InputNumber 清空 `change` 的 oldValue 修正 | 旧版清空时 oldValue 误传 null，现传真实旧值（缺陷修正）                                                                             |
| `controlsPosition="right"` 渲染上下双按钮  | 旧版 right 仅渲染增加按钮（缺陷修正，上加下减）                                                                                     |
| 新增能力                                   | 三组件 `label`/`status`/`describedBy`、FormItem/ConfigProvider 集成、稳定 ID、IME 保护（Textarea 旧无）、InputNumber `valueOnClear` |

## 四、57 条旧用例迁移对照表

### FInput（27 条）

| #   | 旧用例                                 | 新测试 / 说明                                                                            |
| --- | -------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | 基础渲染                               | input「默认渲染：fit-input 根 + md 尺寸 + 原生 text 输入」                               |
| 2   | v-model 双向绑定                       | input「v-model：输入发出 update:modelValue 与 input，回流后展示同步」                    |
| 3   | password 和 number 类型                | input「type：password/number 透传原生类型」                                              |
| 4   | textarea 类型                          | 破坏性移除 → FitTextarea（见 textarea 默认渲染/v-model）                                 |
| 5   | textarea rows 属性                     | 迁移 → textarea「rows 属性透传」「默认渲染 rows=2」                                      |
| 6   | size 样式类（small,large）             | input「size：sm/lg 修饰类」（命名破坏性变更 sm/lg）                                      |
| 7   | disabled 状态                          | input「disabled：is-disabled + 原生 disabled」                                           |
| 8   | readonly 状态                          | input「readonly：is-readonly + 原生 readonly，保持可聚焦」                               |
| 9   | invalid 状态                           | 破坏性 → input「status：error/success/warning 状态类与 aria-invalid」                    |
| 10  | clearable 有值且 hover 显示清除按钮    | input「clearable：有值且悬停时显示清空按钮，点击清空并发出事件」                         |
| 11  | clearable 禁用时不显示                 | input「clearable：聚焦时显示；禁用/只读/空值不显示」                                     |
| 12  | showPassword 切换密码可见性            | input「showPassword：切换明文/密文并更新 aria-label」+「空值或禁用时不显示切换按钮」     |
| 13  | showWordLimit 字数统计（'5 / 10'）     | input「showWordLimit：字数统计（旧格式 "5 / 10"）」                                      |
| 14  | showWordLimit textarea 模式字数统计    | 迁移 → textarea「maxlength + showWordLimit：计数（旧格式 "4/100"）+ describedBy 关联」   |
| 15  | showWordLimit 不显示（没有 maxlength） | input「showWordLimit：无 maxlength / 非 text / 禁用时不显示」                            |
| 16  | prefix 插槽                            | input「prefix/suffix/prepend/append 插槽与修饰类」                                       |
| 17  | suffix 插槽                            | 同上                                                                                     |
| 18  | prepend 插槽                           | 同上                                                                                     |
| 19  | append 插槽                            | 同上                                                                                     |
| 20  | focus 和 blur 事件                     | input「focus/blur 事件透传 FocusEvent」                                                  |
| 21  | change 事件                            | input「change 事件：原生 change 发出值」                                                 |
| 22  | keydown 事件                           | input「keydown 事件透传」                                                                |
| 23  | aria-required 和 id                    | input「aria-required 与稳定 id：缺省 fit-input-N 唯一，显式 id 优先」（id 改稳定计数器） |
| 24  | aria-describedby（describedby）        | 破坏性 camelCase → input「describedBy 属性输出 aria-describedby」+ FormItem 合并用例     |
| 25  | expose focus blur select clear         | input「expose：focus/blur/select/clear」                                                 |
| 26  | maxlength 属性传递到 input             | input「maxlength/minlength/name/placeholder/tabindex/autofocus/inputStyle 落原生 input」 |
| 27  | placeholder 属性                       | 同上                                                                                     |

### FInputNumber（14 条）

| #   | 旧用例                                     | 新测试 / 说明                                                                             |
| --- | ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| 1   | mount with default（medium）               | input-number「默认渲染：md 尺寸 + 空值 textbox 语义 + 空值展示空串」（命名 md）           |
| 2   | v-model updates（increase/decrease）       | input-number「v-model：increase/decrease 按钮步进并发出 change（含旧值）」                |
| 3   | min and max constraints（setCurrentValue） | input-number「min/max：输入中不 clamp 不 emit，blur 提交时截断」（显式输入状态）          |
| 4   | step control                               | input-number「step：自定义步长」                                                          |
| 5   | precision control                          | input-number「precision：展示格式化 + 步进浮点误差按精度取整」+「输入中超位小数即时截断」 |
| 6   | size classes                               | input-number「size：sm/lg 修饰类」                                                        |
| 7   | disabled state                             | input-number「disabled：is-disabled + 原生 disabled + 按钮禁用 + 阻断步进」               |
| 8   | controls position（right）                 | input-number「controlsPosition=right：右侧竖排渲染加减双按钮（修正旧版缺陷）」            |
| 9   | without controls                           | input-number「controls=false：is-without-controls 且不渲染按钮」                          |
| 10  | keyboard navigation                        | input-number「键盘：ArrowUp/ArrowDown 步进并阻止默认行为」                                |
| 11  | focus and blur events                      | input-number「focus/blur 事件透传 FocusEvent」                                            |
| 12  | step strictly（5→6 step3）                 | input-number「stepStrictly：提交值取整到 step 倍数（5 → 6，step=3）」                     |
| 13  | min disabled when at minimum               | input-number「边界：到达 min/max 时对应按钮禁用（<=/>= 旧语义）」                         |
| 14  | max disabled when at maximum               | 同上                                                                                      |

### FTextarea（16 条）

| #   | 旧用例                                            | 新测试 / 说明                                                                        |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------------------ |
| 1   | mount with default（medium,rows2）                | textarea「默认渲染：md 尺寸 + rows=2」                                               |
| 2   | v-model updates                                   | textarea「v-model：输入发出 update:modelValue，回流后展示同步」                      |
| 3   | change event                                      | textarea「change 事件：原生 change 发出值」                                          |
| 4   | size classes                                      | textarea「size：sm/lg 修饰类」                                                       |
| 5   | disabled state（f-textarea--disabled）            | textarea「disabled：is-disabled + 原生 disabled + aria-disabled」（类名破坏性 is-*） |
| 6   | readonly state                                    | textarea「readonly：is-readonly + 原生 readonly + aria-readonly」                    |
| 7   | maxlength and word limit（'4/100'）               | textarea「maxlength + showWordLimit：计数（旧格式 "4/100"）+ describedBy 关联」      |
| 8   | minlength（is-invalid）                           | textarea「超长/不足：is-invalid + aria-invalid」                                     |
| 9   | resize prop                                       | textarea「resize：行内 resize 样式」                                                 |
| 10  | autosize                                          | textarea「autosize=true：is-autosize + 挂载后按行高计算高度」                        |
| 11  | rows prop                                         | textarea「rows 属性透传」                                                            |
| 12  | placeholder                                       | textarea「placeholder/name/form/autofocus 落原生 textarea」                          |
| 13  | focus and blur events                             | textarea「focus/blur 事件透传 FocusEvent」                                           |
| 14  | aria attributes（label→aria-label,aria-disabled） | textarea「label → aria-label；稳定 id 显式优先且缺省唯一」+ disabled/readonly 用例   |
| 15  | expose methods（+resizeTextarea）                 | textarea「expose：focus/blur/select/resizeTextarea」                                 |
| 16  | autosize with minRows and maxRows                 | textarea「autosize：minRows/maxRows 高度截断 + 溢出滚动」                            |

新增覆盖（旧版无）：三组件 FormItem/ConfigProvider 上下文继承、validateEvent 门控、IME 组合保护、稳定 ID 唯一性、InputNumber valueOnClear/非法输入回退/change 同值抑制/外部回流不打断输入、Input formatter/parser 与 wrapper 点击聚焦、Textarea describedBy 三方合并。

## 五、两轮自检证据

### 第一轮（静态 + 单测 + 产物，v2 内执行）

| 检查                 | 命令                                                                            | 结果                                                                                                                                                                                                                                                   |
| -------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 单元测试（全量）     | `pnpm test:unit`                                                                | 35 文件 450/450 通过（含本任务 77：input 29 / input-number 27 / textarea 21）                                                                                                                                                                          |
| 覆盖率（三组件过滤） | `pnpm exec vitest run --coverage packages/ui/src/{input,input-number,textarea}` | input.vue St/Ln 100 Fn 96.66 Br 94.02；input-number.vue St 98.54 Ln/Fn 100 Br 89.74；textarea.vue St 98.01 Ln/Fn 100 Br 93.22（阈值 St/Ln/Fn≥90 Br≥85；过滤运行的全局阈值报错系未跑其他组件测试，属预期。数字按独立评审复跑实测更正，原稿误记 St 100） |
| Lint                 | `pnpm lint`                                                                     | 0 warnings 0 errors                                                                                                                                                                                                                                    |
| 格式                 | `pnpm format:check`                                                             | 全部通过                                                                                                                                                                                                                                               |
| 类型                 | `pnpm typecheck`                                                                | 通过                                                                                                                                                                                                                                                   |
| 生成 + 构建          | `pnpm build:ui`                                                                 | 19 个组件入口生成并构建完成                                                                                                                                                                                                                            |
| 包产物               | `pnpm test:package`                                                             | 5 文件 48/48 通过                                                                                                                                                                                                                                      |
| 摇树                 | `pnpm test:treeshake`                                                           | 1 文件 8/8 通过                                                                                                                                                                                                                                        |

### 第二轮（真实浏览器，沙箱外串行，FIT_TEST_PORT=5330 FIT_GALLERY_TEST_PORT=5340）

| 检查                     | 命令                                                                                                                        | 结果                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| e2e（3 浏览器 × 4 视口） | `playwright test --project=chromium-* --project=firefox-* --project=webkit-* c05.spec`（internal/testing 内直调，端口同上） | 192/192 通过（7.1m）                                                    |
| 无障碍（axe 明暗）       | `playwright test --project=a11y-chromium c05.spec`                                                                          | 19/19 通过（8 示例 × 明暗 + 错误态 + 画廊明暗，零 serious/critical）    |
| 视觉基准（画廊明暗）     | `playwright test --project=visual-chromium c05.spec`（先 --update-snapshots 生成基准再复跑）                                | 2/2 通过零差异；仅新增 `visual-chromium/c05-light.png` / `c05-dark.png` |

自检期间发现的问题与修复：

1. 测试可选链双重索引在 oxlint（no-unsafe-optional-chaining）与 vue-tsc（noUncheckedIndexedAccess）下报错 → 改为 `?.[0]?.[0]` 安全形式。
2. input-number 表单示例规则带 `trigger: 'change'` 时，blur 的 `validate('blur')` 无匹配规则会清空刚产生的 change 错误（FormItem 既有契约）→ 示例规则改为不限定 trigger，e2e 通过。
3. Playwright 位置过滤参数按完整路径匹配，worktree 目录名 `c05` 会命中全部测试文件 → 过滤须用 `c05.spec`（已验证 213 用例 / 3 文件）。

## 六、遗留与偏差

- 画廊共享 `app.vue` 按 ADR-005 §6 由 Lead 接线，本分支未提交其改动（自检临时接线已还原）。
- 视觉基准仅生成/提交本任务 `c05-light.png` / `c05-dark.png`，未触碰他人基准与整页基准。
- InputNumber 表单示例中"change 校验后 blur 清空错误"为 FormItem trigger 过滤的既有语义（C04 契约），非本任务引入；示例以不限定 trigger 的规则规避。
- ~~InputNumber 空值（null）时省略 `aria-valuenow`、a11y 验收以非空值渲染规避~~ 已按评审 major-1 修复：空值 role 降级 `textbox` 并省略 value 系列 aria 属性，非空恢复 `spinbutton`；a11y 遍历的 input-number/basic 示例已加入空值实例（见修复记录）。画廊错误态表单的数量错误仍以 integer 规则（2.5）演示。
- minor-B（TDD 测试与实现同 commit 2e7470b）为过程偏差记录项，按 Lead 裁决不改历史。

## 七、修复记录（评审 NEEDS_FIXES 后，base 30ace0a）

### 修复项与提交

| 评审项       | 修复内容                                                                                                                                                                                      | 提交      |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| major-1      | InputNumber 空值 role 降级 `textbox` 并省略 aria-valuenow/valuemin/valuemax（textbox 不允许 value 系列属性），非空恢复 `spinbutton`；单测补空/非空断言与空→非空→空切换（27→28 条）            | `670d35b` |
| minor-A      | Textarea 恢复原生 `:maxlength/:minlength` 绑定（与 FitInput 及 1.x 硬限制语义一致），types JSDoc 同步；单测补原生属性绑定（21→22 条）；文档撤销「不绑定原生」披露                             | `ea495b5` |
| major-1 验收 | input-number/basic 示例（a11y 遍历页，未新增示例 ID）加入空值实例 `in-empty`；e2e 新增空值 textbox↔spinbutton 切换用例、Textarea 用例补 maxlength 键入截断断言（e2e 16→17 条）                | `48f1a92` |
| minor-A 文档 | input-number.md 空值 aria 语义、textarea.md 原生长度绑定措辞                                                                                                                                  | `5a57a01` |
| minor-C/D    | 本报告 §2.5 describedBy 表述更正（仅 Textarea 合并计数 id，Input 计数 span 无 id 未合并）；§5 覆盖率按评审实测更正（input-number St 98.54 / textarea 98.01）；§4 用例名与 §6 规避披露同步更正 | 本提交    |
| minor-B      | 过程记录项，不改历史（Lead 裁决）                                                                                                                                                             | —         |

### 复跑证据（修复后，v2/ 内执行）

静态（沙箱内）：

| 命令                 | 结果                                                                                                                                                                                                              |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test:unit`     | 35 文件 452/452 通过（450.6s；本任务 79：input 29 / input-number 28 / textarea 22）                                                                                                                               |
| `pnpm lint`          | 0 warnings 0 errors（351 文件）                                                                                                                                                                                   |
| `pnpm typecheck`     | 通过（vue-tsc 无输出，exit 0）                                                                                                                                                                                    |
| `pnpm build:ui`      | 19 个组件入口生成并构建完成；随后 `git status` 仅本次修复文件，无生成产物漂移                                                                                                                                     |
| `pnpm format:check`  | 455 文件全部通过（改动文件先经 oxfmt 绝对路径格式化）                                                                                                                                                             |
| 三组件覆盖率过滤运行 | 79/79 通过；input.vue St 100 / Br 94.02 / Fn 96.66 / Ln 100；input-number.vue St 98.55 / Br 90.24 / Fn 100 / Ln 100；textarea.vue St 98.05 / Br 93.22 / Fn 100 / Ln 100（均达标；全局阈值报错系过滤运行，属预期） |

真实浏览器（沙箱外串行，FIT_PLAYGROUND_PORT=5110 FIT_TEST_PORT=5330 FIT_GALLERY_TEST_PORT=5340，临时接线 app.vue 后已 `git checkout --` 还原）：

| 命令                                                                                                                                    | 结果                                                                                                                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 c05.spec` | 17/17 通过（23.5s，含新增空值语义用例）                                                                                                                                                           |
| `pnpm test:a11y`                                                                                                                        | 55/55 通过（51.4s；input-number/basic 含空值实例，零 serious/critical）                                                                                                                           |
| `pnpm test:visual`                                                                                                                      | 9 通过 / 4 失败（1.3m）。C05 画廊明暗 2/2 通过（基准未动，无需重生成 PNG）；c02–c04 分片全过；4 失败恰为画廊整页明暗 + playground 明暗（临时接线内容增长，预期基准过期，Lead 合并接线后统一处理） |

- 复跑后工作区干净（仅本报告提交），三端口已释放；e2e 全浏览器矩阵由 Lead 合并后统一复跑。
