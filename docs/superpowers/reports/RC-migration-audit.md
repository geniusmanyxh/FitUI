# RC.1 迁移核对报告 — 43 个旧公开导出与 332 条旧测试（R04）

- 核对日期：2026-12-31
- 工作树：`F:/CodeSpace/FitUI/.worktrees/r04`（分支 `fit2/r04-migration-audit`）
- 核对基线：`fit2/rc-integration` tip `817bd90`（含 Beta.3 `07cafd0`、R03 `06263fd`、R02 冻结基线刷新 `d73bbc1`）
- 1.x 基线：分支 `dev-fit-ui`（`packages/fit-ui/src/components.ts` 43 个公开导出；`packages/fit-ui/src/F*/__tests__/*.test.ts` 35 个文件、332 条用例）
- 配套数据：`tests/unit/docs-api-check/migration-audit-data.json`；一致性单测：`tests/unit/docs-api-check/migration-audit.test.ts`（7 项）
- 历史文档：`docs/superpowers/specs/migration-inventory.md`、`docs/superpowers/reports/Q01-migration-matrix.md`、`docs/superpowers/reports/R01-breaking-changes.md`、`apps/docs/guide/migration.md`

## 一、核对方法与口径

### 1.1 实测步骤

1. **旧基线重数**：`git show dev-fit-ui:packages/fit-ui/src/components.ts` 解析出 43 个导出（34 个目录）；逐文件解析 35 个旧测试文件，`test/it` 计数合计 332，逐文件计数与 `specs/migration-inventory.md` 一致（`icon 3 / button 14 / divider 5 / tag 10 / badge 8 / avatar 11 / progress 13 / card 6 / empty 7 / skeleton 11 / result 10 / checkbox 9 / radio 7 / switch 9 / form 18 + form-item 5 / input 27 / inputnumber 14 / textarea 16 / modal 3 / drawer 12 / loading 4 / tooltip 5 / popover 9 / dropdown 3 / alert 5 / message 8 / notification 6 / table 21 / pagination 16 / menu 7 / tabs 8 / breadcrumb 5 / select 13 / codeblock 4`）。
2. **43 导出对照**：解析当前 `packages/ui/src/index.ts`（60 个公开值导出：43 个旧映射 + 17 个新增），按 `F*→Fit*`（特例 `FModal→FitDialog`、`FToolTip→FitTooltip`）核对符号、入口行号、子路径；再对照 `packages/ui/src/generated/manifest.json`（41 组件）、`packages/ui/package.json`（89 个 exports 子路径）、`docs/superpowers/api/public-api-freeze.json`（ui：55 组件 / 179 类型 / 89 子路径 / 80 公开值）、R03 包审计结论（ui 41 组件 / 89 子路径 / 134 目标，无修复项）。
3. **332 条旧测试对照**：解析 Q01 矩阵 §二 的 34 节 332 行（含 §二.15 两张表：`form.test.ts` 18 条 + `form-item.test.ts` 5 条），将每个定位在 Q01 合并提交 `218036d`（`v2/packages/ui/src/...` 路径）解析到具体用例名，再按**用例名精确匹配**定位到当前 HEAD 的真实测试文件与行号；核对当前文件存在、用例名存在，并对比 Q01 时点与 HEAD 的映射测试体（逐测试块归一化比较）。
4. **行为/覆盖变化核查**：检查 `218036d..817bd90` 对 `packages/ui/src` 的提交（i18n、coverage 补测、C12–C16、Beta.1 B01–B06、R03 等），核对 C12–C16 与 Beta.1–Beta.3 是否改动旧测试断言/行为；核对 Beta.3（A04–A09）对 `packages/ui` 零改动。
5. **机器一致性**：新增 `tests/unit/docs-api-check/migration-audit.test.ts` + 数据文件，断言 43 导出与 index/freeze/manifest/package exports 无矛盾，332 条映射的当前测试文件与用例名真实存在、结论计数闭环（不锁行号，行号以本报告 HEAD 实测为准）。

### 1.2 结论口径

**43 导出**（按 API 兼容性归类）：

- **等价**：仅 `F*→Fit*` 前缀与全局约定（`.f-*`→`.fit-*`、尺寸 `sm/md/lg`、语义色词表等）改名，组件 API 行为等价，无组件级移除/语义变化。
- **改名**：存在组件级 prop/event/slot 改名但无移除/语义变化（本基线 0 项）。
- **破坏替代**：存在 prop/event/slot 移除或行为语义变化（R01 BC），需按指引替代。
- **移除**：2.0 无对应导出（0 项；43 个导出符号层面全部保留并改名）。

**332 条旧测试**（沿用 Q01 口径，4 条经本次重核改判，见 §3.2）：

- **等价**：旧断言行为保留（含 `f-*`→`fit-*`、`is-*` 等纯类名改名与全局词表改名）。
- **改名**：prop/事件/插槽改名，行为保留，有替代测试。
- **破坏替代**：破坏性变更（移除/语义改变），有替代测试或明确移除说明。

## 二、43 个旧公开导出核对表

**汇总**：43/43 均映射到 `packages/ui/src/index.ts` 当前导出（34 个组件目录、34 个子路径 + 34 个 `style.css` 子路径均存在）；分类计数：**等价 4 / 改名 0 / 破坏替代 39 / 移除 0**。43 个新导出全部在 R02 冻结基线的 `values` 与 `components` 中，且全部在 R03 manifest 组件 `exports`、`package.json` exports 中；旧名 `F*` 不再出现在 index/freeze，**与 R02 冻结清单、R03 包导出审计无矛盾**（R03 审计的 41 组件 / 89 子路径 / 134 目标为全包口径，43 个旧导出占其中 34 个目录、43 个组件符号）。

| # | 旧导出 | 2.0 导出 | 当前入口位置 | 子路径 | 迁移结论 | 指引 / 关键破坏项 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | FButton | FitButton | index.ts:L10 | `./button` | 破坏替代 | BC-09~13：type→color、plain/text→variant、nativeType→type、size sm/md/lg；circle/round/link 移除（圆角走 tokens、图标按钮用 #icon 插槽、链接态 variant=text/ghost） |
| 2 | FButtonGroup | FitButtonGroup | index.ts:L10 | `./button` | 等价 | 仅前缀/类名改名；新增可选 size/color/variant/disabled 上下文透传（向后兼容） |
| 3 | FIcon | FitIcon | index.ts:L38 | `./icon` | 破坏替代 | BC-14~16：字符串图标名→FitIconData 对象或 registerIcons 注册表，`<i>`→`<svg>`；color 移除（currentColor 继承）、spin 移除（用 FitLoading/按钮 loading） |
| 4 | FTag | FitTag | index.ts:L74 | `./tag` | 破坏替代 | BC-09/10/11/18/19：type→color、mode→variant、size sm/md/lg、自定义色 color→customColor、label 插槽→default；bgColor/textColor/borderColor/close 插槽移除 |
| 5 | FBadge | FitBadge | index.ts:L6 | `./badge` | 破坏替代 | BC-10/21/22：type→color、dot→isDot；offset/badgeClass/badgeStyle/showZero/自定义底色 color 移除；max 仅数值生效（字符串原样显示） |
| 6 | FAvatar | FitAvatar | index.ts:L4 | `./avatar` | 破坏替代 | BC-09/20：icon 字符串→FitIconData 对象；gap 移除；size sm/md/lg |
| 7 | FDivider | FitDivider | index.ts:L26 | `./divider` | 破坏替代 | BC-17：content prop 移除（文字改默认插槽）、borderStyle→lineStyle |
| 8 | FProgress | FitProgress | index.ts:L56 | `./progress` | 破坏替代 | BC-23：dashboard 简化为 270° 弧（无刻度/指针）、textInside 受 showText 约束、默认轨道色改 var(--fit-color-border)；status error 保留 exception |
| 9 | FInput | FitInput | index.ts:L40 | `./input` | 破坏替代 | BC-09/31/32：type="textarea" 移除→FitTextarea；invalid→status、describedby→describedBy；图标 props 收 FitIconData/插槽；id 改稳定计数器 |
| 10 | FInputNumber | FitInputNumber | index.ts:L42 | `./input-number` | 破坏替代 | BC-09/33：controlsPosition="right" 渲染上下双按钮（旧缺陷修正）、change 仅值变化触发、清空 oldValue 修正；size sm/md/lg |
| 11 | FTextarea | FitTextarea | index.ts:L76 | `./textarea` | 等价 | 仅前缀/类名与全局尺寸词表 sm/md/lg 改名；maxlength/minlength 保持原生绑定（BC-34 已撤销）；新增 status/describedBy 等可选能力 |
| 12 | FSelect | FitSelect | index.ts:L62 | `./select` | 破坏替代 | BC-57/58：clearable 悬停/聚焦显示；remoteMethod/allowCreate/collapseTags 等移除（C14 重新提供 remote/loading/error/retry/virtual/maxTagCount 等新能力，未知值回退 String(value)）；placement 收敛 FitPlacement |
| 13 | FCheckbox | FitCheckbox | index.ts:L14 | `./checkbox` | 破坏替代 | BC-26：ARIA 语义移至视觉隐藏原生 input（Space 原生、Enter 组件补齐）；size sm/md/lg；新增 readonly/status |
| 14 | FCheckboxGroup | FitCheckboxGroup | index.ts:L14 | `./checkbox` | 破坏替代 | BC-26/09：子项 ARIA 移至原生 input、size sm/md/lg；旧 label（aria-label）/validateEvent props 移除（用 aria-label 属性或外部标签） |
| 15 | FRadio | FitRadio | index.ts:L58 | `./radio` | 破坏替代 | BC-26：ARIA 语义移至视觉隐藏原生 radio（方向键原生组内切换）；size sm/md/lg；新增 readonly/status |
| 16 | FRadioGroup | FitRadioGroup | index.ts:L58 | `./radio` | 破坏替代 | BC-26/09：子项 ARIA 移至原生 input、size sm/md/lg；旧 label（aria-label）/validateEvent props 移除 |
| 17 | FSwitch | FitSwitch | index.ts:L68 | `./switch` | 破坏替代 | BC-27：根 div→原生 button role=switch（Space/Enter 原生语义）；size sm/md/lg |
| 18 | FForm | FitForm | index.ts:L34 | `./form` | 破坏替代 | BC-28/29/30：resetFields 恢复注册时快照（不删 model 键）、根新增 novalidate、校验规则 enum/hex 移除与 number min/max 数值比较；新增 readonly/validateField/clearValidate/resetFields/scrollToField |
| 19 | FFormItem | FitFormItem | index.ts:L34 | `./form` | 破坏替代 | BC-28/29：resetField 恢复快照；label for 仅显式传入才渲染；新增 readonly/error 插槽/role=alert |
| 20 | FTable | FitTable | index.ts:L70 | `./table` | 破坏替代 | BC-47/48/49：cell 插槽→default；rowKey 收紧（默认身份键+告警）、expose sort/clearSort 不发 sort（C12 起状态变化发 sort-change）、selection-change 集合相等跳过；新增 remoteSort/selectedRowKeys/tree/virtual/fixed/resizable 等 |
| 21 | FCard | FitCard | index.ts:L12 | `./card` | 等价 | 仅前缀/类名改名；新增 hoverable/extra/cover/footer 等可选能力（bodyStyle 类型收窄为 `Record<string,string>`） |
| 22 | FPagination | FitPagination | index.ts:L52 | `./pagination` | 破坏替代 | BC-49：pageCount 生效、layout 顺序渲染、jumper 非法输入钳制；size sm/md/lg、状态类 is-* |
| 23 | FEmpty | FitEmpty | index.ts:L32 | `./empty` | 等价 | 仅前缀/类名改名；description/image/imageSize/插槽/click 语义保持（默认文案走语言字典，zh-CN 仍「暂无数据」） |
| 24 | FSkeleton | FitSkeleton | index.ts:L64 | `./skeleton` | 破坏替代 | BC-25：type="custom" 渲染默认插槽、type="image" 头像+单图片占位；Item 变体尺寸走 tokens |
| 25 | FSkeletonItem | FitSkeletonItem | index.ts:L64 | `./skeleton` | 破坏替代 | BC-25：p/h3/h1/caption 尺寸与宽度走 tokens（p 16px、宽 100%） |
| 26 | FCodeBlock | FitCodeBlock | index.ts:L16 | `./code-block` | 破坏替代 | BC-59/60：lang→language、theme prop 移除（祖先 data-fit-theme 驱动）、showCode/全屏移除；自研 tokenizer（span 插值，无 shiki/v-html） |
| 27 | FMenu | FitMenu | index.ts:L46 | `./menu` | 破坏替代 | BC-50~53：theme/自定义色/router/ellipsis/collapseTransition 移除；defaultActive→modelValue、select 仅 (key)、icon 字符串→FitIconData；项根改原生 button |
| 28 | FTabs | FitTabs | index.ts:L72 | `./tabs` | 破坏替代 | BC-54/55：activeKey→modelValue、TabPane key→name、tabClick→tab-click、tab-change→change；type default→line、border-card/tabPosition 移除 |
| 29 | FTabPane | FitTabPane | index.ts:L72 | `./tabs` | 破坏替代 | BC-54/55：key→name（name 必填唯一）、标签根原生 button role=tab；border-card/tabPosition 移除 |
| 30 | FBreadcrumb | FitBreadcrumb | index.ts:L8 | `./breadcrumb` | 破坏替代 | BC-56：separatorIcon 移除→separator 插槽；全局 Router 访问移除→可选 router prop 注入（无 router 时 to 对象降级文本） |
| 31 | FBreadcrumbItem | FitBreadcrumbItem | index.ts:L8 | `./breadcrumb` | 破坏替代 | BC-56 + 路由注入：to 对象导航需在 FitBreadcrumb 传 router prop；新增 label prop，默认插槽保留 |
| 32 | FDropdown | FitDropdown | index.ts:L30 | `./dropdown` | 破坏替代 | BC-41/42：default 插槽→menu 插槽+FitDropdownItem；defaultOpen→v-model:open；默认 trigger hover→click、teleport 默认 true；大量 props 与 visible-change 移除；ARIA listbox→menu |
| 33 | FDropdownMenu | FitDropdownMenu | index.ts:L30 | `./dropdown` | 破坏替代 | BC-41：改为 FitDropdown 内 menu 插槽子组件（无 id/placement/maxHeight/popperClass/menuWidth props），role=menu |
| 34 | FDropdownItem | FitDropdownItem | index.ts:L30 | `./dropdown` | 破坏替代 | BC-41/42：作为 FitDropdownItem 置于 FitDropdownMenu 内；icon prop 移除；command/disabled/divided 保留 |
| 35 | FAlert | FitAlert | index.ts:L2 | `./alert` | 破坏替代 | BC-10/61：type error→danger；icon 字符串→FitIconData；默认 type=info |
| 36 | FMessage | FitMessage | index.ts:L48 | `./message` | 破坏替代 | BC-43~46：宿主化（Provider 内挂 FitMessageHost + useMessage）；msg→content、duration 'notime'→0、default→info/warn→warning/error→danger；dangerouslyUseHTMLString/appendTo/zIndex/offset/icon 字符串移除，grouping 合并 |
| 37 | FNotification | FitNotification | index.ts:L50 | `./notification` | 破坏替代 | BC-43/44/46：宿主化（FitNotificationHost + useNotification）；message 字段→content、error→danger；visible 受控/zIndex/offset 等移除，四象限独立堆叠 |
| 38 | FLoading | FitLoading | index.ts:L44 | `./loading` | 破坏替代 | BC-37：size sm/md/lg；组件新增 loading prop，target/background/customClass 移除；指令改 vLoading 函数指令（background/customClass/target 移除，全屏 .fullscreen） |
| 39 | FModal | FitDialog | index.ts:L24 | `./dialog` | 破坏替代 | 特例改名；BC-35：modelValue→v-model:open，新增 close(reason)（close-button/overlay/escape/confirm/cancel），role=dialog 与焦点圈定 |
| 40 | FDrawer | FitDrawer | index.ts:L28 | `./drawer` | 破坏替代 | BC-36：visible→v-model:open；size small/large→sm/lg；新增 close(reason) 与焦点圈定 |
| 41 | FPopover | FitPopover | index.ts:L54 | `./popover` | 破坏替代 | BC-40：visible→v-model:open、showAfter/hideAfter→delay；transition/popperClass/popperStyle/persistent/tabindex 移除；新增 open/close(reason) |
| 42 | FToolTip | FitTooltip | index.ts:L80 | `./tooltip` | 破坏替代 | 特例改名；BC-38/39：position→placement（默认 top）、mode/modeTextColor/modeBgColor/zIndex/rawContent/maxWidth/popperClass/persistent 移除（暗色走 ConfigProvider，z-index 走 nextZIndex） |
| 43 | FResult | FitResult | index.ts:L60 | `./result` | 破坏替代 | BC-24：status error→danger（404/500 移除）；icon 字符串→FitIconData |

