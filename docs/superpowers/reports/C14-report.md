# C14 交付报告 — FitSelect 增强

## 一、任务信息

| 项目     | 内容                                                                                       |
| -------- | ------------------------------------------------------------------------------------------ |
| 任务编号 | C14（FitUI 2.0 Beta.2，FitSelect 增强）                                                    |
| 分支     | `fit2/c14-select`                                                                          |
| worktree | `F:/CodeSpace/FitUI/.worktrees/c14`                                                        |
| 基准 SHA | `9ef612801b59a1290fc4e8b4b4fd52218da8b150`（`fit2/c00-integration` 验收 tip，含 C12/C13） |
| 代码提交 | `ba83332728f66f154af52453d11bb4b2a2454ab3`（`feat(select): 增强 FitSelect 远程搜索与虚拟滚动等能力`） |
| 报告提交 | 本文件所在提交（分支 tip；最终 SHA 见 Captain 最终回复）                                   |
| 依据     | `AGENTS.md`、`CREW.md`、ADR-010 §2/§5、`docs/superpowers/tasks/C14.md`、升级方案 §C14     |
| 状态     | `READY_FOR_REVIEW`                                                                         |

## 二、问题复现（TDD 红证据）

C14 目标：在既有 `FitSelect` 上以兼容扩展方式实现远程搜索、loading/error/retry、`readonly`（含 Form/FormItem 上下文继承）、搜索防抖示例、大列表虚拟滚动、`#option`/`#selected`/`#empty`/`#error` 插槽、远程结果替换后的已选标签缓存与 `maxTagCount` 标签折叠，并同步文档、示例、生成产物、单测、e2e/visual/a11y 与两轮评审。实现前先写失败测试并执行：

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm exec vitest run packages/ui/src/select/__tests__/select-remote.test.ts packages/ui/src/select/__tests__/select-readonly.test.ts packages/ui/src/select/__tests__/select-virtual.test.ts packages/ui/src/select/__tests__/select-slots-cache-tags.test.ts packages/ui/src/locale/__tests__/messages.test.ts packages/ui/src/locale/__tests__/components.test.ts` | 6 files failed / 50 failed / 34 passed（84 项；远程搜索、只读、虚拟滚动、插槽/标签缓存/折叠与新增语言文案均未实现） | 1 | `gate-logs/c14-tdd-red.log` |

实现后浏览器验收阶段复现并处理了以下现象（保留日志）：

- 首轮全量 visual：`playground-light.png` / `playground-dark.png` 变化（expected 1440×4833 → actual 1440×4993，+160px = 新增 5 个 select 示例链接 × 32px 行高）；像素证据：light diffPixels 63513 / diffRatio 0.0091 / diffBox x24–282 y2892–4832 / topMismatch 0；dark diffPixels 63549 / diffRatio 0.0091 / 同 box；仅更新这两个 playground 基准并新增 10 张 `c14-*.png` 后全量 visual 154/154 通过。
- 首轮定向 a11y：动态交互态在 dropdown fade 动画中途采样触发 `color-contrast` 失败，且 selected+active 背景 14% 时对比度处于 4.50 临界；动态 a11y 用例统一 `disableAnimations(page)`，selected+active 背景调整为 12%（对比度约 4.7）后定向 a11y 39/39 通过。
- 首轮定向 e2e：只读非 input combobox 使用 `toContainText` 断言；自定义选项计数按 `aria-controls` 限定 listbox（排除隐藏 dropdown 中的重复选项）；修复后定向 e2e 10/10 通过。
- 评审第一轮 e2e strict mode 发现非搜索单选 `#selected` 插槽渲染两次；修复后补单测断言 `.custom-selected` 仅 1 个。评审第二轮 CSS 纪律测试发现 spinner 硬编码 `0.8s linear` / `border-radius: 50%`，改为 motion/radius token 后通过。

## 三、根因

