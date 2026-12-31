# Q01 迁移对照矩阵 — 332 条旧用例 / 43 公开导出全覆盖审计

审计基线：`specs/migration-inventory.md`（34 目录 / 43 导出 / 332 条，2026-12-23 实测）。
旧用例名取自主工作区 `packages/fit-ui/src/F*/__tests__/*.test.ts`（**逐字原文**）；
新单测定位 `v2/packages/ui/src/<comp>/__tests__/<file>:L<行号>`（行号为当前 HEAD 实测，
用例名取首段，完整名见各 C 报告对照表）；e2e 定位 `v2/tests/e2e/…:L<行号>`。

> **RC.1 核对说明与勘误（R04，2026-12-31）**
>
> 核对基线：`fit2/rc-integration` tip `817bd90`（含 Beta.3 `07cafd0`、R03 `06263fd`、R02 冻结基线 `d73bbc1`）。
> 本说明只追加勘误，**不重写下方 §一/§二历史逐条表原文**；当前 HEAD 实测定位与逐项差异见
> `docs/superpowers/reports/RC-migration-audit.md`（配套数据/一致性单测：`tests/unit/docs-api-check/migration-audit-data.json`、
> `migration-audit.test.ts`，7 项）。
>
> - **43 导出**：映射关系与 2 个特例（`FModal→FitDialog`、`FToolTip→FitTooltip`）无变化，43/43 仍在
>   `packages/ui/src/index.ts`，与 R02 冻结基线、R03 包审计无矛盾。§一「新入口」行号均为 Q01 时点：
>   Beta.1 新组件（`config-provider`/`date-picker`/`date-range-picker`/`time-picker`/`upload`/`space`/`grid`）
>   插入后 **11 个导出（8 行）行号不变、32 个导出行号下移**（如 `FitDialog` L20→L24、`FitSelect` L56→L62、
>   `FitTooltip` L70→L80；完整当前行号见 `RC-migration-audit.md` §二）。§一「新增导出」清单过时：当前
>   `index.ts` 共 60 个值导出 = 43 旧映射 + 17 新增（新增 `FitDatePicker`/`FitDateRangePicker`/`FitTimePicker`/
>   `FitUpload`/`FitSpace`/`FitGrid`/`FitGridItem` 7 项）；AI 侧为 14 个 `FitAi*` 组件 + `FitAiConfigProvider`
>   （共 15 个组件导出），非 6 个。
> - **332 条旧测试**：332/332 仍闭环；结论计数由 Q01 的 等价 237 / 改名 50 / 破坏替代 45 更正为
>   **等价 241 / 改名 50 / 破坏替代 41**。4 条改判（破坏替代→等价）：§二.7#10（旧用例测自定义
>   `backgroundColor` 透传，非默认色变更）、§二.28#21（1.x `expose sort` 本就不 emit `sort`，C12 起新增
>   `sort-change`）、§二.31#8（无 key tabs 数据渲染保留）、§二.32#5（item 作用域插槽保留，`separatorIcon`
>   移除未被旧用例覆盖）。§二.18#8 `minlength` 补全定位为 `textarea.test.ts:L102` + `L116`；§二全部 382 处
>   定位引用中 **253 处行号不变、128 处行号移动、1 处补全**（§二.34#2 两处同行引用合并）；映射测试体与
>   Q01 时点相比 0 修改。逐条当前定位见 `RC-migration-audit.md` §3.3。
> - **R01 勘误（交 Lead，未改 R01 原文）**：BC-58 Select `remote`/`loading` 已由 C14 以新语义重新提供
>   （移除 11→9 项，另新增 `readonly`/`error`/`errorText`/`virtual`/`optionHeight`/`maxTagCount` 与
>   `search`/`retry`）；BC-48「旧 `table.sort` 触发 `sort` 事件」不准确（1.x expose sort 本就不 emit）；
>   BC-23/54/55/56 的来源行随上述改判需改引；另漏列 Breadcrumb 全局 Router→`router` prop、组组件
>   `label`/`validateEvent` 移除、Select 未知值回退 `String(value)`，详见 `RC-migration-audit.md` §五。
> - **C12–C16 与 Beta.1–Beta.3**：未修改旧 332 条映射测试体或断言，仅新增能力与测试；Beta.3 对
>   `packages/ui` 零改动；R03 无声明修复项。`apps/docs/guide/migration.md` 事实修正见 `R04-report.md`。

结论标记：

- **等价**：行为保留（含 `f-*`→`fit-*`、状态类归 `is-*` 的纯类名改名）。
- **改名**：prop/事件/插槽改名，行为保留，有替代测试。
- **破坏替代**：破坏性变更（移除/语义改变），有替代测试或明确移除说明。
- **C11 已复核落定**：C11 合并后（merge `829c518`）Select 13 + CodeBlock 4 = 17 条
  已逐条对照新源码/单测/e2e 落定判决（§二.33/34），无遗留待复核行。

统计：332 条 = **332 全闭环**（等价/改名/破坏替代；含 C11 合并后落定的 17 条）。
43 导出 = **43 全部映射**入 `ui/src/index.ts`（FitSelect L56、FitCodeBlock L16，
行号为 C11 合并后 HEAD 实测，入口其余行号已同步重核）。

---

## 一、43 公开导出覆盖核对表

旧导出取 `packages/fit-ui/src/components.ts`（43 个）；新导出取 `v2/packages/ui/src/index.ts`。