### 2.1 入口行号变化（Q01 §一 → RC.1 实测）

`packages/ui/src/index.ts` 由生成器按目录字母序生成。Beta.1 新增 6 个组件目录（`date-picker`、`date-range-picker`、`time-picker`、`upload`、`space`、`grid`）及既有 `config-provider` 插入后，**11 个导出（8 个行号）保持不变、32 个导出行号下移**（`FitDialog` L20→L24、`FitDivider` L22→L26、`FitSelect` L56→L62、`FitCodeBlock` 保持 L16 等）。Q01 §一「新入口」列行号均已过时，当前值以上表与下表为准：

| 导出 | Q01 行号 | RC.1 行号 | 偏移 |
| --- | ---: | ---: | ---: |
| FIcon → FitIcon | L32 | L38 | +6 |
| FTag → FitTag | L66 | L74 | +8 |
| FDivider → FitDivider | L22 | L26 | +4 |
| FProgress → FitProgress | L50 | L56 | +6 |
| FInput → FitInput | L34 | L40 | +6 |
| FInputNumber → FitInputNumber | L36 | L42 | +6 |
| FTextarea → FitTextarea | L68 | L76 | +8 |
| FSelect → FitSelect | L56 | L62 | +6 |
| FRadio → FitRadio | L52 | L58 | +6 |
| FRadioGroup → FitRadioGroup | L52 | L58 | +6 |
| FSwitch → FitSwitch | L60 | L68 | +8 |
| FForm → FitForm | L30 | L34 | +4 |
| FFormItem → FitFormItem | L30 | L34 | +4 |
| FTable → FitTable | L62 | L70 | +8 |
| FPagination → FitPagination | L46 | L52 | +6 |
| FEmpty → FitEmpty | L28 | L32 | +4 |
| FSkeleton → FitSkeleton | L58 | L64 | +6 |
| FSkeletonItem → FitSkeletonItem | L58 | L64 | +6 |
| FMenu → FitMenu | L40 | L46 | +6 |
| FTabs → FitTabs | L64 | L72 | +8 |
| FTabPane → FitTabPane | L64 | L72 | +8 |
| FDropdown → FitDropdown | L26 | L30 | +4 |
| FDropdownMenu → FitDropdownMenu | L26 | L30 | +4 |
| FDropdownItem → FitDropdownItem | L26 | L30 | +4 |
| FMessage → FitMessage | L42 | L48 | +6 |
| FNotification → FitNotification | L44 | L50 | +6 |
| FLoading → FitLoading | L38 | L44 | +6 |
| FModal → FitDialog | L20 | L24 | +4 |
| FDrawer → FitDrawer | L24 | L28 | +4 |
| FPopover → FitPopover | L48 | L54 | +6 |
| FToolTip → FitTooltip | L70 | L80 | +10 |
| FResult → FitResult | L54 | L60 | +6 |

> 说明：`FitAlert`（L2）、`FitAvatar`（L4）、`FitBadge`（L6）、`FitBreadcrumb`/`FitBreadcrumbItem`（L8）、`FitButton`/`FitButtonGroup`（L10）、`FitCard`（L12）、`FitCheckbox`/`FitCheckboxGroup`（L14）、`FitCodeBlock`（L16）共 11 个导出（8 行）行号不变，未列入上表。

### 2.2 2.0 新增导出（旧版无，不在 43 基线内）

当前 `packages/ui/src/index.ts` 共 60 个值导出 = 43 个旧映射 + 17 个新增：`FitConfigProvider`（L18）、`FitDatePicker`（L20）、`FitDateRangePicker`（L22）、`FitGrid`/`FitGridItem`（L36）、`registerIcons`/`getRegisteredIcon`（L38）、`vLoading`（L44）、`FitMenuItem`/`FitSubMenu`（L46）、`FitMessageHost`/`useMessage`（L48）、`FitNotificationHost`/`useNotification`（L50）、`FitSpace`（L66）、`FitTimePicker`（L78）、`FitUpload`（L82）。Q01 §一 仅列 10 项且写「另有 6 个 FitAi*」，均已过时：Beta.1 新增 7 个基础组件导出，Beta.3 后 AI 侧为 14 个 `FitAi*` 组件 + `FitAiConfigProvider`（共 15 个组件导出，R03 审计 14 manifest 组件 / 35 子路径 / 53 目标；冻结基线 15 组件 / 37 类型 / 35 子路径 / 19 公开值）。

## 三、332 条旧测试核对结果

**汇总**：332/332 闭环，分类计数 **等价 241 / 改名 50 / 破坏替代 41**（Q01 为 237 / 50 / 45；4 条改判见 §3.2）。329 条有当前测试定位（共 382 处定位引用、去重后 337 个当前用例、43 个测试文件：37 个单测文件 + 6 个 e2e spec，361 处单测 + 21 处 e2e）；3 条为纯能力移除、无替代测试（`icon#3 spin`、`button#5 circle`、`button#13 round`，与 Q01/R01 BC-12/16 一致）。当前定位均由 HEAD 实测：**253 处行号不变、128 处行号移动、1 处补全定位（`textarea#8 minlength` 补 `L102`）、1 处同行重复引用合并（`code-block#2`）**；映射测试体与 Q01 时点相比 **0 处修改**（逐块对比，仅新增测试导致行号移动）。

### 3.1 按组件汇总

| 组件 | 旧测试文件 | 旧用例数 | 等价 | 改名 | 破坏替代 | 当前覆盖文件 |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| icon | icon.test.ts | 3 | 0 | 0 | 3 | icon/icon.test.ts、e2e/components/gallery.spec.ts |
| button | button.test.ts | 14 | 6 | 5 | 3 | button/button.test.ts、e2e/components/gallery.spec.ts |
| divider | divider.test.ts | 5 | 3 | 1 | 1 | divider/divider.test.ts |
| tag | tag.test.ts | 10 | 6 | 4 | 0 | tag/tag.test.ts、e2e/components/c02.spec.ts |
| badge | badge.test.ts | 8 | 6 | 2 | 0 | badge/badge.test.ts、e2e/components/c02.spec.ts |
| avatar | avatar.test.ts | 11 | 9 | 1 | 1 | avatar/avatar.test.ts、e2e/components/c02.spec.ts |
| progress | progress.test.ts | 13 | 11 | 0 | 2 | progress/progress.test.ts、e2e/components/c02.spec.ts |
| card | card.test.ts | 6 | 6 | 0 | 0 | card/card.test.ts |
| empty | empty.test.ts | 7 | 7 | 0 | 0 | empty/empty.test.ts |
| skeleton | skeleton.test.ts | 11 | 9 | 1 | 1 | skeleton/skeleton.test.ts |
| result | result.test.ts | 10 | 8 | 0 | 2 | result/result.test.ts |
| checkbox | checkbox.test.ts | 9 | 7 | 0 | 2 | checkbox/checkbox.test.ts、e2e/components/c04.spec.ts |
| radio | radio.test.ts | 7 | 5 | 0 | 2 | radio/radio.test.ts、e2e/components/c04.spec.ts |
| switch | switch.test.ts | 9 | 7 | 0 | 2 | switch/switch.test.ts、e2e/components/c04.spec.ts |
| form | form.test.ts + form-item.test.ts | 23 | 17 | 2 | 4 | form/form.test.ts、form/form-item.test.ts |
| input | input.test.ts | 27 | 21 | 5 | 1 | input/input.test.ts、textarea/textarea.test.ts |
| input-number | inputnumber.test.ts | 14 | 11 | 2 | 1 | input-number/input-number.test.ts |
| textarea | textarea.test.ts | 16 | 14 | 2 | 0 | textarea/textarea.test.ts |
| dialog | modal.test.ts | 3 | 2 | 0 | 1 | dialog/dialog.test.ts |
| drawer | drawer.test.ts | 12 | 10 | 1 | 1 | drawer/drawer.test.ts |
| loading | loading.test.ts | 4 | 3 | 1 | 0 | loading/loading.test.ts |
| tooltip | tooltip.test.ts | 5 | 2 | 1 | 2 | tooltip/tooltip.test.ts |
| popover | popover.test.ts | 9 | 7 | 0 | 2 | popover/popover.test.ts |
| dropdown | dropdown.test.ts | 3 | 0 | 1 | 2 | dropdown/dropdown.test.ts |
| alert | alert.test.ts | 5 | 4 | 1 | 0 | alert/alert.test.ts |
| message | message.test.ts | 8 | 4 | 2 | 2 | message/message.test.ts、message/queue.test.ts |
| notification | notification.test.ts | 6 | 4 | 2 | 0 | notification/notification.test.ts、notification/queue.test.ts |
| table | table.test.ts | 21 | 16 | 5 | 0 | table/table.test.ts、e2e/components/c09.spec.ts |
| pagination | pagination.test.ts | 16 | 11 | 5 | 0 | pagination/pagination.test.ts |
| menu | menu.test.ts | 7 | 4 | 0 | 3 | menu/menu.test.ts |
| tabs | tabs.test.ts | 8 | 5 | 3 | 0 | tabs/tabs.test.ts、e2e/components/c10.spec.ts |
| breadcrumb | breadcrumb.test.ts | 5 | 5 | 0 | 0 | breadcrumb/breadcrumb.test.ts |
| select | select.test.ts | 13 | 10 | 2 | 1 | select/select.test.ts、e2e/components/c11.spec.ts |
| code-block | codeblock.test.ts | 4 | 1 | 1 | 2 | code-block/code-block.test.ts |
| **合计** | **35 个文件** | **332** | **241** | **50** | **41** | — |

### 3.2 差异明细（与 Q01）

#### 3.2.1 结论改判（4 条：破坏替代 → 等价）

| 组件 | 旧用例 | Q01 结论 | RC.1 结论 | 原因（旧用例断言 vs 当前实现） |
| --- | --- | --- | --- | --- |
| progress | `progress.test.ts#10` custom background color | 破坏替代：默认 #e5e7eb→var(--fit-color-border) | 等价 | 旧用例显式传 `backgroundColor: '#f0f0f0'` 并断言自定义值透传；当前 `progress.test.ts:L114` 以 `backgroundColor: 'gray'` 断言同样透传（line 形 outer / 环形 track）。默认轨道色变更（BC-23）未被该旧用例覆盖，仍在 R01 中有效。 |
| table | `table.test.ts#21` expose methods | 破坏替代：expose sort 不 emit（行为取舍） | 等价 | 旧用例只断言 `sort`/`clearSort` 为函数；核对 1.x `FTable/index.vue` 的 `defineExpose.sort` 仅写入 `currentSort`、本就不 emit `sort`（仅表头点击 emit）。2.0 `table.test.ts:L304` 覆盖全部 expose 行为，且 C12 起状态变化时额外发出新增事件 `sort-change`（不 emit `sort`），相对 1.x 属等价 + 增量。 |
| tabs | `tabs.test.ts#8` should handle tabs without keys correctly | 破坏替代：key 移除以 name 标识；default→line、border-card/tabPosition 移除 | 等价 | 旧用例的 tabs 数据本就没有 `key`、只含 `name` 并断言渲染 2 个导航项；当前 `tabs.test.ts:L110` 以 `name` 标识断言 2 个标签正常渲染，旧断言保留。BC-54/55 的 `key→name`、`default→line`、`border-card`/`tabPosition` 移除未被该旧用例覆盖。 |
| breadcrumb | `breadcrumb.test.ts#5` item slot | 破坏替代：separatorIcon 移除→separator 插槽 | 等价 | 旧用例传 `item` 作用域插槽并断言自定义内容渲染；当前 `breadcrumb.test.ts:L72` 通过宿主 `#item="{ item }"` 断言 3 项自定义内容，插槽名与作用域保留。BC-56 的 `separatorIcon` 移除未被该旧用例覆盖。 |

> 计数影响：等价 237→241、破坏替代 45→41，改名 50 不变，总数 332 不变。上述改判纠正 Q01 将「未覆盖破坏项」挂到相关但未断言该行为的旧用例上的问题；R01 对应来源引用勘误见 §五。

#### 3.2.2 定位补全（1 条）

- `textarea#8 minlength`：旧用例同时断言原生 `minlength` 属性与 `f-textarea--invalid` 类；Q01 仅引 `textarea.test.ts:L115`（当前 L116「超长/不足：is-invalid + aria-invalid」）。RC.1 补全为 `textarea/textarea.test.ts:L102`「maxlength/minlength 绑定原生 textarea（与旧版硬限制语义一致）」+ `L116`「超长/不足：is-invalid + aria-invalid」。

#### 3.2.3 行号移动逐项清单（128 处，Q01 → RC.1）

> 行号移动原因：Q01 之后新增测试（coverage 补测 `f722ece`、C12/C13/C14/C16 等）插入在旧用例之前；全部 382 处引用按当前用例名精确匹配，映射测试体 0 修改。另 253 处行号不变、1 处新增定位（§3.2.2）、1 处重复引用合并（`code-block#2` 的 Q01 L50/L57 同属当前 `code-block.test.ts:L50` 测试块）。

