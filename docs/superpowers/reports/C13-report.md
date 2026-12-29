# C13 交付报告 — FitForm 表单能力增强

## 一、任务信息

| 项目     | 内容                                                                                     |
| -------- | ---------------------------------------------------------------------------------------- |
| 任务编号 | C13（FitUI 2.0 Beta.2，FitForm 表单能力增强）                                            |
| 分支     | `fit2/c13-form`                                                                          |
| worktree | `F:/CodeSpace/FitUI/.worktrees/c13`                                                      |
| 基准 SHA | `1c70bd39dcd0e4b0c636df8e2fa19619d02c4c8b`（`fit2/c00-integration` 验收 tip，含 C12）   |
| 代码提交 | `832e89debad7d07aa8c46e78b40bb892dc453393`（`feat(form): 增强 FitForm 表单能力`）       |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 Captain 最终回复）                                 |
| 依据     | `AGENTS.md`、`CREW.md`、ADR-010 §2/§4、`docs/superpowers/tasks/C13.md`、升级方案 §C13   |
| 状态     | `READY_FOR_REVIEW`                                                                       |

## 二、问题复现（TDD 红证据）

C13 目标：在既有 `FitForm` / `FitFormItem` 上以兼容扩展方式实现嵌套/数组路径、动态规则、多字段关联校验、异步竞态保护、局部校验/清除/重置、提交失败定位首个错误字段、Dialog/Drawer 内联动与 `readonly` 上下文，并同步控件传导、文档、示例、单测、e2e/visual/a11y 与生成产物。实现前先写失败测试并执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/form/__tests__/form-path.test.ts packages/ui/src/form/__tests__/form-nested-array.test.ts packages/ui/src/form/__tests__/form-dynamic-rules.test.ts packages/ui/src/form/__tests__/form-dependencies.test.ts packages/ui/src/form/__tests__/form-async-race.test.ts packages/ui/src/form/__tests__/form-field-ops.test.ts packages/ui/src/form/__tests__/form-readonly.test.ts packages/ui/src/form/__tests__/form-overlay.test.ts` | 8 files failed / 32 failed / 5 passed（路径解析、动态规则、dependencies、竞态、字段操作、readonly、浮层联动均未实现） | 1 | `gate-logs/c13-tdd-red.log` |

实现后浏览器验收阶段复现并处理了以下现象（保留日志）：

- 首轮全量 visual：142 passed / 2 failed，仅 `playground-light.png` / `playground-dark.png` 变化（expected 1440×4577 → actual 1440×4833，+256px = 首页新增 8 个 form 示例链接 × 32px 行高）；像素证据：light diffPixels 102454 / diffRatio 0.0155 / diffBox x24–282 y1516–4576 / topMismatch 0；dark diffPixels 102491 / diffRatio 0.0156 / 同 box；仅更新这两个 playground 基准后全量 visual 144/144 通过。
- 首轮全量 a11y：391 passed / 20 failed；其中 18 项为本次改动引入：date-picker/date-range-picker/time-picker 的 `<button>` trigger 上新增 `:aria-readonly` 触发 axe `aria-allowed-attr(critical)`（b01–b03 6 项 + c13 readonly 2 项 + 动态态部分），以及新示例中 FitInput/FitTextarea/FitInputNumber 缺少可访问名称触发 `label(critical)` / `label-title-only(serious)`；移除 trigger 的 `aria-readonly` 并为示例控件补 `label` 后，定向 a11y 61/61 通过，全量 a11y 409 passed / 2 failed（仅既有 `q04-core` `avatar/fallback` 外部 404 图片回退超时，见第十节）。
- 首轮定向 e2e 16/16 通过；评审第二轮补充异步竞态用例时先红后绿（`gate-logs/c13-review-r2-red.log` → `gate-logs/c13-review-r2-green.log`）。

## 三、根因

1. **既有 FitForm 能力边界**：Beta.1 的 `FitForm` / `FitFormItem` 只支持顶层 `model[prop]` 读写、静态规则数组与基础 `validate()`；缺少嵌套/数组路径、动态规则函数、validator 上下文与 `dependencies`、字段级异步竞态保护、局部校验/清除/重置、首个错误定位与 `readonly` 上下文。
2. **路径解析与原型保护**：新增 `packages/ui/src/form/path.ts`，`parseFormPath` 支持点路径（`user.address.city`）与数组下标（`items.0.name` / `items[0].name` / `matrix[0][1].value`）并归一化为点分规范形式；拒绝 `__proto__` / `constructor` / `prototype` 路径段与畸形路径（空段、非法下标等），非法路径返回 `null` 且不读不写，开发期告警按 prop 去重（`resetFormPathWarningCache` 供测试清理）；`getFormPath` 仅读取自有属性，`setFormPath` 自动创建缺失中间对象/数组并捕获不可写异常。
3. **嵌套/数组字段与动态增删**：FormItem 的 `prop` 经路径解析注册/注销；`rules` 键支持点分与方括号写法互相匹配（`items[0].name` ↔ `items.0.name`）；数组整体规则（`type: 'array'`、`min` / `max` / `len`）与子项规则并存；修复非 required 空数组跳过 `min` / `len` 的缺陷，使空数组仍校验长度约束；动态增删 FormItem 时注册表同步，索引变化后按当前路径校验。
4. **动态规则与条件校验**：新增 `FitFormRuleSource = FitFormRule | FitFormRule[] | ((model) => FitFormRule | FitFormRule[])`；Form `rules` 与 FormItem `rules` 均支持函数形式，在校验时按当前 model 求值，响应式更新后下次校验生效；`required` 必填星号由求值后的规则推导并响应式同步；函数抛错时开发期告警并按空规则处理。
5. **多字段关联校验**：`FitFormRule.validator` 第 4 参数为 `FitFormRuleContext = { model, prop }`，未传上下文时保持三参数调用以兼容既有 `validateRule` 直接调用；规则新增 `dependencies?: string[]`，FormItem 深度监听依赖字段值变化并自动重新校验本字段（支持嵌套路径、数组/对象深层变化），组件卸载后停止监听。
6. **异步校验竞态保护**：FormItem 维护字段级校验序号与最新校验 Promise，await 后序号不符的过期结果不写回错误状态，过期调用返回最新校验结果；Form 维护调用序号，并发 `validate()` 只采纳最后一次结果，过期调用不 emit、不滚动并返回最新结果；`clearValidate` / `resetField` 使在途校验失效；validator 的 callback / boolean / Promise 三形态与 reject 均被捕获，不产生未处理 Promise 拒绝。
7. **局部校验/清除/重置与首个错误定位**：Form expose `validateField(props)`、`clearValidate(props?)`、`resetFields(props?)`、`scrollToField(prop)`，均支持单字段、数组与归一化路径匹配；`resetFields` 恢复 FormItem 注册时快照并清除校验状态；`validate()` 失败时按 DOM 顺序定位首个错误 FormItem，`scrollIntoView({ block: 'center', inline: 'nearest' })` 并聚焦内部首个可聚焦控件（跳过禁用/隐藏控件），Dialog / Drawer 滚动容器内同样生效。
8. **readonly 上下文**：Form 新增 `readonly?: boolean` prop 并写入 `FitFormContext.readonly`；FormItem 新增 `readonly?: boolean` 覆盖 Form 设置并写入 `FitFormItemContext.readonly`；控件以 `readonlyProp ?? formItem?.readonly.value ?? false` 解析，显式 prop 优先于上下文。已接入 input、textarea、input-number、checkbox、radio、switch、date-picker、date-range-picker、time-picker、upload（B01–B04 与既有带 `readonly` prop 控件）；`FitSelect` 在当前基准尚无 `readonly` prop，按 ADR-010 §5 由 C14 添加并继承 C13 上下文，本任务未越界修改。
9. **Dialog / Drawer 内表单联动**：示例与单测覆盖校验、聚焦、滚动定位、关闭后重置与重新打开恢复初始值；Dialog/Drawer 关闭时通过 `resetFields` 恢复快照并清除校验状态。
10. **文档、示例与生成产物**：新增 8 个公开示例（`nested` / `array` / `dynamic-rules` / `dependencies` / `async-race` / `dialog-form` / `drawer-form` / `readonly`），`component.meta.ts` 示例同步为 12 个；`apps/docs/components/form.md` 更新 Props / Events / Slots / Exposes / FitFormRule / 无障碍 / Vapor 章节；`pnpm build:ui` 重新生成 `examples.json`（UI 118 → 126，+8；AI 17 不变，总 135 → 143）、`manifest.json`、`docs-nav.json`；`check:api` 41 组件 0 差异。
11. **视觉基准变化**：playground 首页索引由 `examples.json` 驱动，8 个新 form 示例链接按 ID 排序与既有 form 链接交错，页面高度 +256px；以实际像素 diff 为依据仅更新 `playground-{light,dark}.png`，其余既有基准零改动（`c13-visual-baseline-{before,after}.sha` 对比仅这两个变化 + 新增 16 张 `c13-*.png`）；新增 16 张 `c13-*.png` 基准。
12. **无障碍修正**：移除 date-picker/date-range-picker/time-picker 的 `<button>` trigger 上不合法的 `aria-readonly`（button 角色不支持该属性，保留原有 `aria-disabled` 与 `is-readonly` 样式/交互阻断）；为 8 个新示例的 FitInput/FitTextarea/FitInputNumber 补充 `label`（映射 `aria-label`），使静态态与校验错误态均通过 axe serious/critical 零违规。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `packages/ui/src/form/path.ts`（新增） | 路径解析/归一化/读写、原型路径段拒绝与 DEV 告警去重、`resetFormPathWarningCache`。 |
| `packages/ui/src/form/types.ts` | 新增 `FitFormRuleContext`、`FitFormRuleSource`；`FitFormRule` 增加 `dependencies` 与 validator 第 4 参数；`FitFormProps` / `FitFormItemProps` 增加 `readonly`；更新路径与规则 JSDoc。 |
| `packages/ui/src/form/context.ts` | `FitFormContext` / `FitFormItemContext` 增加 `readonly`；`FitFormField` 增加 `scrollToField` / `getElement`。 |
| `packages/ui/src/form/validate.ts` | 支持 `FitFormRuleContext` 第 4 参数；空数组非 required 仍校验 `min` / `len`；保持三参数 validator 向后兼容。 |
| `packages/ui/src/form/form.vue` | 路径匹配、`validateField` / `clearValidate` / `resetFields` / `scrollToField`、并发 `validate()` 序号与最新结果、失败后 DOM 顺序首个错误定位、`readonly` 上下文。 |
| `packages/ui/src/form/form-item.vue` | 嵌套/数组路径读写与快照重置、动态规则求值、`required` 推导、`dependencies` 深度监听、字段级异步竞态（序号 + 最新 Promise）、`readonly` 上下文、`scrollToField` / `getElement`。 |
| `packages/ui/src/form/index.ts` | 导出 `FitFormRuleContext`、`FitFormRuleSource` 等新增类型。 |
| `packages/ui/src/form/component.meta.ts` | 描述更新，`examples` 同步 8 个新示例（共 12 个）。 |
| `packages/ui/src/{input,textarea,input-number,checkbox,radio,switch,date-picker,date-range-picker,time-picker,upload}/*.vue` | `readonly` 改为 `readonlyProp ?? formItem?.readonly.value ?? false`，接入 Form/FormItem 上下文；显式 prop 优先。 |
| `packages/ui/src/form/examples/{nested,array,dynamic-rules,dependencies,async-race,dialog-form,drawer-form,readonly}.vue`（新增） | 8 个公开示例，含确定性 `data-testid`、可访问 `label`、定时器/异步清理与 Dialog/Drawer 联动。 |
| `packages/ui/src/form/__tests__/{form-path,form-nested-array,form-dynamic-rules,form-dependencies,form-async-race,form-field-ops,form-readonly,form-overlay}.test.ts` + 对应 host（新增） | 新增 8 个单测文件与 host，覆盖路径/原型保护、嵌套数组、动态规则、关联校验、异步竞态、字段操作、readonly 与浮层联动；`validate.test.ts` 补空数组 min/len 用例。 |
| `packages/ui/src/form/__tests__/{form-async,form-item}.test.ts`、`form-context-probe.vue` 与 10 个控件测试 helper | 适配新增 `readonly` / `scrollToField` / `getElement` 上下文成员（仅补 mock 字段，不改既有断言）。 |
| `apps/docs/components/form.md` | 更新嵌套/数组/动态规则/关联校验/异步竞态/字段操作/首个错误定位/Dialog-Drawer/readonly 文档与 API 表。 |
| `packages/ui/src/generated/{examples,manifest,docs-nav}.json` | `pnpm build:ui` 重新生成。 |
| `tests/e2e/components/c13.spec.ts`（新增） | 8 个 e2e 用例 × desktop-1440 / mobile-390。 |
| `tests/visual/components/c13.spec.ts` + 16 张 `c13-*.png`（新增） | 8 个示例 × 明暗两主题视觉基准。 |
| `tests/visual/__snapshots__/visual-chromium/playground-{light,dark}.png` | 仅按像素证据更新首页基准（+256px）。 |
| `tests/accessibility/components/c13.spec.ts`（新增） | 8 个示例静态态 + 8 个动态交互态 + 画廊回归 a11y 用例。 |
| `gate-logs/c13-*` | TDD 红、评审红/绿、各门禁与视觉基准证据日志。 |

## 五、API 影响

- **新增类型**：`FitFormRuleSource`、`FitFormRuleContext`（根入口与 `@geniusmanyxh/fit-ui/form` 子路径均导出）；`FitFormRule.dependencies?: string[]`；`FitFormRule.validator` 第 4 参数 `context: FitFormRuleContext`（三参数写法保持兼容）。
- **新增 props**：`FitFormProps.readonly?: boolean`（默认 `false`）；`FitFormItemProps.readonly?: boolean`（缺省继承 Form，显式值覆盖）。
- **新增 expose**：`FitForm` 增加 `validateField(props)`、`clearValidate(props?)`、`resetFields(props?)`、`scrollToField(prop)`；`FitFormItem` 既有 `validate` / `resetField` / `clearValidate` 保留。
- **上下文扩展**：`FitFormContext.readonly`、`FitFormItemContext.readonly`、`FitFormField.scrollToField` / `getElement`；`FORM_CONTEXT_KEY` / `FORM_ITEM_CONTEXT_KEY` 随 `@geniusmanyxh/fit-ui/form` 子路径公开导出。
- **控件行为**：input / textarea / input-number / checkbox / radio / switch / date-picker / date-range-picker / time-picker / upload 在未显式传 `readonly` 时继承 Form/FormItem 上下文；显式 `readonly` 优先。`FitSelect` 当前基准无 `readonly` prop，由 C14 添加并继承 C13 上下文。
- **兼容性**：新增字段/方法均为可选或增量；既有顶层 `prop`、静态规则、三参数 validator、`validateRule` 直接调用与既有控件行为保持兼容；`resetFields` 仍沿用 C04 的注册时快照语义。既有单测仅补充上下文 mock 成员，未删除/跳过/弱化任何断言。

## 六、测试命令、结果与退出码

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm lint` | 0 warnings / 0 errors（938 files） | 0 | `gate-logs/c13-lint.log` |
| `pnpm format:check` | 全部通过（1129 files） | 0 | `gate-logs/c13-format.log` |
| `pnpm typecheck` | vue-tsc 通过 | 0 | `gate-logs/c13-typecheck.log` |
| `pnpm test:unit` | 116 files / 1758 tests passed | 0 | `gate-logs/c13-test-unit.log` |
| `pnpm test:coverage` | 116 files / 1758 tests passed；All files 98.52% stmts / 94.29% branches / 99.16% funcs / 99.56% lines；form 目录 95.08 / 92.43 / 100 / 97.19；公共工具 13/13 100% | 0 | `gate-logs/c13-test-coverage.log` |
| `pnpm build` | UI 41 组件 + AI 6 组件构建通过 | 0 | `gate-logs/c13-build.log` |
| `pnpm build:ui` | 41 组件入口生成通过 | 0 | `gate-logs/c13-build-ui.log` |
| `pnpm test:package` | 11 files / 93 tests passed | 0 | `gate-logs/c13-test-package.log` |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 test:package 串行） | 0 | `gate-logs/c13-test-treeshake.log` |
| `pnpm test:consumer` | types 9 + styles 14 + examples 4 + size-audit 8 全部通过 | 0 | `gate-logs/c13-test-consumer.log` |
| `pnpm docs:build` | VitePress 构建通过 | 0 | `gate-logs/c13-docs-build.log` |
| `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 条 | 0 | `gate-logs/c13-check-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录 covered 35 / pending 0 / missing 0 | 0 | `gate-logs/c13-check-coverage.log` |
| `pnpm test:visual` | 144 passed（含 16 张新 c13 基准） | 0 | `gate-logs/c13-test-visual.log` |
| `FIT_TEST_PORT=5408 FIT_GALLERY_TEST_PORT=5418 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --project=chromium-mobile-390 tests/e2e/components/c13.spec.ts` | 16 passed | 0 | `gate-logs/c13-e2e-final.log` |
| `FIT_TEST_PORT=5408 FIT_GALLERY_TEST_PORT=5418 pnpm test:a11y` | 409 passed / 2 failed（仅既有 `q04-core` `avatar/fallback` 外部 404 回退超时，见第十节） | 1 | `gate-logs/c13-test-a11y-final.log` |
| 定向 a11y（b01/b02/b03/c13） | 61 passed | 0 | `gate-logs/c13-a11y-targeted-final.log` |
| 定向 a11y（q04-core）重跑 | 57 passed / 2 failed（同一外部 404 回退超时） | 1 | `gate-logs/c13-a11y-q04-rerun.log` |
| 评审第二轮红证据 | 新增依赖竞态用例失败（`result` 期望 true 实得 false） | 1 | `gate-logs/c13-review-r2-red.log` |
| 评审第二轮绿证据 | form 单测 12 files / 109 tests passed | 0 | `gate-logs/c13-review-r2-green.log` |

## 七、浏览器验证与截图

- **e2e（Chromium desktop-1440 + laptop-1280 + tablet-768 + mobile-390）**：C13 用例 32/32 通过，覆盖嵌套字段校验/重置、数组动态增删与整体规则、动态规则条件与星号同步、dependencies 自动重校验、异步竞态、Dialog/Drawer 内校验失败定位与关闭重置、readonly 上下文传导与切换；docs e2e（d03/d04/docs）4 视口 72/72 通过（含“单独”搜索分区回归与 AI/基础隔离断言）。
- **visual**：全量 144/144 通过；新增 16 张 `tests/visual/__snapshots__/visual-chromium/c13-{nested,array,dynamic-rules,dependencies,async-race,dialog-form,drawer-form,readonly}-{light,dark}.png`；playground 首页基准按像素证据更新（light diffPixels 102454 / diffRatio 0.0155，dark 102491 / 0.0156，delta 256px，diffBox x24–282 y1516–4576，topMismatch 0），其余既有基准零改动。
- **a11y**：C13 新增 8 示例静态态 × 明暗 + 8 动态交互态 + 画廊回归全部通过（定向 61/61）；全量仅既有 `q04-core` `avatar/fallback` 2 项因外部 404 图片在 5s 内未触发回退失败（Chromium 实测请求约 10.2s 后 `ERR_CONNECTION_CLOSED`，Node fetch 约 0.5s 失败；C12 报告已记录同类环境抖动，非本次改动）。
- **视觉/无障碍证据日志**：`gate-logs/c13-visual-attempt1.log`、`c13-visual-theme-baseline-evidence.log`、`c13-visual-baseline-{before,after}.sha`、`c13-test-visual.log`、`c13-test-a11y-final.log`、`c13-a11y-targeted-final.log`。

## 八、性能与体积

- 未新增运行时依赖，未修改 `pnpm-lock.yaml` / `pnpm-workspace.yaml` / 根配置；未修改性能基准（`tests/perf/*` 无变更）。
- 构建产物：`packages/ui/dist/form-*.js` 26,277 bytes（gzip 7,490 bytes）；`packages/ui/dist/form/style.css` 2,478 bytes（gzip 760 bytes）。
- 生成产物：UI 公开示例 118 → 126（+8），AI 17 不变，总示例 135 → 143；manifest 41 组件、docs-nav 同步更新。
- 路径解析与校验为纯同步轻量逻辑；异步竞态仅增加字段级序号/最新 Promise 引用与表单级调用序号，无定时器/额外监听泄漏；`dependencies` 监听随组件卸载自动清理。

## 九、两轮评审发现与修复

### 第一轮（契约与需求对照）

| 编号 | 发现 | 处理 |
| --- | --- | --- |
| R1-1 | 非 required 空数组在 `resolveBuiltinRuleMessage` 中提前返回，导致 `min` / `len` 数组整体规则在空数组上失效 | 空数组非 required 仍校验 `min` / `len`；`validate.test.ts` 与数组单测补用例 |
| R1-2 | 任务卡括号提及 `select`，但当前基准 `FitSelect` 无 `readonly` prop；ADR-010 §5 明确由 C14 添加并继承 C13 上下文 | 不越界修改 select；已接入所有实际带 `readonly` prop 的控件，并在文档/报告/最终消息说明归属 C14 |
| R1-3 | 文档称注入键“随包公开导出”不够精确；`FitFormRuleContext.model` JSDoc 称“只读视图”但实际为当前 model 引用 | 文档改为随 `@geniusmanyxh/fit-ui/form` 子路径导出；JSDoc 改为“请勿直接修改” |
| R1-4 | 动态数组索引变化时 FormItem 复用实例，初始值快照需保留原项语义 | 保持注册时快照不随 prop 重捕获；数组删除/重排 e2e 与单测验证重置恢复原项初始值 |

### 第二轮（工程、边界、无障碍与文档）

| 编号 | 发现 | 处理 |
| --- | --- | --- |
| R2-1 | date-picker / date-range-picker / time-picker 的 `<button>` trigger 上 `aria-readonly` 触发 axe `aria-allowed-attr(critical)`（b01–b03 与 c13 readonly 失败） | 移除三个 trigger 的 `aria-readonly`，保留 `aria-disabled`、`is-readonly` 与交互阻断；定向 a11y 61/61 通过 |
| R2-2 | 8 个新示例中 FitInput/FitTextarea/FitInputNumber 缺少可访问名称，触发 axe `label(critical)` / `label-title-only(serious)` | 为示例控件补 `label`（v-for 字段用 `:label="field.label"`，数组项用 `:label="\`项目 ${index + 1}\`"`）；a11y 通过 |
| R2-3 | `Form.validate()` 进行中若依赖字段触发同字段新校验并通过，旧字段校验返回 `false` 导致 `validate()` 误判失败并发出 `validate(false)` | FormItem 记录最新校验 Promise，过期调用返回最新结果；新增依赖竞态单测（先红后绿） |
| R2-4 | `Form.validate()` 失败后在 `nextTick` 前发起新校验时，旧调用仍会滚动到旧的首个错误字段 | `nextTick` 后再次校验调用序号，过期调用不滚动并返回最新结果；新增字段操作单测 |
| R2-5 | `clearValidate` / `resetField` 取消在途校验时，旧调用返回 `false` 可能使并发 `validate()` 误判 | 取消时记录已解决的最新结果 `true`，与清除错误状态语义一致 |
| R2-6 | 文档无障碍描述未区分控件语义（button trigger 不支持 `aria-readonly`） | 文档改为“原生 `readonly` / `aria-readonly`（按控件语义）与 `is-readonly` 样式” |

### Beta.2 全量 e2e 回归修复（后续增量）

Beta.2 阶段全量 Chromium e2e（4 视口）暴露 2 个 C13 引入/遗漏的问题，均已增量修复：

| 编号 | 原因 | 改动 | 验证日志 |
| --- | --- | --- | --- |
| F-1 | `apps/docs/components/form.md` 新增“`scrollToField(prop)` 可单独调用”，导致“单独”不再只出现在 AI 分区，触发 `d03/d04/docs.spec` 基础分区搜索断言失败（4 视口共 12 项） | 改写为“`scrollToField(prop)` 也可直接调用”；`grep -rn '单独' apps/docs/components` 无结果 | `gate-logs/c13-docs-e2e-fix.log`（72 passed） |
| F-2 | `tests/e2e/components/c13.spec.ts` Drawer 用例在 tablet-768 视口下 drawer body 内容不溢出，`scrollTop = scrollHeight` 后仍为 0，setup 断言超时 | 测试内先将 body `maxHeight` 约束为 `240px` 再滚动到底部并保持 `scrollTop > 0` 断言；不修改示例/产品代码与视觉基准，后续错误提示、聚焦与 `scrollTop < 50` 断言不变 | `gate-logs/c13-e2e-fix-4view.log`（32 passed） |

静态与文档门禁增量复跑均通过：`pnpm lint`、`pnpm format:check`、`pnpm typecheck`、`pnpm docs:build`、`check:api`（41 组件 0 差异）、`check:coverage`（35/35），日志 `gate-logs/c13-fix-*.log`。

## 十、遗留风险

1. **`FitSelect` 的 `readonly` 归属 C14**：当前基准 `FitSelect` 无 `readonly` prop，C13 未越界添加；C14 按 ADR-010 §5 添加后需继承 C13 Form/FormItem `readonly` 上下文（`readonlyProp ?? formItem?.readonly.value ?? false`）。
2. **既有 `q04-core` `avatar/fallback` 环境抖动**：全量 a11y 两次均为 409 passed / 2 failed，失败项为既有示例外部 `https://invalid.example.com/broken.png` 在 5s 内未触发回退；实测 Chromium 请求约 10.2s 后 `ERR_CONNECTION_CLOSED`，Node fetch 约 0.5s 失败；C12 报告已记录同类环境抖动。未修改该既有测试，C13 相关与 b01–b03 定向 a11y 61/61 通过。
3. **动态 prop 复用边界**：FormItem 在数组项重排/删除时保留注册时初始值快照（符合数组项语义）；若业务将同一 FormItem 实例复用于完全不同的字段，建议加 `key` 重新挂载以获得新初始值快照。
4. **`FitFormRuleContext.model` 为当前响应式 model 引用**：类型为 `Record<string, unknown>`，JSDoc 已提示“请勿直接修改”；如需强隔离可在业务 validator 内自行只读使用。
5. **视觉基准联动**：playground 首页由 `examples.json` 驱动，后续新增公开示例会继续改变 `playground-{light,dark}.png` 高度，需按像素证据更新。

## 十一、提交记录

| 提交 | 说明 |
| --- | --- |
| `832e89debad7d07aa8c46e78b40bb892dc453393` | `feat(form): 增强 FitForm 表单能力`（实现、示例、文档、生成产物、单测、e2e/visual/a11y、视觉基准与证据日志） |
| `620e0ed023c3f5f1d07eb1142cae1f0ff57ef1ec` | `docs(form): 补充 C13 交付报告`（报告与最终 `build:ui` 日志） |
| `68e57a0def8c0242ad334cd20f1bcca1225fbfc3` | `fix(form): 修复文档搜索词与 Drawer 滚动定位测试`（Beta.2 全量 e2e 回归修复与验证日志） |
| 本文件所在提交 | `docs(form): 追加 C13 回归修复记录`（报告更新） |

基准：`1c70bd39dcd0e4b0c636df8e2fa19619d02c4c8b`；分支：`fit2/c13-form`；未 push、未合并、未发布。

## 十二、状态

`READY_FOR_REVIEW`

- 交付门禁：lint / format:check / typecheck / test:unit / test:coverage / build / build:ui / test:package / test:treeshake / test:consumer / docs:build / check:api / check:coverage / test:visual / 定向 a11y 全部通过；Beta.2 全量 e2e 暴露的 2 项 C13 回归已修复，C13 e2e 4 视口 32/32、docs e2e 4 视口 72/72 通过。
- 全量 a11y：409 passed / 2 failed，仅既有 `q04-core` `avatar/fallback` 外部 404 回退超时（环境网络抖动，非 C13 改动；证据见第十节）。
- 需 Captain 决定：`FitSelect` 的 `readonly` 按 ADR-010 §5 归属 C14，C13 未修改 select；如要求 C13 一并添加请明确。
