# C13 评审报告 — FitForm 表单能力增强

- 评审人：Lead（Captain FitUI）
- 评审日期：2026-12-29
- 被评审分支：`fit2/c13-form`（tip `620e0ed`，代码 `832e89d`，基准 `1c70bd3`）
- 合并提交：见 `git log`（`--no-ff` 合并入 `fit2/c00-integration`）
- 结论：**ACCEPTED**（需求符合性 + 工程质量两轮通过；Lead 在 `.worktrees/c13` 复跑 15 项检查，14 项全绿 + 全量 a11y 409 passed / 2 failed 均为既有 `q04-core` `avatar/fallback` 外部 URL 超时环境抖动，C13 定向 a11y 26 passed）

## 一、需求符合性评审

| 任务卡 C13 / ADR-010 §4 / 方案 §C13 要求 | 判定 | 证据 |
|---|---|---|
| 嵌套字段路径（`user.address.city`、数组下标归一化、禁止原型路径段） | ✅ | `packages/ui/src/form/path.ts`：`parseFormPath`/`canonicalFormPath`/`getFormPath`/`setFormPath`；拒绝 `__proto__`/`constructor`/`prototype` 与畸形路径（不读不写 + DEV 告警去重）；单测覆盖 |
| 数组字段及动态增删（`items.0.name`、数组整体规则与子项规则并存） | ✅ | 路径注册/注销、`rules` 键点分/方括号互配、`type: 'array'`/`min`/`max`/`len` 与子项规则并存；修复空数组非 required 跳过 `min`/`len`；单测 + e2e 通过 |
| 动态规则与条件校验（`rules` 函数形式、响应式更新、`required` 推导） | ✅ | `FitFormRuleSource` 函数 `(model) => FitFormRule \| FitFormRule[]`；校验时求值、响应式更新生效、`required` 推导同步；单测 + e2e 通过 |
| 局部校验、清除校验、重置初始值 | ✅ | Form expose `validateField`/`clearValidate`/`resetFields`/`scrollToField`；FormItem 既有方法保留；单测 + e2e 通过 |
| 多字段关联校验（validator 第 4 参数 `{ model, prop }`、`dependencies`） | ✅ | `FitFormRuleContext` 第 4 参数（三参数调用兼容）；`dependencies` 深度监听依赖字段变化自动重校验；单测 + e2e 通过 |
| 异步校验竞态保护 | ✅ | 字段级序号 + 最新 Promise；Form 调用序号；过期结果不写回/不 emit/不滚动；`clearValidate`/`resetField` 使在途校验失效；无未处理拒绝；先红后绿证据 `c13-review-r2-red/green.log` |
| 提交失败定位首个错误字段 | ✅ | `validate()` 失败按 DOM 顺序定位首个错误 FormItem，`scrollIntoView` + 聚焦首个可聚焦控件；Dialog/Drawer 滚动容器内生效；单测 + e2e 通过 |
| Drawer、Dialog 内表单联动 | ✅ | 校验、聚焦、滚动定位、关闭后重置与重新打开恢复初始值；示例 `dialog-form`/`drawer-form` + e2e 通过 |
| Form/FormItem `readonly` 上下文 + B01–B04 与既有控件接入 | ✅ | Form `readonly` + FormItem `readonly` 上下文；input/textarea/input-number/checkbox/radio/switch/date-picker/date-range-picker/time-picker/upload 接入（显式 prop 优先）；`FitSelect` 按 ADR-010 §5 由 C14 添加并继承上下文（C13 未越界） |
| 文档/示例/生成产物/测试/消费 | ✅ | `apps/docs/components/form.md` 更新（`check:api` 41 组件 0 差异）；8 个新示例（公开示例 135 → 143）；16 张新视觉基准；e2e 16、visual 144、a11y 定向 26；`test:package` 93、`test:treeshake` 37、`test:consumer` 35 |

## 二、工程质量评审