| 组件 | 旧用例 | 测试文件 | Q01 行号 | RC.1 行号 | 偏移 |
| --- | --- | --- | ---: | ---: | ---: |
| icon | icon.test.ts#2 color prop sets color style | `e2e/components/gallery.spec.ts` | L75 | L68 | -7 |
| button | button.test.ts#6 link prop | `button/button.test.ts` | L38 | L29 | -9 |
| button | button.test.ts#7 text prop | `button/button.test.ts` | L38 | L29 | -9 |
| button | button.test.ts#8 nativeType prop | `button/button.test.ts` | L34 | L29 | -5 |
| progress | progress.test.ts#5 stroke width | `progress/progress.test.ts` | L139 | L124 | -15 |
| progress | progress.test.ts#13 click event | `progress/progress.test.ts` | L178 | L190 | +12 |
| checkbox | checkbox.test.ts#1 should render correctly | `checkbox/checkbox.test.ts` | L47 | L48 | +1 |
| checkbox | checkbox.test.ts#2 should render with label slot | `checkbox/checkbox.test.ts` | L58 | L59 | +1 |
| checkbox | checkbox.test.ts#3 should be disabled when disabled prop is true | `checkbox/checkbox.test.ts` | L71 | L72 | +1 |
| checkbox | checkbox.test.ts#4 should emit update:modelValue event when clicked | `checkbox/checkbox.test.ts` | L79 | L80 | +1 |
| checkbox | checkbox.test.ts#5 should not emit event when disabled | `checkbox/checkbox.test.ts` | L92 | L93 | +1 |
| checkbox | checkbox.test.ts#6 should respond to keyboard events | `checkbox/checkbox.test.ts` | L100 | L101 | +1 |
| checkbox | checkbox.test.ts#7 should have correct aria attributes | `checkbox/checkbox.test.ts` | L109 | L110 | +1 |
| checkbox | checkbox.test.ts#8 should support indeterminate | `checkbox/checkbox.test.ts` | L120 | L121 | +1 |
| checkbox | checkbox.test.ts#9 should support border prop | `checkbox/checkbox.test.ts` | L132 | L133 | +1 |
| radio | radio.test.ts#1 should render correctly | `radio/radio.test.ts` | L46 | L47 | +1 |
| radio | radio.test.ts#2 should render with label slot | `radio/radio.test.ts` | L56 | L57 | +1 |
| radio | radio.test.ts#3 should be disabled when disabled prop is true | `radio/radio.test.ts` | L68 | L69 | +1 |
| radio | radio.test.ts#4 should emit update:modelValue event when clicked | `radio/radio.test.ts` | L76 | L77 | +1 |
| radio | radio.test.ts#5 should not emit event when disabled | `radio/radio.test.ts` | L86 | L87 | +1 |
| radio | radio.test.ts#6 should show as checked when value matches modelValue | `radio/radio.test.ts` | L93 | L94 | +1 |
| radio | radio.test.ts#7 should have correct aria attributes | `radio/radio.test.ts` | L103 | L104 | +1 |
| switch | switch.test.ts#1 should render correctly | `switch/switch.test.ts` | L33 | L34 | +1 |
| switch | switch.test.ts#2 should render with activeText/inactiveText | `switch/switch.test.ts` | L43 | L44 | +1 |
| switch | switch.test.ts#3 should be disabled when disabled prop is true | `switch/switch.test.ts` | L54 | L55 | +1 |
| switch | switch.test.ts#4 should emit update:modelValue event when clicked | `switch/switch.test.ts` | L63 | L64 | +1 |
| switch | switch.test.ts#5 should not emit event when disabled | `switch/switch.test.ts` | L76 | L77 | +1 |
| switch | switch.test.ts#6 should respond to keyboard events | `switch/switch.test.ts` | L83 | L84 | +1 |
| switch | switch.test.ts#7 should have correct aria attributes | `switch/switch.test.ts` | L33 | L34 | +1 |
| switch | switch.test.ts#7 should have correct aria attributes | `switch/switch.test.ts` | L95 | L96 | +1 |
| switch | switch.test.ts#8 should show loading state | `switch/switch.test.ts` | L101 | L102 | +1 |
| switch | switch.test.ts#9 should support custom activeValue/inactiveValue | `switch/switch.test.ts` | L118 | L119 | +1 |
| form | form.test.ts#10 mount with default（FormItem） | `form/form-item.test.ts` | L38 | L39 | +1 |
| form | form.test.ts#11 required asterisk（FormItem） | `form/form-item.test.ts` | L56 | L57 | +1 |
| form | form.test.ts#12 error state（FormItem） | `form/form-item.test.ts` | L104 | L105 | +1 |
| form | form.test.ts#13 label width（FormItem） | `form/form-item.test.ts` | L121 | L122 | +1 |
| form | form.test.ts#14 size classes（FormItem） | `form/form-item.test.ts` | L157 | L158 | +1 |
| form | form.test.ts#15 validate method（FormItem） | `form/form-item.test.ts` | L200 | L201 | +1 |
| form | form.test.ts#16 clearValidate method（FormItem） | `form/form-item.test.ts` | L224 | L225 | +1 |
| form | form.test.ts#17 resetField method（FormItem） | `form/form-item.test.ts` | L236 | L237 | +1 |
| form | form.test.ts#18 label suffix（FormItem） | `form/form-item.test.ts` | L121 | L122 | +1 |
| form | form-item.test.ts#1 required asterisk | `form/form-item.test.ts` | L56 | L57 | +1 |
| form | form-item.test.ts#1 required asterisk | `form/form-item.test.ts` | L80 | L81 | +1 |
| form | form-item.test.ts#2 error state | `form/form-item.test.ts` | L104 | L105 | +1 |
| form | form-item.test.ts#3 validate method | `form/form-item.test.ts` | L200 | L201 | +1 |
| form | form-item.test.ts#4 resetField method | `form/form-item.test.ts` | L236 | L237 | +1 |
| form | form-item.test.ts#5 label suffix | `form/form-item.test.ts` | L121 | L122 | +1 |
| input | input.test.ts#1 基础渲染 | `input/input.test.ts` | L45 | L46 | +1 |
| input | input.test.ts#2 v-model 双向绑定 | `input/input.test.ts` | L54 | L55 | +1 |
| input | input.test.ts#3 password 和 number 类型 | `input/input.test.ts` | L64 | L65 | +1 |
| input | input.test.ts#4 textarea 类型 | `textarea/textarea.test.ts` | L39 | L40 | +1 |
| input | input.test.ts#4 textarea 类型 | `textarea/textarea.test.ts` | L47 | L48 | +1 |
| input | input.test.ts#5 textarea rows 属性 | `textarea/textarea.test.ts` | L165 | L166 | +1 |
| input | input.test.ts#5 textarea rows 属性 | `textarea/textarea.test.ts` | L39 | L40 | +1 |
| input | input.test.ts#6 size 样式类 | `input/input.test.ts` | L73 | L74 | +1 |
| input | input.test.ts#7 disabled 状态 | `input/input.test.ts` | L82 | L83 | +1 |
| input | input.test.ts#8 readonly 状态 | `input/input.test.ts` | L89 | L90 | +1 |
| input | input.test.ts#9 invalid 状态 | `input/input.test.ts` | L98 | L99 | +1 |
| input | input.test.ts#10 clearable - 有值且 hover 时显示清除按钮 | `input/input.test.ts` | L110 | L111 | +1 |
| input | input.test.ts#11 clearable - 禁用时不显示 | `input/input.test.ts` | L130 | L131 | +1 |
| input | input.test.ts#12 showPassword - 切换密码可见性 | `input/input.test.ts` | L151 | L152 | +1 |
| input | input.test.ts#12 showPassword - 切换密码可见性 | `input/input.test.ts` | L166 | L167 | +1 |
| input | input.test.ts#13 showWordLimit - 字数统计 | `input/input.test.ts` | L177 | L178 | +1 |
| input | input.test.ts#14 showWordLimit - textarea 模式字数统计 | `textarea/textarea.test.ts` | L90 | L91 | +1 |
| input | input.test.ts#15 showWordLimit - 不显示（没有 maxlength） | `input/input.test.ts` | L185 | L186 | +1 |
| input | input.test.ts#16 prefix 插槽 | `input/input.test.ts` | L201 | L202 | +1 |
| input | input.test.ts#17 suffix 插槽 | `input/input.test.ts` | L201 | L202 | +1 |
| input | input.test.ts#18 prepend 插槽 | `input/input.test.ts` | L201 | L202 | +1 |
| input | input.test.ts#19 append 插槽 | `input/input.test.ts` | L201 | L202 | +1 |
| input | input.test.ts#20 focus 和 blur 事件 | `input/input.test.ts` | L234 | L235 | +1 |
| input | input.test.ts#21 change 事件 | `input/input.test.ts` | L245 | L246 | +1 |
| input | input.test.ts#22 keydown 事件 | `input/input.test.ts` | L254 | L255 | +1 |
| input | input.test.ts#23 aria-required 和 id | `input/input.test.ts` | L263 | L264 | +1 |
| input | input.test.ts#24 aria-describedby | `input/input.test.ts` | L285 | L296 | +11 |
| input | input.test.ts#24 aria-describedby | `input/input.test.ts` | L359 | L370 | +11 |
| input | input.test.ts#25 expose focus / blur / select / clear | `input/input.test.ts` | L410 | L421 | +11 |
| input | input.test.ts#26 maxlength 属性传递到 input | `input/input.test.ts` | L291 | L302 | +11 |
| input | input.test.ts#27 placeholder 属性 | `input/input.test.ts` | L291 | L302 | +11 |
| input-number | inputnumber.test.ts#1 mount with default | `input-number/input-number.test.ts` | L49 | L50 | +1 |
| input-number | inputnumber.test.ts#2 v-model updates | `input-number/input-number.test.ts` | L85 | L86 | +1 |
| input-number | inputnumber.test.ts#3 min and max constraints | `input-number/input-number.test.ts` | L99 | L100 | +1 |
| input-number | inputnumber.test.ts#4 step control | `input-number/input-number.test.ts` | L115 | L116 | +1 |
| input-number | inputnumber.test.ts#5 precision control | `input-number/input-number.test.ts` | L122 | L123 | +1 |
| input-number | inputnumber.test.ts#5 precision control | `input-number/input-number.test.ts` | L140 | L141 | +1 |
| input-number | inputnumber.test.ts#6 size classes | `input-number/input-number.test.ts` | L147 | L148 | +1 |
| input-number | inputnumber.test.ts#7 disabled state | `input-number/input-number.test.ts` | L156 | L157 | +1 |
| input-number | inputnumber.test.ts#8 controls position | `input-number/input-number.test.ts` | L176 | L177 | +1 |
| input-number | inputnumber.test.ts#9 without controls | `input-number/input-number.test.ts` | L186 | L187 | +1 |
| input-number | inputnumber.test.ts#10 keyboard navigation | `input-number/input-number.test.ts` | L194 | L195 | +1 |
| input-number | inputnumber.test.ts#11 focus and blur events | `input-number/input-number.test.ts` | L212 | L213 | +1 |
| input-number | inputnumber.test.ts#12 step strictly | `input-number/input-number.test.ts` | L222 | L223 | +1 |
| input-number | inputnumber.test.ts#13 min disabled when at minimum | `input-number/input-number.test.ts` | L230 | L231 | +1 |
| input-number | inputnumber.test.ts#14 max disabled when at maximum | `input-number/input-number.test.ts` | L230 | L231 | +1 |
| textarea | textarea.test.ts#1 mount with default | `textarea/textarea.test.ts` | L39 | L40 | +1 |
| textarea | textarea.test.ts#2 v-model updates | `textarea/textarea.test.ts` | L47 | L48 | +1 |
| textarea | textarea.test.ts#3 change event | `textarea/textarea.test.ts` | L56 | L57 | +1 |
| textarea | textarea.test.ts#4 size classes | `textarea/textarea.test.ts` | L65 | L66 | +1 |
| textarea | textarea.test.ts#5 disabled state | `textarea/textarea.test.ts` | L74 | L75 | +1 |
| textarea | textarea.test.ts#6 readonly state | `textarea/textarea.test.ts` | L82 | L83 | +1 |
| textarea | textarea.test.ts#7 maxlength and word limit | `textarea/textarea.test.ts` | L90 | L91 | +1 |
| textarea | textarea.test.ts#8 minlength | `textarea/textarea.test.ts` | L115 | L116 | +1 |
| textarea | textarea.test.ts#9 resize prop | `textarea/textarea.test.ts` | L127 | L128 | +1 |
| textarea | textarea.test.ts#10 autosize | `textarea/textarea.test.ts` | L135 | L136 | +1 |
| textarea | textarea.test.ts#11 rows prop | `textarea/textarea.test.ts` | L165 | L166 | +1 |
| textarea | textarea.test.ts#12 placeholder | `textarea/textarea.test.ts` | L171 | L172 | +1 |
| textarea | textarea.test.ts#13 focus and blur events | `textarea/textarea.test.ts` | L189 | L190 | +1 |
| textarea | textarea.test.ts#14 aria attributes | `textarea/textarea.test.ts` | L199 | L200 | +1 |
| textarea | textarea.test.ts#14 aria attributes | `textarea/textarea.test.ts` | L74 | L75 | +1 |
| textarea | textarea.test.ts#14 aria attributes | `textarea/textarea.test.ts` | L82 | L83 | +1 |
| textarea | textarea.test.ts#15 expose methods | `textarea/textarea.test.ts` | L290 | L291 | +1 |
| textarea | textarea.test.ts#16 autosize with minRows and maxRows | `textarea/textarea.test.ts` | L146 | L147 | +1 |
| select | select.test.ts#1 mount with default | `select/select.test.ts` | L79 | L81 | +2 |
| select | select.test.ts#2 v-model updates (single) | `select/select.test.ts` | L89 | L91 | +2 |
| select | select.test.ts#3 v-model updates (multiple) | `select/select.test.ts` | L106 | L108 | +2 |
| select | select.test.ts#4 size classes | `select/select.test.ts` | L130 | L132 | +2 |
| select | select.test.ts#4 size classes | `e2e/components/c11.spec.ts` | L106 | L85 | -21 |
| select | select.test.ts#5 disabled state | `select/select.test.ts` | L139 | L141 | +2 |
| select | select.test.ts#6 clearable | `select/select.test.ts` | L149 | L151 | +2 |
| select | select.test.ts#7 filterable | `select/select.test.ts` | L177 | L179 | +2 |
| select | select.test.ts#8 remove tag (multiple) | `select/select.test.ts` | L321 | L323 | +2 |
| select | select.test.ts#9 multiple limit | `select/select.test.ts` | L335 | L337 | +2 |
| select | select.test.ts#9 multiple limit | `e2e/components/c11.spec.ts` | L133 | L114 | -19 |
| select | select.test.ts#10 disabled option | `select/select.test.ts` | L355 | L357 | +2 |
| select | select.test.ts#11 grouped options | `select/select.test.ts` | L369 | L371 | +2 |
| select | select.test.ts#11 grouped options | `select/select.test.ts` | L394 | L396 | +2 |
| select | select.test.ts#12 keyboard navigation | `select/select.test.ts` | L412 | L414 | +2 |
| select | select.test.ts#12 keyboard navigation | `select/select.test.ts` | L437 | L439 | +2 |
| select | select.test.ts#13 focus and blur events | `select/select.test.ts` | L476 | L478 | +2 |