| #   | 旧导出          | 新导出            | 新入口       | 状态          |
| --- | --------------- | ----------------- | ------------ | ------------- |
| 1   | FButton         | FitButton         | index.ts:L10 | ✓             |
| 2   | FButtonGroup    | FitButtonGroup    | index.ts:L10 | ✓             |
| 3   | FIcon           | FitIcon           | index.ts:L32 | ✓             |
| 4   | FTag            | FitTag            | index.ts:L66 | ✓             |
| 5   | FBadge          | FitBadge          | index.ts:L6  | ✓             |
| 6   | FAvatar         | FitAvatar         | index.ts:L4  | ✓             |
| 7   | FDivider        | FitDivider        | index.ts:L22 | ✓             |
| 8   | FProgress       | FitProgress       | index.ts:L50 | ✓             |
| 9   | FInput          | FitInput          | index.ts:L34 | ✓             |
| 10  | FInputNumber    | FitInputNumber    | index.ts:L36 | ✓             |
| 11  | FTextarea       | FitTextarea       | index.ts:L68 | ✓             |
| 12  | FSelect         | FitSelect         | index.ts:L56 | ✓             |
| 13  | FCheckbox       | FitCheckbox       | index.ts:L14 | ✓             |
| 14  | FCheckboxGroup  | FitCheckboxGroup  | index.ts:L14 | ✓             |
| 15  | FRadio          | FitRadio          | index.ts:L52 | ✓             |
| 16  | FRadioGroup     | FitRadioGroup     | index.ts:L52 | ✓             |
| 17  | FSwitch         | FitSwitch         | index.ts:L60 | ✓             |
| 18  | FForm           | FitForm           | index.ts:L30 | ✓             |
| 19  | FFormItem       | FitFormItem       | index.ts:L30 | ✓             |
| 20  | FTable          | FitTable          | index.ts:L62 | ✓             |
| 21  | FCard           | FitCard           | index.ts:L12 | ✓             |
| 22  | FPagination     | FitPagination     | index.ts:L46 | ✓             |
| 23  | FEmpty          | FitEmpty          | index.ts:L28 | ✓             |
| 24  | FSkeleton       | FitSkeleton       | index.ts:L58 | ✓             |
| 25  | FSkeletonItem   | FitSkeletonItem   | index.ts:L58 | ✓             |
| 26  | FCodeBlock      | FitCodeBlock      | index.ts:L16 | ✓             |
| 27  | FMenu           | FitMenu           | index.ts:L40 | ✓             |
| 28  | FTabs           | FitTabs           | index.ts:L64 | ✓             |
| 29  | FTabPane        | FitTabPane        | index.ts:L64 | ✓             |
| 30  | FBreadcrumb     | FitBreadcrumb     | index.ts:L8  | ✓             |
| 31  | FBreadcrumbItem | FitBreadcrumbItem | index.ts:L8  | ✓             |
| 32  | FDropdown       | FitDropdown       | index.ts:L26 | ✓             |
| 33  | FDropdownMenu   | FitDropdownMenu   | index.ts:L26 | ✓             |
| 34  | FDropdownItem   | FitDropdownItem   | index.ts:L26 | ✓             |
| 35  | FAlert          | FitAlert          | index.ts:L2  | ✓             |
| 36  | FMessage        | FitMessage        | index.ts:L42 | ✓             |
| 37  | FNotification   | FitNotification   | index.ts:L44 | ✓             |
| 38  | FLoading        | FitLoading        | index.ts:L38 | ✓             |
| 39  | FModal          | FitDialog         | index.ts:L20 | ✓（特例改名） |
| 40  | FDrawer         | FitDrawer         | index.ts:L24 | ✓             |
| 41  | FPopover        | FitPopover        | index.ts:L48 | ✓             |
| 42  | FToolTip        | FitTooltip        | index.ts:L70 | ✓（特例改名） |
| 43  | FResult         | FitResult         | index.ts:L54 | ✓             |

新增导出（旧版无，不在 43 基线内）：FitConfigProvider、FitMenuItem、FitSubMenu、
FitMessageHost、useMessage、FitNotificationHost、useNotification、vLoading、
registerIcons、getRegisteredIcon；另有 6 个 FitAi*（`packages/ai`，无旧对照）。

---

## 二、332 条逐条迁移矩阵

### 1. FIcon → icon（3 条，C01，Q01 自建映射）

| #   | 旧用例（原文）              | 新定位 / 替代                                                        | 结论                                                                |
| --- | --------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 1   | renders icon class          | icon.test.ts:L90「icon 对象渲染 svg」+ L123「name 经注册表解析渲染」 | 破坏替代：字符串图标名→FitIconData 对象/显式注册表，`<i>`→`<svg>`   |
| 2   | color prop sets color style | e2e gallery.spec.ts:L75-79「fill 解析为当前文字色」（Q01 补）        | 破坏替代：color prop 移除，currentColor 继承（style/index.css:L10） |
| 3   | spin prop adds spin class   | 无（能力移除）                                                       | 破坏替代：spin 移除，加载动画统一走 FitLoading/按钮 spinner         |

### 2. FButton → button（14 条，C01，Q01 自建映射）

| #   | 旧用例（原文）               | 新定位 / 替代                                                               | 结论                                                                    |
| --- | ---------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | mount @vue/test-utils        | button.test.ts:L17「渲染原生 button：默认 type=button、neutral/outline/md」 | 等价（默认色 neutral/outline）                                          |
| 2   | type prop                    | button.test.ts:L29「color/variant/size/type 显式属性生效」                  | 改名：type="primary"→color="primary"                                    |
| 3   | disabled prop                | button.test.ts:L54「disabled：原生 disabled、不发出 click」                 | 等价                                                                    |
| 4   | loading prop                 | button.test.ts:L63「loading：aria…spinner」+ L83「spinner 替换 icon」       | 等价（aria 增强）                                                       |
| 5   | circle prop                  | 无（能力移除）                                                              | 破坏替代：circle 移除，圆角走 tokens；纯图标按钮经 icon 插槽+aria-label |
| 6   | link prop                    | button.test.ts:L38「variant=text」                                          | 破坏替代：link 移除，链接态走 variant="text"/"ghost"                    |
| 7   | text prop                    | button.test.ts:L38「variant=text」                                          | 改名：text→variant="text"                                               |
| 8   | nativeType prop              | button.test.ts:L17（默认 button）+ L34（type=submit）                       | 改名：nativeType→type                                                   |
| 9   | click event                  | button.test.ts:L45「点击发出 click 事件并携带原生事件对象」                 | 等价                                                                    |
| 10  | disabled click does not emit | button.test.ts:L54                                                          | 等价                                                                    |
| 11  | loading click does not emit  | button.test.ts:L63                                                          | 等价                                                                    |
| 12  | size prop                    | button.test.ts:L29 + e2e gallery.spec.ts:L90「尺寸档位与分组继承」          | 改名：large→lg                                                          |
| 13  | round prop                   | 无（能力移除）                                                              | 破坏替代：round 移除，圆角走 tokens                                     |
| 14  | plain prop                   | button.test.ts:L17（默认 outline）                                          | 改名：plain→variant="outline"                                           |

### 3. FDivider → divider（5 条，C01，Q01 自建映射）

| #   | 旧用例（原文）     | 新定位 / 替代                                                    | 结论                                          |
| --- | ------------------ | ---------------------------------------------------------------- | --------------------------------------------- |
| 1   | mount with default | divider.test.ts:L12「默认渲染 role=separator：horizontal/solid」 | 等价（类名 f-→fit-）                          |
| 2   | direction          | divider.test.ts:L23「direction=vertical…aria-orientation」       | 等价                                          |
| 3   | content position   | divider.test.ts:L44「文字插槽…contentPosition 类」               | 破坏替代：content prop 移除，文字仅经默认插槽 |
| 4   | border style       | divider.test.ts:L34「lineStyle dashed/dotted 类切换」            | 改名：borderStyle→lineStyle                   |
| 5   | content slot       | divider.test.ts:L44                                              | 等价                                          |

### 4. FTag → tag（10 条，C02）

| #   | 旧用例（原文）                 | 新定位 / 替代                                                 | 结论                                             |
| --- | ------------------------------ | ------------------------------------------------------------- | ------------------------------------------------ |
| 1   | mount with default props       | tag.test.ts:L27「默认渲染：span…neutral/solid/md」            | 等价                                             |
| 2   | renders different types        | tag.test.ts:L38「语义色全集」                                 | 改名：type→color（default→neutral）              |
| 3   | renders different sizes        | tag.test.ts:L60「尺寸档位 sm/md/lg」+ e2e c02.spec.ts:L40     | 改名：mini/small/medium/large→sm/md/lg           |
| 4   | closable tag emits close event | tag.test.ts:L89「closable…close 且不冒泡 click」+ e2e c02:L12 | 等价                                             |
| 5   | disabled tag cannot be closed  | tag.test.ts:L103 + L116「disabled 守卫」+ e2e c02:L12         | 等价                                             |
| 6   | round prop adds round class    | tag.test.ts:L125「round 添加 is-round 类」                    | 等价                                             |
| 7   | click event                    | tag.test.ts:L140 + e2e c02:L31                                | 等价                                             |
| 8   | hit prop adds hit class        | tag.test.ts:L134「hit 添加 is-hit 类」                        | 等价                                             |
| 9   | color prop sets custom color   | tag.test.ts:L149「customColor 设置自定义背景与边框色」        | 改名：自定义色 color→customColor；color 改语义色 |
| 10  | renders with slot content      | tag.test.ts:L190「default 插槽覆盖 label」                    | 改名：label 插槽→default 插槽                    |