1. **既有 FitSelect 能力边界**：Beta.1 的 `FitSelect` 仅支持本地 `filterable` 过滤、基础单选/多选/分组/清空/Form 集成；缺少远程搜索事件与本地过滤关闭、loading/error/retry 状态、`readonly`、虚拟滚动、自定义插槽、已选标签缓存与 `maxTagCount` 折叠。
2. **远程搜索与 IME 保护**：`searchable = filterable || remote`，`remote` 单独即可启用内嵌搜索输入；`localFilter = filterable && !remote`，`remote` 开启时不做本地过滤。`search` 在 query 变化时发出（输入、`compositionend`），IME 组合期间不发出；关闭/选择导致 query 重置为空时发出 `search('')`，便于业务同步清空远程结果；防抖、请求取消与迟到响应由业务层负责。
3. **Loading / 错误态 / 重试**：`loading` 优先于 `error` 与列表渲染，显示本地化 loading 文案与 spinner（`role="status"`、`aria-live="polite"`）；`error` 显示 `errorText`（缺省语言字典）与重试按钮，点击发出 `retry`；`#error` 插槽可整体替换错误内容；`#empty` 插槽接收 `{ query }` 替换空态文案。
4. **readonly 与 Form 上下文**：`readonly = readonlyProp ?? formItem?.readonly.value ?? false`，显式 prop 优先于 C13 Form/FormItem 上下文；只读时可聚焦查看（非搜索为 `tabindex=0`，搜索为 `input readonly`），但不可打开浮层、不可选择/移除标签、隐藏清空按钮与标签关闭按钮，`clear()` 为 no-op。
5. **大列表虚拟滚动**：`virtual` + `optionHeight`（默认 32px，非法值开发期告警并回退 32px）；列表可视高度上限 264px（与 CSS `--_fit-select-list-max-height` 一致），上下 spacer 撑起总高度，仅渲染可视区 ±3 行 overscan；`aria-setsize` / `aria-posinset` 标注全量位置；活动项滚出虚拟窗口时 `aria-activedescendant` 置空避免悬空引用。分组选项（`children`）回退普通渲染并在开发期告警一次。
6. **键盘导航与滚动联动**：`moveActive` / `edgeActive` 跨全量选项循环/跳转并调用 `ensureActiveVisible()`；`watch(activeIndex, post)` 与 `handleQueryInput` 后同步滚动，修复 remote+virtual 输入后 active 重置但滚动未回顶的问题；`watch(flatOptions)` 在选项替换或原地变更时重置滚动并重新定位活动项。
7. **自定义插槽**：`#option` 接收 `{ option, selected, active }`，`#selected` 接收 `{ option, value, label }`，`#empty` 接收 `{ query }`，`#error` 接收 `{ errorText, retry }`；`filterable`/`remote` 单选关闭态显示 `#selected` 插槽、展开态显示查询输入，避免重复渲染。
8. **已选标签缓存**：`labelCache` 使用 `shallowRef(new Map())` 在 `allOptions` 变化时合并更新；`options` 被远程结果替换后已选项仍显示缓存标签，新结果含同值选项时更新缓存；从未见过的值按契约回退显示 `String(value)`（单选与多选一致）。
9. **多选标签折叠**：`maxTagCount > 0` 时前 N 个标签使用 `#selected` 插槽或默认标签，其余折叠为 `+M` 标签；`+M` 的 `title` 与 `.fit-select__sr-only` 文本包含隐藏项数量与标签（zh-CN `还有 N 项未显示：...` / en-US `N more selected: ...`）。
10. **样式与设计 token**：新增 loading/spinner/error/retry、readonly、virtual/spacer、selected 插槽、`tag--more`/`sr-only` 与 `prefers-reduced-motion` 样式；spinner 使用 `--fit-motion-duration-spin`、`--fit-motion-ease-linear`、`--fit-radius-circle`，无硬编码时长/圆角；selected+active 背景 12% 保证明暗主题对比度。
11. **文档、示例与生成产物**：新增 `remote` / `readonly` / `virtual` / `custom` / `tags` 5 个公开示例，`component.meta.ts` 示例同步为 9 个；`apps/docs/components/select.md` 更新 Props / Events / Slots / Exposes / 远程搜索 / 虚拟滚动 / 自定义插槽 / 标签折叠 / 无障碍 / Vapor 说明；`pnpm build:ui` 重新生成 `examples.json`（126 → 131，select 4 → 9）、`manifest.json`（41 组件）、`docs-nav.json`；`check:api` 41 组件 0 差异。
12. **视觉基准变化**：playground 首页索引由 `examples.json` 驱动，5 个新 select 示例链接按 ID 排序与既有 select 链接交错，页面高度 +160px；以实际像素 diff 为依据仅更新 `playground-{light,dark}.png`，其余既有基准零改动（`c14-visual-baseline-{before,after}.sha` 对比仅这两个变化 + 新增 10 张 `c14-*.png`）。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `packages/ui/src/select/select.vue` | 远程搜索与 `search` 事件、loading/error/retry、readonly 与 FormItem 上下文、虚拟滚动与活动项滚动联动、`#option`/`#selected`/`#empty`/`#error` 插槽、`labelCache`、`maxTagCount` 折叠、`activeId` 虚拟窗口校验。 |
| `packages/ui/src/select/types.ts` | 新增 `readonly`、`remote`、`loading`、`error`、`errorText`、`virtual`、`optionHeight`、`maxTagCount` 及中文 JSDoc。 |
| `packages/ui/src/select/style/index.css` | loading/spinner/error/retry、readonly、virtual/spacer、selected 插槽、`tag--more`/`sr-only`、reduced-motion；使用 motion/radius token；selected+active 背景 12%。 |
| `packages/ui/src/select/component.meta.ts` | 描述更新，`examples` 同步为 `basic/multiple/filterable/form/remote/readonly/virtual/custom/tags`（9 个）。 |
| `packages/ui/src/locale/messages.ts` | `FitSelectLocaleMessages` 新增 `loading`/`error`/`retry`/`hiddenTags`（zh-CN / en-US）。 |
| `packages/ui/src/select/examples/{remote,readonly,virtual,custom,tags}.vue`（新增） | 5 个公开示例：远程搜索 + 防抖（定时器清理）、只读与 Form 上下文、10000 项虚拟滚动、自定义插槽、标签折叠。 |
| `packages/ui/src/select/__tests__/{select-remote,select-readonly,select-virtual,select-slots-cache-tags}.test.ts`（新增） | 4 个单测文件（16 + 7 + 14 + 18 = 55 项），覆盖远程/IME/防抖、只读与上下文、虚拟滚动/键盘/过滤/远程组合、插槽/标签缓存/折叠。 |
| `packages/ui/src/select/__tests__/{select-test-utils.ts,select-slots-host.vue,select-virtual-slots-host.vue}`（新增） | 测试工具与真实 Vapor 模板宿主，验证插槽动态响应式。 |
| `packages/ui/src/select/__tests__/{select.test.ts,select-expose-host.vue}` | 适配 FormItem 上下文新增 `readonly` 字段与 expose host 透传（不弱化既有断言）。 |
| `packages/ui/src/locale/__tests__/{messages,components}.test.ts` | 补新增语言文案与组件文案断言。 |
| `apps/docs/components/select.md` | 更新 Props / Events / Slots / Exposes / 远程搜索 / 虚拟滚动 / 自定义插槽 / 标签折叠 / 无障碍 / Vapor 章节。 |
| `packages/ui/src/generated/{examples,manifest,docs-nav}.json` | `pnpm build:ui` 重新生成（examples 126 → 131，select 4 → 9）。 |
| `tests/e2e/components/c14.spec.ts`（新增） | 5 个 e2e 场景 × desktop-1440 / mobile-390。 |
| `tests/visual/components/c14.spec.ts` + 10 张 `c14-*.png`（新增） | 5 个示例 × 明暗两主题视觉基准。 |
| `tests/visual/__snapshots__/visual-chromium/playground-{light,dark}.png` | 仅按像素证据更新首页基准（+160px）。 |
| `tests/accessibility/components/c14.spec.ts`（新增） | 5 个示例静态态 × 明暗 + 动态交互态 + 画廊回归 a11y 用例。 |
| `gate-logs/c14-*` | TDD 红、评审修复、各门禁、视觉基准与性能证据日志。 |