### 3.3 332 条逐条核对表（当前 HEAD 实测）

> 路径简写：`<组件>/<file>` 表示 `packages/ui/src/<组件>/__tests__/<file>`；`e2e/<file>` 表示 `tests/e2e/components/<file>`；`e2e/integration/<file>` 表示 `tests/e2e/integration/<file>`。`L<n>` 为当前 HEAD 测试声明所在行（`it/test` 行）；结论后备注列标出改判/补全说明，其余为「—」。

### icon — icon.test.ts（3 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | renders icon class | `icon/icon.test.ts:L90`「icon 对象渲染 svg：默认 size=16、装饰性 aria-hidden、focusable=false」；`icon/icon.test.ts:L123`「name 经注册表解析渲染」 | 破坏替代 | — |
| 2 | color prop sets color style | `e2e/components/gallery.spec.ts:L68`「图标真实渲染：对象/注册表/可访问名称/尺寸」 | 破坏替代 | — |
| 3 | spin prop adds spin class | 无（能力移除，无替代测试） | 破坏替代 | — |

### button — button.test.ts（14 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount @vue/test-utils | `button/button.test.ts:L17`「渲染原生 button：默认 type=button、neutral/outline/md」 | 等价 | — |
| 2 | type prop | `button/button.test.ts:L29`「color/variant/size/type 显式属性生效」 | 改名 | — |
| 3 | disabled prop | `button/button.test.ts:L54`「disabled：原生 disabled、不发出 click」 | 等价 | — |
| 4 | loading prop | `button/button.test.ts:L63`「loading：aria-disabled/aria-busy、保持可聚焦、拦截 click、渲染 spinner」；`button/button.test.ts:L83`「loading 时 spinner 替换 icon 插槽内容」 | 等价 | — |
| 5 | circle prop | 无（能力移除，无替代测试） | 破坏替代 | — |
| 6 | link prop | `button/button.test.ts:L29`「color/variant/size/type 显式属性生效」 | 破坏替代 | — |
| 7 | text prop | `button/button.test.ts:L29`「color/variant/size/type 显式属性生效」 | 改名 | — |
| 8 | nativeType prop | `button/button.test.ts:L17`「渲染原生 button：默认 type=button、neutral/outline/md」；`button/button.test.ts:L29`「color/variant/size/type 显式属性生效」 | 改名 | — |
| 9 | click event | `button/button.test.ts:L45`「点击发出 click 事件并携带原生事件对象」 | 等价 | — |
| 10 | disabled click does not emit | `button/button.test.ts:L54`「disabled：原生 disabled、不发出 click」 | 等价 | — |
| 11 | loading click does not emit | `button/button.test.ts:L63`「loading：aria-disabled/aria-busy、保持可聚焦、拦截 click、渲染 spinner」 | 等价 | — |
| 12 | size prop | `button/button.test.ts:L29`「color/variant/size/type 显式属性生效」；`e2e/components/gallery.spec.ts:L90`「尺寸档位与分组继承」 | 改名 | — |
| 13 | round prop | 无（能力移除，无替代测试） | 破坏替代 | — |
| 14 | plain prop | `button/button.test.ts:L17`「渲染原生 button：默认 type=button、neutral/outline/md」 | 改名 | — |

### divider — divider.test.ts（5 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `divider/divider.test.ts:L12`「默认渲染 role=separator：horizontal/solid、无文字状态类」 | 等价 | — |
| 2 | direction | `divider/divider.test.ts:L23`「direction=vertical：类与 aria-orientation=vertical」 | 等价 | — |
| 3 | content position | `divider/divider.test.ts:L44`「文字插槽：is-with-text、内容渲染、contentPosition 类」 | 破坏替代 | — |
| 4 | border style | `divider/divider.test.ts:L34`「lineStyle dashed/dotted 类切换」 | 改名 | — |
| 5 | content slot | `divider/divider.test.ts:L44`「文字插槽：is-with-text、内容渲染、contentPosition 类」 | 等价 | — |

### tag — tag.test.ts（10 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default props | `tag/tag.test.ts:L27`「默认渲染：span 根节点、neutral/solid/md、label 文本」 | 等价 | — |
| 2 | renders different types | `tag/tag.test.ts:L38`「语义色全集：primary/neutral/success/warning/danger/info 类切换」 | 改名 | — |
| 3 | renders different sizes | `tag/tag.test.ts:L60`「尺寸档位 sm/md/lg 类切换」；`e2e/components/c02.spec.ts:L40`「Tag 尺寸档位高度」 | 改名 | — |
| 4 | closable tag emits close event | `tag/tag.test.ts:L89`「closable：原生关闭按钮可访问名称，点击发出 close 且不冒泡 click」；`e2e/components/c02.spec.ts:L12`「Tag 关闭：close 事件移除标签，disabled 吞掉关闭」 | 等价 | — |
| 5 | disabled tag cannot be closed | `tag/tag.test.ts:L103`「disabled：is-disabled 类、关闭按钮原生禁用、close 不发出；click 仍发出（旧行为）」；`tag/tag.test.ts:L116`「disabled 守卫：合成 click 直达关闭处理器仍不发出 close」；`e2e/components/c02.spec.ts:L12`「Tag 关闭：close 事件移除标签，disabled 吞掉关闭」 | 等价 | — |
| 6 | round prop adds round class | `tag/tag.test.ts:L125`「round 添加 is-round 类」 | 等价 | — |
| 7 | click event | `tag/tag.test.ts:L140`「click 事件携带原生 MouseEvent」；`e2e/components/c02.spec.ts:L31`「Tag 根节点 click 事件计数」 | 等价 | — |
| 8 | hit prop adds hit class | `tag/tag.test.ts:L134`「hit 添加 is-hit 类（高亮边框）」 | 等价 | — |
| 9 | color prop sets custom color | `tag/tag.test.ts:L149`「customColor 设置自定义背景与边框色」 | 改名 | — |
| 10 | renders with slot content | `tag/tag.test.ts:L190`「default 插槽覆盖 label；icon 插槽装饰性渲染」 | 改名 | — |

### badge — badge.test.ts（8 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `badge/badge.test.ts:L16`「独立模式：默认 danger 色，数值内容 role=status 可读」 | 等价 | — |
| 2 | value display | `badge/badge.test.ts:L16`「独立模式：默认 danger 色，数值内容 role=status 可读」；`badge/badge.test.ts:L104`「数值响应式更新」 | 等价 | — |
| 3 | max value | `badge/badge.test.ts:L28`「max 溢出：默认 99，超过显示 99+；自定义 max 生效」；`e2e/components/c02.spec.ts:L50`「Badge 数值溢出：max 生效（99+ / 10+）」 | 等价 | — |
| 4 | dot mode | `badge/badge.test.ts:L50`「isDot：小红点无文本、装饰性 aria-hidden」；`e2e/components/c02.spec.ts:L61`「Badge 小红点为装饰语义」 | 改名 | — |
| 5 | hidden state | `badge/badge.test.ts:L61`「hidden：不渲染徽标内容」 | 等价 | — |
| 6 | type variants | `badge/badge.test.ts:L84`「语义色全集类切换」 | 改名 | — |
| 7 | click event | `badge/badge.test.ts:L95`「click 事件携带原生 MouseEvent」 | 等价 | — |
| 8 | slot content | `badge/badge.test.ts:L75`「包裹模式：default 插槽内容渲染，徽标 is-fixed 定位」 | 等价 | — |

### avatar — avatar.test.ts（11 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `avatar/avatar.test.ts:L29`「默认渲染：span 根节点、circle/md，default 插槽兜底」 | 等价 | — |
| 2 | size classes | `avatar/avatar.test.ts:L139`「预设尺寸档位 sm/lg 类切换（数字 size 不加档位类）」 | 改名 | — |
| 3 | custom size | `avatar/avatar.test.ts:L130`「数字 size：width/height 像素值，fontSize 为一半」 | 等价 | — |
| 4 | shape variants | `avatar/avatar.test.ts:L29`「默认渲染：span 根节点、circle/md，default 插槽兜底」；`avatar/avatar.test.ts:L121`「shape square 类切换」 | 等价 | — |
| 5 | image source | `avatar/avatar.test.ts:L39`「src 渲染 img：alt 默认空串（装饰性）、object-fit 默认 cover」；`avatar/avatar.test.ts:L49`「srcSet/alt/fit 透传」 | 等价 | — |
| 6 | icon | `avatar/avatar.test.ts:L97`「icon 直接渲染（无 src）」；`avatar/avatar.test.ts:L87`「加载失败回退到 icon（复用 FitIcon 渲染 svg）」 | 破坏替代 | — |
| 7 | text | `avatar/avatar.test.ts:L115`「text 回退渲染文字」 | 等价 | — |
| 8 | fit mode | `avatar/avatar.test.ts:L49`「srcSet/alt/fit 透传」 | 等价 | — |
| 9 | error event | `avatar/avatar.test.ts:L76`「加载失败：发出 error 并回退到 text」；`avatar/avatar.test.ts:L87`「加载失败回退到 icon（复用 FitIcon 渲染 svg）」；`e2e/components/c02.spec.ts:L68`「Avatar 加载失败回退链：文字 / 图标」 | 等价 | — |
| 10 | click event | `avatar/avatar.test.ts:L167`「click 事件携带原生 MouseEvent」 | 等价 | — |
| 11 | default slot | `avatar/avatar.test.ts:L29`「默认渲染：span 根节点、circle/md，default 插槽兜底」；`avatar/avatar.test.ts:L65`「回退链优先级：src > icon > text > default 插槽」 | 等价 | — |

### progress — progress.test.ts（13 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `progress/progress.test.ts:L12`「默认线形：progressbar 语义、0% 宽度与文本」 | 等价 | — |
| 2 | percentage display | `progress/progress.test.ts:L28`「percentage 更新：宽度、aria-valuenow、文本联动」；`e2e/components/c02.spec.ts:L85`「Progress 更新与 0-100 clamp」 | 等价 | — |
| 3 | type variants | `progress/progress.test.ts:L124`「环形：svg viewBox、宽度、dashoffset 按周长比例」；`progress/progress.test.ts:L146`「仪表盘：270° 弧，dashoffset 按 0.75 周长比例」 | 破坏替代 | — |
| 4 | status variants | `progress/progress.test.ts:L84`「status 类切换：success/warning/exception」 | 等价 | — |
| 5 | stroke width | `progress/progress.test.ts:L124`「环形：svg viewBox、宽度、dashoffset 按周长比例」 | 等价 | — |
| 6 | text inside | `progress/progress.test.ts:L75`「textInside：文本置于进度条内部」 | 破坏替代 | — |
| 7 | show text | `progress/progress.test.ts:L50`「showText=false 隐藏文本」 | 等价 | — |
| 8 | custom color | `progress/progress.test.ts:L95`「color 字符串设置进度条颜色」 | 等价 | — |
| 9 | gradient colors | `progress/progress.test.ts:L102`「color 数组按百分比取段」 | 等价 | — |
| 10 | custom background color | `progress/progress.test.ts:L114`「backgroundColor 设置轨道色（线形 outer / 环形 track）」 | 等价 | 旧用例测自定义 backgroundColor 透传（保留）；默认轨道色变更（BC-23）未被该旧用例覆盖 |
| 11 | circle width | `progress/progress.test.ts:L124`「环形：svg viewBox、宽度、dashoffset 按周长比例」 | 等价 | — |
| 12 | default slot | `progress/progress.test.ts:L64`「default 插槽覆盖显示文本」 | 等价 | — |
| 13 | click event | `progress/progress.test.ts:L190`「click 事件携带原生 MouseEvent」 | 等价 | — |

### card — card.test.ts（6 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `card/card.test.ts:L12`「默认渲染：fit-card 根节点与 always 阴影修饰类」 | 等价 | — |
| 2 | header slot | `card/card.test.ts:L19`「header 属性渲染标题文本」；`card/card.test.ts:L62`「header 插槽覆盖 header 属性；extra 插槽渲染额外操作区」 | 等价 | — |
| 3 | body content | `card/card.test.ts:L26`「默认插槽内容渲染在 body 内」 | 等价 | — |
| 4 | shadow variants | `card/card.test.ts:L33`「shadow 变体：hover / never 修饰类」 | 等价 | — |
| 5 | body style and class | `card/card.test.ts:L43`「bodyStyle / bodyClass 透传到 body」 | 等价 | — |
| 6 | click event | `card/card.test.ts:L53`「点击发出 click 事件并携带原生事件对象」 | 等价 | — |

### empty — empty.test.ts（7 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `empty/empty.test.ts:L6`「默认渲染：fit-empty 根节点与默认描述文案」 | 等价 | — |
| 2 | custom description | `empty/empty.test.ts:L13`「description 属性自定义描述」 | 等价 | — |
| 3 | custom image | `empty/empty.test.ts:L21`「image 属性渲染 img 并携带 src」 | 等价 | — |
| 4 | image slot | `empty/empty.test.ts:L30`「image 插槽替换默认插图」 | 等价 | — |
| 5 | description slot | `empty/empty.test.ts:L39`「description 插槽替换默认描述」 | 等价 | — |
| 6 | default slot | `empty/empty.test.ts:L47`「default 插槽渲染操作区，缺省不出现」 | 等价 | — |
| 7 | click event | `empty/empty.test.ts:L57`「点击发出 click 事件并携带原生事件对象」 | 等价 | — |

### skeleton — skeleton.test.ts（11 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `skeleton/skeleton.test.ts:L10`「默认渲染：loading=true 显示骨架，text 修饰类」 | 等价 | — |
| 2 | loading prop | `skeleton/skeleton.test.ts:L18`「loading=false 且无默认插槽时不渲染骨架」 | 等价 | — |
| 3 | type variants | `skeleton/skeleton.test.ts:L24`「type 变体：image / custom 修饰类」 | 破坏替代 | — |
| 4 | rows prop | `skeleton/skeleton.test.ts:L34`「rows 属性控制段落行数」 | 等价 | — |
| 5 | animated prop | `skeleton/skeleton.test.ts:L40`「animated 开关控制动画修饰类」 | 等价 | — |
| 6 | avatar prop | `skeleton/skeleton.test.ts:L49`「avatar 属性在 image 形态下渲染头像占位」 | 等价 | — |
| 7 | title and paragraph props | `skeleton/skeleton.test.ts:L56`「title=false 且 paragraph=false 时不渲染标题与段落」 | 等价 | — |
| 8 | active prop | `skeleton/skeleton.test.ts:L63`「active 开关控制 is-active 状态类」 | 改名 | — |
| 9 | default slot | `skeleton/skeleton.test.ts:L72`「loading=false 时默认插槽内容包裹在 fit-skeleton 容器内」 | 等价 | — |
| 10 | template slot | `skeleton/skeleton.test.ts:L83`「template 插槽替换默认骨架形态」 | 等价 | — |
| 11 | click event | `skeleton/skeleton.test.ts:L91`「点击发出 click 事件并携带原生事件对象」 | 等价 | — |

