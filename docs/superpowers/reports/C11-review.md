# C11 独立评审报告 — FitSelect / FitCodeBlock

- 评审对象：分支 `fit2/c11-select`（worktree `.worktrees/c11`），base `8e66a7d` → tip `c25cf88`（7 提交，35 文件 +3985 行）
- 任务卡：`docs/superpowers/tasks/C11.md`；交付报告：`docs/superpowers/reports/C11-report.md`
- 评审方式：两轮独立审查（第一轮需求符合性、第二轮工程质量），全部结论基于源码实证 + 本机复跑验证 + 浏览器运行时实证
- 评审日期：2026-12-25

## 0. 最终判决

**NEEDS_FIXES** — 1 major / 2 minor。

- **MAJOR-1**：Select `onKeydown` 缺少 IME 组合期守卫，真实 IME 确认回车会误提交选中并关闭浮层（浏览器运行时实证成立，违反 ADR-005§5 与任务卡 IME 契约）。
- **MINOR-1**：CodeBlock 动态 `import('./highlight')` 无 `.catch`，chunk 加载失败产生未处理 Promise rejection。
- **MINOR-2**：treeshake matrix 不含 C11 fixture，"高亮异步分离"以 dist chunk 检索证据替代（交付报告已披露，本评审独立复核成立；建议集成期补 fixture）。

除 MAJOR-1 外，需求逐项达标、工程质量良好；修复 MAJOR-1（一处守卫 + 补一条组合期 Enter 测试）即可转 ACCEPTED。

## 1. 第一轮：需求符合性逐项核对

### 1.1 FitSelect

| 需求                      | 实现位置（select.vue）                                                                                                                                                                                                                                        | 结论                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| v-model 单选/多选         | props `modelValue` + `update:modelValue`/`change` 受控发射；多选追加/反选、浮层保持打开                                                                                                                                                                       | 达标                                                                |
| options / 分组            | `FitSelectOption.children` 递归 flatten；分组标题不可选、过滤保留命中分组                                                                                                                                                                                     | 达标                                                                |
| filterable + filterMethod | 内嵌 `input role="combobox" aria-autocomplete="list"`；缺省 label 包含（忽略大小写），可自定义                                                                                                                                                                | 达标（过滤路径）                                                    |
| IME 保护                  | `compositionstart` 置 `isComposing`（L527）、`handleQueryInput` L332 组合期不过滤、`compositionend` L337 一次性提交                                                                                                                                           | **部分达标**：输入过滤路径有保护，**keydown 路径无守卫**（MAJOR-1） |
| clearable                 | `showClear` 悬停/聚焦显示；单选置 `''`、多选置 `[]`，发 `clear`                                                                                                                                                                                               | 达标                                                                |
| 稳定 ID（禁实例 UID）     | `nextOverlayId`（dialog/use-overlay.ts 模块级计数器）派生 combobox/listbox/option id                                                                                                                                                                          | 达标                                                                |
| 浮层复用冻结接线          | `useFloating`（tooltip/use-floating.ts）：`nextZIndex` + `computePosition`（overlay/position.ts），resize/scroll 重算，关闭/卸载清理；两冻结文件均不在 diff 中，接口零改动                                                                                    | 达标                                                                |
| teleportProps 继承        | L448-450 Teleport 浮层根绑 `config.teleportProps`；`teleport=false` 时 inline（`clampToViewport` 与 ADR-005§8.4 一致）                                                                                                                                        | 达标                                                                |
| listbox 键盘              | L279 `onKeydown`：ArrowDown/Up 循环跳过 disabled、Enter 选中/展开、Space 非搜索开合、Home/End 首尾、Esc 关闭、Tab 关闭不抢焦点（`skipRestore`）；typeahead 为任务卡可选项，未实现已披露                                                                       | 达标                                                                |
| combobox aria 契约        | `aria-expanded`/`aria-controls`/`aria-activedescendant`；option `aria-selected`/`aria-disabled`                                                                                                                                                               | 达标                                                                |
| 外部点击关闭 + 焦点还原   | `useOutsideClose` + `useEscapeStack`（L378-404，flush: sync 入栈）；`tryRestoreFocus` L364 仅在焦点滞留 body/浮层时还原，不抢占                                                                                                                               | 达标                                                                |
| FormItem 集成             | `hasInjectionContext()` 守卫注入 `FORM_ITEM_CONTEXT_KEY`；size/disabled/status 优先级 prop > FormItem > ConfigProvider；errorId 并入 `aria-describedby`、`aria-invalid`；change/blur 按 trigger 调 validate（`validateEvent` 可关）；`name` 渲染 hidden input | 达标                                                                |

### 1.2 FitCodeBlock