### 5. FBadge → badge（8 条，C02）

| #   | 旧用例（原文）     | 新定位 / 替代                                          | 结论             |
| --- | ------------------ | ------------------------------------------------------ | ---------------- |
| 1   | mount with default | badge.test.ts:L16「独立模式：默认 danger…role=status」 | 等价             |
| 2   | value display      | badge.test.ts:L16 + L104「数值响应式更新」             | 等价             |
| 3   | max value          | badge.test.ts:L28「max 溢出」+ e2e c02:L50             | 等价             |
| 4   | dot mode           | badge.test.ts:L50「isDot」+ e2e c02:L61                | 改名：dot→isDot  |
| 5   | hidden state       | badge.test.ts:L61「hidden：不渲染徽标内容」            | 等价             |
| 6   | type variants      | badge.test.ts:L84「语义色全集类切换」                  | 改名：type→color |
| 7   | click event        | badge.test.ts:L95                                      | 等价             |
| 8   | slot content       | badge.test.ts:L75「包裹模式：default 插槽…is-fixed」   | 等价             |

### 6. FAvatar → avatar（11 条，C02）

| #   | 旧用例（原文）     | 新定位 / 替代                                                  | 结论                                    |
| --- | ------------------ | -------------------------------------------------------------- | --------------------------------------- |
| 1   | mount with default | avatar.test.ts:L29「默认渲染：span…circle/md」                 | 等价                                    |
| 2   | size classes       | avatar.test.ts:L139「预设尺寸档位 sm/lg」                      | 改名：small/large→sm/lg                 |
| 3   | custom size        | avatar.test.ts:L130「数字 size：width/height 像素值」          | 等价                                    |
| 4   | shape variants     | avatar.test.ts:L29 + L121「shape square 类切换」               | 等价                                    |
| 5   | image source       | avatar.test.ts:L39「src 渲染 img」+ L49「srcSet/alt/fit 透传」 | 等价                                    |
| 6   | icon               | avatar.test.ts:L97「icon 直接渲染」+ L87「回退到 icon」        | 破坏替代：字符串图标名→FitIconData 对象 |
| 7   | text               | avatar.test.ts:L115「text 回退渲染文字」                       | 等价                                    |
| 8   | fit mode           | avatar.test.ts:L49「srcSet/alt/fit 透传」                      | 等价                                    |
| 9   | error event        | avatar.test.ts:L76 + L87 + e2e c02:L68                         | 等价                                    |
| 10  | click event        | avatar.test.ts:L167                                            | 等价                                    |
| 11  | default slot       | avatar.test.ts:L29 + L65「回退链优先级」                       | 等价                                    |

### 7. FProgress → progress（13 条，C02）

| #   | 旧用例（原文）          | 新定位 / 替代                                                  | 结论                                           |
| --- | ----------------------- | -------------------------------------------------------------- | ---------------------------------------------- |
| 1   | mount with default      | progress.test.ts:L12「默认线形：progressbar 语义」             | 等价                                           |
| 2   | percentage display      | progress.test.ts:L28 + e2e c02:L85                             | 等价                                           |
| 3   | type variants           | progress.test.ts:L124「环形」+ L146「仪表盘」                  | 破坏替代：dashboard 简化无刻度指针             |
| 4   | status variants         | progress.test.ts:L84「status 类切换」                          | 等价（exception 保留）                         |
| 5   | stroke width            | progress.test.ts:L139-142「strokeWidth=10→track stroke-width」 | 等价                                           |
| 6   | text inside             | progress.test.ts:L75「textInside」                             | 破坏替代：textInside 受 showText 约束（BC-23，Lead 改判） |
| 7   | show text               | progress.test.ts:L50「showText=false 隐藏文本」                | 等价                                           |
| 8   | custom color            | progress.test.ts:L95「color 字符串」                           | 等价                                           |
| 9   | gradient colors         | progress.test.ts:L102「color 数组按百分比取段」                | 等价（旧即按段取色）                           |
| 10  | custom background color | progress.test.ts:L114「backgroundColor」                       | 破坏替代：默认 #e5e7eb→var(--fit-color-border) |
| 11  | circle width            | progress.test.ts:L124「环形…宽度」                             | 等价                                           |
| 12  | default slot            | progress.test.ts:L64「default 插槽覆盖显示文本」               | 等价                                           |
| 13  | click event             | progress.test.ts:L178                                          | 等价                                           |

> 附注（Lead 改判）：#6 text inside 原判「等价」，因 2.0 `textInside` 受
> `showText` 约束（C02-report 披露，R01-breaking-changes BC-23）改判
> 「破坏替代」。以本附注披露，不新增用例行，332 条计数不变。

### 8. FCard → card（6 条，C03）

| #   | 旧用例（原文）       | 新定位 / 替代                                   | 结论 |
| --- | -------------------- | ----------------------------------------------- | ---- |
| 1   | mount with default   | card.test.ts:L12「默认渲染…always 阴影」        | 等价 |
| 2   | header slot          | card.test.ts:L19 + L62「header 插槽覆盖…extra」 | 等价 |
| 3   | body content         | card.test.ts:L26「默认插槽内容渲染在 body 内」  | 等价 |
| 4   | shadow variants      | card.test.ts:L33「shadow 变体：hover/never」    | 等价 |
| 5   | body style and class | card.test.ts:L43「bodyStyle/bodyClass 透传」    | 等价 |
| 6   | click event          | card.test.ts:L53                                | 等价 |

### 9. FEmpty → empty（7 条，C03）

| #   | 旧用例（原文）     | 新定位 / 替代     | 结论 |
| --- | ------------------ | ----------------- | ---- |
| 1   | mount with default | empty.test.ts:L6  | 等价 |
| 2   | custom description | empty.test.ts:L13 | 等价 |
| 3   | custom image       | empty.test.ts:L21 | 等价 |
| 4   | image slot         | empty.test.ts:L30 | 等价 |
| 5   | description slot   | empty.test.ts:L39 | 等价 |
| 6   | default slot       | empty.test.ts:L47 | 等价 |
| 7   | click event        | empty.test.ts:L57 | 等价 |

### 10. FSkeleton → skeleton（11 条，C03）

| #   | 旧用例（原文）            | 新定位 / 替代                                     | 结论                               |
| --- | ------------------------- | ------------------------------------------------- | ---------------------------------- |
| 1   | mount with default        | skeleton.test.ts:L10                              | 等价                               |
| 2   | loading prop              | skeleton.test.ts:L18                              | 等价                               |
| 3   | type variants             | skeleton.test.ts:L24                              | 破坏替代：custom/image 语义 + Item 变体尺寸（BC-25，Lead 改判） |
| 4   | rows prop                 | skeleton.test.ts:L34                              | 等价                               |
| 5   | animated prop             | skeleton.test.ts:L40                              | 等价                               |
| 6   | avatar prop               | skeleton.test.ts:L49                              | 等价                               |
| 7   | title and paragraph props | skeleton.test.ts:L56                              | 等价                               |
| 8   | active prop               | skeleton.test.ts:L63「active 开关控制 is-active」 | 改名：f-skeleton--active→is-active |
| 9   | default slot              | skeleton.test.ts:L72                              | 等价                               |
| 10  | template slot             | skeleton.test.ts:L83                              | 等价                               |
| 11  | click event               | skeleton.test.ts:L91                              | 等价                               |