未修改 `pnpm-lock.yaml` / `pnpm-workspace.yaml` / 依赖 / 性能基线（`tests/perf/*` 无变更）。

## 五、API 影响

- **新增 props**（均为可选，保持向后兼容）：`readonly?: boolean`（默认 `false`，缺省继承 FormItem `readonly`）、`remote?: boolean`、`loading?: boolean`、`error?: boolean`、`errorText?: string`、`virtual?: boolean`、`optionHeight?: number`（默认 32）、`maxTagCount?: number`（0/缺省不限制）。
- **新增 events**：`search(query: string)`（query 变化与重置为空时发出，IME 组合期间不发出）、`retry()`（错误态重试按钮/插槽调用）。
- **新增 slots**：`option`（`{ option, selected, active }`）、`selected`（`{ option, value, label }`）、`empty`（`{ query }`）、`error`（`{ errorText, retry }`）。
- **Exposes**：保留 `focus()` / `blur()` / `clear()`；`clear()` 在只读时为 no-op。
- **语言字典**：`FitSelectLocaleMessages` 新增 `loading` / `error` / `retry` / `hiddenTags`，zh-CN 与 en-US 均提供默认值。
- **行为变化与兼容性**：
  - `remote` 单独启用搜索输入并关闭本地过滤；`filterable` 本地过滤、IME 保护、键盘 listbox、清空、Form 集成保持兼容。
  - 单选未知值回退由旧行为空字符串改为 `String(value)`（符合“从未见过的值回退显示值本身”契约）；`options` 替换后已选标签优先使用缓存，新结果含同值选项时更新缓存。
  - `readonly` 可聚焦查看、不可打开/修改、隐藏清空与标签关闭按钮；显式 `readonly` 优先于 FormItem 上下文。
  - 虚拟滚动仅支持平铺选项；分组选项回退普通渲染并开发期告警；非法 `optionHeight` 告警并回退 32px；活动项滚出窗口时 `aria-activedescendant` 置空。
  - `#selected` 在 `filterable`/`remote` 单选关闭态展示，展开态显示查询输入；`maxTagCount` 折叠标签的可访问文本包含隐藏项数量与标签。
  - 既有单测仅补充 FormItem 上下文 mock 字段与 expose host 透传，未删除、跳过或弱化任何断言。

