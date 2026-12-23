# C04 独立评审报告 — 表单基础组件（Checkbox / Radio / Switch / Form）

## 评审信息

| 项              | 值                                                         |
| --------------- | ---------------------------------------------------------- |
| 评审对象        | `fit2/c04-form` / `.worktrees/c04`（base `a0d54a5` → tip `0e4daa3`，8 提交，68 文件 +5757/-1） |
| 任务卡          | `docs/superpowers/tasks/C04.md`                             |
| 交付报告        | `docs/superpowers/reports/C04-report.md`                    |
| 评审身份        | 独立评审代理（非开发者，未改动任何源码/测试/基准/配置）     |
| 评审方式        | 两轮评审（需求符合性 + 工程质量）+ 全套件实际复跑           |
| 判决            | **ACCEPTED**（附 minor 问题清单，均不阻塞合入）             |

证据范围声明：本报告全部复跑均在 `.worktrees/c04` 内实际执行；评审期间收到的
integration worktree 全量 e2e 通过通知（492 passed）发生在 `.worktrees/integration`，
不属本分支证据，未计入本判决。

---

## 第一轮：需求符合性

### 任务卡逐项核对（全部通过）

| 要求 | 结论 | 证据 |
| --- | --- | --- |
| 4 组件 + CheckboxGroup/RadioGroup/FormItem 齐备 | ✓ | `v2/packages/ui/src/{checkbox,radio,switch,form}/` |
| 旧 48 条用例迁移对照 | ✓ | 旧用例数实测 9+7+9+18+5=48，映射表与旧用例名逐一吻合 |
| 新行为单测 | ✓ | 103 条：checkbox 24 / radio 18 / switch 16 / form 14 / form-item 13 / validate 18，复跑全过 |
| 防过期异步校验 | ✓ | 字段级校验序号（`form-item.vue` validateSeq）；专门单测 `form.test.ts:174-211` 用双 Promise gate 构造确定性竞态，真实有效；e2e `c04.spec.ts:254-277` 浏览器级覆盖 |
| 类型安全注入键、禁 getCurrentInstance | ✓ | `form/context.ts:35,53` InjectionKey + `hasInjectionContext()` 守卫；源码无 getCurrentInstance |
| 公共 composables 零改动 | ✓ | diff 不含 `internal/composables` 目录 |
| rule 类型 / validateRule / 注入键公开导出 | ✓ | `form/index.ts` 导出 FitFormRule、validateRule、两个 context key |
| defineExpose 公开方法 | ✓ | Form validate/validateField/clearValidate/resetFields；FormItem validate/resetField/clearValidate；Checkbox/Radio/Switch focus/blur |
| 错误提示 role=alert + describedby | ✓ | `form-item.vue:65`（仅有错且 showMessage 时生成 describedBy）、`:171`（`<p role="alert">`）；控件侧 `aria-describedby` 接线 |
| size/disabled 上下文继承 | ✓ | 显式 props > Group > FormItem > ConfigProvider（仅 size），与 C01 契约一致；boolean casting 回归有专门单测 |
| FormItem/Group 进导出清单 | ✓ | index/full/whitelist 生成产物含全部 43 个导出名，resolver/入口一致 |
| meta / 样式 tokens / 明暗 | ✓ | 每组件 component.meta.ts；hover 85% color-mix、active token、--fit-duration；明暗全由 token 驱动 |
| examples 齐备 | ✓ | checkbox basic/group/indeterminate、radio basic/group、switch basic/features、form basic/validate/async-validate/reset |
| 文档页 | ✓ | `apps/docs/components/{checkbox,radio,switch,form}.md`，form.md 含异步校验与重置章节 |
| 画廊分片 | ✓ | `sections/c04.vue` 状态×尺寸矩阵 + 全选/异步开关 + 错误态表单 |
| 浏览器验收 spec | ✓ | e2e 16 用例（含 IME composition `c04.spec.ts:222-252`）、a11y 25、visual 2 基准 |
| 生成器再生 + build/package/treeshake | ✓ | 见复跑证据；build:ui 后 git status 干净（产物无漂移） |

