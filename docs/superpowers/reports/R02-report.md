# R02 交付报告 — 公开 API 冻结清单与变更对比检查

## 一、任务信息

| 项目     | 内容                                                                                                                                                     |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 任务编号 | R02（FitUI 2.0 RC.1，公开 API 冻结清单与变更对比检查）                                                                                                   |
| 分支     | `fit2/r02-api-freeze`                                                                                                                                    |
| worktree | `F:/CodeSpace/FitUI/.worktrees/r02`                                                                                                                      |
| 基准 SHA | `16a6384`（`fit2/rc-integration` 启动 RC.1 提交，含 ADR-011 与 R02–R09 任务卡）                                                                           |
| 代码提交 | `53aab17`（`feat(api-freeze): 新增公开 API 冻结清单与变更对比检查脚本`）、`844aaf9`（`test(api-freeze): 接入 check:api-freeze 门禁并补充差异检测单测`） |
| 报告提交 | 本文件所在 `docs(api-freeze)` 提交，分支 tip 即最终 SHA（最终 SHA 见 Captain 完成总结）                                                                   |
| 依据     | `AGENTS.md`、`CREW.md`、`docs/superpowers/decisions/ADR-011-rc1-release-candidate-contract.md` §4、`docs/superpowers/tasks/R02.md`                      |
| 状态     | `READY_FOR_REVIEW`                                                                                                                                       |

## 二、问题复现（TDD 红证据）

R02 目标：从真实源码生成并提交公开 API 冻结基线 `docs/superpowers/api/public-api-freeze.json`（Core 41 个 manifest 组件目录 + AI 6 个目录、包级导出、公开类型），新增可重复运行的 `scripts/check-api-freeze.mjs`（纯函数 + CLI）与 `check:api-freeze` 根脚本，接入 verify（15→16 步）、verify-release（20→21 步）、`scripts/ci.mjs` integration 流程，并用单测覆盖差异检测正反例。

实现前先写失败测试并执行：

| 命令 | 结果 | 退出码 |
| --- | --- | ---: |
| `pnpm exec vitest run tests/unit/scripts/api-freeze.test.ts tests/unit/ci/ci-workflows.test.ts tests/unit/ci/ci-flows.test.ts` | 3 files failed：`api-freeze.test.ts` 无法解析 `../../../scripts/check-api-freeze.mjs`（脚本未实现）；`ci-workflows.test.ts` 断言 `pkg.scripts['check:api-freeze']` 为 `undefined`；`ci-flows.test.ts` integration 流程缺少 `check:api-freeze`（2 failed / 15 passed） | 1 |
| `pnpm exec vitest run --config tests/consumer/vitest.config.ts tests/consumer/fixture.test.ts` | 1 failed / 5 passed：verify-release 缺少 `check:api-freeze` 步骤 | 1 |

实现后全部转绿（见 §六）。

## 三、根因

1. **缺少可提交的 API 冻结基线**：`apps/docs/scripts/check-api.mjs` 只校验文档表格与源码一致（41 组件 / 0 差异），没有把公开 API 固化成可版本化的基线，也没有源码变更对比门禁；进入 RC.1 后公开组件名、props、events、slots、exposes 与公开类型必须冻结（ADR-011 §3/§4）。
2. **公开 API 分散在生成物与源码中**：组件清单来自 `packages/*/src/generated/manifest.json`，组件公开名来自各组件 `index.ts`，props/events/slots/exposes 来自 SFC 宏（`defineProps`/`defineModel`/`defineEmits`/`defineSlots`/`defineExpose`/模板 `<slot>`）与 `types.ts` 接口，公开类型来自 `src/index.ts` 的 `export type *` 与组件入口，包级导出子路径来自 `packages/*/package.json` 的 `exports`；任一来源需统一解析并稳定排序。
3. **独立解析模块**：为避免改变 `apps/docs/scripts/check-api.mjs` 既有行为（要求 docs check:api 保持 41 组件 / 0 缺页 / 0 差异），在 `scripts/check-api-freeze.mjs` 内实现独立解析与比较逻辑（纯函数导出 + CLI），不修改 docs 脚本。
4. **冻结判定规则**：版本号字段（`packages.<name>.version`）仅记录、不参与比较，保证 R09 升版本（`2.0.0-rc.1` / `1.0.0-rc.1`）不导致失败；类型字符串去注释并做空白/操作符归一，对象类型字面量内换行成员补 `; `，接口类型定义成员按名称规范排序；输出无时间戳、无本机绝对路径、UTF-8/LF、2 空格缩进。
5. **门禁接线**：`package.json` 仅新增 `check:api-freeze`；`scripts/verify.mjs`（`typecheck` 后新增，16 步）、`scripts/verify-release.mjs`（`typecheck` 后新增，21 步）、`scripts/ci.mjs` integration 流程（`typecheck` 后新增，18 步）只新增步骤与同步计数断言，不删除既有步骤。