| 需求           | 实现位置（code-block.vue）                                                                                                                                                                        | 结论                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| 行号           | `lineNumbers` prop，行号 span `aria-hidden="true"`                                                                                                                                                | 达标                            |
| 复制 + 反馈    | `navigator.clipboard.writeText` 优先，降级 `execCommand('copy')` 且临时 textarea `finally` 清理；按钮 `aria-label="复制代码"`；`role="status"` 已复制/复制失败 2s 复位；`onScopeDispose` 清计时器 | 达标                            |
| 高亮异步按需   | L27 `import('./highlight')` 动态加载；首帧 `plainLines` 纯文本降级；`highlightSeq` 竞态保护（仅最后一次变更生效，有专测）                                                                         | 达标（缺 `.catch`，见 MINOR-1） |
| 禁 v-html      | 全部 token 经 `<span>{{ text }}</span>` 插值；XSS 专测覆盖 `<script>alert(1)</script>`                                                                                                            | 达标                            |
| 明暗语义配色   | 无 theme prop，祖先 `data-fit-theme` 驱动；token 色全 `--fit-` 变量，明暗对比度手算均 ≥4.5，axe + visual 双验证                                                                                   | 达标                            |
| 零新第三方依赖 | 自研 tokenizer（highlight.ts，340 行），不引入 shiki；`v2/pnpm-lock.yaml`、`v2/package.json` 相对 base 零 diff（已核）                                                                            | 达标                            |

### 1.3 交付面

- **Vapor 纯净**：两组件及示例/画廊均 `<script setup lang="ts" vapor>`；禁用 API（getCurrentInstance/实例 UID/defineModel 读回等）grep 零命中；props+emit 受控，无读回陷阱。
- **迁移 17 条**（旧 FSelect 13 + FCodeBlock 4）：对照主工作区 `packages/fit-ui/src/F{Select,CodeBlock}/__tests__/` 逐条核对，新测试为真实 DOM 行为断言（强于旧 vm 内部断言），无假等价；multipleLimit 不截断已选值等旧语义保留。
- **破坏性披露**：与旧 `Select.ts` props 清单一致（remote/remoteMethod/loading/allowCreate/collapseTags*/reserveKeyword/defaultFirstOption/popperClass/tagType 移除、placement 收敛、size 档位更名；CodeBlock lang→language、theme/showCode/全屏移除、类名体系更换）。
- **文档**：select.md / code-block.md 符合计划 9.6 模板全部节，不适用节标"无"。
- **画廊/visual**：c11.vue 静态摆拍；visual 仅新增 c11 明暗两张基准（threshold: 0），未触碰他人基准。
- **生成产物**：index/full/style/theme/generated/resolver/vite/package.json 均经 `build:ui` 管线再生成，diff 与生成器格式一致，无手写痕迹。
- **边界纪律**：diff 仅触 allowed_paths；锁文件、根配置、`app.vue` 零改动（`git diff 8e66a7d..HEAD` 核实）。

## 2. 第二轮：工程质量

- **测试质量**：select.test.ts 32 例 + code-block.test.ts 20 例，断言真实行为（事件负载、aria、DOM 结构、计时器复位）；IME 过滤、键盘全套、多选上限、竞态、卸载清理均覆盖；afterEach 清浮层 DOM/计时器/clipboard stub，无跨用例泄漏。
- **e2e/a11y/visual**：e2e 10 用例 × 3 浏览器 × 4 视口 = 120；a11y 18 用例（6 demo × 明暗 + 4 动态交互态 + 画廊明暗）；断言与任务卡场景对应。
- **缺口**：IME 测试（单测 + e2e）只覆盖"组合期输入不过滤、compositionend 提交"，**未覆盖组合期 Enter/Esc keydown**，恰为 MAJOR-1 逃逸原因。
- **资源清理**：浮层 watch/resize/scroll 监听、Esc/外部点击栈、复制计时器、降级 textarea 均有清理路径，抽查无泄漏。

## 3. 问题清单

### MAJOR-1：Select onKeydown 无 IME 组合期守卫，组合期 Enter 误提交选中

- 位置：`v2/packages/ui/src/select/select.vue` L279-326（`onKeydown`）。函数仅守卫 `disabled`，未检查 `isComposing.value` 或 `event.isComposing`。
- 机理：真实 Chrome IME 组合中的确认回车会派发 `keydown { key: 'Enter', keyCode: 229, isComposing: true }`，命中 `case 'Enter'` → `selectOption(active)` 提交选中并关闭浮层，且 `preventDefault()` 干预组合确认。违反 ADR-005§5"composition 期间不更新 model"与任务卡"IME 期间不提交"。
- **运行时实证**（Chromium，`/demo/core/select/filterable?theme=light`，Playwright 驱动）：
  1. 点击展开：`state=""`，5 options，`aria-expanded=true`；
  2. `compositionstart` 后输入"杭"（input 事件）：仍 5 options，`state=""`（过滤保护生效）；
  3. 派发 `keydown Enter(isComposing:true, keyCode:229)`：**`state="" → "bj"`，`aria-expanded=false`，options=0，`defaultPrevented=true`** —— 组合未结束即误提交当前 active 选项并关浮层；
  4. 附加实证：组合期派发 `keydown Escape(isComposing:true)` 同样关闭浮层（Esc 经 `useEscapeStack` 文档级监听，L378 无组合守卫；真实 IME 中 Esc 常用于取消候选）。