### 破坏性变更 7 项核实

| # | 报告声称 | 核实结论 |
| --- | --- | --- |
| ① | Checkbox/Radio 根由 div 改为 label+原生 input | **描述失实**：旧 FCheckbox/FRadio 根本就是 `<label role="checkbox|radio">`（非 div）。实际变更是 ARIA 语义从 label 根移到原生 input，变更本身存在且合理 |
| ② | Switch div→button | ✓ 属实 |
| ③ | Form 根由 div 改为 form | **描述失实**：旧 FForm 根本就是 `<form @submit.prevent>`（非 div）。实际差异仅新增 `novalidate` |
| ④ | small/large→sm/lg | ✓ 属实 |
| ⑤ | resetFields 删键→恢复快照 | ✓ 属实（旧 `FForm/index.vue:259` delete、`FormItem.vue:156` Reflect.deleteProperty → 新 structuredClone 快照） |
| ⑥ | label for 条件化 | ✓ 属实（旧 `FormItem.vue:58` `labelFor = props.for || fieldId` 无条件输出且回退悬空随机 id；新版仅显式传入时渲染，是改进） |
| ⑦ | 校验引擎 min/max 语义变更 + enum/hex | ✓ 属实（旧 typeMap 缺 enum/hex 恒失败、min/max 按 `String(value).length`（旧 index.vue:161/168）→ 新数值比较） |

### Lead 4 关注点结论

1. **watch(checked)+setTimeout(0) 重对齐**（`checkbox.vue:87-92` / `radio.vue:74-79`）：
   机制正确。回调内读取最新 `checked.value`（非捕获值），连续快速按键收敛到终态；
   受控回滚（父不更新模型）时 `checked` 不变 → watch 不触发 → 原生回滚值即模型值，天然一致。
   缺陷：setTimeout 句柄未清理，见 minor-1。
2. **radio 移除 aria-readonly**：只读仅剩 `is-readonly` 类 + click 守卫（`radio.vue:60`），
   可聚焦、axe 通过，但 AT 无法感知只读语义，见 minor-2。checkbox/switch 的
   aria-readonly 合法保留。
3. **画廊 c04.vue 单根 div 包裹**：判合法偏差，见偏差判定 A。
4. **唯一删除行**：`generated/docs-nav.json` 的 `"form": [],` 被生成器填充为 4 组件数组，
   合法生成产物，非手改。

---

## 第二轮：工程质量

### 问题清单（分级）

**Blocker / Major：无。**

**Minor（3 项，不阻塞）：**

- **minor-1｜计时器无清理机制**
  `v2/packages/ui/src/checkbox/checkbox.vue:87-92`、`radio/radio.vue:74-79`：
  `watch(checked)` 内 `setTimeout(..., 0)` 未保存句柄、未在卸载时 clearTimeout，
  仅有 `inputRef` 空值守卫兜底。功能上无害（卸载后 ref 为空即 no-op），但违反
  AGENTS「计时器必须有清理机制」的字面要求。建议：记录句柄并在 onUnmounted 清理。
- **minor-2｜Radio 只读语义对 AT 不可感知**
  `v2/packages/ui/src/radio/radio.vue:60`：readonly 仅 `is-readonly` 类 + onSelect 守卫。
  `role=radio` 不支持 `aria-readonly`（移除是正确的），但未提供替代通道——可在
  radiogroup 上放 `aria-readonly`（group 角色支持）或逐项 `aria-disabled`。
  现状：屏幕阅读器用户无法得知只读态。axe 不报（属语义缺口非违规），a11y 25 用例全过。
- **minor-3｜交付报告破坏性变更描述失实（2 处）**
  `docs/superpowers/reports/C04-report.md` 变更①称旧根为 div（实为 label）、
  变更③称旧 Form 根为 div（实为 form）。迁移用户据报告评估影响时会被误导。
  建议 Lead 合入时修订报告文字；代码行为本身无问题。

**观察项（边缘场景，记录备查，不计问题）：**