## 四、修改范围

| 文件 | 变更 |
| --- | --- |
| `scripts/check-api-freeze.mjs`（新增，1657 行 / 56K） | 公开 API 快照生成与差异比较：纯函数导出 `SCHEMA_VERSION`、`FREEZE_RELATIVE_PATH`、`normalizeType`、`buildFreezeSnapshot`、`serializeFreeze`、`compareFreeze`、`formatDiffs`、`summarizeFreeze`、`main`；CLI 默认对比基线、`--write` 重建基线、`--root=<dir>`（测试/工具用）、`--help`；差异覆盖新增/删除/改名/类型/必填/默认值/事件载荷/slot props/expose 签名/包级导出/公开值/公开类型/类型定义。 |
| `scripts/check-api-freeze.d.mts`（新增，伴随声明，1.6K） | 按仓库既有 `scripts/*.d.mts` 约定（`ci.d.mts`、`coverage-tools.d.mts` 等）为单测导入 `.mjs` 提供严格类型声明；无此声明时 `pnpm typecheck` 会因 strict TS 无法解析 `.mjs` 模块而失败。 |
| `docs/superpowers/api/public-api-freeze.json`（新增，5556 行 / 173K） | 由 `node scripts/check-api-freeze.mjs --write` 从真实源码生成的冻结基线；覆盖两个包的 `version`（仅记录）、`exports`、`values`、`types`、`typeDefinitions`、`components`（每个组件 `subpath`/`props`/`events`/`slots`/`exposes`）。 |
| `package.json` | 仅新增根脚本 `"check:api-freeze": "node scripts/check-api-freeze.mjs"`。 |
| `scripts/verify.mjs` | 步骤 15→16：在 `typecheck` 后新增 `check:api-freeze`；注释同步为 16 步。 |
| `scripts/verify-release.mjs` | 步骤 20→21：在 `typecheck` 后新增 `['check:api-freeze', ['check:api-freeze']]`；注释同步为 21 步。 |
| `scripts/ci.mjs` | `FLOWS.integration` 在 `typecheck` 后新增 `{ label: 'check:api-freeze', args: ['check:api-freeze'] }`（18 步）；pr/nightly/perf/release 流程未改。 |
| `tests/unit/scripts/api-freeze.test.ts`（新增，532 行 / 23K） | 16 项单测：基线与当前源码一致/序列化稳定性/排序/无绝对路径与时间戳/package.json exports 对照；组件与类型细节断言；差异检测正反例（新增/删除 prop、删除 event、类型/必填/默认值、event 载荷、slot props、expose 签名/删除、组件新增/删除/改名、导出/类型/类型定义/值变化、版本忽略）；CLI 真实仓库退出 0、临时源码副本修改默认值/类型/新增 prop/删除 event 触发差异与 CLI 退出 1、`--write` 重建临时基线、基线缺失退出 1。 |
| `tests/unit/ci/ci-workflows.test.ts` | 根脚本断言新增 `check:api-freeze`；verify 步骤断言新增 `check:api-freeze` 并断言步骤数恰为 16。 |
| `tests/unit/ci/ci-flows.test.ts` | integration 流程断言新增 `check:api-freeze`、参数 `['check:api-freeze']`、步骤数恰为 18。 |
| `tests/consumer/fixture.test.ts` | verify-release 步骤断言新增 `check:api-freeze`，解析步骤标签并断言恰为 21 步。 |
| `docs/superpowers/reports/R02-report.md`（本文件） | 12 节交付报告。 |

未修改：`packages/ui/src`、`packages/ai/src`（组件/类型/生成物）、`apps/docs/scripts/check-api.mjs`、依赖与锁文件（`pnpm-lock.yaml`/`pnpm-workspace.yaml`）、`tests/perf/*`、视觉基准、`apps/docs` 文档、`TASKS.md`。工作区无临时差异改动残留。

## 五、公共 API / 兼容影响与冻结清单摘要

本次任务不修改任何公开组件实现或公开 API，只把当前公开 API 固化为基线。冻结清单覆盖：