> 附注（Lead 改判）：#3 type variants 原判「等价」，因 C03-report 明确
> custom/image 语义破坏性变更 + SkeletonItem 变体尺寸不等价（p/h3/h1/caption）
> 改判「破坏替代」（R01-breaking-changes BC-25）。以本附注披露，不新增
> 用例行，332 条计数不变。

### 11. FResult → result（10 条，C03）

| #   | 旧用例（原文）     | 新定位 / 替代                                        | 结论                                   |
| --- | ------------------ | ---------------------------------------------------- | -------------------------------------- |
| 1   | mount with default | result.test.ts:L15                                   | 等价                                   |
| 2   | status variants    | result.test.ts:L21 + L31                             | 破坏替代：error→danger（404/500 移除） |
| 3   | title and subtitle | result.test.ts:L40                                   | 等价                                   |
| 4   | custom icon        | result.test.ts:L54「icon 属性接收 FitIconData 对象」 | 破坏替代：字符串图标名→FitIconData     |
| 5   | icon slot          | result.test.ts:L81                                   | 等价                                   |
| 6   | title slot         | result.test.ts:L89                                   | 等价                                   |
| 7   | subTitle slot      | result.test.ts:L100                                  | 等价                                   |
| 8   | extra slot         | result.test.ts:L111                                  | 等价                                   |
| 9   | default slot       | result.test.ts:L121                                  | 等价                                   |
| 10  | click event        | result.test.ts:L131                                  | 等价                                   |

### 12. FCheckbox → checkbox（9 条，C04）

| #   | 旧用例（原文）                                   | 新定位 / 替代                                                 | 结论                                         |
| --- | ------------------------------------------------ | ------------------------------------------------------------- | -------------------------------------------- |
| 1   | should render correctly                          | checkbox.test.ts:L47「默认渲染：label 根+视觉隐藏原生 input」 | 破坏替代：ARIA 语义由 label 根移到原生 input |
| 2   | should render with label slot                    | checkbox.test.ts:L58                                          | 等价                                         |
| 3   | should be disabled when disabled prop is true    | checkbox.test.ts:L71                                          | 等价                                         |
| 4   | should emit update:modelValue event when clicked | checkbox.test.ts:L79                                          | 等价                                         |
| 5   | should not emit event when disabled              | checkbox.test.ts:L92                                          | 等价                                         |
| 6   | should respond to keyboard events                | checkbox.test.ts:L100「Enter 键切换」+ e2e c04:L7（Space）    | 等价                                         |
| 7   | should have correct aria attributes              | checkbox.test.ts:L109「原生语义」                             | 破坏替代：role/aria-checked 移到原生 input   |
| 8   | should support indeterminate                     | checkbox.test.ts:L120                                         | 等价                                         |
| 9   | should support border prop                       | checkbox.test.ts:L132                                         | 等价                                         |

### 13. FRadio → radio（7 条，C04）

| #   | 旧用例（原文）                                       | 新定位 / 替代                                         | 结论                              |
| --- | ---------------------------------------------------- | ----------------------------------------------------- | --------------------------------- |
| 1   | should render correctly                              | radio.test.ts:L46                                     | 破坏替代：ARIA 语义移到原生 input |
| 2   | should render with label slot                        | radio.test.ts:L56                                     | 等价                              |
| 3   | should be disabled when disabled prop is true        | radio.test.ts:L68                                     | 等价                              |
| 4   | should emit update:modelValue event when clicked     | radio.test.ts:L76                                     | 等价                              |
| 5   | should not emit event when disabled                  | radio.test.ts:L86                                     | 等价                              |
| 6   | should show as checked when value matches modelValue | radio.test.ts:L93                                     | 等价                              |
| 7   | should have correct aria attributes                  | radio.test.ts:L103「原生语义」+ e2e c04:L82（方向键） | 破坏替代：原生 radio 语义         |

### 14. FSwitch → switch（9 条，C04）

| #   | 旧用例（原文）                                   | 新定位 / 替代                                         | 结论                                     |
| --- | ------------------------------------------------ | ----------------------------------------------------- | ---------------------------------------- |
| 1   | should render correctly                          | switch.test.ts:L33「button role=switch」              | 破坏替代：根 div→原生 button             |
| 2   | should render with activeText/inactiveText       | switch.test.ts:L43                                    | 等价                                     |
| 3   | should be disabled when disabled prop is true    | switch.test.ts:L54                                    | 等价                                     |
| 4   | should emit update:modelValue event when clicked | switch.test.ts:L63                                    | 等价                                     |
| 5   | should not emit event when disabled              | switch.test.ts:L76                                    | 等价                                     |
| 6   | should respond to keyboard events                | switch.test.ts:L83 + e2e c04:L124（真实 Space/Enter） | 破坏替代：Enter keydown→原生 button 语义 |
| 7   | should have correct aria attributes              | switch.test.ts:L33 + L95                              | 等价（role=switch 保留）                 |
| 8   | should show loading state                        | switch.test.ts:L101                                   | 等价                                     |
| 9   | should support custom activeValue/inactiveValue  | switch.test.ts:L118                                   | 等价                                     |

### 15. FForm → form（form.test.ts 18 条 + form-item.test.ts 5 条，C04）

form.test.ts（FForm 9 + FFormItem 9）：

| #   | 旧用例（原文）                   | 新定位 / 替代                             | 结论                                  |
| --- | -------------------------------- | ----------------------------------------- | ------------------------------------- |
| 1   | mount with default               | form.test.ts:L22「form+novalidate+right」 | 等价（新增 novalidate）               |
| 2   | label position                   | form.test.ts:L32                          | 等价                                  |
| 3   | inline mode                      | form.test.ts:L40                          | 等价                                  |
| 4   | disabled state                   | form.test.ts:L40                          | 等价                                  |
| 5   | size classes                     | form.test.ts:L48                          | 改名：small/large→sm/lg               |
| 6   | validate method                  | form.test.ts:L73                          | 等价（+validate 事件）                |
| 7   | resetFields method               | form.test.ts:L109                         | 破坏替代：恢复快照而非删除 model 键   |
| 8   | clearValidate method             | form.test.ts:L127                         | 等价                                  |
| 9   | validateField method             | form.test.ts:L140                         | 等价（+数组）                         |
| 10  | mount with default（FormItem）   | form-item.test.ts:L38                     | 破坏替代：label for 仅显式 for 才渲染 |
| 11  | required asterisk（FormItem）    | form-item.test.ts:L56                     | 等价                                  |
| 12  | error state（FormItem）          | form-item.test.ts:L104                    | 等价（+role=alert）                   |
| 13  | label width（FormItem）          | form-item.test.ts:L121                    | 等价                                  |
| 14  | size classes（FormItem）         | form-item.test.ts:L157                    | 改名：small/large→sm/lg               |
| 15  | validate method（FormItem）      | form-item.test.ts:L200                    | 等价                                  |
| 16  | clearValidate method（FormItem） | form-item.test.ts:L224                    | 等价                                  |
| 17  | resetField method（FormItem）    | form-item.test.ts:L236                    | 破坏替代：恢复快照而非删除 model 键   |
| 18  | label suffix（FormItem）         | form-item.test.ts:L121                    | 等价                                  |