## 六、测试命令、结果与退出码

| 命令 | 结果 | 退出码 | 日志 |
| --- | --- | ---: | --- |
| `pnpm lint` | 0 warnings / 0 errors（953 files，96 rules） | 0 | `gate-logs/c14-lint.log` |
| `pnpm format:check` | 全部通过（1144 files） | 0 | `gate-logs/c14-format.log` |
| `pnpm typecheck` | vue-tsc 通过 | 0 | `gate-logs/c14-typecheck.log` |
| `pnpm test:unit` | 120 files / 1814 tests passed | 0 | `gate-logs/c14-test-unit.log` |
| `pnpm test:coverage` | 120 files / 1814 tests passed；All files 98.54% stmts / 94.32% branches / 99.18% funcs / 99.58% lines；select.vue 99.16 / 96.45 / 97.75 / 100；公共工具 13/13 100% PASS | 0 | `gate-logs/c14-test-coverage.log` |
| `pnpm build` | UI 41 组件 + AI 6 组件构建通过 | 0 | `gate-logs/c14-build.log` |
| `pnpm build:ui` | 41 组件入口生成通过 | 0 | `gate-logs/c14-build-ui.log` |
| `pnpm test:package` | 11 files / 93 tests passed | 0 | `gate-logs/c14-test-package.log` |
| `pnpm test:treeshake` | 6 files / 37 tests passed（与 test:package 串行） | 0 | `gate-logs/c14-test-treeshake.log` |
| `pnpm test:consumer` | types 9 + styles 14 + examples 4 + size-audit 8 全部通过 | 0 | `gate-logs/c14-test-consumer.log` |
| `pnpm docs:build` | VitePress 构建通过（build complete in 3.80s） | 0 | `gate-logs/c14-docs-build.log` |
| `pnpm --filter @fit-apps/docs check:api` | 41 组件，缺页 0，差异 0 条 | 0 | `gate-logs/c14-check-api.log` |
| `pnpm --filter @fit-apps/docs check:coverage` | 35 目录 covered 35 / pending 0 / missing 0 | 0 | `gate-logs/c14-check-coverage.log` |
| `FIT_TEST_PORT=5409 FIT_GALLERY_TEST_PORT=5419 pnpm test:visual` | 154 passed（含 10 张新 c14 基准） | 0 | `gate-logs/c14-test-visual.log` |
| `FIT_TEST_PORT=5409 FIT_GALLERY_TEST_PORT=5419 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=chromium-desktop-1440 --project=chromium-mobile-390 tests/e2e/components/c14.spec.ts` | 10 passed（5 场景 × 2 视口） | 0 | `gate-logs/c14-e2e-final.log` |
| `FIT_TEST_PORT=5409 FIT_GALLERY_TEST_PORT=5419 pnpm --filter @fit-internal/testing exec playwright test --config=../../playwright.config.ts --project=a11y-chromium tests/accessibility/components/c14.spec.ts tests/accessibility/components/c11.spec.ts` | 39 passed（C14 + C11 定向） | 0 | `gate-logs/c14-a11y-targeted-final.log` |
| `FIT_TEST_PORT=5409 FIT_GALLERY_TEST_PORT=5419 pnpm test:a11y` | 430 passed / 2 failed（仅既有 `q04-core` `avatar/fallback` 外部 404 回退超时，见第十节） | 1 | `gate-logs/c14-test-a11y.log` |
| 定向 a11y（q04-core）重跑 | 57 passed / 2 failed（同一外部 404 回退超时） | 1 | `gate-logs/c14-a11y-q04-retry.log` |
| TDD 红证据 | 6 files failed / 50 failed / 34 passed（84 项） | 1 | `gate-logs/c14-tdd-red.log` |