- `@geniusmanyxh/fit-ui`：manifest 41 个组件目录展开为 **55 个公开组件名**（含 14 个子组件：FitBreadcrumbItem、FitButtonGroup、FitCheckboxGroup、FitDropdownMenu、FitDropdownItem、FitFormItem、FitGridItem、FitMenuItem、FitSubMenu、FitMessageHost、FitNotificationHost、FitRadioGroup、FitSkeletonItem、FitTabPane），**179 个公开类型**（含类型定义文本），**89 个包级导出子路径**（`.`、`./full`、`./resolver`、`./vite`、`./style`、`./theme`、`./<component>`、`./<component>/style.css`、`./package.json`），**80 个公开值导出**。
- `@geniusmanyxh/fit-ai`：manifest 6 个组件目录展开为 **7 个公开组件名**（6 个 AI 组件 + `FitAiConfigProvider`，子路径 `./chat`），**18 个公开类型**（含定义），**19 个包级导出子路径**，**11 个公开值导出**。
- 两个包的 `version` 字段仅记录（当前 `2.0.0-alpha.2` / `1.0.0-alpha.2`），`compareFreeze` 不比较该字段；单测验证同时改为 `2.0.0-rc.1` / `1.0.0-rc.1` 仍通过。

冻结基线摘要（由 `node scripts/check-api-freeze.mjs --write` 生成，`pnpm check:api-freeze` 输出“基线一致（差异 0 条）”退出码 0）：

### @geniusmanyxh/fit-ai

- 版本记录：1.0.0-alpha.2（不参与比较）
- 公开组件：7（manifest 组件目录 6）
- 公开类型：18
- 包级导出子路径：19
- 公开值导出：11

| 组件 | 子路径 | props | events | slots | exposes |
| --- | --- | ---: | ---: | ---: | ---: |
| FitAiBubble | `./bubble` | 1 | 0 | 3 | 0 |
| FitAiBubbleList | `./bubble-list` | 3 | 1 | 0 | 1 |
| FitAiChat | `./chat` | 5 | 4 | 4 | 0 |
| FitAiConfigProvider | `./chat` | 1 | 0 | 1 | 0 |
| FitAiMarkdown | `./markdown` | 1 | 0 | 0 | 0 |
| FitAiPrompts | `./prompts` | 4 | 1 | 0 | 0 |
| FitAiSender | `./sender` | 10 | 3 | 0 | 2 |

公开类型清单（18）：

```text
FitAiBubbleListProps, FitAiBubbleProps, FitAiChatProps, FitAiConfigProviderProps, FitAiLocale,
FitAiLocaleMessages, FitAiMarkdownProps, FitAiMessage, FitAiMessageStatus, FitAiPrompt,
FitAiPromptGroup, FitAiPromptsProps, FitAiPromptsSize, FitAiRole, FitAiSenderAutosize,
FitAiSenderProps, FitAiSenderSize, FitResolverResult
```

### @geniusmanyxh/fit-ui

- 版本记录：2.0.0-alpha.2（不参与比较）
- 公开组件：55（manifest 组件目录 41）
- 公开类型：179
- 包级导出子路径：89
- 公开值导出：80