form-item.test.ts（5 条）：

| #   | 旧用例（原文）    | 新定位 / 替代               | 结论               |
| --- | ----------------- | --------------------------- | ------------------ |
| 1   | required asterisk | form-item.test.ts:L56 + L80 | 等价               |
| 2   | error state       | form-item.test.ts:L104      | 等价               |
| 3   | validate method   | form-item.test.ts:L200      | 等价               |
| 4   | resetField method | form-item.test.ts:L236      | 破坏替代：恢复快照 |
| 5   | label suffix      | form-item.test.ts:L121      | 等价               |

### 16. FInput → input（27 条，C05）

| #   | 旧用例（原文）                           | 新定位 / 替代                            | 结论                                       |
| --- | ---------------------------------------- | ---------------------------------------- | ------------------------------------------ |
| 1   | 基础渲染                                 | input.test.ts:L45                        | 等价                                       |
| 2   | v-model 双向绑定                         | input.test.ts:L54                        | 等价                                       |
| 3   | password 和 number 类型                  | input.test.ts:L64                        | 等价                                       |
| 4   | textarea 类型                            | textarea.test.ts:L39 + L47               | 破坏替代：textarea 类型移除→FitTextarea    |
| 5   | textarea rows 属性                       | textarea.test.ts:L165 + L39              | 改名：迁移至 FitTextarea                   |
| 6   | size 样式类                              | input.test.ts:L73                        | 改名：small/large→sm/lg                    |
| 7   | disabled 状态                            | input.test.ts:L82                        | 等价                                       |
| 8   | readonly 状态                            | input.test.ts:L89                        | 等价                                       |
| 9   | invalid 状态                             | input.test.ts:L98「status…aria-invalid」 | 改名：invalid→status                       |
| 10  | clearable - 有值且 hover 时显示清除按钮  | input.test.ts:L110                       | 等价                                       |
| 11  | clearable - 禁用时不显示                 | input.test.ts:L130                       | 等价                                       |
| 12  | showPassword - 切换密码可见性            | input.test.ts:L151 + L166                | 等价                                       |
| 13  | showWordLimit - 字数统计                 | input.test.ts:L177                       | 等价                                       |
| 14  | showWordLimit - textarea 模式字数统计    | textarea.test.ts:L90                     | 改名：迁移至 FitTextarea                   |
| 15  | showWordLimit - 不显示（没有 maxlength） | input.test.ts:L185                       | 等价                                       |
| 16  | prefix 插槽                              | input.test.ts:L201                       | 等价                                       |
| 17  | suffix 插槽                              | input.test.ts:L201                       | 等价                                       |
| 18  | prepend 插槽                             | input.test.ts:L201                       | 等价                                       |
| 19  | append 插槽                              | input.test.ts:L201                       | 等价                                       |
| 20  | focus 和 blur 事件                       | input.test.ts:L234                       | 等价                                       |
| 21  | change 事件                              | input.test.ts:L245                       | 等价                                       |
| 22  | keydown 事件                             | input.test.ts:L254                       | 等价                                       |
| 23  | aria-required 和 id                      | input.test.ts:L263                       | 等价（id 改稳定计数器）                    |
| 24  | aria-describedby                         | input.test.ts:L285 + L359                | 改名：describedby→describedBy（camelCase） |
| 25  | expose focus / blur / select / clear     | input.test.ts:L410                       | 等价                                       |
| 26  | maxlength 属性传递到 input               | input.test.ts:L291                       | 等价                                       |
| 27  | placeholder 属性                         | input.test.ts:L291                       | 等价                                       |

### 17. FInputNumber → input-number（14 条，C05）

| #   | 旧用例（原文）               | 新定位 / 替代                    | 结论                                         |
| --- | ---------------------------- | -------------------------------- | -------------------------------------------- |
| 1   | mount with default           | input-number.test.ts:L49         | 改名：medium→md                              |
| 2   | v-model updates              | input-number.test.ts:L85         | 等价                                         |
| 3   | min and max constraints      | input-number.test.ts:L99         | 等价（显式输入状态）                         |
| 4   | step control                 | input-number.test.ts:L115        | 等价                                         |
| 5   | precision control            | input-number.test.ts:L122 + L140 | 等价                                         |
| 6   | size classes                 | input-number.test.ts:L147        | 改名：small/large→sm/lg                      |
| 7   | disabled state               | input-number.test.ts:L156        | 等价                                         |
| 8   | controls position            | input-number.test.ts:L176        | 破坏替代：right 渲染上下双按钮（修正旧缺陷） |
| 9   | without controls             | input-number.test.ts:L186        | 等价                                         |
| 10  | keyboard navigation          | input-number.test.ts:L194        | 等价                                         |
| 11  | focus and blur events        | input-number.test.ts:L212        | 等价                                         |
| 12  | step strictly                | input-number.test.ts:L222        | 等价                                         |
| 13  | min disabled when at minimum | input-number.test.ts:L230        | 等价                                         |
| 14  | max disabled when at maximum | input-number.test.ts:L230        | 等价                                         |

### 18. FTextarea → textarea（16 条，C05）

| #   | 旧用例（原文）                    | 新定位 / 替代                   | 结论                    |
| --- | --------------------------------- | ------------------------------- | ----------------------- |
| 1   | mount with default                | textarea.test.ts:L39            | 改名：medium→md         |
| 2   | v-model updates                   | textarea.test.ts:L47            | 等价                    |
| 3   | change event                      | textarea.test.ts:L56            | 等价                    |
| 4   | size classes                      | textarea.test.ts:L65            | 改名：small/large→sm/lg |
| 5   | disabled state                    | textarea.test.ts:L74            | 等价（is-* 类名）       |
| 6   | readonly state                    | textarea.test.ts:L82            | 等价                    |
| 7   | maxlength and word limit          | textarea.test.ts:L90            | 等价                    |
| 8   | minlength                         | textarea.test.ts:L115           | 等价                    |
| 9   | resize prop                       | textarea.test.ts:L127           | 等价                    |
| 10  | autosize                          | textarea.test.ts:L135           | 等价                    |
| 11  | rows prop                         | textarea.test.ts:L165           | 等价                    |
| 12  | placeholder                       | textarea.test.ts:L171           | 等价                    |
| 13  | focus and blur events             | textarea.test.ts:L189           | 等价                    |
| 14  | aria attributes                   | textarea.test.ts:L199 + L74/L82 | 等价                    |
| 15  | expose methods                    | textarea.test.ts:L290           | 等价                    |
| 16  | autosize with minRows and maxRows | textarea.test.ts:L146           | 等价                    |

### 19. FModal → dialog（3 条，C06）

| #   | 旧用例（原文）                                                   | 新定位 / 替代       | 结论                                             |
| --- | ---------------------------------------------------------------- | ------------------- | ------------------------------------------------ |
| 1   | should emit update:modelValue event when close button is clicked | dialog.test.ts:L78  | 破坏替代：modelValue→v-model:open（+close 事件） |
| 2   | should emit confirm event when confirm button is clicked         | dialog.test.ts:L89  | 等价（+update:open）                             |
| 3   | should emit cancel event when cancel button is clicked           | dialog.test.ts:L101 | 等价（+update:open）                             |