## 七、浏览器验证与截图

- **e2e（Chromium desktop-1440 + mobile-390）**：10/10 通过，覆盖远程搜索防抖/loading/结果替换/标签缓存/IME、只读与 Form 只读上下文、虚拟滚动可视区渲染/滚动/键盘跨全量/过滤、自定义插槽（选项/已选/空态/错误态）、多选标签折叠 `+M` 与移除更新。
- **visual**：全量 154/154 通过；新增 10 张 `tests/visual/__snapshots__/visual-chromium/c14-{remote,readonly,virtual,custom,tags}-{light,dark}.png`；playground 首页基准按像素证据更新（light diffPixels 63513 / diffRatio 0.0091，dark 63549 / 0.0091，delta 160px，diffBox x24–282 y2892–4832，topMismatch 0），`c14-visual-baseline-{before,after}.sha` 对比仅 `playground-{light,dark}.png` 变化 + 10 张新增，其余既有基准零改动。
- **a11y**：C14 新增 5 示例静态态 × 明暗 + 动态交互态 + 画廊回归与 C11 定向共 39/39 通过；全量 430 passed / 2 failed，仅既有 `q04-core` `avatar/fallback` 外部 404 图片在 5s 内未触发回退（C13 报告已记录同类环境抖动，非本次改动；定向重跑仍为同一 2 项）。
- **视觉/无障碍/性能证据日志**：`gate-logs/c14-visual-attempt1.log`、`c14-visual-theme-baseline-evidence.log`、`c14-visual-baseline-{before,after}.sha`、`c14-visual-update-new.log`、`c14-visual-theme-baseline-update.log`、`c14-test-visual.log`、`c14-a11y-targeted-final.log`、`c14-test-a11y.log`、`c14-a11y-q04-retry.log`、`c14-virtual-perf.log`。