| 组件 | 子路径 | props | events | slots | exposes |
| --- | --- | ---: | ---: | ---: | ---: |
| FitAlert | `./alert` | 6 | 1 | 3 | 0 |
| FitAvatar | `./avatar` | 8 | 2 | 1 | 0 |
| FitBadge | `./badge` | 5 | 1 | 1 | 0 |
| FitBreadcrumb | `./breadcrumb` | 4 | 1 | 3 | 0 |
| FitBreadcrumbItem | `./breadcrumb` | 5 | 1 | 1 | 0 |
| FitButton | `./button` | 8 | 1 | 2 | 2 |
| FitButtonGroup | `./button` | 4 | 0 | 1 | 0 |
| FitCard | `./card` | 5 | 1 | 5 | 0 |
| FitCheckbox | `./checkbox` | 12 | 2 | 1 | 2 |
| FitCheckboxGroup | `./checkbox` | 5 | 2 | 1 | 0 |
| FitCodeBlock | `./code-block` | 4 | 0 | 0 | 0 |
| FitConfigProvider | `./config-provider` | 5 | 0 | 1 | 1 |
| FitDatePicker | `./date-picker` | 20 | 6 | 0 | 5 |
| FitDateRangePicker | `./date-range-picker` | 20 | 6 | 0 | 5 |
| FitDialog | `./dialog` | 18 | 5 | 4 | 0 |
| FitDivider | `./divider` | 3 | 0 | 1 | 0 |
| FitDrawer | `./drawer` | 13 | 3 | 3 | 0 |
| FitDropdown | `./dropdown` | 7 | 4 | 2 | 0 |
| FitDropdownItem | `./dropdown` | 3 | 0 | 1 | 0 |
| FitDropdownMenu | `./dropdown` | 0 | 0 | 1 | 0 |
| FitEmpty | `./empty` | 3 | 1 | 3 | 0 |
| FitForm | `./form` | 11 | 1 | 1 | 5 |
| FitFormItem | `./form` | 11 | 0 | 3 | 3 |
| FitGrid | `./grid` | 4 | 0 | 1 | 0 |
| FitGridItem | `./grid` | 2 | 0 | 1 | 0 |
| FitIcon | `./icon` | 4 | 0 | 0 | 0 |
| FitInput | `./input` | 25 | 7 | 4 | 4 |
| FitInputNumber | `./input-number` | 18 | 4 | 0 | 2 |
| FitLoading | `./loading` | 6 | 0 | 1 | 0 |
| FitMenu | `./menu` | 8 | 4 | 1 | 0 |
| FitMenuItem | `./menu` | 4 | 0 | 2 | 0 |
| FitMessage | `./message` | 4 | 1 | 1 | 0 |
| FitMessageHost | `./message` | 0 | 0 | 0 | 0 |
| FitNotification | `./notification` | 5 | 1 | 1 | 0 |
| FitNotificationHost | `./notification` | 0 | 0 | 0 | 0 |
| FitPagination | `./pagination` | 14 | 6 | 2 | 2 |
| FitPopover | `./popover` | 12 | 3 | 3 | 0 |
| FitProgress | `./progress` | 15 | 1 | 1 | 0 |
| FitRadio | `./radio` | 8 | 2 | 1 | 2 |
| FitRadioGroup | `./radio` | 4 | 2 | 1 | 0 |
| FitResult | `./result` | 4 | 1 | 5 | 0 |
| FitSelect | `./select` | 29 | 9 | 4 | 3 |
| FitSkeleton | `./skeleton` | 9 | 1 | 2 | 0 |
| FitSkeletonItem | `./skeleton` | 3 | 0 | 0 | 0 |
| FitSpace | `./space` | 7 | 0 | 2 | 0 |
| FitSubMenu | `./menu` | 4 | 0 | 3 | 0 |
| FitSwitch | `./switch` | 11 | 2 | 0 | 2 |
| FitTabPane | `./tabs` | 5 | 0 | 1 | 0 |
| FitTable | `./table` | 30 | 14 | 5 | 8 |
| FitTabs | `./tabs` | 10 | 5 | 2 | 0 |
| FitTag | `./tag` | 9 | 2 | 2 | 0 |
| FitTextarea | `./textarea` | 19 | 4 | 0 | 4 |
| FitTimePicker | `./time-picker` | 20 | 6 | 0 | 5 |
| FitTooltip | `./tooltip` | 9 | 3 | 1 | 0 |
| FitUpload | `./upload` | 19 | 9 | 2 | 6 |

公开类型清单（179）：