- 修复建议：`onKeydown` 开头加 `if (isComposing.value || event.isComposing) return`；Esc 栈回调（L378-380）同样在组合期跳过（或至少不关闭）。补一条单测/e2e：`compositionstart` 后派发 `isComposing` Enter，断言 model 不变、浮层保持打开。

### MINOR-1：CodeBlock 高亮动态 import 无 .catch

- 位置：`v2/packages/ui/src/code-block/code-block.vue` L27。`import('./highlight').then(...)` 无 rejection 处理；chunk 网络加载失败时产生未处理 Promise rejection（控制台报错/可能触发全局 onunhandledrejection）。纯文本降级渲染仍可用，功能不中断，故定 minor。
- 建议：补 `.catch(() => {})`（保持 plainLines 降级）或 catch 内显式置 `tokenLines.value = null`。

### MINOR-2：treeshake matrix 不含 C11 fixture

- 任务卡第 8 条要求 treeshake 证明高亮异步分离；`tests/treeshake/matrix.test.ts` 为 probe fixture 级验证，不含 C11。交付报告 §2.4 已如实披露，并以 dist chunk 证据替代。
- 本评审独立复核该替代证据**成立**（见 §4.2）：高亮独立 chunk、唯一动态引用方为 code-block chunk、入口零静态引用。定 minor（证据形式缺口而非功能缺陷），建议集成期为 treeshake matrix 补 C11 场景固化该约束。

### 观察项（不计缺陷）

- filterable 展开态 Home/End 被用于选项首尾导航而非输入光标移动：APG combobox 模式允许此行为，与主流实现一致，不作问题计。

## 4. 抽查复跑证据（本评审独立执行，非转抄）

### 4.1 单测与 treeshake

- `pnpm vitest run packages/ui/src/select packages/ui/src/code-block`（cwd `v2/`）：**2 文件 52/52 通过**（select 32 + code-block 20）。
- `pnpm test:treeshake`：**8/8 通过**（场景 1-8，含场景 4 异步 chunk 分离）。

### 4.2 dist 高亮分离复核

- `v2/packages/ui/dist/highlight-Dtl5af7n.js` 存在，**6779 B**；`code-block-Bgv4m_Gs.js` 4611 B。
- `grep -rl "highlight-" dist --include="*.js"` 唯一命中 `code-block-Bgv4m_Gs.js`（动态 import）。
- `grep -c "highlight" dist/index.js dist/full.js` 均为 **0** → 首屏入口不背高亮代码。

### 4.3 浏览器测试复跑（chromium 单引擎抽查）

临时接线 `v2/tests/fixtures/component-gallery/src/app.vue`（import + 渲染 C11Section，参照既有分片模式），跑完已 `git checkout --` 还原，未提交：

- e2e：`FIT_TEST_PORT=5336 FIT_GALLERY_TEST_PORT=5346 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 ../../tests/e2e/components/c11.spec.ts` → **10/10 通过（27.8s）**。
- a11y：同环境变量，`--project=a11y-chromium ../../tests/accessibility/components/c11.spec.ts` → **18/18 通过（30.8s）**。
- 全矩阵（e2e 120/120、a11y 18/18、visual 2/2）由 Lead 亲验，日志 `v2/gate-logs/lead-c11-*.log`；本评审抽查与其结论一致。

### 4.4 MAJOR-1 运行时实证命令

playground dev（端口 5336）+ `@playwright/test` chromium 无头脚本：`compositionstart` → 置值"杭" + `input` 事件 → 派发 `new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, isComposing: true, bubbles: true, cancelable: true })`，观测 `data-testid="select-filterable-state"` 与 `aria-expanded`。输出：

```
open: state= "" options= 5 expanded= true
composing: options= 5 state= ""
composing-Enter: defaultPrevented= true state= "bj" expanded= false options= 0
composing-Esc: expanded= false options= 0
```

未修改仓库任何源码/测试；实证后服务已停止、临时接线已还原、工作区干净。

## 5. 集成期遗留（非缺陷，交付报告已披露）

- 画廊 `app.vue` 正式接线与 gallery/playground 共享基准重生成归 Lead（ADR-004 接线层纪律）。
- 本评审的 MAJOR-1/MINOR-1 修复属 C11 范围，应在本分支完成后再接入集成。

## 6. 结论

需求符合性与工程质量整体扎实：冻结接口零改动、迁移对照真实、测试断言可信、体积/安全/无障碍证据齐全。唯一阻断项为 **MAJOR-1（IME 组合期 keydown 无守卫）**，已浏览器实证、修复面小（一处守卫 + Esc 回调守卫 + 补测试）。判决 **NEEDS_FIXES（1 major / 2 minor）**。