- `form-item.vue` validate 过期时 `return false`：若父级并发调用 form.validate，
  过期字段的 false 可能使聚合结果误报失败（下一次校验会纠正，影响窗口极小）。
- FormItem 初始值快照在 setup 时读取：若 `form.model[prop]` 在 FormItem 挂载后才
  赋值，快照为 undefined，resetField 将还原为 undefined。属使用时序约定，文档可提示。
- e2e IME 用例（`c04.spec.ts:222-252`）用 dispatchEvent CompositionEvent 模拟，
  校验仅 change 触发，composition 期间断言强度有限，但满足任务卡要求。

### 偏差判定

- **偏差 A（合法）｜画廊单根 div 包裹**：ADR-004 §2 的 fragment/像素等价约束仅针对
  Lead 提取 C01 的场合；新分片自带视觉基准。包裹 div 无样式，margin collapsing 使
  布局与 fragment 等价；visual 按 locator 截图，基准稳定（本次复跑 2/2 通过佐证）。
  交付报告偏差 1 已如实声明。
- **偏差 B（可接受）｜受控 modelValue prop + emit 而非 defineModel**：AGENTS 字面
  推荐 defineModel，但本实现规避了 vapor defineModel 陷阱且 v-model 完全兼容，
  单测/e2e 证实受控回流正确。判可接受偏差。
- **spinner `0.8s` 字面量**：与 `button/style/index.css:187`（`fit-button-spin 0.8s`）
  先例一致，非问题。

### 亮点

- 防过期校验用序号而非布尔 flag，配合 gate 双 Promise 单测构成确定性竞态验证，质量高。
- boolean prop 显式 `default: undefined` 绕过 Boolean casting，注释清晰且有回归单测。
- resetFields 快照用 structuredClone + 不可克隆回退，语义比旧版删键更符合直觉（已声明破坏性）。
- 原生语义优先（input/button 承载 ARIA），方向键互斥交给原生同名组，实现克制。

---

## 复跑证据（全部在 `.worktrees/c04/v2` 实际执行）

| 套件 | 命令 | 结果 |
| --- | --- | --- |
| Lint | `pnpm lint` | 0 warnings / 0 errors（247 文件） |
| 格式 | `pnpm format:check` | 全部通过（329 文件） |
| 类型 | `pnpm typecheck` | vue-tsc 通过 |
| 单测 | `pnpm test:unit` | **245/245**（21 文件；C04 新增 103 条全过） |
| 构建 | `pnpm build:ui` | 8 组件构建成功；随后 `git status` 干净（生成产物无漂移） |
| 打包 | `pnpm test:package` | **48/48**（5 文件，一次通过，无需重试） |
| 摇树 | `pnpm test:treeshake` | **8/8** |
| e2e | playwright `e2e/components/c04.spec.ts`，chromium/firefox/webkit × 4 视口 | **192/192**（16 用例 × 12 项目，6.7m） |
| a11y | playwright `accessibility/components/c04.spec.ts`，a11y-chromium | **25/25** |
| visual | playwright `visual/components/c04.spec.ts`，visual-chromium | **2/2**（未重生成任何基准） |

浏览器测试环境：`FIT_TEST_PORT=5319`、`FIT_GALLERY_TEST_PORT=5329`（执行前 netstat
确认两端口无 LISTENING），三套件串行执行。visual/a11y 所需画廊接线为临时在
`v2/tests/fixtures/component-gallery/src/app.vue` import 并渲染 C04Section，
测试完毕已 `git checkout` 还原，工作树确认干净，未提交该文件。

覆盖率说明（可选项未复跑）：交付报告的分组件覆盖率数字（checkbox 100/91.66、
radio 97.1/87.5、switch 100/94.64、form 98.1/92.3）未独立复核；全局阈值被
packages/ai 空基线拉低属既有状况，不计入本任务。

---

## 判决

**ACCEPTED** —— 需求符合性全部达标，工程质量良好，全套件复跑零失败。
3 项 minor（计时器清理、radio 只读 AT 语义、报告描述失实 2 处）建议合入后
跟进修复，均不阻塞。

评审提交：仅本文件（见 git log 本报告提交）。