```text
FitAlertLocaleMessages, FitAlertProps, FitAvatarProps, FitBadgeProps, FitBreadcrumbItemData,
FitBreadcrumbItemProps, FitBreadcrumbLocaleMessages, FitBreadcrumbProps, FitBreadcrumbRouter,
FitButtonGroupProps, FitButtonProps, FitCardProps, FitCheckboxGroupProps, FitCheckboxProps,
FitCheckboxValue, FitCodeBlockLocaleMessages, FitCodeBlockProps, FitCodeLanguage, FitColor,
FitConfigProviderProps, FitDatePickerLocaleMessages, FitDatePickerProps, FitDatePreset,
FitDateRangePickerLocaleMessages, FitDateRangePickerProps, FitDateRangePreset, FitDateRangeValue,
FitDateValue, FitDialogCloseReason, FitDialogLocaleMessages, FitDialogProps, FitDividerProps,
FitDrawerCloseReason, FitDrawerLocaleMessages, FitDrawerPosition, FitDrawerProps, FitDrawerSize,
FitDropdownCloseReason, FitDropdownItemProps, FitDropdownProps, FitDropdownTrigger,
FitEmptyLocaleMessages, FitEmptyProps, FitFormContext, FitFormField, FitFormItemContext,
FitFormItemProps, FitFormLocaleMessages, FitFormProps, FitFormRule, FitFormRuleContext,
FitFormRuleSource, FitFormRuleTrigger, FitFormRuleType, FitFormStatus, FitGridBreakpoint,
FitGridCols, FitGridGap, FitGridItemProps, FitGridOffset, FitGridProps, FitGridResponsive,
FitGridResponsiveKey, FitGridSpan, FitIconData, FitIconProps, FitIconSize,
FitInputLocaleMessages, FitInputNumberLocaleMessages, FitInputNumberProps, FitInputProps,
FitInputType, FitLoadingLocaleMessages, FitLoadingProps, FitLoadingSize, FitLoadingType,
FitLocale, FitLocaleContext, FitLocaleMessages, FitMenuItemData, FitMenuItemProps,
FitMenuLocaleMessages, FitMenuMode, FitMenuProps, FitMenuTrigger, FitMessageHandle,
FitMessageItem, FitMessageLocaleMessages, FitMessageOptions, FitMessageParams, FitMessageProps,
FitMessageType, FitNotificationHandle, FitNotificationItem, FitNotificationLocaleMessages,
FitNotificationOptions, FitNotificationParams, FitNotificationPosition, FitNotificationProps,
FitNotificationType, FitPaginationEmits, FitPaginationExpose, FitPaginationLayoutItem,
FitPaginationLocaleMessages, FitPaginationProps, FitPlacement, FitPopoverCloseReason,
FitPopoverProps, FitPopoverTrigger, FitProgressLocaleMessages, FitProgressProps,
FitProgressStatus, FitProgressType, FitRadioGroupProps, FitRadioProps, FitRadioValue,
FitResolvedTheme, FitResolverResult, FitResultProps, FitSelectLocaleMessages, FitSelectOption,
FitSelectProps, FitSelectValue, FitSize, FitSkeletonItemProps, FitSkeletonItemVariant,
FitSkeletonProps, FitSpaceAlign, FitSpaceDirection, FitSpaceJustify, FitSpaceProps, FitSpaceSize,
FitSubMenuProps, FitSwitchProps, FitSwitchValue, FitTabItem, FitTabName, FitTabPaneProps,
FitTableAlign, FitTableColumn, FitTableColumnResizePayload, FitTableEmits, FitTableEnhancement,
FitTableExpose, FitTableFixed, FitTableLocaleMessages, FitTableProps, FitTableRow,
FitTableSortOrder, FitTableSortState, FitTableSpan, FitTableTreeConfig, FitTabsLocaleMessages,
FitTabsProps, FitTabsType, FitTagLocaleMessages, FitTagProps, FitTeleportProps,
FitTextareaAutosize, FitTextareaProps, FitTextareaResize, FitThemeMode,
FitTimePickerLocaleMessages, FitTimePickerProps, FitTimeValue, FitTooltipCloseReason,
FitTooltipProps, FitTooltipTrigger, FitUploadFile, FitUploadLocaleMessages,
FitUploadProgressHandler, FitUploadProps, FitUploadRejectReason, FitUploadRejectedFile,
FitUploadRequest, FitUploadStatus, FitVariant, UseMessageReturn, UseNotificationReturn
```

检查结果：`pnpm check:api-freeze` → `[api-freeze] 公开 API 冻结基线一致（差异 0 条）：@geniusmanyxh/fit-ai（7 组件 / 18 类型 / 19 导出子路径 / 11 公开值）；@geniusmanyxh/fit-ui（55 组件 / 179 类型 / 89 导出子路径 / 80 公开值）`，退出码 0。

## 六、测试命令、结果与退出码

以下命令均在 `.worktrees/r02` 内实际执行（串行；`test:package` 与 `test:treeshake` 未并行）：

| 命令 | 结果 | 退出码 |
| --- | --- | ---: |
| TDD 红：`pnpm exec vitest run tests/unit/scripts/api-freeze.test.ts tests/unit/ci/ci-workflows.test.ts tests/unit/ci/ci-flows.test.ts` | 3 files failed / 2 tests failed / 15 passed（脚本未实现、门禁未接线） | 1 |
| TDD 红：`pnpm exec vitest run --config tests/consumer/vitest.config.ts tests/consumer/fixture.test.ts` | 1 failed / 5 passed（verify-release 缺少 `check:api-freeze`） | 1 |
| `pnpm exec vitest run tests/unit/scripts/api-freeze.test.ts tests/unit/ci/ci-workflows.test.ts tests/unit/ci/ci-flows.test.ts` | **3 files passed / 33 tests passed**（api-freeze 16、ci-workflows 10、ci-flows 7；含临时源码副本真实差异与 CLI 退出 1 断言） | 0 |
| `pnpm exec vitest run --config tests/consumer/vitest.config.ts tests/consumer/fixture.test.ts` | **6 tests passed** | 0 |
| `pnpm lint` | **0 warnings / 0 errors**（980 files） | 0 |
| `pnpm format:check` | **全部通过**（1176 files） | 0 |
| `pnpm typecheck` | **通过**（vue-tsc 无错误输出） | 0 |
| `pnpm check:api-freeze` | **基线一致，差异 0 条**（脚本直接执行耗时约 0.15s） | 0 |
| `pnpm test:unit` | **127 files passed / 1884 tests passed**（63.04s） | 0 |
| `pnpm test:coverage` | **通过**（覆盖率阈值达标；公共工具覆盖率 `packages/shared/src/demo-protocol.ts` 13/13 = 100.00%，阈值 95%，PASS） | 0 |
| `pnpm build:ui` | **通过**（生成 41 个组件入口，构建完成 41 个组件） | 0 |
| `pnpm build:ai` | **通过**（生成 6 个组件入口，构建完成 6 个组件） | 0 |
| `pnpm test:package` | **11 files passed / 93 tests passed**（70.60s） | 0 |
| `pnpm test:treeshake`（与 package 串行） | **6 files passed / 37 tests passed**（118.03s） | 0 |
| `pnpm test:consumer` | **通过**（149.5s；含 `test:consumer:types`/`styles`/`examples` 与 `size-audit.test.ts`；fixture 6、examples 4、size-audit 8 等） | 0 |
| `pnpm docs:build` | **通过**（vitepress build complete in 4.07s） | 0 |
| `pnpm --filter @fit-apps/docs check:api` | **41 组件，缺页 0，差异 0 条** | 0 |
| `pnpm --filter @fit-apps/docs check:coverage` | **35 目录：covered 35 / pending 0 / missing 0** | 0 |
| JSON 格式补充验证：复制基线为 `.tmp-freeze-check.json` 后 `pnpm exec oxfmt --check .tmp-freeze-check.json` | **All matched files use the correct format**（`.oxfmtrc.json` 将 `docs/**` 列入 ignorePatterns，故用非忽略临时路径验证；随后删除临时文件） | 0 |