### 20. FDrawer → drawer（12 条，C06）

| #   | 旧用例（原文）     | 新定位 / 替代       | 结论                           |
| --- | ------------------ | ------------------- | ------------------------------ |
| 1   | mount with default | drawer.test.ts:L38  | 破坏替代：visible→v-model:open |
| 2   | position variants  | drawer.test.ts:L52  | 等价                           |
| 3   | size variants      | drawer.test.ts:L73  | 改名：small/large→sm/lg        |
| 4   | custom size        | drawer.test.ts:L90  | 等价                           |
| 5   | title              | drawer.test.ts:L97  | 等价                           |
| 6   | closable           | drawer.test.ts:L106 | 等价                           |
| 7   | mask               | drawer.test.ts:L122 | 等价                           |
| 8   | mask closable      | drawer.test.ts:L134 | 等价（+close 事件）            |
| 9   | show footer        | drawer.test.ts:L149 | 等价                           |
| 10  | close event        | drawer.test.ts:L165 | 等价                           |
| 11  | header slot        | drawer.test.ts:L174 | 等价                           |
| 12  | footer slot        | drawer.test.ts:L185 | 等价                           |

### 21. FLoading → loading（4 条，C06）

| #   | 旧用例（原文）                     | 新定位 / 替代       | 结论                              |
| --- | ---------------------------------- | ------------------- | --------------------------------- |
| 1   | should render correctly            | loading.test.ts:L20 | 等价（+role=status）              |
| 2   | should render with different sizes | loading.test.ts:L30 | 改名：small/medium/large→sm/md/lg |
| 3   | should render with different types | loading.test.ts:L45 | 等价                              |
| 4   | should render without text         | loading.test.ts:L60 | 等价（+aria-label）               |

### 22. FToolTip → tooltip（5 条，C07）

| #   | 旧用例（原文）              | 新定位 / 替代                   | 结论                                      |
| --- | --------------------------- | ------------------------------- | ----------------------------------------- |
| 1   | mount with content          | tooltip.test.ts:L51             | 等价（+role/aria/Teleport）               |
| 2   | renders different positions | tooltip.test.ts:L93             | 改名：position→placement（默认 left→top） |
| 3   | renders different modes     | tooltip.test.ts:L51「主题继承」 | 破坏替代：mode 移除，暗色经 teleportProps |
| 4   | applies custom zIndex       | tooltip.test.ts:L73             | 破坏替代：zIndex prop 移除→nextZIndex     |
| 5   | renders with slot content   | tooltip.test.ts:L102            | 等价                                      |

### 23. FPopover → popover（9 条，C07）

| #   | 旧用例（原文）     | 新定位 / 替代                              | 结论                           |
| --- | ------------------ | ------------------------------------------ | ------------------------------ |
| 1   | mount with default | popover.test.ts:L52                        | 破坏替代：visible→v-model:open |
| 2   | visible prop       | popover.test.ts:L52                        | 破坏替代：visible→v-model:open |
| 3   | trigger variants   | popover.test.ts:L106 + L143/L165/L185/L199 | 等价                           |
| 4   | placement variants | popover.test.ts:L90                        | 等价                           |
| 5   | width prop         | popover.test.ts:L79                        | 等价                           |
| 6   | show arrow         | popover.test.ts:L97                        | 等价                           |
| 7   | disabled state     | popover.test.ts:L127                       | 等价                           |
| 8   | default slot       | popover.test.ts:L106                       | 等价                           |
| 9   | content slot       | popover.test.ts:L116                       | 等价                           |

### 24. FDropdown → dropdown（3 条，C07）

| #   | 旧用例（原文）                             | 新定位 / 替代        | 结论                                             |
| --- | ------------------------------------------ | -------------------- | ------------------------------------------------ |
| 1   | should render correctly with default props | dropdown.test.ts:L87 | 破坏替代：default 插槽→menu 插槽+FitDropdownItem |
| 2   | should have trigger element                | dropdown.test.ts:L87 | 改名：.dropdown_trigger→.fit-dropdown__trigger   |
| 3   | should have correct aria attributes        | dropdown.test.ts:L87 | 破坏替代：aria-haspopup listbox→menu             |

### 25. FAlert → alert（5 条，C08）

| #   | 旧用例（原文）                                       | 新定位 / 替代     | 结论               |
| --- | ---------------------------------------------------- | ----------------- | ------------------ |
| 1   | should render correctly                              | alert.test.ts:L14 | 等价               |
| 2   | should render with different types                   | alert.test.ts:L27 | 改名：error→danger |
| 3   | should emit close event when close button is clicked | alert.test.ts:L40 | 等价               |
| 4   | should not show close button when closable is false  | alert.test.ts:L51 | 等价               |
| 5   | should render without title                          | alert.test.ts:L57 | 等价               |

### 26. FMessage → message（8 条，C08）

| #   | 旧用例（原文）                                | 新定位 / 替代                            | 结论                                           |
| --- | --------------------------------------------- | ---------------------------------------- | ---------------------------------------------- |
| 1   | mount with default message                    | message.test.ts:L17 + queue.test.ts:L10  | 改名：msg→content（default→info）              |
| 2   | renders different message types               | message.test.ts:L26                      | 改名：default→info、warn→warning、error→danger |
| 3   | shows close button when showClose is true     | message.test.ts:L37                      | 等价                                           |
| 4   | emits close event when close button clicked   | message.test.ts:L37 + L176               | 等价                                           |
| 5   | auto closes after duration                    | message.test.ts:L99                      | 等价                                           |
| 6   | does not auto close when duration is 'notime' | message.test.ts:L114 + queue.test.ts:L24 | 破坏替代：'notime'→duration=0                  |
| 7   | applies custom zIndex                         | message.test.ts:L88                      | 破坏替代：zIndex 移除→nextZIndex               |
| 8   | renders with slot content                     | message.test.ts:L49                      | 等价                                           |

### 27. FNotification → notification（6 条，C08）

| #   | 旧用例（原文）     | 新定位 / 替代                                | 结论                       |
| --- | ------------------ | -------------------------------------------- | -------------------------- |
| 1   | mount with default | notification.test.ts:L23 + queue.test.ts:L15 | 等价                       |
| 2   | type variants      | notification.test.ts:L32                     | 改名：error→danger         |
| 3   | title and message  | notification.test.ts:L23                     | 改名：message 字段→content |
| 4   | position variants  | notification.test.ts:L111                    | 等价（四象限独立堆叠）     |
| 5   | show close button  | notification.test.ts:L45                     | 等价                       |
| 6   | close event        | notification.test.ts:L55                     | 等价                       |

### 28. FTable → table（21 条，C09）