### result — result.test.ts（10 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `result/result.test.ts:L15`「默认渲染：fit-result 根节点与 info 状态修饰类」 | 等价 | — |
| 2 | status variants | `result/result.test.ts:L21`「status 变体：success / danger（旧 error 破坏性更名为 danger）」；`result/result.test.ts:L31`「status 变体：warning / info 修饰类」 | 破坏替代 | — |
| 3 | title and subtitle | `result/result.test.ts:L40`「title / subTitle 属性渲染标题与副标题」 | 等价 | — |
| 4 | custom icon | `result/result.test.ts:L54`「icon 属性接收 FitIconData 对象（旧字符串名破坏性变更的替代用法）」 | 破坏替代 | — |
| 5 | icon slot | `result/result.test.ts:L81`「icon 插槽替换状态图标」 | 等价 | — |
| 6 | title slot | `result/result.test.ts:L89`「title 插槽替换标题文本」 | 等价 | — |
| 7 | subTitle slot | `result/result.test.ts:L100`「subTitle 插槽替换副标题文本」 | 等价 | — |
| 8 | extra slot | `result/result.test.ts:L111`「extra 插槽渲染操作区，缺省不出现」 | 等价 | — |
| 9 | default slot | `result/result.test.ts:L121`「default 插槽渲染主要内容区，缺省不出现」 | 等价 | — |
| 10 | click event | `result/result.test.ts:L131`「点击发出 click 事件并携带原生事件对象」 | 等价 | — |

### checkbox — checkbox.test.ts（9 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | should render correctly | `checkbox/checkbox.test.ts:L48`「默认渲染：label 根 + 视觉隐藏原生 input + md 尺寸」 | 破坏替代 | — |
| 2 | should render with label slot | `checkbox/checkbox.test.ts:L59`「label 属性与默认插槽渲染标签文本（插槽优先）」 | 等价 | — |
| 3 | should be disabled when disabled prop is true | `checkbox/checkbox.test.ts:L72`「disabled：is-disabled、aria-disabled、原生 disabled」 | 等价 | — |
| 4 | should emit update:modelValue event when clicked | `checkbox/checkbox.test.ts:L80`「点击发出 update:modelValue 与 change（受控回流后视觉同步）」 | 等价 | — |
| 5 | should not emit event when disabled | `checkbox/checkbox.test.ts:L93`「disabled 点击不发出事件」 | 等价 | — |
| 6 | should respond to keyboard events | `checkbox/checkbox.test.ts:L101`「Enter 键切换（原生 checkbox 不响应 Enter，组件补齐）」；`e2e/components/c04.spec.ts:L7`「Checkbox：点击/Space/Enter 切换与 v-model 同步」 | 等价 | — |
| 7 | should have correct aria attributes | `checkbox/checkbox.test.ts:L110`「原生语义：input type=checkbox 承载选中态（Space 由原生 click 冒泡）」 | 破坏替代 | — |
| 8 | should support indeterminate | `checkbox/checkbox.test.ts:L121`「indeterminate：is-indeterminate、原生 indeterminate、aria-checked=mixed」 | 等价 | — |
| 9 | should support border prop | `checkbox/checkbox.test.ts:L133`「border：is-bordered 状态类」 | 等价 | — |

### radio — radio.test.ts（7 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | should render correctly | `radio/radio.test.ts:L47`「默认渲染：label 根 + 视觉隐藏原生 radio + md 尺寸」 | 破坏替代 | — |
| 2 | should render with label slot | `radio/radio.test.ts:L57`「label 属性与默认插槽渲染标签文本（插槽优先）」 | 等价 | — |
| 3 | should be disabled when disabled prop is true | `radio/radio.test.ts:L69`「disabled：is-disabled、aria-disabled、原生 disabled」 | 等价 | — |
| 4 | should emit update:modelValue event when clicked | `radio/radio.test.ts:L77`「点击发出 update:modelValue 与 change（值为选项 value）」 | 等价 | — |
| 5 | should not emit event when disabled | `radio/radio.test.ts:L87`「disabled 点击不发出事件」 | 等价 | — |
| 6 | should show as checked when value matches modelValue | `radio/radio.test.ts:L94`「value === modelValue 时选中（is-checked + 原生 checked）」 | 等价 | — |
| 7 | should have correct aria attributes | `radio/radio.test.ts:L104`「原生语义：input type=radio 承载选中态；已选中再点击不发出事件」；`e2e/components/c04.spec.ts:L82`「Radio：点击互斥与同名组方向键切换」 | 破坏替代 | — |

### switch — switch.test.ts（9 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | should render correctly | `switch/switch.test.ts:L34`「默认渲染：button role=switch、aria-checked=false、md 尺寸」 | 破坏替代 | — |
| 2 | should render with activeText/inactiveText | `switch/switch.test.ts:L44`「activeText/inactiveText 渲染当前态文本」 | 等价 | — |
| 3 | should be disabled when disabled prop is true | `switch/switch.test.ts:L55`「disabled：is-disabled、aria-disabled、原生 disabled」 | 等价 | — |
| 4 | should emit update:modelValue event when clicked | `switch/switch.test.ts:L64`「点击发出 update:modelValue 与 change（受控回流后 aria-checked 同步）」 | 等价 | — |
| 5 | should not emit event when disabled | `switch/switch.test.ts:L77`「disabled 点击不发出事件」 | 等价 | — |
| 6 | should respond to keyboard events | `switch/switch.test.ts:L84`「键盘语义：原生 button 承载 Space/Enter 激活（真实按键由浏览器测试覆盖）」；`e2e/components/c04.spec.ts:L124`「Switch：点击/Space/Enter 切换与 role=switch」 | 破坏替代 | — |
| 7 | should have correct aria attributes | `switch/switch.test.ts:L34`「默认渲染：button role=switch、aria-checked=false、md 尺寸」；`switch/switch.test.ts:L96`「modelValue=true 时 aria-checked=true」 | 等价 | — |
| 8 | should show loading state | `switch/switch.test.ts:L102`「loading：is-loading、aria-busy/aria-disabled、spinner、保持可聚焦、拦截点击」 | 等价 | — |
| 9 | should support custom activeValue/inactiveValue | `switch/switch.test.ts:L119`「activeValue/inactiveValue 自定义值」 | 等价 | — |

### form — form.test.ts（18 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `form/form.test.ts:L22`「默认渲染：form 元素 + novalidate + right 标签位」 | 等价 | — |
| 2 | label position | `form/form.test.ts:L32`「labelPosition：left/top 状态类」 | 等价 | — |
| 3 | inline mode | `form/form.test.ts:L40`「inline/disabled 状态类」 | 等价 | — |
| 4 | disabled state | `form/form.test.ts:L40`「inline/disabled 状态类」 | 等价 | — |
| 5 | size classes | `form/form.test.ts:L48`「size 状态类（sm/lg）与 ConfigProvider 继承、显式优先」 | 改名 | — |
| 6 | validate method | `form/form.test.ts:L73`「validate：失败返回 false 并发出 validate 事件（含 invalidFields）」 | 等价 | — |
| 7 | resetFields method | `form/form.test.ts:L109`「resetFields：恢复注册时快照并清除错误（破坏性变更：不再删除 model 键）」 | 破坏替代 | — |
| 8 | clearValidate method | `form/form.test.ts:L127`「clearValidate：仅清错误不改数据」 | 等价 | — |
| 9 | validateField method | `form/form.test.ts:L140`「validateField：单字段与数组」 | 等价 | — |
| 10 | mount with default（FormItem） | `form/form-item.test.ts:L39`「默认渲染：fit-form-item + 标签文本，未显式 for 时不渲染 for」 | 破坏替代 | — |
| 11 | required asterisk（FormItem） | `form/form-item.test.ts:L57`「required 星号：is-required + aria-hidden；hideRequiredAsterisk 仅隐藏星号」 | 等价 | — |
| 12 | error state（FormItem） | `form/form-item.test.ts:L105`「error 属性：is-error + role=alert 文案，响应式更新与清除」 | 等价 | — |
| 13 | label width（FormItem） | `form/form-item.test.ts:L122`「labelWidth：项级优先于 Form；labelSuffix 同理」 | 等价 | — |
| 14 | size classes（FormItem） | `form/form-item.test.ts:L158`「size 状态类：项级 sm/lg 与 Form 上下文回退」 | 改名 | — |
| 15 | validate method（FormItem） | `form/form-item.test.ts:L201`「validate：项级规则失败显示错误，修正后通过」 | 等价 | — |
| 16 | clearValidate method（FormItem） | `form/form-item.test.ts:L225`「clearValidate：清除外部 error 展示」 | 等价 | — |
| 17 | resetField method（FormItem） | `form/form-item.test.ts:L237`「resetField：恢复注册时快照并清错误（破坏性变更：不再删除 model 键）」 | 破坏替代 | — |
| 18 | label suffix（FormItem） | `form/form-item.test.ts:L122`「labelWidth：项级优先于 Form；labelSuffix 同理」 | 等价 | — |

### form — form-item.test.ts（5 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | required asterisk | `form/form-item.test.ts:L57`「required 星号：is-required + aria-hidden；hideRequiredAsterisk 仅隐藏星号」；`form/form-item.test.ts:L81`「required 由规则推导（项级与 Form rules[prop]）」 | 等价 | — |
| 2 | error state | `form/form-item.test.ts:L105`「error 属性：is-error + role=alert 文案，响应式更新与清除」 | 等价 | — |
| 3 | validate method | `form/form-item.test.ts:L201`「validate：项级规则失败显示错误，修正后通过」 | 等价 | — |
| 4 | resetField method | `form/form-item.test.ts:L237`「resetField：恢复注册时快照并清错误（破坏性变更：不再删除 model 键）」 | 破坏替代 | — |
| 5 | label suffix | `form/form-item.test.ts:L122`「labelWidth：项级优先于 Form；labelSuffix 同理」 | 等价 | — |

### input — input.test.ts（27 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | 基础渲染 | `input/input.test.ts:L46`「默认渲染：fit-input 根 + md 尺寸 + 原生 text 输入」 | 等价 | — |
| 2 | v-model 双向绑定 | `input/input.test.ts:L55`「v-model：输入发出 update:modelValue 与 input，回流后展示同步」 | 等价 | — |
| 3 | password 和 number 类型 | `input/input.test.ts:L65`「type：password/number 透传原生类型」 | 等价 | — |
| 4 | textarea 类型 | `textarea/textarea.test.ts:L40`「默认渲染：md 尺寸 + rows=2」；`textarea/textarea.test.ts:L48`「v-model：输入发出 update:modelValue，回流后展示同步」 | 破坏替代 | — |
| 5 | textarea rows 属性 | `textarea/textarea.test.ts:L166`「rows 属性透传」；`textarea/textarea.test.ts:L40`「默认渲染：md 尺寸 + rows=2」 | 改名 | — |
| 6 | size 样式类 | `input/input.test.ts:L74`「size：sm/lg 修饰类」 | 改名 | — |
| 7 | disabled 状态 | `input/input.test.ts:L83`「disabled：is-disabled + 原生 disabled」 | 等价 | — |
| 8 | readonly 状态 | `input/input.test.ts:L90`「readonly：is-readonly + 原生 readonly，保持可聚焦」 | 等价 | — |
| 9 | invalid 状态 | `input/input.test.ts:L99`「status：error/success/warning 状态类与 aria-invalid」 | 改名 | — |
| 10 | clearable - 有值且 hover 时显示清除按钮 | `input/input.test.ts:L111`「clearable：有值且悬停时显示清空按钮，点击清空并发出事件」 | 等价 | — |
| 11 | clearable - 禁用时不显示 | `input/input.test.ts:L131`「clearable：聚焦时显示；禁用/只读/空值不显示」 | 等价 | — |
| 12 | showPassword - 切换密码可见性 | `input/input.test.ts:L152`「showPassword：切换明文/密文并更新 aria-label」；`input/input.test.ts:L167`「showPassword：空值或禁用时不显示切换按钮」 | 等价 | — |
| 13 | showWordLimit - 字数统计 | `input/input.test.ts:L178`「showWordLimit：字数统计（旧格式 "5 / 10"）」 | 等价 | — |
| 14 | showWordLimit - textarea 模式字数统计 | `textarea/textarea.test.ts:L91`「maxlength + showWordLimit：计数（旧格式 "4/100"）+ describedBy 关联」 | 改名 | — |
| 15 | showWordLimit - 不显示（没有 maxlength） | `input/input.test.ts:L186`「showWordLimit：无 maxlength / 非 text / 禁用时不显示」 | 等价 | — |
| 16 | prefix 插槽 | `input/input.test.ts:L202`「prefix/suffix/prepend/append 插槽与修饰类」 | 等价 | — |
| 17 | suffix 插槽 | `input/input.test.ts:L202`「prefix/suffix/prepend/append 插槽与修饰类」 | 等价 | — |
| 18 | prepend 插槽 | `input/input.test.ts:L202`「prefix/suffix/prepend/append 插槽与修饰类」 | 等价 | — |
| 19 | append 插槽 | `input/input.test.ts:L202`「prefix/suffix/prepend/append 插槽与修饰类」 | 等价 | — |
| 20 | focus 和 blur 事件 | `input/input.test.ts:L235`「focus/blur 事件透传 FocusEvent」 | 等价 | — |
| 21 | change 事件 | `input/input.test.ts:L246`「change 事件：原生 change 发出值」 | 等价 | — |
| 22 | keydown 事件 | `input/input.test.ts:L255`「keydown 事件透传」 | 等价 | — |
| 23 | aria-required 和 id | `input/input.test.ts:L264`「aria-required 与稳定 id：缺省 fit-input-N 唯一，显式 id 优先」 | 等价 | — |
| 24 | aria-describedby | `input/input.test.ts:L296`「describedBy 属性输出 aria-describedby」；`input/input.test.ts:L370`「FormItem 上下文：size/status/disabled 继承 + describedBy 合并 + 校验回报」 | 改名 | — |
| 25 | expose focus / blur / select / clear | `input/input.test.ts:L421`「expose：focus/blur/select/clear」 | 等价 | — |
| 26 | maxlength 属性传递到 input | `input/input.test.ts:L302`「maxlength/minlength/name/placeholder/tabindex/autofocus/inputStyle 落原生 input」 | 等价 | — |
| 27 | placeholder 属性 | `input/input.test.ts:L302`「maxlength/minlength/name/placeholder/tabindex/autofocus/inputStyle 落原生 input」 | 等价 | — |