差异检测单测覆盖明细（`tests/unit/scripts/api-freeze.test.ts`）：

- **无变化通过**：`buildFreezeSnapshot(v2Root)` 与基线深相等；`compareFreeze` 返回 `{ ok: true, diffs: [] }`；`serializeFreeze(baseline)` 与文件原文逐字节一致。
- **版本忽略**：仅修改两包 `version` 为 `2.0.0-rc.1` / `1.0.0-rc.1`，仍 `ok: true`。
- **prop 变化**：新增 prop（`tone: string`）、删除 prop（`block`）、类型变化（`FitSize → string`）、必填变化（`false → true`）、默认值变化（`md → lg`）均检出并输出 `[prop-*]` 差异。
- **event / slot / expose 变化**：删除 event（`click`）、载荷变化（`event: MouseEvent → event: Event`）、slot props 变化（`column, index, row → row`）、expose 签名变化、删除 expose（`clearSort`）均检出。
- **改名 / 新增 / 删除组件**：同子路径改名 `FitButton → FitButtonNext` 输出 `组件改名 FitButton → FitButtonNext`；删除 `FitAlert`、新增 `FitNewThing` 均检出。
- **导出 / 类型 / 值变化**：包级导出新增/删除、公开类型新增、类型定义变化（`FitSize` 增加 `'xl'`）、公开值删除（`useMessage`）均检出。
- **临时源码副本真实改动**：在 `mkdtemp` 复制的 `packages/ui` + `packages/ai` 上修改 `button.vue` 默认值 `'button' → 'submit'`、修改 `types.ts` 中 `size?: FitSize → 'sm' | 'md' | 'lg'` 并新增 `tone?: string`、删除 `button.vue` 的 `defineEmits` click，均生成预期差异；CLI `--root=<temp>` 退出码 1 且 stderr 输出准确差异；`--write` 在临时副本重建基线后对比通过且仓库基线未变；基线缺失时 CLI 退出码 1 并提示 `--write`。
- 临时差异改动全部位于系统临时目录并在测试结束清理，仓库内无残留改动。

## 七、浏览器验证与截图

不适用。R02 仅新增脚本、冻结基线、单测与门禁接线，未改动任何组件源码、样式、docs 页面或渲染逻辑；任务卡明确“不需要浏览器门禁”。未启动任何 dev/preview 服务，未占用 5150/5430/5440/5391，也未干扰主工作区 docs `127.0.0.1:5385` 与 playground `localhost:5100`。未执行 e2e / visual / a11y / perf 套件。

## 八、性能 / 体积变化

- 组件库运行时与发布产物零变化：未修改 `packages/ui/src`、`packages/ai/src`、构建配置与依赖，`build:ui` / `build:ai` 产物逻辑不变。
- 新增仓库文件：`docs/superpowers/api/public-api-freeze.json` 173K（5556 行）、`scripts/check-api-freeze.mjs` 56K（1657 行）、`scripts/check-api-freeze.d.mts` 1.6K、`tests/unit/scripts/api-freeze.test.ts` 23K（532 行）；`check:api-freeze` 直接执行耗时约 0.15s（`time node scripts/check-api-freeze.mjs`），适合接入 verify / verify-release / CI integration 门禁。