| #   | 旧用例（原文）        | 新定位 / 替代                   | 结论                                      |
| --- | --------------------- | ------------------------------- | ----------------------------------------- |
| 1   | mount with default    | table.test.ts:L44               | 等价                                      |
| 2   | render data           | table.test.ts:L52               | 等价                                      |
| 3   | render columns        | table.test.ts:L58               | 等价                                      |
| 4   | size classes          | table.test.ts:L68               | 改名：small/large→sm/lg                   |
| 5   | stripe mode           | table.test.ts:L77               | 改名：f-table--stripe→is-striped          |
| 6   | border mode           | table.test.ts:L83               | 改名：f-table--border→is-bordered         |
| 7   | fit mode              | table.test.ts:L89               | 改名：f-table--fit→is-fit                 |
| 8   | highlight current row | table.test.ts:L95               | 等价                                      |
| 9   | sortable column       | table.test.ts:L109 + e2e c09:L7 | 等价（+aria-sort）                        |
| 10  | cell align            | table.test.ts:L180              | 等价                                      |
| 11  | empty data            | table.test.ts:L194              | 等价                                      |
| 12  | custom empty text     | table.test.ts:L204              | 等价                                      |
| 13  | hide header           | table.test.ts:L210              | 等价                                      |
| 14  | maxHeight             | table.test.ts:L216              | 等价（+height）                           |
| 15  | row click event       | table.test.ts:L224              | 等价                                      |
| 16  | row dblclick event    | table.test.ts:L235              | 等价                                      |
| 17  | cell click event      | table.test.ts:L246              | 等价                                      |
| 18  | header click event    | table.test.ts:L259              | 等价                                      |
| 19  | custom cell slot      | table.test.ts:L270              | 改名：cell 插槽→default 插槽              |
| 20  | custom header slot    | table.test.ts:L289              | 等价                                      |
| 21  | expose methods        | table.test.ts:L304              | 破坏替代：expose sort 不 emit（行为取舍） |

### 29. FPagination → pagination（16 条，C09）

| #   | 旧用例（原文）         | 新定位 / 替代           | 结论                                         |
| --- | ---------------------- | ----------------------- | -------------------------------------------- |
| 1   | mount with default     | pagination.test.ts:L22  | 改名：medium→md                              |
| 2   | total display          | pagination.test.ts:L30  | 等价                                         |
| 3   | page count calculation | pagination.test.ts:L38  | 等价                                         |
| 4   | current page           | pagination.test.ts:L46  | 改名：__item--active→is-active               |
| 5   | prev button            | pagination.test.ts:L54  | 等价                                         |
| 6   | next button            | pagination.test.ts:L64  | 等价                                         |
| 7   | page click             | pagination.test.ts:L74  | 等价                                         |
| 8   | size classes           | pagination.test.ts:L85  | 改名：small/large→sm/lg                      |
| 9   | disabled state         | pagination.test.ts:L94  | 改名：f-pagination--disabled→is-disabled     |
| 10  | background mode        | pagination.test.ts:L112 | 改名：f-pagination--background→is-background |
| 11  | page size options      | pagination.test.ts:L118 | 等价                                         |
| 12  | jumper                 | pagination.test.ts:L138 | 等价                                         |
| 13  | custom prev/next slots | pagination.test.ts:L152 | 等价                                         |
| 14  | hide on single page    | pagination.test.ts:L162 | 等价                                         |
| 15  | pager count            | pagination.test.ts:L173 | 等价                                         |
| 16  | expose methods         | pagination.test.ts:L179 | 等价                                         |

### 30. FMenu → menu（7 条，C10）

| #   | 旧用例（原文）     | 新定位 / 替代     | 结论                                         |
| --- | ------------------ | ----------------- | -------------------------------------------- |
| 1   | mount with default | menu.test.ts:L45  | 破坏替代：theme="light" 默认主题类移除       |
| 2   | mode variants      | menu.test.ts:L57  | 等价                                         |
| 3   | theme variants     | menu.test.ts:L63  | 破坏替代：theme prop 移除，明暗由容器决定    |
| 4   | collapse mode      | menu.test.ts:L71  | 等价（+原生 title；collapseTransition 移除） |
| 5   | menu item click    | menu.test.ts:L83  | 破坏替代：select 由 (key,item)→仅 (key)      |
| 6   | submenu toggle     | menu.test.ts:L97  | 等价                                         |
| 7   | disabled item      | menu.test.ts:L115 | 等价（+原生 disabled）                       |

### 31. FTabs → tabs（8 条，C10）

| #   | 旧用例（原文）                                               | 新定位 / 替代                  | 结论                                                                       |
| --- | ------------------------------------------------------------ | ------------------------------ | -------------------------------------------------------------------------- |
| 1   | should render correctly with default props                   | tabs.test.ts:L25               | 等价                                                                       |
| 2   | should activate the first tab by default                     | tabs.test.ts:L37               | 等价                                                                       |
| 3   | should activate the specified tab when activeKey is provided | tabs.test.ts:L49               | 改名：activeKey→modelValue（key→name）                                     |
| 4   | should emit update:activeKey event when tab is clicked       | tabs.test.ts:L61               | 改名：update:activeKey→update:modelValue                                   |
| 5   | should emit tabClick event when tab is clicked               | tabs.test.ts:L76               | 改名：tabClick→tab-click                                                   |
| 6   | should render scrollable tabs when scrollable prop is true   | tabs.test.ts:L86               | 等价                                                                       |
| 7   | should handle keydown events correctly                       | tabs.test.ts:L92 + e2e c10:L32 | 等价（扩展 Home/End/Delete）                                               |
| 8   | should handle tabs without keys correctly                    | tabs.test.ts:L110              | 破坏替代：key 移除以 name 标识；default→line、border-card/tabPosition 移除 |

### 32. FBreadcrumb → breadcrumb（5 条，C10）

| #   | 旧用例（原文）     | 新定位 / 替代          | 结论                                        |
| --- | ------------------ | ---------------------- | ------------------------------------------- |
| 1   | mount with default | breadcrumb.test.ts:L23 | 等价                                        |
| 2   | custom separator   | breadcrumb.test.ts:L34 | 等价                                        |
| 3   | item click         | breadcrumb.test.ts:L46 | 等价                                        |
| 4   | disabled item      | breadcrumb.test.ts:L57 | 等价                                        |
| 5   | item slot          | breadcrumb.test.ts:L72 | 破坏替代：separatorIcon 移除→separator 插槽 |

### 33. FSelect → select（13 条，C11 合并后已复核落定）

旧用例原文 `FSelect/__tests__/select.test.ts:L26-213`；新单测
`select/__tests__/select.test.ts`（666 行，含旧用例 1-13 逐条对照标注）；
e2e `tests/e2e/components/c11.spec.ts`。旧用例经 `wrapper.vm` 内部方法驱动
（selectOption/handleClear/removeTag/navigateOptions），新单测全部改为真实
DOM 点击/键盘/焦点事件，断言强于旧用例。