### input-number — inputnumber.test.ts（14 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `input-number/input-number.test.ts:L50`「默认渲染：md 尺寸 + 空值 textbox 语义 + 空值展示空串」 | 改名 | — |
| 2 | v-model updates | `input-number/input-number.test.ts:L86`「v-model：increase/decrease 按钮步进并发出 change（含旧值）」 | 等价 | — |
| 3 | min and max constraints | `input-number/input-number.test.ts:L100`「min/max：输入中不 clamp 不 emit，blur 提交时截断」 | 等价 | — |
| 4 | step control | `input-number/input-number.test.ts:L116`「step：自定义步长」 | 等价 | — |
| 5 | precision control | `input-number/input-number.test.ts:L123`「precision：展示格式化 + 步进浮点误差按精度取整」；`input-number/input-number.test.ts:L141`「precision：输入中超位小数即时截断」 | 等价 | — |
| 6 | size classes | `input-number/input-number.test.ts:L148`「size：sm/lg 修饰类」 | 改名 | — |
| 7 | disabled state | `input-number/input-number.test.ts:L157`「disabled：is-disabled + 原生 disabled + 按钮禁用 + 阻断步进」 | 等价 | — |
| 8 | controls position | `input-number/input-number.test.ts:L177`「controlsPosition=right：右侧竖排渲染加减双按钮（修正旧版缺陷）」 | 破坏替代 | — |
| 9 | without controls | `input-number/input-number.test.ts:L187`「controls=false：is-without-controls 且不渲染按钮」 | 等价 | — |
| 10 | keyboard navigation | `input-number/input-number.test.ts:L195`「键盘：ArrowUp/ArrowDown 步进并阻止默认行为」 | 等价 | — |
| 11 | focus and blur events | `input-number/input-number.test.ts:L213`「focus/blur 事件透传 FocusEvent」 | 等价 | — |
| 12 | step strictly | `input-number/input-number.test.ts:L223`「stepStrictly：提交值取整到 step 倍数（5 → 6，step=3）」 | 等价 | — |
| 13 | min disabled when at minimum | `input-number/input-number.test.ts:L231`「边界：到达 min/max 时对应按钮禁用（<=/>= 旧语义）」 | 等价 | — |
| 14 | max disabled when at maximum | `input-number/input-number.test.ts:L231`「边界：到达 min/max 时对应按钮禁用（<=/>= 旧语义）」 | 等价 | — |

### textarea — textarea.test.ts（16 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `textarea/textarea.test.ts:L40`「默认渲染：md 尺寸 + rows=2」 | 改名 | — |
| 2 | v-model updates | `textarea/textarea.test.ts:L48`「v-model：输入发出 update:modelValue，回流后展示同步」 | 等价 | — |
| 3 | change event | `textarea/textarea.test.ts:L57`「change 事件：原生 change 发出值」 | 等价 | — |
| 4 | size classes | `textarea/textarea.test.ts:L66`「size：sm/lg 修饰类」 | 改名 | — |
| 5 | disabled state | `textarea/textarea.test.ts:L75`「disabled：is-disabled + 原生 disabled + aria-disabled」 | 等价 | — |
| 6 | readonly state | `textarea/textarea.test.ts:L83`「readonly：is-readonly + 原生 readonly + aria-readonly」 | 等价 | — |
| 7 | maxlength and word limit | `textarea/textarea.test.ts:L91`「maxlength + showWordLimit：计数（旧格式 "4/100"）+ describedBy 关联」 | 等价 | — |
| 8 | minlength | `textarea/textarea.test.ts:L102`「maxlength/minlength 绑定原生 textarea（与旧版硬限制语义一致）」；`textarea/textarea.test.ts:L116`「超长/不足：is-invalid + aria-invalid」 | 等价 | Q01 仅引 L115（is-invalid）；RC.1 补全 L102 原生 maxlength/minlength 绑定断言 |
| 9 | resize prop | `textarea/textarea.test.ts:L128`「resize：行内 resize 样式」 | 等价 | — |
| 10 | autosize | `textarea/textarea.test.ts:L136`「autosize=true：is-autosize + 挂载后按行高计算高度」 | 等价 | — |
| 11 | rows prop | `textarea/textarea.test.ts:L166`「rows 属性透传」 | 等价 | — |
| 12 | placeholder | `textarea/textarea.test.ts:L172`「placeholder/name/form/autofocus 落原生 textarea」 | 等价 | — |
| 13 | focus and blur events | `textarea/textarea.test.ts:L190`「focus/blur 事件透传 FocusEvent」 | 等价 | — |
| 14 | aria attributes | `textarea/textarea.test.ts:L200`「label → aria-label；稳定 id 显式优先且缺省唯一」；`textarea/textarea.test.ts:L75`「disabled：is-disabled + 原生 disabled + aria-disabled」；`textarea/textarea.test.ts:L83`「readonly：is-readonly + 原生 readonly + aria-readonly」 | 等价 | — |
| 15 | expose methods | `textarea/textarea.test.ts:L291`「expose：focus/blur/select/resizeTextarea」 | 等价 | — |
| 16 | autosize with minRows and maxRows | `textarea/textarea.test.ts:L147`「autosize：minRows/maxRows 高度截断 + 溢出滚动」 | 等价 | — |

### dialog — modal.test.ts（3 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | should emit update:modelValue event when close button is clicked | `dialog/dialog.test.ts:L78`「关闭按钮：update:open false + close(close-button)（旧 FModal 用例 1）」 | 破坏替代 | — |
| 2 | should emit confirm event when confirm button is clicked | `dialog/dialog.test.ts:L89`「默认 footer 确认按钮：confirm + update:open false（旧 FModal 用例 2）」 | 等价 | — |
| 3 | should emit cancel event when cancel button is clicked | `dialog/dialog.test.ts:L101`「默认 footer 取消按钮：cancel + update:open false（旧 FModal 用例 3）」 | 等价 | — |

### drawer — drawer.test.ts（12 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `drawer/drawer.test.ts:L38`「默认挂载：Teleport body + role=dialog + aria-modal，默认 right/md（旧用例 1）」 | 破坏替代 | — |
| 2 | position variants | `drawer/drawer.test.ts:L52`「position 变体：left/top/bottom 方向类名与贴边尺寸轴（旧用例 2）」 | 等价 | — |
| 3 | size variants | `drawer/drawer.test.ts:L73`「size 档位：sm=300px、lg=700px（旧 small/large 改名 sm/lg，旧用例 3）」 | 改名 | — |
| 4 | custom size | `drawer/drawer.test.ts:L90`「自定义尺寸：数字 px（旧用例 4）」 | 等价 | — |
| 5 | title | `drawer/drawer.test.ts:L97`「title 文本与 aria-labelledby（旧用例 5）」 | 等价 | — |
| 6 | closable | `drawer/drawer.test.ts:L106`「closable：默认显示关闭按钮，false 隐藏（旧用例 6）」 | 等价 | — |
| 7 | mask | `drawer/drawer.test.ts:L122`「mask：默认渲染遮罩，mask=false 不渲染（旧用例 7）」 | 等价 | — |
| 8 | mask closable | `drawer/drawer.test.ts:L134`「maskClosable：点击遮罩 update:open false + close(overlay)，false 阻断（旧用例 8）」 | 等价 | — |
| 9 | show footer | `drawer/drawer.test.ts:L149`「showFooter：默认不渲染 footer，true 渲染默认关闭按钮（旧用例 9）」 | 等价 | — |
| 10 | close event | `drawer/drawer.test.ts:L165`「close 事件：关闭按钮 update:open false + close(close-button)（旧用例 10）」 | 等价 | — |
| 11 | header slot | `drawer/drawer.test.ts:L174`「header 插槽覆盖默认头部（旧用例 11）」 | 等价 | — |
| 12 | footer slot | `drawer/drawer.test.ts:L185`「footer 插槽：未开 showFooter 也渲染，覆盖默认按钮（旧用例 12）」 | 等价 | — |

### loading — loading.test.ts（4 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | should render correctly | `loading/loading.test.ts:L20`「text 文案渲染 + role=status（旧用例 1）」 | 等价 | — |
| 2 | should render with different sizes | `loading/loading.test.ts:L30`「size 档位：sm/md/lg 指示器类名（旧 small/medium/large 改名，旧用例 2）」 | 改名 | — |
| 3 | should render with different types | `loading/loading.test.ts:L45`「type 变体：spin/pulse/dots 指示器类名（旧用例 3）」 | 等价 | — |
| 4 | should render without text | `loading/loading.test.ts:L60`「无 text：不渲染文本节点，aria-label 兜底（旧用例 4）」 | 等价 | — |

### tooltip — tooltip.test.ts（5 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with content | `tooltip/tooltip.test.ts:L51`「打开渲染：content + role=tooltip + aria-describedby + Teleport body + 主题继承（旧用例1/3 对照与替代）」 | 等价 | — |
| 2 | renders different positions | `tooltip/tooltip.test.ts:L93`「四主侧 placement 均可渲染并标注实际方位（旧用例2 对照）」 | 改名 | — |
| 3 | renders different modes | `tooltip/tooltip.test.ts:L51`「打开渲染：content + role=tooltip + aria-describedby + Teleport body + 主题继承（旧用例1/3 对照与替代）」 | 破坏替代 | — |
| 4 | applies custom zIndex | `tooltip/tooltip.test.ts:L73`「关闭态 v-show 隐藏且无 aria-describedby；z-index 经 nextZIndex 分配递增（旧用例4 替代）」 | 破坏替代 | — |
| 5 | renders with slot content | `tooltip/tooltip.test.ts:L102`「default 插槽触发器渲染于 wrapper 内（旧用例5 对照）」 | 等价 | — |

### popover — popover.test.ts（9 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `popover/popover.test.ts:L52`「打开渲染：Teleport body + role=dialog 非模态 + aria-labelledby + 主题继承（旧用例1/2 对照，visible→v-model:open）」 | 破坏替代 | — |
| 2 | visible prop | `popover/popover.test.ts:L52`「打开渲染：Teleport body + role=dialog 非模态 + aria-labelledby + 主题继承（旧用例1/2 对照，visible→v-model:open）」 | 破坏替代 | — |
| 3 | trigger variants | `popover/popover.test.ts:L106`「default 插槽渲染于触发器 wrapper 内（旧用例3/8 对照）」；`popover/popover.test.ts:L143`「click 触发：再点触发器 close(trigger)；浮层内点击不关；外部点击 close(outside)」；`popover/popover.test.ts:L165`「hover 触发：mouseenter 开 / mouseleave 延时关；浮层 mouseenter 取消隐藏」；`popover/popover.test.ts:L185`「focus 触发：focusin 开 / focusout 延时关」；`popover/popover.test.ts:L199`「manual 触发：点击不打开，仅 v-model:open 控制」 | 等价 | — |
| 4 | placement variants | `popover/popover.test.ts:L90`「placement 可配置并标注实际方位（旧用例4 对照）」 | 等价 | — |
| 5 | width prop | `popover/popover.test.ts:L79`「width：默认 180px，数字为 px、字符串原样（旧用例5 对照）」 | 等价 | — |
| 6 | show arrow | `popover/popover.test.ts:L97`「showArrow：默认显示箭头，false 移除（旧用例6 对照）」 | 等价 | — |
| 7 | disabled state | `popover/popover.test.ts:L127`「disabled：触发无效；打开中置 disabled 立即关闭（旧用例7 对照）」 | 等价 | — |
| 8 | default slot | `popover/popover.test.ts:L106`「default 插槽渲染于触发器 wrapper 内（旧用例3/8 对照）」 | 等价 | — |
| 9 | content slot | `popover/popover.test.ts:L116`「title/content 插槽优先于 prop（旧用例9 对照）」 | 等价 | — |

### dropdown — dropdown.test.ts（3 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | should render correctly with default props | `dropdown/dropdown.test.ts:L87`「打开渲染：trigger/menu 插槽 + role=menu/menuitem + aria-haspopup/expanded/controls + 主题继承（旧用例1/2/3 对照，listbox→menu）」 | 破坏替代 | — |
| 2 | should have trigger element | `dropdown/dropdown.test.ts:L87`「打开渲染：trigger/menu 插槽 + role=menu/menuitem + aria-haspopup/expanded/controls + 主题继承（旧用例1/2/3 对照，listbox→menu）」 | 改名 | — |
| 3 | should have correct aria attributes | `dropdown/dropdown.test.ts:L87`「打开渲染：trigger/menu 插槽 + role=menu/menuitem + aria-haspopup/expanded/controls + 主题继承（旧用例1/2/3 对照，listbox→menu）」 | 破坏替代 | — |

### alert — alert.test.ts（5 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | should render correctly | `alert/alert.test.ts:L14`「迁移①：title + 默认插槽 + closable 渲染（role=alert）」 | 等价 | — |
| 2 | should render with different types | `alert/alert.test.ts:L27`「迁移②：四类型修饰类（旧 error 破坏性更名为 danger）」 | 改名 | — |
| 3 | should emit close event when close button is clicked | `alert/alert.test.ts:L40`「迁移③：点击关闭按钮发出 close 并自隐藏」 | 等价 | — |
| 4 | should not show close button when closable is false | `alert/alert.test.ts:L51`「迁移④：closable=false（默认）不渲染关闭按钮」 | 等价 | — |
| 5 | should render without title | `alert/alert.test.ts:L57`「迁移⑤：无 title 时不渲染标题区，仅默认插槽内容」 | 等价 | — |

### message — message.test.ts（8 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default message | `message/message.test.ts:L17`「迁移①：content 渲染（旧 msg 字段破坏性更名为 content），root role=alert」；`message/queue.test.ts:L10`「入队默认值：type=info、duration=3000、showClose=false、count=1；字符串简写」 | 改名 | — |
| 2 | renders different message types | `message/message.test.ts:L26`「迁移②：四类型修饰类（旧 default→info、warn→warning、error→danger）」 | 改名 | — |
| 3 | shows close button when showClose is true | `message/message.test.ts:L37`「迁移③④：showClose 控制关闭按钮，点击发出 close；默认无按钮」 | 等价 | — |
| 4 | emits close event when close button clicked | `message/message.test.ts:L37`「迁移③④：showClose 控制关闭按钮，点击发出 close；默认无按钮」；`message/message.test.ts:L176`「点击关闭按钮：移除队列项并触发 onClose」 | 等价 | — |
| 5 | auto closes after duration | `message/message.test.ts:L99`「迁移⑤：duration=1000 到时自动关闭（fake timers）」 | 等价 | — |
| 6 | does not auto close when duration is 'notime' | `message/message.test.ts:L114`「迁移⑥替代：duration=0（旧 notime）不自动关闭且默认 showClose」；`message/queue.test.ts:L24`「duration=0（旧 notime 的替代）默认 showClose=true；显式 showClose 优先」 | 破坏替代 | — |
| 7 | applies custom zIndex | `message/message.test.ts:L88`「迁移⑦替代：入队渲染到 body（Teleport），z-index 由 nextZIndex 分配（≥2001，旧自定义 zIndex 移除）」 | 破坏替代 | — |
| 8 | renders with slot content | `message/message.test.ts:L49`「迁移⑧：默认插槽覆盖 content 文本」 | 等价 | — |