## 九、两轮评审发现与修复

### 第一轮：需求符合性审查

| # | 发现 | 修复 / 结论 |
| --- | --- | --- |
| R1-1 | 单测最初断言 `VaporAutoImportOptions` 为公开类型，但 `vite/index.ts` 仅 `export { createVaporAutoImport }`、未导出该接口，属于臆测公开类型清单 | 改为断言实际公开的 `FitResolverResult`；类型清单全部由 `src/index.ts`、组件入口、resolver/vite 入口与各 `types.ts` 的真实导出推导，不手写。 |
| R1-2 | 任务卡要求冻结 JSON 通过 oxfmt，但 `.oxfmtrc.json` 将 `docs/**` 列入 ignorePatterns，`pnpm exec oxfmt docs/...` 会跳过该路径 | 序列化器输出 2 空格 + LF + 末尾换行；另复制到非忽略临时路径 `.tmp-freeze-check.json` 执行 `pnpm exec oxfmt --check` 退出 0，随后删除临时文件；`pnpm format:check` 全通过。 |
| R1-3 | 原 CI 测试只断言步骤包含关系，没有步骤计数断言（任务卡要求同步计数断言） | 在 `ci-workflows.test.ts` 断言 verify 恰 16 步、`fixture.test.ts` 断言 verify-release 恰 21 步、`ci-flows.test.ts` 断言 integration 恰 18 步且包含 `check:api-freeze`。 |
| R1-4 | “Core 41 + AI 6”是 manifest 目录数，展开公开组件名后为 55 + 7（含子组件与 `FitAiConfigProvider`），需避免误读为漏/多组件 | 报告中明确 manifest 目录数与公开组件名数的对应关系；基线中每个组件均带 `subpath`，并在单测中逐 manifest 条目断言主组件存在、子路径与 `package.json exports` 一致。 |
| R1-5 | 允许路径仅列 `scripts/check-api-freeze.mjs`，但 strict TS 单测导入 `.mjs` 需要声明文件 | 按仓库既有 `scripts/*.d.mts` 约定新增伴随声明 `scripts/check-api-freeze.d.mts`（仅类型声明，无运行时代码），并在修改范围与剩余风险中明确标注；未修改其他路径。 |

### 第二轮：工程质量审查

| # | 发现 | 修复 / 结论 |
| --- | --- | --- |
| R2-1 | `normalizeType` 初版直接压缩空白，导致对象类型字面量内换行成员粘连（如 `spanMethod` 参数 `{ row: Row column: ... rowIndex: number }` 丢失分隔符） | 新增 `joinTypeLines`：在 `{...}` 对象类型内对换行分隔的成员补 `; `，同时保留联合/函数类型续行；重新生成基线，`FitTable.spanMethod` 与 `FitTableProps` 类型定义均带正确 `; ` 分隔。 |
| R2-2 | JSDoc 默认值正则把 `默认 var(--fit-color-border)` 截断为 `var` | 扩展默认值 token 正则以优先匹配函数调用形式 `[A-Za-z-]+\([^)]*\)`；重新生成后 `FitProgress.backgroundColor` 默认值为 `var(--fit-color-border)`。 |
| R2-3 | SFC 解构默认值为局部常量（`select.vue` 的 `optionHeight = DEFAULT_OPTION_HEIGHT`）时只记录常量名，常量值变化不会触发差异 | 新增 `resolveDefaultExpr` 将裸标识符解析为同文件 `const` 字面量（记录为 `32`）；常量值改动会体现在默认值差异中。 |
| R2-4 | CLI 在检查基线是否存在之前就构建当前快照，基线缺失时做无用解析且单测需复制整个包目录 | `main` 调整为先判断 `!write && !existsSync(baselinePath)` 快速失败并提示 `--write`，再构建快照；对应单测改为空临时目录，运行更快且语义更清晰。 |
| R2-5 | 临时副本测试复制整个 `packages/*`（含构建产物 `dist`），耗时约 10s | 仅复制 `src` 与 `package.json`；定向测试总耗时由约 10s 降至约 3.7s，且不依赖构建产物。 |
| R2-6 | 单测硬编码 AI 组件数 `7` 与 `FitAiChat` slots 精确数组，Beta.3 合并后 Lead 用 `--write` 刷新基线会误报失败 | 放宽为 `>= 7` 与 `arrayContaining([...])`，核心组件 API 仍保持精确断言；后续基线刷新不会破坏测试。 |
| R2-7 | `pnpm lint` 报 5 处 `unicorn(no-useless-spread)`，`pnpm typecheck` 报测试中 `pkg` 可能为 `undefined`（`noUncheckedIndexedAccess`） | 去掉冗余展开，新增 `packageOf` 帮助函数返回非空 `FreezePackage`；最终 `lint` 0 errors / `typecheck` 通过。 |

