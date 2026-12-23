# 迁移清单 — 34 目录 / 43 公开导出 / 332 条旧测试

数据来源（2026-12-23 实测）：主工作区 `packages/fit-ui/src/components.ts`（43 个导出）、
`packages/fit-ui/src/F*/__tests__/*.test.ts`（35 个文件，`it/test` 计数合计 332，
与计划 1.3 基线一致）。注：`packages/fit-test` 为演示应用，不含测试；旧测试实际位于
`packages/fit-ui/src/F*/__tests__/`。

默认规则：`F*` → `Fit*`，目录 PascalCase → kebab-case，`.f-*`→`.fit-*`、`--f-*`→`--fit-*`；
特例：FModal→FitDialog（dialog）、FToolTip→FitTooltip（tooltip）。
尺寸 small/medium/large → sm/md/lg；`type="primary"`→`color="primary"`；
plain→`variant="outline"`；text→`variant="text"`。
每条旧测试须有对应新行为测试，或记录明确破坏性变更说明+替代测试（Q01 汇总迁移矩阵）。

| # | 旧目录 | 新目录 | 公开导出（旧→新） | 旧测试文件 | 用例数 | 任务 |
|---|---|---|---|---|---:|---|
| 1 | FIcon | icon | FIcon→FitIcon | icon.test.ts | 3 | C01 |
| 2 | FButton | button | FButton→FitButton, FButtonGroup→FitButtonGroup | button.test.ts | 14 | C01 |
| 3 | FDivider | divider | FDivider→FitDivider | divider.test.ts | 5 | C01 |
| 4 | FTag | tag | FTag→FitTag | tag.test.ts | 10 | C02 |
| 5 | FBadge | badge | FBadge→FitBadge | badge.test.ts | 8 | C02 |
| 6 | FAvatar | avatar | FAvatar→FitAvatar | avatar.test.ts | 11 | C02 |
| 7 | FProgress | progress | FProgress→FitProgress | progress.test.ts | 13 | C02 |
| 8 | FCard | card | FCard→FitCard | card.test.ts | 6 | C03 |
| 9 | FEmpty | empty | FEmpty→FitEmpty | empty.test.ts | 7 | C03 |
| 10 | FSkeleton | skeleton | FSkeleton→FitSkeleton, FSkeletonItem→FitSkeletonItem | skeleton.test.ts | 11 | C03 |
| 11 | FResult | result | FResult→FitResult | result.test.ts | 10 | C03 |
| 12 | FCheckbox | checkbox | FCheckbox→FitCheckbox, FCheckboxGroup→FitCheckboxGroup | checkbox.test.ts | 9 | C04 |
| 13 | FRadio | radio | FRadio→FitRadio, FRadioGroup→FitRadioGroup | radio.test.ts | 7 | C04 |
| 14 | FSwitch | switch | FSwitch→FitSwitch | switch.test.ts | 9 | C04 |
| 15 | FForm | form | FForm→FitForm, FFormItem→FitFormItem | form.test.ts + form-item.test.ts | 18+5 | C04 |
| 16 | FInput | input | FInput→FitInput | input.test.ts | 27 | C05 |
| 17 | FInputNumber | input-number | FInputNumber→FitInputNumber | inputnumber.test.ts | 14 | C05 |
| 18 | FTextarea | textarea | FTextarea→FitTextarea | textarea.test.ts | 16 | C05 |
| 19 | FModal | dialog | FModal→FitDialog | modal.test.ts | 3 | C06 |
| 20 | FDrawer | drawer | FDrawer→FitDrawer | drawer.test.ts | 12 | C06 |
| 21 | FLoading | loading | FLoading→FitLoading | loading.test.ts | 4 | C06 |
| 22 | FToolTip | tooltip | FToolTip→FitTooltip | tooltip.test.ts | 5 | C07 |
| 23 | FPopover | popover | FPopover→FitPopover | popover.test.ts | 9 | C07 |
| 24 | FDropdown | dropdown | FDropdown→FitDropdown, FDropdownMenu→FitDropdownMenu, FDropdownItem→FitDropdownItem | dropdown.test.ts | 3 | C07 |
| 25 | FAlert | alert | FAlert→FitAlert | alert.test.ts | 5 | C08 |
| 26 | FMessage | message | FMessage→FitMessage | message.test.ts | 8 | C08 |
| 27 | FNotification | notification | FNotification→FitNotification | notification.test.ts | 6 | C08 |
| 28 | FTable | table | FTable→FitTable | table.test.ts | 21 | C09 |
| 29 | FPagination | pagination | FPagination→FitPagination | pagination.test.ts | 16 | C09 |
| 30 | FMenu | menu | FMenu→FitMenu | menu.test.ts | 7 | C10 |
| 31 | FTabs | tabs | FTabs→FitTabs, FTabPane→FitTabPane | tabs.test.ts | 8 | C10 |
| 32 | FBreadcrumb | breadcrumb | FBreadcrumb→FitBreadcrumb, FBreadcrumbItem→FitBreadcrumbItem | breadcrumb.test.ts | 5 | C10 |
| 33 | FSelect | select | FSelect→FitSelect | select.test.ts | 13 | C11 |
| 34 | FCodeBlock | code-block | FCodeBlock→FitCodeBlock | codeblock.test.ts | 4 | C11 |
| 新增 | — | config-provider | FitConfigProvider（新增） | — | — | P02 |

合计：34 目录、43 旧导出全部映射、332 用例；另加 FitConfigProvider 与 6 个 FitAi* 组件。

## 迁移重点（计划 3.3）

Input/InputNumber/Textarea 移除实例 UID；Select 重构 ID/键盘/浮层；Tabs 移除 VNode 插槽解析
（父子注册机制）；Dropdown 移除 $el；Modal→Dialog 重构焦点管理与主题继承；Message 用 Vapor
宿主+响应式队列（禁每条消息独立 app）；Loading 适配 Vapor 指令；Breadcrumb 移除全局 Router
访问；Menu 移除运行时 require；Table 稳定 rowKey/插槽/大数据更新。

## AI 组件（新增，无旧对照）

chat / bubble / bubble-list / sender / markdown / prompts →
FitAiChat / FitAiBubble / FitAiBubbleList / FitAiSender / FitAiMarkdown / FitAiPrompts。
数据模型 FitAiMessage/FitAiPrompt 见计划 8.2；交互规范见计划 8.4（IME 组合禁误发、
滚动跟随暂停/恢复、Markdown 禁原始 HTML、高亮异步按需、本地模拟数据）。