### notification — notification.test.ts（6 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `notification/notification.test.ts:L23`「迁移①③：title + content 渲染（旧 message 字段破坏性更名为 content）」；`notification/queue.test.ts:L15`「入队默认值：type=info、duration=4500、showClose=true、position=top-right、count=1」 | 等价 | — |
| 2 | type variants | `notification/notification.test.ts:L32`「迁移②：类型修饰类（旧 error 破坏性更名为 danger）」 | 改名 | — |
| 3 | title and message | `notification/notification.test.ts:L23`「迁移①③：title + content 渲染（旧 message 字段破坏性更名为 content）」 | 改名 | — |
| 4 | position variants | `notification/notification.test.ts:L111`「迁移④替代：position 落入对应象限，四象限独立堆叠」 | 等价 | — |
| 5 | show close button | `notification/notification.test.ts:L45`「迁移⑤：showClose 默认 true 渲染关闭按钮；false 不渲染」 | 等价 | — |
| 6 | close event | `notification/notification.test.ts:L55`「迁移⑥：点击关闭按钮发出 close」 | 等价 | — |

### table — table.test.ts（21 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `table/table.test.ts:L44`「迁移 T01 mount default：fit-table 根节点与默认 md 尺寸」 | 等价 | — |
| 2 | render data | `table/table.test.ts:L52`「迁移 T02 render data：按数据渲染行」 | 等价 | — |
| 3 | render columns | `table/table.test.ts:L58`「迁移 T03 render columns：表头单元格数量与文案」 | 等价 | — |
| 4 | size classes | `table/table.test.ts:L68`「迁移 T04 size classes：sm/lg 尺寸类（旧 small/large 改名）」 | 改名 | — |
| 5 | stripe mode | `table/table.test.ts:L77`「迁移 T05 stripe mode：is-striped 根类（条纹由 CSS nth-child 驱动，视觉基准覆盖）」 | 改名 | — |
| 6 | border mode | `table/table.test.ts:L83`「迁移 T06 border mode：is-bordered 根类」 | 改名 | — |
| 7 | fit mode | `table/table.test.ts:L89`「迁移 T07 fit mode：is-fit 根类（table-layout: fixed 由 CSS 驱动）」 | 改名 | — |
| 8 | highlight current row | `table/table.test.ts:L95`「迁移 T08 highlight current row：点击行加 is-current，未开启时不加」 | 等价 | — |
| 9 | sortable column | `table/table.test.ts:L109`「迁移 T09 sortable column：点击 th 整格 asc → desc → 取消循环，取消不 emit sort（旧契约）」；`e2e/components/c09.spec.ts:L7`「Table：th 整格排序循环 desc→取消→asc→desc 与 aria-sort，按钮路径不双发」 | 等价 | — |
| 10 | cell align | `table/table.test.ts:L180`「迁移 T10 cell align：left/center/right 对齐类」 | 等价 | — |
| 11 | empty data | `table/table.test.ts:L194`「迁移 T11 empty data：空态渲染 FitEmpty 与默认文案」 | 等价 | — |
| 12 | custom empty text | `table/table.test.ts:L204`「迁移 T12 custom empty text：自定义空态文案」 | 等价 | — |
| 13 | hide header | `table/table.test.ts:L210`「迁移 T13 hide header：showHeader=false 不渲染表头」 | 等价 | — |
| 14 | maxHeight | `table/table.test.ts:L216`「迁移 T14 maxHeight/height：归一 px 落到根样式」 | 等价 | — |
| 15 | row click event | `table/table.test.ts:L224`「迁移 T15 row click：row-click(row, index)，行对象保持原始引用」 | 等价 | — |
| 16 | row dblclick event | `table/table.test.ts:L235`「迁移 T16 row dblclick：row-dblclick(row, index)」 | 等价 | — |
| 17 | cell click event | `table/table.test.ts:L246`「迁移 T17 cell click：cell-click(row, column, value, event)」 | 等价 | — |
| 18 | header click event | `table/table.test.ts:L259`「迁移 T18 header click：header-click(column, event)」 | 等价 | — |
| 19 | custom cell slot | `table/table.test.ts:L270`「迁移 T19 cell slot → default 插槽（破坏性改名）：作用域 { row, column, index }」 | 改名 | — |
| 20 | custom header slot | `table/table.test.ts:L289`「迁移 T20 header slot：作用域 { column, index }」 | 等价 | — |
| 21 | expose methods | `table/table.test.ts:L304`「迁移 T21 expose：sort/clearSort/toggleRowSelection/clearSelection/toggleAllSelection/setCurrentRow」 | 等价 | expose 方法保留；1.x expose sort 本就不 emit sort，C12 起状态变化发 sort-change（新增事件） |

### pagination — pagination.test.ts（16 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `pagination/pagination.test.ts:L22`「迁移 P01 mount default：fit-pagination 根节点与默认 md 尺寸（旧 medium 改名）」 | 改名 | — |
| 2 | total display | `pagination/pagination.test.ts:L30`「迁移 P02 total display：共 N 条」 | 等价 | — |
| 3 | page count calculation | `pagination/pagination.test.ts:L38`「迁移 P03 page count calculation：total/pageSize 推算页数」 | 等价 | — |
| 4 | current page | `pagination/pagination.test.ts:L46`「迁移 P04 current page：is-active 当前页（旧 __item--active 改 is-*）」 | 改名 | — |
| 5 | prev button | `pagination/pagination.test.ts:L54`「迁移 P05 prev button：update:currentPage / current-change / prev-click」 | 等价 | — |
| 6 | next button | `pagination/pagination.test.ts:L64`「迁移 P06 next button：update:currentPage / current-change / next-click」 | 等价 | — |
| 7 | page click | `pagination/pagination.test.ts:L74`「迁移 P07 page click：点击页码发出 update 与 current-change」 | 等价 | — |
| 8 | size classes | `pagination/pagination.test.ts:L85`「迁移 P08 size classes：sm/lg 尺寸类（旧 small/large 改名）」 | 改名 | — |
| 9 | disabled state | `pagination/pagination.test.ts:L94`「迁移 P09 disabled state：is-disabled 根类且控件原生禁用、点击不 emit」 | 改名 | — |
| 10 | background mode | `pagination/pagination.test.ts:L112`「迁移 P10 background mode：is-background 根类」 | 改名 | — |
| 11 | page size options | `pagination/pagination.test.ts:L118`「迁移 P11 page size options：切换每页条数发出 update:pageSize 与 size-change」 | 等价 | — |
| 12 | jumper | `pagination/pagination.test.ts:L138`「迁移 P12 jumper：change 提交发出 update:currentPage 与 current-change」 | 等价 | — |
| 13 | custom prev/next slots | `pagination/pagination.test.ts:L152`「迁移 P13 custom prev/next slots：prev/next 插槽覆盖默认文案」 | 等价 | — |
| 14 | hide on single page | `pagination/pagination.test.ts:L162`「迁移 P14 hide on single page：单页隐藏，未开启时保留」 | 等价 | — |
| 15 | pager count | `pagination/pagination.test.ts:L173`「迁移 P15 pager count：页码按钮数量不超过 pagerCount」 | 等价 | — |
| 16 | expose methods | `pagination/pagination.test.ts:L179`「迁移 P16 expose methods：handlePrev / handleNext 驱动受控页码」 | 等价 | — |

### menu — menu.test.ts（7 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `menu/menu.test.ts:L45`「默认渲染：vertical 类与 nav+list 语义（迁移 menu#1：light 主题类移除，主题走容器）」 | 破坏替代 | — |
| 2 | mode variants | `menu/menu.test.ts:L57`「mode=horizontal 渲染 horizontal 类（迁移 menu#2）」 | 等价 | — |
| 3 | theme variants | `menu/menu.test.ts:L63`「theme prop 移除（迁移 menu#3 替代测试）：明暗由容器 data-fit-theme 决定」 | 破坏替代 | — |
| 4 | collapse mode | `menu/menu.test.ts:L71`「collapse 渲染 is-collapsed 类并给按钮原生 title 提示（迁移 menu#4）」 | 等价 | — |
| 5 | menu item click | `menu/menu.test.ts:L83`「点击菜单项发出 select 并标记 active + aria-current（迁移 menu#5：select 仅携带 key）」 | 破坏替代 | — |
| 6 | submenu toggle | `menu/menu.test.ts:L97`「子菜单标题点击展开/收起，发出 open/close（迁移 menu#6）」 | 等价 | — |
| 7 | disabled item | `menu/menu.test.ts:L115`「disabled 项：is-disabled 类 + 原生 disabled，点击不发出 select（迁移 menu#7）」 | 等价 | — |

### tabs — tabs.test.ts（8 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | should render correctly with default props | `tabs/tabs.test.ts:L25`「默认渲染：2 个导航项与 2 个面板（迁移 tabs#1）」 | 等价 | — |
| 2 | should activate the first tab by default | `tabs/tabs.test.ts:L37`「默认激活首个标签（迁移 tabs#2）」 | 等价 | — |
| 3 | should activate the specified tab when activeKey is provided | `tabs/tabs.test.ts:L49`「modelValue 指定激活项（迁移 tabs#3：activeKey 更名 modelValue，key 移除以 name 为标识）」 | 改名 | — |
| 4 | should emit update:activeKey event when tab is clicked | `tabs/tabs.test.ts:L61`「点击发出 update:modelValue 与 change（迁移 tabs#4）」 | 改名 | — |
| 5 | should emit tabClick event when tab is clicked | `tabs/tabs.test.ts:L76`「点击发出 tab-click（迁移 tabs#5：tabClick 更名 tab-click）；重复点击不重复 change」 | 改名 | — |
| 6 | should render scrollable tabs when scrollable prop is true | `tabs/tabs.test.ts:L86`「scrollable 渲染滚动容器类（迁移 tabs#6）」 | 等价 | — |
| 7 | should handle keydown events correctly | `tabs/tabs.test.ts:L92`「ArrowRight/ArrowLeft 循环切换（迁移 tabs#7），跳过 disabled」；`e2e/components/c10.spec.ts:L32`「Tabs：键盘 Left/Right 循环跳过禁用、Home/End 与焦点跟随」 | 等价 | — |
| 8 | should handle tabs without keys correctly | `tabs/tabs.test.ts:L110`「无 key 的 tabs 数据正常渲染（迁移 tabs#8：新 API 仅 name 标识）」 | 等价 | 无 key 的 tabs 数据仍渲染；BC-54/55 的 key→name/type 变更未被该旧用例覆盖 |

### breadcrumb — breadcrumb.test.ts（5 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `breadcrumb/breadcrumb.test.ts:L23`「默认渲染：nav+ol 语义与 aria-label（迁移 breadcrumb#1）」 | 等价 | — |
| 2 | custom separator | `breadcrumb/breadcrumb.test.ts:L34`「自定义 separator=">"（迁移 breadcrumb#2）；默认 "/"；末项无分隔符」 | 等价 | — |
| 3 | item click | `breadcrumb/breadcrumb.test.ts:L46`「点击项发出 click[item, index]，携带原 item 对象（迁移 breadcrumb#3）」 | 等价 | — |
| 4 | disabled item | `breadcrumb/breadcrumb.test.ts:L57`「disabled 项：is-disabled 类 + aria-disabled + tabindex=-1，点击阻断且不发出（迁移 breadcrumb#4）」 | 等价 | — |
| 5 | item slot | `breadcrumb/breadcrumb.test.ts:L72`「item 作用域插槽自定义内容（迁移 breadcrumb#5，经宿主 #item="{ item }"）」 | 等价 | item 作用域插槽保留；BC-56 separatorIcon 移除未被该旧用例覆盖 |

### select — select.test.ts（13 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount with default | `select/select.test.ts:L81`「默认渲染：根节点 + md 尺寸档（旧用例1 对照，medium→md）」 | 改名 | — |
| 2 | v-model updates (single) | `select/select.test.ts:L91`「单选 v-model：点击选项发出 update:modelValue 与 change 并关闭（旧用例2 对照）」；`e2e/components/c11.spec.ts:L7`「Select：单选展开/选择/禁用项与 aria 契约」 | 等价 | — |
| 3 | v-model updates (multiple) | `select/select.test.ts:L108`「多选 v-model：逐次追加且浮层保持打开（旧用例3 对照）」；`e2e/components/c11.spec.ts:L114`「Select：多选标签切换、remove-tag 与 multipleLimit 上限」 | 等价 | — |
| 4 | size classes | `select/select.test.ts:L132`「尺寸类：sm/lg（旧用例4 对照，small/large→sm/lg）」；`e2e/components/c11.spec.ts:L85`「Select：外部点击关闭、清空按钮与禁用/尺寸/错误状态」 | 改名 | — |
| 5 | disabled state | `select/select.test.ts:L141`「禁用：is-disabled 类且点击不展开（旧用例5 对照）」 | 等价 | — |
| 6 | clearable | `select/select.test.ts:L151`「可清空：悬停显示清空按钮，点击发出 clear 并置空（旧用例6 对照）」 | 破坏替代 | — |
| 7 | filterable | `select/select.test.ts:L179`「可搜索：内嵌输入框存在，输入按 label 过滤（旧用例7 对照）」；`e2e/components/c11.spec.ts:L148`「Select：filterable 搜索过滤与 IME 组合保护（场景 4）」 | 等价 | — |
| 8 | remove tag (multiple) | `select/select.test.ts:L323`「移除标签：点击标签关闭按钮发出 update 与 remove-tag（旧用例8 对照）」 | 等价 | — |
| 9 | multiple limit | `select/select.test.ts:L337`「multipleLimit：超限不截断已选值，且阻止继续新增（旧用例9 对照）」；`e2e/components/c11.spec.ts:L114`「Select：多选标签切换、remove-tag 与 multipleLimit 上限」 | 等价 | — |
| 10 | disabled option | `select/select.test.ts:L357`「禁用选项：点击不更新值且 aria-disabled 标注（旧用例10 对照）」 | 等价 | — |
| 11 | grouped options | `select/select.test.ts:L371`「分组选项：分组标题不可选，子选项正常选中（旧用例11 对照）」；`select/select.test.ts:L396`「分组过滤：仅保留命中子选项的分组」 | 等价 | — |
| 12 | keyboard navigation | `select/select.test.ts:L414`「键盘：ArrowDown 展开并移动 active、Enter 选中、Esc 关闭（旧用例12 对照）」；`select/select.test.ts:L439`「键盘：ArrowUp/Home/End 循环并跳过禁用项」；`e2e/components/c11.spec.ts:L34`「Select：键盘 listbox（Arrow/Enter/Esc/Home/End/Space/Tab）与焦点还原」 | 等价 | — |
| 13 | focus and blur events | `select/select.test.ts:L478`「focus/blur 事件（旧用例13 对照）」 | 等价 | — |

### code-block — codeblock.test.ts（4 条）

| # | 旧用例（原文） | 当前 2.0 定位（HEAD 实测） | 结论 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | mount 能渲染默认标题与语言 | `code-block/code-block.test.ts:L41`「默认渲染：默认标题「代码示例」与语言 js（旧用例1 对照）」 | 等价 | — |
| 2 | 接受 title、lang、theme 并正确渲染 | `code-block/code-block.test.ts:L50`「接受 title/language 并正确渲染（旧用例2 对照，lang→language、theme prop 移除）」 | 破坏替代 | — |
| 3 | 语言切换不报错 | `code-block/code-block.test.ts:L61`「语言切换不报错且标签更新（旧用例3 对照）」 | 改名 | — |
| 4 | 主题切换不报错 | `code-block/code-block.test.ts:L69`「主题随 data-fit-theme 明暗切换（旧用例4 替代：theme prop→环境主题）」 | 破坏替代 | — |