## 十、剩余风险与依赖

1. **基线时点**：当前冻结基线是 Beta.3 之前的源码（manifest 41 + 6 目录 / 55 + 7 公开组件名）。按 Captain NOTES 约定，Beta.3 合并入 `fit2/rc-integration` 后由 Lead 执行 `pnpm check:api-freeze --write` 刷新基线并提交；单测已按 AI 可选新增保持兼容（Core 冻结断言保持精确）。
2. **解析边界**：`check-api-freeze.mjs` 为独立源码文本解析器（不引入 TypeScript 编译器依赖）：props 默认值来源优先级为 SFC 解构默认值（常量裸标识符解析为字面量）> `defineModel` 默认值 > `props.X ?? 字面量` > `types.ts` JSDoc「默认 X」> 无默认值；依赖上下文的运行时回退（如 `props.size ?? config?.size ?? 'md'`）以 JSDoc 默认值记录；slots 的 `props` 记录排序后的绑定 prop 名（有 `defineSlots` 时取声明 props 名并与模板绑定取并集，不单独存类型）；动态插槽（如 FitTabs `<slot :name="tab.name" />`）记为 `<dynamic>`；`exposes` 记录参数/返回类型签名而不含函数体（内部实现重构不误报）；接口类型定义去注释、成员按名称排序后规范化，纯格式化变更不误报。
3. **公开值导出作用域**：`values` 为包内所有公开入口（根、组件子路径、full/resolver/vite）导出值名称的并集，不区分具体子路径归属；子路径级 exports 清单由 `exports` 字段冻结，详细归属由 R03 审计覆盖。
4. **伴随声明文件**：`scripts/check-api-freeze.d.mts` 为严格类型检查所需（符合仓库 `scripts/*.d.mts` 惯例），虽未逐字列在任务卡新增文件清单中，但属于本脚本的类型声明伴随文件，未改动其他路径。
5. **门禁证据时点**：`build:ui`、`build:ai`、`test:package`、`test:treeshake`、`test:consumer`、`docs:build`、docs `check:api`/`check:coverage` 在最终仅改动脚本/单测之前执行，期间未改任何 `packages/*`、`apps/docs` 或依赖；最终版本上重新执行了 `lint`、`format:check`、`typecheck`、`check:api-freeze`、`test:unit`、`test:coverage`、定向单测与 fixture 测试，全部通过。
6. **未执行项**：按任务卡不需要浏览器门禁，未运行 e2e / visual / a11y / perf，也未执行全量 `pnpm verify` / `pnpm verify:release`（其中包含浏览器步骤）；不构成阻塞。

## 十一、提交记录

| SHA | 类型 | 说明 |
| --- | --- | --- |
| `53aab17` | `feat(api-freeze)` | 新增公开 API 冻结清单与变更对比检查脚本（`scripts/check-api-freeze.mjs`、`scripts/check-api-freeze.d.mts`、`docs/superpowers/api/public-api-freeze.json`、`package.json` 根脚本）。 |
| `844aaf9` | `test(api-freeze)` | 接入 `check:api-freeze` 门禁（verify 16 步 / verify-release 21 步 / ci integration 18 步）并补充差异检测单测与计数断言。 |
| 本文件所在提交 | `docs(api-freeze)` | 补充 R02 交付报告（分支 tip 即最终 SHA，见完成总结）。 |

每次提交均只暂存本任务文件（未使用 `git add .`），pre-commit 的 `pnpm lint && pnpm format:check` 均通过。

## 十二、状态

**READY_FOR_REVIEW**

- 冻结基线已生成并提交，`pnpm check:api-freeze` 在仓库当前源码上退出 0（差异 0 条）；差异检测正反例、临时源码副本真实改动与 CLI 非零退出均有单测证据。
- 全部交付门禁实际执行并通过：`pnpm lint`、`pnpm format:check`、`pnpm typecheck`、`pnpm test:unit`、`pnpm test:coverage`、`pnpm build:ui`、`pnpm build:ai`、`pnpm test:package`、`pnpm test:treeshake`（与 package 串行）、`pnpm test:consumer`、`pnpm docs:build`、`pnpm --filter @fit-apps/docs check:api`（41/0/0）、`pnpm --filter @fit-apps/docs check:coverage`（35/35）、`pnpm check:api-freeze`。
- 无阻塞项；未修改公开 API/组件源码/依赖/锁文件/既有测试，未推送远程、未发布、未打 tag、未合并分支。