| #   | 旧用例（原文）             | 新定位 / 替代                                                                       | 结论                                                                         |
| --- | -------------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 1   | mount with default         | select.test.ts:L79 根节点 + md 尺寸档 + 占位「请选择」                              | 改名：medium→md、f-select→fit-select（BEM）                                  |
| 2   | v-model updates (single)   | select.test.ts:L89 真实点击选项 update+change+关闭；e2e c11.spec.ts:L7              | 等价（vm.selectOption→真实点击，增强）                                       |
| 3   | v-model updates (multiple) | select.test.ts:L106 逐次追加且浮层保持打开；e2e c11.spec.ts:L114                    | 等价（增强）                                                                 |
| 4   | size classes               | select.test.ts:L130 sm/lg；e2e c11.spec.ts:L106-108 三档                            | 改名：small/large→sm/lg                                                      |
| 5   | disabled state             | select.test.ts:L139 is-disabled+aria-disabled+点击不展开                            | 等价（增强：类断言→行为断言）                                                |
| 6   | clearable                  | select.test.ts:L149 悬停显示清空按钮，点击 clear+置空+change                        | 破坏替代：清空按钮常驻→悬停显示（旧 index.vue:L186 showClear 无 hover 条件） |
| 7   | filterable                 | select.test.ts:L177 输入框存在+真实过滤+无匹配提示；e2e c11.spec.ts:L148（场景 4）  | 等价（增强：存在性→真实过滤）                                                |
| 8   | remove tag (multiple)      | select.test.ts:L321 点击标签关闭按钮 update+remove-tag                              | 等价（vm.removeTag→真实点击，增强）                                          |
| 9   | multiple limit             | select.test.ts:L335 超限不截断+阻止新增+已选可取消；e2e c11.spec.ts:L133-145        | 等价（增强：旧仅断言不截断）                                                 |
| 10  | disabled option            | select.test.ts:L355 点击不更新+aria-disabled                                        | 等价（增强）                                                                 |
| 11  | grouped options            | select.test.ts:L369 分组标题不可选+子选项可选中；L394 分组过滤                      | 等价（vm 状态→DOM 语义，增强）                                               |
| 12  | keyboard navigation        | select.test.ts:L412 Arrow/Enter/Esc + L437 Home/End 循环跳禁用；e2e c11.spec.ts:L34 | 等价（vm.navigateOptions→真实键盘，增强）                                    |
| 13  | focus and blur events      | select.test.ts:L476 FocusEvent focus/blur                                           | 等价                                                                         |

### 34. FCodeBlock → code-block（4 条，C11 合并后已复核落定）

旧用例原文 `FCodeBlock/__tests__/codeblock.test.ts:L36-101`（shiki mock）；
新单测 `code-block/__tests__/code-block.test.ts`（自研 highlight tokenizer，
无 shiki 依赖）；e2e `c11.spec.ts:L269/L297`。

| #   | 旧用例（原文）                     | 新定位 / 替代                                                              | 结论                                                                                    |
| --- | ---------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 1   | mount 能渲染默认标题与语言         | code-block.test.ts:L41 默认标题「代码示例」/js + 原文可见                  | 等价（类名 codeBox→fit-code-block BEM）                                                 |
| 2   | 接受 title、lang、theme 并正确渲染 | code-block.test.ts:L50 title/language 渲染 + L57 根节点不再输出 data-theme | 破坏替代：lang→language 改名 + theme prop 移除（主题由祖先 data-fit-theme 驱动，见 #4） |
| 3   | 语言切换不报错                     | code-block.test.ts:L61 language 切换标签更新且原文保留                     | 改名：lang→language                                                                     |
| 4   | 主题切换不报错                     | code-block.test.ts:L69 主题随 data-fit-theme 明暗切换                      | 破坏替代：theme prop→环境主题（旧 data-theme 属性→祖先 data-fit-theme）                 |

---

## 三、与任务报告不一致处（差异清单）

1. **C01 无迁移对照表**：C01-report.md 未提供逐条对照表，且未记录 button
   `circle`/`round`/`link` 与 icon `color`/`spin` 的破坏性移除。Q01 自建 22 条映射
   （§二.1-3）并补记移除说明；icon currentColor 继承原无替代测试，Q01 已在
   e2e gallery.spec.ts:L75-79 补断言闭环。
2. **C04 旧用例名为转述非原文**：如 FCheckbox#1 报告写「renders checkbox」，
   实为「should render correctly」；#4「emits change on click」实为
   「should emit update:modelValue event when clicked」；#6「keyboard enter」实为
   「should respond to keyboard events」；#7「accessibility role/aria-checked」实为
   「should have correct aria attributes」。语义一致、无覆盖缺口，本矩阵以原文为准。
3. **C11 无报告（已消除）**：首轮审计时 C11 未合并、无报告，17 条曾标
   「待 C11 合并复核」。C11 合并后（merge `829c518`，C11-report.md 已在库）
   本轮已逐条落定（§二.33/34）；Form×Input×Select 集成场景 Select 部分已接线
   （form-input.spec.ts「场景 4」用例）。
4. **核验为实（非差异）**：C05 input#24 旧 prop 确为小写 `describedby`
   （旧 input.test.ts:L247）；C02 progress#5 strokeWidth 断言真实存在
   （progress.test.ts:L139-142）。

## 四、缺口与破坏性变更汇总（供 R01 消费）

- **G-1（已闭环）**：FitIcon currentColor 继承无替代测试 → Q01 补 e2e 断言
  （gallery.spec.ts:L75-79）。
- **G-2（文档级，纯移除）**：button `circle`/`round`/`link`、icon `spin`、
  divider `content` prop 为纯能力移除，无替代 API（圆角走 tokens、链接/文字态走
  variant、加载动画走 FitLoading、分隔文字走默认插槽）。C01/C03 报告未完整记录，
  本矩阵已补；建议 R01 在迁移指南集中披露。
- **O-1（实现观察项，立案交 Lead，不自修）**：form-item.vue `validate(trigger)`
  在无匹配 trigger 规则时把 `internalMessage` 置空，导致 change 触发的错误在 blur
  时被清除并引发布局位移（预存 C04 行为）。form-input.spec 以 `nameInput.blur()`
  规避；建议 Lead 评估是否保留跨 trigger 错误。
- **O-2（环境观察项，立案交 Lead，不自修）**：集成全量首轮 docs-sync.spec.ts:76
  （场景 14）在 webkit-mobile-390 出现 1 次 flaky（重试通过）。trace 网络层实证：
  5335 vitepress preview 对源码 chunk（assets/chunks/basic.BU4rcLp4.js）瞬时
  「Could not connect to server」（netstat 见 ::1 IPv6 TIME_WAIT 残留），
  DemoFrame `?raw` 动态 import 失败进入「源码加载失败+重试」错误态（设计行为），
  整测试重试自愈。非组件缺陷、未放宽断言；apps/docs preview 服务稳定性超出
  Q01 允许路径，留待 Lead 评估（详见 Q01-report.md）。
- **O-3（环境观察项，立案交 Lead，不自修）**：全量 e2e 唯一 flaky——
  firefox-tablet-768 c03.spec.ts:11（Card 点击计数）首跑 beforeEach goto 30s
  超时且 teardown 超时、页面快照为空、首跑墙钟 45.5m（worker 进程饥饿特征），
  重试 6.1s 通过；定向单跑 8 passed（1.0m）无重试。根因为兄弟 worktree 并行
  全量负载（阶段 2 起已知 firefox-tablet fixture-host 高负载观察项），非组件
  缺陷、未放宽断言；建议完整矩阵串行窗口执行（详见 Q01-report.md §5.3）。
- **G-3（C11 破坏性变更，供 R01 披露）**：FitSelect 清空按钮常驻→悬停显示
  （select.test.ts:L149）；FitCodeBlock `lang`→`language` 改名、`theme` prop
  移除（主题由祖先 `data-fit-theme` 驱动，code-block.test.ts:L50/L69）。
- **C11 已闭环**：Select/CodeBlock 17 条已复核落定（§二.33/34）；集成场景
  Select 部分已接线（form-input.spec.ts「场景 4」用例）。