## 八、性能与体积

- 未新增运行时依赖，未修改 `pnpm-lock.yaml` / `pnpm-workspace.yaml` / 根配置；未修改性能基准（`tests/perf/*` 无变更）。
- 大列表对比（临时 bench 示例与 spec 已删除、未提交；Chromium desktop-1440，10000 项，日志 `gate-logs/c14-virtual-perf.log`）：
  - 虚拟滚动：3 次采样 16.4 / 8.9 / 9.2 ms；浮层内 option 节点 12 个、总节点 13 个（含 spacer）。
  - 普通渲染：2 次采样 72.4 / 64.0 ms；浮层内 option 节点 10000 个、总节点 10000 个。
  - 虚拟模式显著减少 DOM 节点并降低打开渲染耗时；未改动 perf 基线。
- 构建产物：select 组件 chunk `packages/ui/dist/select-*.js` 33,972 bytes（gzip 8,366 bytes）；`packages/ui/dist/select/style.css` 10,772 bytes（gzip 2,328 bytes）。
- 生成产物：UI 公开示例 126 → 131（+5），select 示例 4 → 9；manifest 41 组件、docs-nav 同步更新。
- 组件内无新增定时器/全局监听；远程防抖示例在卸载时清理定时器；既有 outside-close / escape stack 由 composable 清理。

## 九、两轮评审发现与修复

### 第一轮（契约与需求对照）

| 编号 | 发现 | 处理 |
| --- | --- | --- |
| R1-1 | `showSelectedSlotInTrigger` 未限定 `searchable`，非搜索单选 `#selected` 插槽在触发器渲染两次（e2e strict mode 发现） | 增加 `searchable` 条件；补单测断言 `.custom-selected` 仅 1 个 |
| R1-2 | `#empty` / 虚拟 `#option` 插槽动态响应式测试使用静态宿主，无法验证 Vapor 插槽响应式 | 改用真实 Vapor 模板宿主 `select-slots-host.vue` / `select-virtual-slots-host.vue` |
| R1-3 | `#option` 的 active 状态判断逻辑重复 | 抽取 `isActive(entry)` 辅助函数统一判断 |
| R1-4 | 单选未知值标签缓存回退与契约“从未见过的值回退显示值本身”不一致（旧行为空字符串） | 回退改为 `String(value)`，同步单测与文档 |
| R1-5 | 远程 query 因关闭/选择重置为空时未发出 `search('')`，业务无法同步清空远程结果 | 重置时发出 `search('')`，并在文档与单测中明确 |

### 第二轮（工程、边界、无障碍与文档）