- 改动范围：119 文件，全部在任务卡 allowed paths 内（`packages/ui/src/form/`、10 个控件 `readonly` 接入、locale、生成产物、`apps/docs/components/form.md`、`tests/**`、报告、`gate-logs/` 证据）；`pnpm-lock.yaml`、`pnpm-workspace.yaml` 零 diff；未新增依赖。
- TDD：红证据 `gate-logs/c13-tdd-red.log`（exit 1）→ 实现后绿；评审补充竞态用例先红后绿（`c13-review-r2-red.log`/`c13-review-r2-green.log`）。
- 视觉基准：新增 16 张 `c13-*.png`（8 示例 × 明暗）；更新 2 张既有 `playground-{light,dark}.png`（首页新增 8 个 form 示例链接，+256px = 8×32px；before/after sha 证明其余既有基准零改动）。Lead 复核渲染图（`c13-readonly-light`、`c13-nested-dark`）：readonly 状态与嵌套表单渲染正确；接受。
- 公共 API：新增 `FitFormRuleSource`、`FitFormRuleContext`；`FitFormRule.dependencies` 与 validator 第 4 参数（向后兼容）；`FitFormProps.readonly`/`FitFormItemProps.readonly`；Form expose 4 个新方法；上下文扩展 `readonly`/`scrollToField`/`getElement`；控件 `readonly` 继承上下文；无破坏性变更。
- 两轮自评审发现并修复：空数组 `min`/`len` 失效、`select` 归属 C14 不越界、文档/JSDoc 精确化、数组项快照语义、date/time trigger 非法 `aria-readonly`（axe critical）、示例控件缺可访问名称、`validate()` 依赖竞态误判、`nextTick` 过期滚动、`clearValidate` 取消在途校验返回值。
- 遗留说明（接受，不阻塞）：
  1. `FitSelect` 的 `readonly` 由 C14 添加并继承 C13 上下文（ADR-010 §5 已约定）。
  2. 全量 a11y 2 个失败为既有 `q04-core` `avatar/fallback` 外部 `https://invalid.example.com/broken.png` 超时环境抖动（C12 已记录同类抖动，与 C13 无关）；C13 定向 a11y 26 passed、全量其余 409 passed。
  3. FormItem 在数组项重排/删除时保留注册时初始值快照；同一实例复用于完全不同字段建议加 `key`。
  4. `FitFormRuleContext.model` 为当前响应式 model 引用（JSDoc 提示勿直接修改）。
  5. 本机仅 Chromium；Firefox/WebKit 与 tablet/laptop 视口未运行（全量跨浏览器矩阵由 CI 夜间/发布候选 workflow 覆盖）。
  6. `pnpm test:perf` 不在 C13 门禁清单，未改性能基线。

## 三、Lead 复跑验证（.worktrees/c13，合并前）

日志：`gate-logs/c13-lead-verify.log`（2026-12-29 02:38–02:51 +08:00）

| 检查 | 结果 |
|---|---|
| `pnpm lint` / `pnpm format:check` / `pnpm typecheck` | PASS（exit 0） |
| `pnpm test:unit` | PASS（116 文件 / 1758 用例） |
| `pnpm test:coverage` | PASS（116 文件 / 1758 用例；Statements 98.52% / Branches 94.29% / Functions 99.16% / Lines 99.56%；公共工具 13/13 100%） |
| `pnpm build` | PASS（41 UI + 6 AI） |
| `pnpm test:package` | PASS（11 文件 / 93 用例） |
| `pnpm test:treeshake` | PASS（6 文件 / 37 用例） |
| `pnpm test:consumer` | PASS（types 9 / styles 14 / examples 4 / size-audit 8） |
| `pnpm docs:build` | PASS |
| `docs check:api` / `check:coverage` | PASS（41 组件，缺页 0，差异 0；35 covered / 0 pending / 0 missing） |
| 定向 e2e（`tests/e2e/components/c13.spec.ts`，chromium-desktop-1440 + mobile-390） | PASS（16 passed，24.1s） |
| `pnpm test:visual` | PASS（144 passed，1.4m） |
| `pnpm test:a11y` | 409 passed / 2 failed（均为既有 `q04-core.spec.ts` `avatar/fallback` light/dark 外部 URL 超时环境抖动）；定向 `tests/accessibility/components/c13.spec.ts` 26 passed（19.6s） |

## 四、结论

ACCEPTED。C13 状态 ACCEPTED。下一任务 C14（FitSelect 增强）从 `fit2/c00-integration` 最新 tip 创建 worktree `.worktrees/c14` 派发。

## 五、补记（2026-12-30）：Beta.2 全量 e2e 暴露问题修复

Beta.2 阶段验收全量 Chromium e2e（4 视口）暴露 2 个 C13 引入/遗漏的问题，已由 FITU-23 在 `fit2/c13-form` 增量修复（`68e57a0` 代码、`bbd7df7` 报告），Lead 复核后 `--no-ff` 合并入 `fit2/c00-integration`（`bd2b1d7`）：

1. **文档搜索分区回归（12 项 e2e：d03/d04/docs.spec × 4 视口）**：C13 在 `apps/docs/components/form.md` 新增“`scrollToField(prop)` 可单独调用”，导致“单独”一词出现在基础分区 /components/，破坏既有断言（“单独”仅 AI 分区）。修复：改为“也可直接调用”；`grep -rn '单独' apps/docs/components` 无结果。
2. **Drawer 滚动定位 e2e 在 tablet-768 失败（1 项）**：768×1024 视口下 drawer body 内容不溢出，`el.scrollTop = el.scrollHeight` 后 scrollTop 仍为 0。修复：仅在测试内先设置 `body.style.maxHeight = '240px'` 再滚动；未改示例/产品代码与视觉基准，后续错误提示、聚焦与 `scrollTop < 50` 断言保留。

Lead 在 `.worktrees/integration`（合并后）复跑受影响 e2e：`tests/e2e/components/c13.spec.ts` 4 视口 32 passed、`tests/e2e/docs/{d03,d04,docs}.spec.ts` 4 视口 72 passed（`gate-logs/beta2-acceptance-c2.log`）；FITU-23 侧验证日志 `gate-logs/c13-e2e-fix-4view.log`、`gate-logs/c13-docs-e2e-fix.log`。结论：维持 ACCEPTED。