## 四、C12–C16 与 Beta.1–Beta.3 对旧行为/测试覆盖的影响

1. **映射测试体零修改**：对 43 个当前目标测试文件（含 e2e）做 Q01 时点（`218036d`）与 HEAD 的测试块归一化对比，332 条映射涉及的测试 **0 处被修改/删除/跳过**；变化全部是新增测试（见下）。
2. **C12 FitTable**：新增 `remoteSort`/`selectedRowKeys`/`expandedRowKeys`/`tree`/`virtual`/`rowHeight`/列 `fixed`/`resizable`/`hidden`/expand 等（默认关闭）及 `sort-change` 事件；旧 T01–T21 测试体不变（`table.test.ts` +1 个既有列宽测试增强，未映射旧行）；T09 仍等价；T21 经核对 1.x 源码后改判等价（§3.2.1），C12 的 `sort-change` 由 `table-sort-selection.test.ts` 覆盖。C12 未改变旧 21 条的结论。
3. **C13 FitForm / C16 性能修复**：新增嵌套路径、数组字段、动态/关联规则、异步竞态、readonly 上下文、`scrollToField` 等（新增 12 个测试文件）；旧 `form.test.ts`/`form-item.test.ts` 映射测试体不变；C16 将校验失败后的自动滚动/聚焦延迟到 `setTimeout(0)`（仅 `form-overlay.test.ts` 焦点断言改为等待，非旧 332 映射）；C13 后旧 23 条结论不变。
4. **C14 FitSelect**：新增 `readonly`/`remote`/`loading`/`error`/`errorText`/`virtual`/`optionHeight`/`maxTagCount` props、`search`/`retry` 事件、`option`/`selected`/`empty`/`error` 插槽；旧 13 条 `select.test.ts` 测试体不变（仅 FormItem mock 补 `readonly` 字段、expose host 透传），结论不变；新增 13 条 select.test.ts 用例与 4 个新测试文件（select-remote/readonly/virtual/slots-cache-tags）。行为变化：单选/多选未知值回退由空串改为 `String(value)`（1.x 与 C11 均为空串）——不属 332 旧用例覆盖范围，已由 `select-slots-cache-tags.test.ts`（L86/L241）与 `select.test.ts:L830` 覆盖；`remote`/`loading` 以新语义重新提供，构成 R01 BC-58 勘误（§五）。
5. **Beta.1 B01–B06 与 i18n（`6130b14`）**：新增 `date-picker`/`date-range-picker`/`time-picker`/`upload`/`space`/`grid` 6 个组件目录（7 个新导出），使 `index.ts` 43 导出中的 32 个行号下移；i18n 将部分默认文案改为语言字典来源（zh-CN 保持原默认文案），旧 332 映射测试体与断言不变；未改变 43 导出映射与 332 条结论。
6. **Beta.2 C15 订单应用 / C16**：C15 仅新增 `apps/admin-example` 与消费测试，不改基础组件 API；C16 无公共 API 变化（§五 仅内部 `getFormPathSegments` 导出），旧测试结论不变。
7. **Beta.3 A04–A09**：`git diff 07cafd0^1 07cafd0 -- packages/ui packages/composables packages/theme packages/shared` 为空，纯 AI 包/文档/示例/应用改动，对 43 导出与 332 旧测试零影响。
8. **R03 包审计**：无声明修复项（41/89/134、14/35/53），本次 43 导出逐项复核与 R03 结论无矛盾。

## 五、与 R01 的差异清单与勘误（交 Lead）

> R01 报告不在 R04 允许修改路径内（仅记录，不改原文）；下列条目建议 Lead 在 R01 勘误或后续任务处理。

1. **BC-58 Select 移除清单已过时（C14 增量）**：R01 BC-58 称 `remote`/`remoteMethod`/`loading`/`allowCreate`/`collapseTags`/`collapseTagsTooltip`/`maxCollapseTags`/`reserveKeyword`/`defaultFirstOption`/`popperClass`/`tagType` 共 11 个 props 移除。当前 HEAD 中 `remote?: boolean`（单独启用搜索输入并关闭本地过滤）与 `loading?: boolean`（远程加载态）已由 C14 以新语义重新提供；仍移除的是 `remoteMethod`/`allowCreate`/`collapseTags`/`collapseTagsTooltip`/`maxCollapseTags`/`reserveKeyword`/`defaultFirstOption`/`popperClass`/`tagType` 9 项；C14 另新增 `readonly`/`error`/`errorText`/`virtual`/`optionHeight`/`maxTagCount`、`search`/`retry` 事件与 4 个插槽。旧 332 无远程搜索/折叠标签用例，无结论变化。
2. **BC-48 Table `expose sort` 的「旧行为」描述不准确**：BC-48 写「旧：`table.sort(...)` 触发 `sort` 事件」。核对 1.x `dev-fit-ui` 的 `packages/fit-ui/src/FTable/index.vue`（`defineExpose.sort` 仅设置 `currentSort`，L516-521；仅 `handleHeaderClick` emit `sort`，L473），旧 expose sort 本就不 emit。故 §二.28#21 改判等价（§3.2.1）；C12 新增 `sort-change`（expose sort/clearSort 状态变化时发出，仍不 emit `sort`）。BC-48 的 rowKey 收紧与 selection-change 集合相等跳过 emit 仍有效（未被旧 332 用例覆盖）。
3. **BC-23 Progress 来源行勘误**：BC-23 引用矩阵 §二.7#3/#10；#10（custom background color）经核对为等价（旧用例测自定义 backgroundColor 透传），默认轨道色变更未被旧用例覆盖；BC-23 的 dashboard 简化（#3）与 textInside 受 showText 约束（#6，Lead 改判）仍有效。
4. **BC-54/55 Tabs 来源行勘误**：BC-55 引用 §二.31#8；#8（tabs without keys）经核对为等价（旧用例本就无 key、用 name 标识），`default→line`/`border-card`/`tabPosition` 移除未被旧用例覆盖；BC-54 的 `activeKey→modelValue`、`tabClick→tab-click`、`key→name` 仍有效（#3/#4/#5 覆盖）。
5. **BC-56 Breadcrumb 来源行勘误 + 漏列项**：BC-56 引用 §二.32#5；#5（item slot）经核对为等价（作用域插槽保留），`separatorIcon` 移除未被旧用例覆盖。另：旧 `FBreadcrumbItem` 经 `globalProperties.$router` 做程序化导航（C10-report §2.3 已记录「禁全局 Router 访问」），2.0 改为 `FitBreadcrumb` 可选 `router` prop 注入，无 router 时 `to` 对象降级为纯文本——R01 未单列该破坏项，旧 332 也无 router 导航用例（当前 `breadcrumb.test.ts` L104+ 新增 router 注入测试覆盖）。
6. **CheckboxGroup / RadioGroup 组 props 移除未在 R01 单列**：1.x 组组件声明 `label`（用作根 `aria-label`）与 `validateEvent`（组上下文未消费）；2.0 `FitCheckboxGroup`/`FitRadioGroup` 仅保留 `modelValue/disabled/size/min/max`（CheckboxGroup）与 `modelValue/disabled/size/name`（RadioGroup），`label`/`validateEvent` 未保留（可用原生 `aria-label` 属性或外部标签）。旧 332 无组组件用例；建议 Lead 评估是否补 BC 条目/文档说明。
7. **Select 未知值回退行为变化未在 R01 单列**：1.x 与 C11 单选未知值显示空串，C14 起单选/多选统一回退 `String(value)`（C14-report §五）；旧 332 无未知值用例，当前 `select-slots-cache-tags.test.ts`（L86/L241）与 `select.test.ts:L830` 已覆盖。属 1.x→2.0 可观测行为变化，建议 Lead 评估是否记入 BC 清单。
8. **R01 未包含 Beta.1/Beta.2 非破坏性新增**：B01–B06 新增 7 个组件导出（`FitDatePicker`/`FitDateRangePicker`/`FitTimePicker`/`FitUpload`/`FitSpace`/`FitGrid`/`FitGridItem`）；C12 Table、C13 Form、C14 Select 的大量新增 props/events/slots/exposes 均默认关闭或增量，未新增 1.x→2.0 BC 编号（BC-01~BC-62、有效 61 项计数不变）；R01 §六 的 43 导出/332 矩阵引用与本次核对一致，除上述 1–7 项外无矛盾。
9. **R01 其余来源行核对**：BC-29（§二.15#10）旧用例只断言根+标签文本、未断言 `for`，但默认挂载 DOM 确实不再输出 `for`（新测试显式断言），保留破坏替代；BC-33（§二.17#8）旧用例只断言 `is-controls-right` 类，但 right 形态 DOM 改为上下双按钮，保留破坏替代；BC-12/14~17/18~22/24~27/28/30~32/35~46/47/49/50~53/57/59~62 与 332 映射一致，无其他改判。

## 六、覆盖缺口与处置

1. **旧测试覆盖缺口：0 条需要新增组件单测**。329 条旧用例均有当前真实测试定位，3 条纯能力移除（`spin`/`circle`/`round`）无替代 API，保持 R01 BC-12/16 说明；映射测试体零修改、无删除/跳过/弱化。18.8 `minlength` 的缺口属 Q01 定位不完整，已补全为 L102 + L116（现有测试已覆盖原生绑定与 invalid 态，无需新增测试）。
2. **新增行为（非 332 旧用例）覆盖**：C14 未知值回退 `String(value)`、`remote`/`loading`/`error`/`retry`/`virtual`/`maxTagCount` 等由 C14 新增单测/e2e 覆盖；C12 Table `sort-change`/`remoteSort`/树形/虚拟/固定列等由 C12 新增测试覆盖；C13 Form 新增能力由 12 个新测试文件覆盖；B01–B06 新组件各有独立单测/e2e；R01 漏列项（§五.5–7）已有当前测试或属文档/BC 清单补录，无需改组件实现或公开 API。
3. **可选一致性单测（已实现）**：新增 `tests/unit/docs-api-check/migration-audit.test.ts`（7 项）与 `migration-audit-data.json`，断言：43 导出映射规则/特例/分类计数（39+4）、与 index.ts 当前导出集合无矛盾、与 R02 冻结基线/R03 manifest/package exports 一致；332 条旧测试 35 文件计数、结论计数（241/50/41）、唯一键、仅 3 条纯移除无定位、329 条定位文件与用例名真实存在。测试不锁行号（行号为本报告 HEAD 快照，避免后续合法新增测试导致脆弱失败）。TDD 红/绿证据见 `gate-logs/r04-red-migration-audit.log` 与 `gate-logs/r04-migration-audit.log`。
4. **文档事实修正**：`apps/docs/guide/migration.md` 修正旧包名 `fit-ui`→`@geniusmanyxh/fit-ui`（1.x 即此包名，2.0 为主版本升级）、1.x 无 AI 组件同包事实、1.x 样式引入路径、2.0 新增导出清单与 AI 组件数（14 `FitAi*` + `FitAiConfigProvider`）、「全部保留能力」表述、Select C14 能力/BC-58 口径、Button `#icon` 插槽说明、RC.1 核对报告引用；未重写 R08 升级指南。`Q01-migration-matrix.md` 顶部追加 RC.1 核对说明/勘误，不重写历史逐条表。

## 七、可核验统计

| 指标 | 数值 |
| --- | ---: |
| 旧公开导出（1.x components.ts） | 43（34 目录） |
| 43 导出映射成功 / 移除 | 43 / 0 |
| 43 导出迁移结论：等价 / 改名 / 破坏替代 / 移除 | 4 / 0 / 39 / 0 |
| `packages/ui/src/index.ts` 当前值导出 | 60（43 旧映射 + 17 新增） |
| Q01 行号不变 / 下移的导出 | 11 / 32 |
| R02 冻结基线 ui / ai | 55 组件 / 179 类型 / 89 子路径 / 80 值；15 / 37 / 35 / 19 |
| R03 包审计 ui / ai（manifest 组件 / 子路径 / 目标） | 41 / 89 / 134；14 / 35 / 53 |
| 旧测试总数 / 旧测试文件 | 332 / 35 |
| 332 结论：等价 / 改名 / 破坏替代 | 241 / 50 / 41 |
| 有定位旧用例 / 无定位纯移除 | 329 / 3 |
| 当前定位引用（含补全）/ 去重后当前用例 / 涉及测试文件 | 382 / 337 / 43（37 单测 + 6 e2e） |
| 单测引用 / e2e 引用 | 361 / 21 |
| 行号不变 / 移动 / 新增定位 / 重复合并 | 253 / 128 / 1 / 1 |
| 相对 Q01 改判结论 | 4（破坏替代→等价） |
| Q01 之后映射测试体修改 | 0 |
| 新增组件单测缺口 | 0 |
| 新增一致性测试 | 1 文件 7 项 + 数据文件 1 个 |

复现命令（在当前工作树根目录执行）：

```sh
# 1) 旧基线重数（dev-fit-ui）
git show dev-fit-ui:packages/fit-ui/src/components.ts
git ls-tree -r --name-only dev-fit-ui packages/fit-ui/src | grep -E '__tests__/.*\.test\.ts$' | wc -l
# 2) 当前 43 导出/332 映射一致性单测
pnpm exec vitest run tests/unit/docs-api-check/migration-audit.test.ts
# 3) 冻结基线
pnpm check:api-freeze
```

## 八、结论

- **43/43 导出**：全部映射到 `packages/ui/src/index.ts` 当前符号（34 目录 / 34 子路径 + style.css），与 R02 冻结基线（55/179/89/80）和 R03 包审计（41/89/134，无修复项）无矛盾；分类为等价 4、破坏替代 39、改名 0、移除 0；Q01 §一入口行号已全部按 HEAD 重测（32 个下移）。
- **332/332 旧测试**：均有当前真实存在的 2.0 测试定位与结论（329 条有定位 + 3 条纯移除说明），结论计数 241 等价 / 50 改名 / 41 破坏替代，闭环 332；相对 Q01 修正 4 条误挂破坏项的结论、补全 1 条定位、更新 128 处行号，映射测试体零修改。
- **C12–C16 与 Beta.1–Beta.3**：未改变旧 332 条的行为断言/覆盖，仅新增能力与测试；Beta.3 对 `packages/ui` 零改动；R03 无声明修复项。R01 存在 BC-58/BC-48/BC-23/BC-54/55/56 勘误与 3 项漏列（Breadcrumb router、组 label/validateEvent、Select 未知值回退），已在本报告 §五 列明交 Lead，未改 R01 原文与公开 API。
- **状态**：`READY_FOR_REVIEW`（R04 交付详情与门禁日志见 `docs/superpowers/reports/R04-report.md`）。