| 编号 | 发现 | 处理 |
| --- | --- | --- |
| R2-1 | CSS 纪律测试失败：spinner 硬编码 `0.8s linear` 与 `border-radius: 50%` | 改用 `--fit-motion-duration-spin` / `--fit-motion-ease-linear` / `--fit-radius-circle` token |
| R2-2 | 动态 a11y 因 dropdown fade 动画中途采样触发 `color-contrast` 失败；selected+active 14% 对比度临界 4.50 | 动态 a11y 用例加 `disableAnimations(page)`；selected+active 背景改 12%（对比度约 4.7） |
| R2-3 | e2e 自定义选项计数包含隐藏 dropdown 中的 6 个重复选项 | 按 `aria-controls` 限定 listbox 后计数 |
| R2-4 | 只读 e2e 对非 input combobox 使用 `inputValue` 断言不适用 | 改用 `toContainText` 断言展示文本 |
| R2-5 | `labelCache` 版本 ref 裸表达式触发 oxlint `no-unused-expressions` | 改为 `shallowRef(new Map())` 整体替换更新 |
| R2-6 | `#selected` 插槽 fallback 存在死代码（未覆盖行 803/834） | 移除死代码，覆盖率恢复 |
| R2-7 | 临时 bench 文件残留风险；文档迁移说明需同步 | 删除临时 bench 示例/spec 并重跑 `build:ui` 确认 examples 131 无 bench；更新文档迁移说明 |
| R2-8 | 虚拟滚动 active 项滚出窗口时 `aria-activedescendant` 悬空；`watch(filteredTree)` 无法覆盖原地变更；remote+virtual 输入后 active 重置但滚动未回顶 | `activeId` 在活动项滚出窗口时返回 `undefined`；改 `watch(flatOptions)`；`handleQueryInput` 后调用 `ensureActiveVisible()` 并增加 `watch(activeIndex, post)`；补单测（select-virtual 14 tests passed） |
| R2-9 | 文档 Exposes `clear()` 未说明只读时不生效 | 文档补充“只读时不生效”，与 JSDoc/实现一致 |

## 十、遗留风险

1. **既有 `q04-core` `avatar/fallback` 环境抖动**：全量 a11y 为 430 passed / 2 failed，定向重跑 q04-core 为 57 passed / 2 failed，失败项均为既有示例外部 `https://invalid.example.com/broken.png` 在 5s 内未触发回退；C13 报告已记录同类环境抖动。未修改该既有测试，C14/C11 定向 a11y 39/39 通过。
2. **虚拟滚动边界**：仅支持平铺选项；分组选项回退普通渲染并开发期告警；固定行高 `optionHeight`，不支持动态不等高行；可视高度上限 264px 与 CSS token 保持一致。
3. **远程搜索职责边界**：组件仅发出 `search` 并在关闭/选择重置时发出 `search('')`；防抖、请求取消、迟到响应丢弃由业务层负责（示例已展示防抖与定时器清理）。
4. **单选未知值回退行为变化**：由旧行为空字符串改为 `String(value)`（契约要求）；依赖旧空字符串行为的业务需注意。
5. **`#selected` 插槽展示时机**：`filterable`/`remote` 单选关闭态展示插槽、展开态显示查询输入；如需展开态仍显示自定义已选项需业务自行扩展。
6. **视觉基准联动**：playground 首页由 `examples.json` 驱动，后续新增公开示例会继续改变 `playground-{light,dark}.png` 高度，需按像素证据更新。

## 十一、提交记录

| 提交 | 说明 |
| --- | --- |
| `ba83332728f66f154af52453d11bb4b2a2454ab3` | `feat(select): 增强 FitSelect 远程搜索与虚拟滚动等能力`（实现、示例、文档、生成产物、单测、e2e/visual/a11y、视觉基准与证据日志） |
| 本文件所在提交 | `docs(select): 补充 C14 交付报告`（报告） |

基准：`9ef612801b59a1290fc4e8b4b4fd52218da8b150`；分支：`fit2/c14-select`；未 push、未合并、未发布。

## 十二、状态

`READY_FOR_REVIEW`

- 交付门禁：lint / format:check / typecheck / test:unit / test:coverage / build / build:ui / test:package / test:treeshake / test:consumer / docs:build / check:api / check:coverage / test:visual / 定向 e2e / 定向 a11y 全部通过。
- 全量 a11y：430 passed / 2 failed，仅既有 `q04-core` `avatar/fallback` 外部 404 回退超时（环境网络抖动，非 C14 改动；证据见第十节）。
- 需 Captain 决定：是否接受全量 a11y 既有 `q04-core` 2 项环境抖动；以及确认单选未知值回退 `String(value)` 与关闭/选择时发出 `search('')` 的契约解读符合预期。
