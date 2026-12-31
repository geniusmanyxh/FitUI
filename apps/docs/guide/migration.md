# 从 1.x 迁移

FitUI 2.0 是一次全面重构：Vue Vapor 渲染、深海青设计系统、基础 / AI 双包拆分。
本页是 1.x → 2.0 的权威迁移入口，覆盖计划 16.3 全部映射项与 **43 个原公开导出**的
逐一迁移结果；用例级审计依据为 Q01 迁移矩阵（332 条旧用例全闭环，见
`docs/superpowers/reports/Q01-migration-matrix.md`，仓库内报告），RC.1 已按当前 HEAD 重新核对
43 导出入口与 332 条测试定位（见 `docs/superpowers/reports/RC-migration-audit.md`，结论与
R01 勘误见[公开导出覆盖核对表](#公开导出覆盖核对表-43-项)）。

::: tip 迁移顺序建议
先完成「[前置条件](#前置条件)」与「[环境升级](#环境升级)」，再按「[包名与导入变更](#包名与导入变更)」
和「[样式契约](#样式契约)」调整依赖与样式引入，随后按「[组件与 API 映射](#组件与-api-映射)」
逐项替换，最后用「[公开导出覆盖核对表](#公开导出覆盖核对表-43-项)」核对是否有遗漏。
可运行的完整示例见 [迁移参考应用](/guide/migration-example)；常见问题与边界见
[常见问题](/guide/faq) 与 [已知限制](/guide/known-limitations)。
:::

## 前置条件

升级到 FitUI 2.0 前，请先确认消费工程满足以下环境门槛（冻结工具链版本来自 ADR-001，
RC.1 实测与兼容矩阵见[已知限制](/guide/known-limitations)）：

| 项目           | 要求 / 冻结参考                           | 说明                                                               |
| -------------- | ----------------------------------------- | ------------------------------------------------------------------ |
| Node.js        | 24+                                       | 冻结工具链参考版本 Node 24（性能基线环境记录 24.12.0）             |
| pnpm           | 10.27.0（冻结参考）                       | 仓库与参考应用使用 pnpm 10.27.0；其他包管理器不在 RC.1 验证范围    |
| Vue            | `^3.6.0-rc.20`（冻结参考 3.6.0-rc.20）    | 需支持 Vapor 模式；Vue 3.6 仍为预发布版本                          |
| 构建工具       | Vite 8.4.5 + `@vitejs/plugin-vue` 6.1.2   | 推荐 Vite 8；冻结工具链版本见 ADR-001                              |
| TypeScript     | 5.9.3（冻结参考）                         | 公开类型在 `strict + skipLibCheck: false` 下自包含                 |
| 模块格式       | 仅 ESM                                    | 包产物无 `require` 条件，CJS `require` 不可用                      |
| 渲染模式       | Vue Vapor                                 | 应用入口 `createVaporApp()`，组件 `<script setup lang="ts" vapor>` |
| 样式与设计系统 | `.fit-*` / `--fit-*` / `[data-fit-theme]` | 由 `.f-*` / `--f-*` / `[data-theme]` 迁移而来（见下方映射）        |

迁移前建议先在分支上完成环境与入口升级，再逐步替换组件 API，避免把构建问题与组件行为问题混在一起排查。

## 环境升级

| 项目     | 1.x       | 2.0            |
| -------- | --------- | -------------- |
| 渲染模式 | VDOM      | Vapor          |
| Vue      | 3.x       | `^3.6.0-rc.20` |
| 构建工具 | 任意      | 推荐 Vite 8    |
| Node.js  | 无强制    | 24+            |
| 模块格式 | CJS + ESM | 仅 ESM         |

应用入口须改用 Vapor 应用，组件一律 `<script setup lang="ts" vapor>`：

```ts
// 1.x
import { createApp } from 'vue'
createApp(App).mount('#app')

// 2.0
import { createVaporApp } from 'vue'
createVaporApp(App).mount('#app')
```

Vapor 组件禁用 Options API、`getCurrentInstance()`、`h()`/VNode、JSX 与
`globalProperties`。既有 VDOM 应用的互操作方案见 [Vapor 指南](/guide/vapor)，
完整约束与常见陷阱见[Vapor 约束与陷阱](#vapor-约束与陷阱)。

::: warning Vue 3.6 预发布说明
Vue 3.6 仍处于预发布阶段，FitUI 2.0 现阶段只交付本地发布候选版本
（版本策略见[更新日志](/changelog/)），正式公开发布由项目负责人另行决定。
:::

## 包名与导入变更

2.0 拆分为两个独立发布、独立版本线的包：

- 基础组件：`@geniusmanyxh/fit-ui`（沿用 1.x 包名，2.0 为主版本升级）
- AI 组件：`@geniusmanyxh/fit-ai`（2.0 新增独立包；1.x 不含 AI 组件）

升级同名基础包（版本策略见[更新日志](/changelog/)）：

```sh
pnpm add @geniusmanyxh/fit-ui
```

需要 AI 组件时另行安装：

```sh
pnpm add @geniusmanyxh/fit-ai
```

`@geniusmanyxh/fit-ai` 独立于核心包：没有对 `@geniusmanyxh/fit-ui` 的运行时依赖，
仅以**可选 peerDependency** 声明兼容的 Core 版本范围（仓库内 `workspace:^`，打包发布时
改写为对应 `^2.0.0-*` 范围；`peerDependenciesMeta.optional`）。两个包均声明
`vue: ^3.6.0-rc.20` peer；内部包 `@fit-internal/*` 不发布，消费侧无需也无法安装。

导入对照：

```ts
// 1.x：单包 + CJS 仍可用
const { FButton, FModal } = require('@geniusmanyxh/fit-ui')

// 2.0：仅 ESM，按包名与组件子路径导入
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitDialog } from '@geniusmanyxh/fit-ui/dialog'
import { FitAiChat } from '@geniusmanyxh/fit-ai/chat'
```

1.x 也支持包根 ESM 写法：`import { FButton, FModal } from '@geniusmanyxh/fit-ui'`（配合
1.x 样式 `@geniusmanyxh/fit-ui/style.css`）；2.0 根入口是纯 JS（不自动引入任何 CSS），
命名导入须配合 `import '@geniusmanyxh/fit-ui/style'`，或改用组件子路径按需导入。

## 样式契约

2.0 提供五种样式引入方式，按场景选择其一即可（详见[安装](/guide/installation)与
[基础组件安装](/components/installation)、[AI 组件安装](/ai/installation)）：

| 使用方式                                          | 样式行为                                 | 定位     |
| ------------------------------------------------- | ---------------------------------------- | -------- |
| 组件子路径（如 `@geniusmanyxh/fit-ui/button`）    | 自动加载公共主题、自身及依赖组件样式     | 默认推荐 |
| Vapor 自动导入插件（`@geniusmanyxh/fit-ui/vite`） | 自动注入组件导入并关联对应及依赖组件样式 | 推荐     |
| 包根命名导入 + `@geniusmanyxh/fit-ui/style`       | 全量样式（根入口本身为纯 JS）            | 手动导入 |
| `@geniusmanyxh/fit-ui/full`                       | 全量注册 + 全量样式                      | 全量安装 |
| `@geniusmanyxh/fit-ui/theme`                      | 仅公共主题令牌，不含任何组件样式         | 主题定制 |

按需子路径与自动导入插件是默认推荐方式，组合组件会自动带上依赖组件样式（如 `FitTable`
自动加载 `FitCheckbox` / `FitEmpty` / `FitLoading`，`FitDialog` / `FitDrawer` 自动加载
`FitButton`，`FitInput` 自动加载 `FitIcon`；`FitAiChat` 自动加载 `FitAiBubbleList` /
`FitAiBubble` / `FitAiMarkdown` / `FitAiSender` / `FitAiPrompts`）：

```ts
import { FitButton } from '@geniusmanyxh/fit-ui/button'
```

Vapor 自动导入插件配置（Vapor 应用必须使用包内源码级插件；`unplugin-vue-components`
对 Vapor codegen 不兼容，Resolver 仅限 VDOM 消费侧）：

```ts
// vite.config.ts
import vue from '@vitejs/plugin-vue'
import fitVapor from '@geniusmanyxh/fit-ui/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue(), fitVapor()],
})
```

根入口命名导入时需显式引入全量样式：

```ts
import { FitButton } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

`@geniusmanyxh/fit-ui/theme` 仅包含公共主题令牌，用于主题定制，不包含组件样式：

```ts
import '@geniusmanyxh/fit-ui/theme'
```

样式契约要点：

- 根入口（`.`）只导出 JS 值，不自动注入样式；全量样式入口为精确的 `@geniusmanyxh/fit-ui/style`
  （不是 1.x 的 `style.css`）。
- 组件子路径（`./<dir>`）自动关联公共主题、自身与依赖组件样式；`./<dir>/style.css` 子路径同样存在。
- 同时使用子路径与 `/style`（或 `/full`）会重复注入全量样式，不会导致样式失效，但会增加 CSS 体积；
  请按项目需要选择一种契约。
- AI 包遵循同一契约：子路径自动样式、根入口配合 `@geniusmanyxh/fit-ai/style`、`/theme` 仅令牌。
- `sideEffects` 白名单包含 `**/*.css` 与样式入口，确保打包器保留样式副作用且不误摇树。

## 组件与 API 映射

计划 16.3 权威映射表（14 项）：

| 旧版             | 新版                |
| ---------------- | ------------------- |
| `FButton`        | `FitButton`         |
| `FModal`         | `FitDialog`         |
| `FToolTip`       | `FitTooltip`        |
| `type="primary"` | `color="primary"`   |
| `plain`          | `variant="outline"` |
| `text`           | `variant="text"`    |
| `size="small"`   | `size="sm"`         |
| `size="medium"`  | `size="md"`         |
| `size="large"`   | `size="lg"`         |
| `.f-*`           | `.fit-*`            |
| `--f-*`          | `--fit-*`           |
| 普通 Vue 应用    | Vue 3.6 Vapor 应用  |
| CJS Require      | ESM Import          |
| 手动全局样式     | 组件自动样式关联    |

以下逐项展开代码对照。

### 组件改名：`FButton` → `FitButton`（含全部 43 个导出）

规则：`F*` → `Fit*`。43 个原公开导出逐一结果见下方
[公开导出覆盖核对表](#公开导出覆盖核对表-43-项)。

```vue
<!-- 1.x -->
<FButton type="primary">确定</FButton>

<!-- 2.0 -->
<FitButton color="primary">确定</FitButton>
```

### 特例改名：`FModal` → `FitDialog`

除改名外，显隐控制由 `v-model` 改为 `v-model:open`，新增 `close(reason)` 事件
（close-button / overlay / escape / confirm / cancel 五种），面板具备
`role="dialog"` 与焦点圈定：

```vue
<!-- 1.x -->
<FModal v-model="show" title="标题">内容</FModal>

<!-- 2.0 -->
<FitDialog v-model:open="show" title="标题">内容</FitDialog>
```

### 特例改名：`FToolTip` → `FitTooltip`

除改名外，`position` → `placement`，默认方位 `left` → `top`；`mode`/`zIndex`/
`rawContent` 等移除（暗色经嵌套 `FitConfigProvider` 主题继承，content 仅纯文本）：

```vue
<!-- 1.x -->
<FToolTip content="提示" position="right" />

<!-- 2.0 -->
<FitTooltip content="提示" placement="right" />
```

### 语义色：`type="primary"` → `color="primary"`

FitButton / FitTag / FitBadge 的 `type` 改名 `color`，色值词表统一为
`primary / neutral / success / warning / danger / info`
（`default` → `neutral`、`error` → `danger`、`warn` → `warning`）。
FitAlert / FitResult / FitMessage / FitNotification 保留 `type`/`status` 属性名，
但色值同样改词表：

```vue
<!-- 1.x -->
<FButton type="primary">主按钮</FButton>
<FTag type="default">标签</FTag>
<FAlert type="error" />

<!-- 2.0 -->
<FitButton color="primary">主按钮</FitButton>
<FitTag color="neutral">标签</FitTag>
<FitAlert type="danger" />
```

### 视觉变体：`plain` → `variant="outline"`

`variant` 词表：`solid / outline / soft / ghost / text`。
FitTag 的 `mode`（dark/light/plain）同样并入 `variant`（solid/soft/outline）：

```vue
<!-- 1.x -->
<FButton plain>朴素按钮</FButton>
<FTag mode="dark">标签</FTag>

<!-- 2.0 -->
<FitButton variant="outline">朴素按钮</FitButton>
<FitTag variant="solid">标签</FitTag>
```

### 视觉变体：`text` → `variant="text"`

`link` prop 一并移除，链接态统一走 `variant="text"` 或 `variant="ghost"`：

```vue
<!-- 1.x -->
<FButton text>文字按钮</FButton>
<FButton link>链接按钮</FButton>

<!-- 2.0 -->
<FitButton variant="text">文字按钮</FitButton>
<FitButton variant="ghost">链接按钮</FitButton>
```

### 尺寸词表：`small / medium / large` → `sm / md / lg`

三档对应 28 / 36 / 44px，默认 `md`；FitTag 的 `mini`/`small` 并入 `sm`：

```vue
<!-- 1.x -->
<FButton size="small" />
<FButton size="medium" />
<FButton size="large" />
<FTag size="mini" />

<!-- 2.0 -->
<FitButton size="sm" />
<FitButton size="md" />
<FitButton size="lg" />
<FitTag size="sm" />
```

### 类名前缀：`.f-*` → `.fit-*`

BEM 命名，状态类统一 `is-*`。样式覆盖、测试选择器、事件委托须同步替换：

```css
/* 1.x */
.f-button { … }
.f-table--stripe { … }
.f-pagination--disabled { … }

/* 2.0 */
.fit-button { … }
.fit-table.is-striped { … }
.fit-pagination.is-disabled { … }
```

### CSS 变量前缀：`--f-*` → `--fit-*`

深海青设计令牌，组件只消费语义变量；明暗切换属性由 `[data-theme]` 改为
`[data-fit-theme]`（见 [ConfigProvider 与主题迁移](#configprovider-与主题迁移)）：

```css
/* 1.x */
:root { --f-color-primary: #409eff; }
[data-theme='dark'] { … }

/* 2.0 */
:root { --fit-color-primary: #0e7490; }
[data-fit-theme='dark'] { … }
```

### 普通 Vue 应用 → Vue 3.6 Vapor 应用

见[环境升级](#环境升级)与 [Vapor 指南](/guide/vapor)：`createVaporApp` 入口 +
`<script setup lang="ts" vapor>` 组件；VDOM 互操作经 `createAssetComponent` 等
官方桥接能力（指南内有完整示例）。

### CJS Require → ESM Import

包产物仅 ESM（exports 无 `require` 条件），`require('@geniusmanyxh/fit-ui')` 不可用：

```ts
// 1.x
const { FButton } = require('@geniusmanyxh/fit-ui')

// 2.0
import { FitButton } from '@geniusmanyxh/fit-ui/button'
```

### 手动全局样式 → 组件自动样式关联

不再需要手动引入 1.x 的全量 `style.css`；组件子路径入口自动关联公共主题、自身及依赖组件样式
（完整契约见[样式契约](#样式契约)）：

```ts
// 1.x
import '@geniusmanyxh/fit-ui/style.css'

// 2.0：子路径按需，自动加载主题、自身及依赖组件样式
import { FitButton } from '@geniusmanyxh/fit-ui/button'
```

根入口命名导入时需显式引入全量样式：

```ts
import { FitButton } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'
```

`@geniusmanyxh/fit-ui/theme` 仅包含公共主题令牌，用于主题定制，不包含组件样式。

### 全局反馈 API：Message / Notification / Loading

隐式 `createApp` 挂载改为显式宿主组件 + 队列驱动；入参字段与词表同步更新：

```ts
// 1.x
message({ msg: 'hi', duration: 'notime' })
notify({ title: 't', message: 'm' })
app.directive('loading', FLoading)

// 2.0：Provider 子树内先挂 <FitMessageHost /> / <FitNotificationHost />
const { success } = useMessage()
success({ content: 'hi', duration: 0 }) // 0 = 不自动关闭
const { notify } = useNotification()
notify({ title: 't', content: 'm' })
// Loading 函数指令：业务模板仍写 v-loading="busy"，全屏 v-loading.fullscreen
import { vLoading } from '@geniusmanyxh/fit-ui/loading'
```

`dangerouslyUseHTMLString`/`appendTo`/`zIndex`/`offset` 等移除：content 纯文本
（富文本走 FitMessage 默认插槽）、固定 Teleport body、`nextZIndex()` 统一分配、
同 type+content 经 `grouping` 合并计数。

## 公开导出覆盖核对表（43 项）

1.x `components.ts` 的 43 个公开导出在 2.0 **全部有对应导出并完成改名映射**，无静默移除；
其中 2 个特例改名（FModal→FitDialog、FToolTip→FitTooltip）。RC.1 重核
（`docs/superpowers/reports/RC-migration-audit.md` §二）结论：

- **43 导出分类：等价 4 / 改名 0 / 破坏替代 39 / 移除 0**。等价项仅做 `F*→Fit*` 前缀与全局约定
  改名（`FitButtonGroup`、`FitTextarea`、`FitCard`、`FitEmpty`），其余 39 项存在 prop/event/slot
  移除或行为语义变化，需按 R01 破坏性变更指引替代。
- **332 条旧测试闭环（35 个旧测试文件）**：等价 241 / 改名 50 / 破坏替代 41；329 条有当前测试定位，
  3 条为纯能力移除无替代测试（`icon#3 spin`、`button#5 circle`、`button#13 round`）。
- 43 个新导出全部位于 RC.1 冻结基线（`docs/superpowers/api/public-api-freeze.json`）与包导出子路径中；
  R03 包审计（ui 41 组件 / 89 子路径、ai 14 组件 / 35 子路径）无修复项。
- 表内「RC 审计分类」为 API 兼容性归类；「关键破坏项与迁移要点」编号对应
  `docs/superpowers/reports/R01-breaking-changes.md`（仓库内报告）。

<div id="r01-export-coverage">

| #   | 旧导出          | 新导出            | RC 审计分类 | 关键破坏项与迁移要点                                                                                                                                                                                                               |
| --- | --------------- | ----------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | FButton         | FitButton         | 破坏替代    | BC-09~13：type→color、plain/text→variant、nativeType→type、size sm/md/lg；circle/round/link 移除（圆角走 tokens、图标按钮用 #icon 插槽、链接态 variant）                                                                           |
| 2   | FButtonGroup    | FitButtonGroup    | 等价        | 仅前缀/类名改名；新增可选 size/color/variant/disabled 上下文透传（向后兼容）                                                                                                                                                       |
| 3   | FIcon           | FitIcon           | 破坏替代    | BC-14~16：字符串图标名→FitIconData 对象或 registerIcons；`<i>`→`<svg>`；color 移除（currentColor 继承）、spin 移除（用 FitLoading/按钮 loading）                                                                                   |
| 4   | FTag            | FitTag            | 破坏替代    | BC-09/10/11/18/19：type→color、mode→variant、size sm/md/lg、自定义色→customColor、label 插槽→default；bgColor/textColor/borderColor/close 插槽移除                                                                                 |
| 5   | FBadge          | FitBadge          | 破坏替代    | BC-10/21/22：type→color、dot→isDot；offset/badgeClass/badgeStyle/showZero/自定义底色 color 移除；max 仅数值生效（字符串原样显示）                                                                                                  |
| 6   | FAvatar         | FitAvatar         | 破坏替代    | BC-09/20：icon 字符串→FitIconData 对象；gap 移除；size sm/md/lg                                                                                                                                                                    |
| 7   | FDivider        | FitDivider        | 破坏替代    | BC-17：content prop 移除（文字改默认插槽）、borderStyle→lineStyle                                                                                                                                                                  |
| 8   | FProgress       | FitProgress       | 破坏替代    | BC-23：dashboard 简化为 270° 弧（无刻度/指针）、textInside 受 showText 约束、默认轨道色改 var(--fit-color-border)；status error 保留 exception                                                                                     |
| 9   | FInput          | FitInput          | 破坏替代    | BC-09/31/32：type="textarea" 移除→FitTextarea；invalid→status、describedby→describedBy；图标 props 收 FitIconData/插槽                                                                                                             |
| 10  | FInputNumber    | FitInputNumber    | 破坏替代    | BC-09/33：controlsPosition="right" 渲染上下双按钮、change 仅值变化触发、清空 oldValue 修正                                                                                                                                         |
| 11  | FTextarea       | FitTextarea       | 等价        | 仅前缀/类名与全局尺寸词表 sm/md/lg 改名；maxlength/minlength 保持原生绑定（BC-34 已撤销）；新增 status/describedBy 等可选能力                                                                                                      |
| 12  | FSelect         | FitSelect         | 破坏替代    | BC-57/58：clearable 悬停/聚焦显示；remoteMethod/allowCreate/collapseTags 等移除（C14 重新提供 remote/loading/error/retry/virtual/maxTagCount；未知值回退 String(value)）；placement 收敛 FitPlacement                              |
| 13  | FCheckbox       | FitCheckbox       | 破坏替代    | BC-26：ARIA 语义移至视觉隐藏原生 input（Space 原生、Enter 组件补齐）；size sm/md/lg；新增 readonly/status                                                                                                                          |
| 14  | FCheckboxGroup  | FitCheckboxGroup  | 破坏替代    | BC-26/09：子项 ARIA 移至原生 input、size sm/md/lg；旧 label（aria-label）/validateEvent props 移除（用 aria-label 属性或外部标签）                                                                                                 |
| 15  | FRadio          | FitRadio          | 破坏替代    | BC-26：ARIA 语义移至视觉隐藏原生 radio（方向键原生组内切换）；size sm/md/lg；新增 readonly/status                                                                                                                                  |
| 16  | FRadioGroup     | FitRadioGroup     | 破坏替代    | BC-26/09：子项 ARIA 移至原生 input、size sm/md/lg；旧 label（aria-label）/validateEvent props 移除                                                                                                                                 |
| 17  | FSwitch         | FitSwitch         | 破坏替代    | BC-27：根 div→原生 button role=switch（Space/Enter 原生语义）；size sm/md/lg                                                                                                                                                       |
| 18  | FForm           | FitForm           | 破坏替代    | BC-28/29/30：resetFields 恢复注册时快照（不删 model 键）、根新增 novalidate、校验规则 enum/hex 移除与 number min/max 数值比较；新增 readonly/validateField/clearValidate/resetFields/scrollToField                                 |
| 19  | FFormItem       | FitFormItem       | 破坏替代    | BC-28/29：resetField 恢复快照；label for 仅显式传入才渲染；新增 readonly/error 插槽/role=alert                                                                                                                                     |
| 20  | FTable          | FitTable          | 破坏替代    | BC-47/48/49：cell 插槽→default；rowKey 收紧（默认身份键+告警）；expose sort/clearSort 不 emit sort（C12 起状态变化发 sort-change）；selection-change 集合相等跳过；新增 remoteSort/selectedRowKeys/tree/virtual/fixed/resizable 等 |
| 21  | FCard           | FitCard           | 等价        | 仅前缀/类名改名；新增 hoverable/extra/cover/footer 等可选能力（bodyStyle 类型收窄为 Record<string,string>）                                                                                                                        |
| 22  | FPagination     | FitPagination     | 破坏替代    | BC-49：pageCount 生效、layout 顺序渲染、jumper 非法输入钳制；size sm/md/lg、状态类 is-*                                                                                                                                            |
| 23  | FEmpty          | FitEmpty          | 等价        | 仅前缀/类名改名；description/image/imageSize/插槽/click 语义保持（默认文案走语言字典，zh-CN 仍「暂无数据」）                                                                                                                       |
| 24  | FSkeleton       | FitSkeleton       | 破坏替代    | BC-25：type="custom" 渲染默认插槽、type="image" 头像+单图片占位；Item 变体尺寸走 tokens                                                                                                                                            |
| 25  | FSkeletonItem   | FitSkeletonItem   | 破坏替代    | BC-25：p/h3/h1/caption 尺寸与宽度走 tokens（p 16px、宽 100%）                                                                                                                                                                      |
| 26  | FCodeBlock      | FitCodeBlock      | 破坏替代    | BC-59/60：lang→language、theme prop 移除（祖先 data-fit-theme 驱动）、showCode/全屏移除；自研 tokenizer（span 插值，无 shiki/v-html）                                                                                              |
| 27  | FMenu           | FitMenu           | 破坏替代    | BC-50~53：theme/自定义色/router/ellipsis/collapseTransition 移除；defaultActive→modelValue、select 仅 (key)、icon 字符串→FitIconData；项根改原生 button                                                                            |
| 28  | FTabs           | FitTabs           | 破坏替代    | BC-54/55：activeKey→modelValue、TabPane key→name、tabClick→tab-click、tab-change→change；type default→line、border-card/tabPosition 移除                                                                                           |
| 29  | FTabPane        | FitTabPane        | 破坏替代    | BC-54/55：key→name（name 必填唯一）、标签根原生 button role=tab；border-card/tabPosition 移除                                                                                                                                      |
| 30  | FBreadcrumb     | FitBreadcrumb     | 破坏替代    | BC-56：separatorIcon 移除→separator 插槽；全局 Router 访问移除→可选 router prop 注入（无 router 时 to 对象降级文本）                                                                                                               |
| 31  | FBreadcrumbItem | FitBreadcrumbItem | 破坏替代    | BC-56 + 路由注入：to 对象导航需在 FitBreadcrumb 传 router prop；新增 label prop，默认插槽保留                                                                                                                                      |
| 32  | FDropdown       | FitDropdown       | 破坏替代    | BC-41/42：default 插槽→menu 插槽+FitDropdownItem；defaultOpen→v-model:open；默认 trigger hover→click、teleport 默认 true；visible-change 等移除；ARIA listbox→menu                                                                 |
| 33  | FDropdownMenu   | FitDropdownMenu   | 破坏替代    | BC-41：改为 FitDropdown 内 menu 插槽子组件（无 id/placement/maxHeight/popperClass/menuWidth props），role=menu                                                                                                                     |
| 34  | FDropdownItem   | FitDropdownItem   | 破坏替代    | BC-41/42：作为 FitDropdownItem 置于 FitDropdownMenu 内；icon prop 移除；command/disabled/divided 保留                                                                                                                              |
| 35  | FAlert          | FitAlert          | 破坏替代    | BC-10/61：type error→danger；icon 字符串→FitIconData；默认 type=info                                                                                                                                                               |
| 36  | FMessage        | FitMessage        | 破坏替代    | BC-43~46：宿主化（Provider 内挂 FitMessageHost + useMessage）；msg→content、duration 'notime'→0、default→info/warn→warning/error→danger；dangerouslyUseHTMLString/appendTo/zIndex/offset/icon 字符串移除，grouping 合并            |
| 37  | FNotification   | FitNotification   | 破坏替代    | BC-43/44/46：宿主化（FitNotificationHost + useNotification）；message 字段→content、error→danger；visible 受控/zIndex/offset 等移除，四象限独立堆叠                                                                                |
| 38  | FLoading        | FitLoading        | 破坏替代    | BC-37：size sm/md/lg；组件新增 loading prop，target/background/customClass 移除；指令改 vLoading 函数指令（background/customClass/target 移除，全屏 .fullscreen）                                                                  |
| 39  | FModal          | FitDialog         | 破坏替代    | 特例改名；BC-35：modelValue→v-model:open，新增 close(reason)（close-button/overlay/escape/confirm/cancel），role=dialog 与焦点圈定                                                                                                 |
| 40  | FDrawer         | FitDrawer         | 破坏替代    | BC-36：visible→v-model:open；size small/large→sm/lg；新增 close(reason) 与焦点圈定                                                                                                                                                 |
| 41  | FPopover        | FitPopover        | 破坏替代    | BC-40：visible→v-model:open、showAfter/hideAfter→delay；transition/popperClass/popperStyle/persistent/tabindex 移除；新增 open/close(reason)                                                                                       |
| 42  | FToolTip        | FitTooltip        | 破坏替代    | 特例改名；BC-38/39：position→placement（默认 top）、mode/modeTextColor/modeBgColor/zIndex/rawContent/maxWidth/popperClass/persistent 移除（暗色走 ConfigProvider，z-index 走 nextZIndex）                                          |
| 43  | FResult         | FitResult         | 破坏替代    | BC-24：status error→danger（404/500 移除）；icon 字符串→FitIconData                                                                                                                                                                |

</div>

### 2.0 新增导出（17 项）与 Beta.1 新增组件

当前 `packages/ui/src/index.ts` 共 60 个公开值导出 = 43 个旧映射 + **17 个 2.0 新增导出**：
`FitConfigProvider`、`FitDatePicker`、`FitDateRangePicker`、`FitTimePicker`、`FitUpload`、
`FitSpace`、`FitGrid`、`FitGridItem`、`FitMenuItem`、`FitSubMenu`、`FitMessageHost`、`useMessage`、
`FitNotificationHost`、`useNotification`、`vLoading`、`registerIcons`、`getRegisteredIcon`。

其中 Beta.1（B01–B06）新增 7 个基础组件导出 / 6 个组件目录：`FitDatePicker`、
`FitDateRangePicker`、`FitTimePicker`、`FitUpload`、`FitSpace`、`FitGrid` / `FitGridItem`
（对应 `date-picker`、`date-range-picker`、`time-picker`、`upload`、`space`、`grid` 子路径）；
Beta.2（C12–C14）为 `FitTable` / `FitForm` / `FitSelect` 增加大量默认关闭或增量的
props / events / slots / exposes（详见[更新日志](/changelog/)），未新增 1.x → 2.0 破坏性编号。

AI 侧为 14 个 `FitAi*` 组件（`FitAiActions`、`FitAiAttachments`、`FitAiBubble`、`FitAiBubbleList`、
`FitAiChat`、`FitAiConversations`、`FitAiMarkdown`、`FitAiPrompts`、`FitAiSender`、`FitAiSources`、
`FitAiSuggestion`、`FitAiThinking`、`FitAiToolCall`、`FitAiWelcome`）与 `FitAiConfigProvider`
（共 15 个组件导出），见 [AI 组件](/ai/)。

### RC.1 核对结论与 R01 勘误

RC.1 迁移核对（`docs/superpowers/reports/RC-migration-audit.md` §五）对 R01 报告提出以下勘误与补充。
R01 原文不回写，**以本节与 RC 核对报告为准**：

1. **BC-58 Select 移除清单已过时（C14 增量）**：`remote` 与 `loading` 已由 C14 以新语义重新提供——
   `remote` 启用内嵌搜索输入并关闭本地过滤（输入变化发 `search(query)`，IME 组合期间不发出），
   `loading` 展示远程加载态；仍移除的是 `remoteMethod` / `allowCreate` / `collapseTags` /
   `collapseTagsTooltip` / `maxCollapseTags` / `reserveKeyword` / `defaultFirstOption` / `popperClass` /
   `tagType` 共 9 项。C14 另新增 `readonly` / `error` / `errorText` / `virtual` / `optionHeight` /
   `maxTagCount`、`search` / `retry` 事件与 `option` / `selected` / `empty` / `error` 插槽。
2. **BC-48 Table `expose sort` 的「旧行为」描述不准确**：1.x 的 `table.sort(...)` expose 仅设置
   `currentSort`，本就不 emit `sort`（仅表头点击 emit `sort`）；因此对应旧用例改判等价。
   C12 新增 `sort-change`（expose `sort` / `clearSort` 状态变化时发出，仍不 emit `sort`）。
   BC-48 的 `rowKey` 收紧与 `selection-change` 集合相等跳过 emit 仍有效。
3. **BC-23 Progress 来源行勘误**：BC-23 引用矩阵 §二.7#3/#10；#10（custom background color）经核对为
   等价（旧用例测自定义 backgroundColor 透传），默认轨道色变更未被旧用例覆盖；BC-23 的 dashboard
   简化（#3）与 `textInside` 受 `showText` 约束（#6）仍有效。
4. **BC-54/55 Tabs 来源行勘误**：BC-55 引用矩阵 §二.31#8；#8（tabs without keys）经核对为等价
   （旧用例本就无 key、用 name 标识），`default→line` / `border-card` / `tabPosition` 移除未被旧用例
   覆盖；BC-54 的 `activeKey→modelValue`、`tabClick→tab-click`、`key→name` 仍有效。
5. **BC-56 Breadcrumb 来源行勘误 + 漏列项**：BC-56 引用矩阵 §二.32#5；#5（item slot）经核对为等价
   （作用域插槽保留），`separatorIcon` 移除未被旧用例覆盖。另：旧 `FBreadcrumbItem` 经
   `globalProperties.$router` 做程序化导航，2.0 改为 `FitBreadcrumb` 可选 `router` prop 注入，
   **无 router 时 `to` 对象降级为纯文本**——R01 未单列该破坏项，旧 332 也无 router 导航用例。
6. **CheckboxGroup / RadioGroup 组 props 移除未在 R01 单列**：1.x 组组件声明 `label`（用作根
   `aria-label`）与 `validateEvent`（组上下文未消费）；2.0 `FitCheckboxGroup` 仅保留
   `modelValue` / `disabled` / `size` / `min` / `max`，`FitRadioGroup` 仅保留 `modelValue` /
   `disabled` / `size` / `name`，`label` / `validateEvent` 未保留（可用原生 `aria-label` 属性或外部标签）。
7. **Select 未知值回退行为变化未在 R01 单列**：1.x 与 C11 单选未知值显示空串，C14 起单选 / 多选
   统一回退为 `String(value)`（已选项标签缓存，新结果包含同值选项时更新缓存；从未见过的值显示值本身）。
8. **R01 未包含 Beta.1 / Beta.2 非破坏性新增**：B01–B06 新增 7 个基础组件导出（见上节）；
   C12 Table、C13 Form、C14 Select 的新增 props / events / slots / exposes 均默认关闭或增量，
   未新增 1.x → 2.0 BC 编号（BC-01 ~ BC-62、有效 61 项计数不变）。
9. **R01 其余来源行核对**：BC-29（FormItem label `for` 仅显式传入才渲染）与 BC-33（InputNumber
   `controlsPosition="right"` 上下双按钮）旧用例断言有限但默认 DOM 确实变化，保留破坏替代；
   BC-12/14~17/18~22/24~27/28/30~32/35~46/47/49/50~53/57/59~62 与 332 映射一致，无其他改判。

## Vapor 约束与陷阱

2.0 全部组件为纯 Vapor 实现，迁移业务代码或封装自定义组件时须遵守（依据 AGENTS.md §三、
ADR-001 与 [Vapor 指南](/guide/vapor)）：

- **应用入口**：`createVaporApp()`；页面与业务组件一律 `<script setup lang="ts" vapor>`。
- **禁用 VDOM 写法**：Options API、`getCurrentInstance()`、`instance.proxy`、`$el`、`h()`/VNode、
  JSX 渲染、解析 `slots.default()` VNode、`globalProperties`、`this`、VDOM 指令对象；发布包内
  不得引入 `vaporInteropPlugin`。既有 VDOM 应用嵌入 Vapor 组件须走官方桥接能力
  （如 `createAssetComponent`，见 [Vapor 指南](/guide/vapor)）。
- **陷阱 1：`defineModel()` 赋值后同步读回旧值**（ADR-001 第 3 条）。自定义 Vapor 组件双向绑定
  须用本地变量承载下一个值再 emit，不能赋值后立即读取 model 期望新值；组件内交互逻辑同理。
- **陷阱 2：Vue 的 Node 入口不含 Vapor API**（ADR-001 第 2 条）。在 FitUI 仓库内开发组件时，
  单测经根 `vitest.config.ts` 的 vue+@vue 全链 esm-bundler alias 与 `deps.inline` 运行；
  消费应用使用 Vite 8 正常构建即可。
- **陷阱 3：`unplugin-vue-components` 对 Vapor 模板自动导入不兼容**（ADR-001 第 8 条，Vapor
  codegen 生成 `createAssetComponent("Name")`）。Vapor 应用必须使用包内源码级插件
  `@geniusmanyxh/fit-ui/vite` / `@geniusmanyxh/fit-ai/vite`；`FitUIResolver` / `FitAiResolver`
  仅可用于 VDOM 消费侧。
- **清理与派生状态**：业务代码中的计时器 / 监听器 / 观察器 / 异步任务必须可清理（组件卸载、
  停止生成、切换会话时取消）；派生状态用 `computed`，不要用 `watch` 重复维护。
- **反馈宿主**：`useMessage` / `useNotification` 依赖 Provider 子树内挂载的
  `<FitMessageHost />` / `<FitNotificationHost />`，组件内部不隐式创建应用（Vapor 禁 `h()`/动态应用）。
- **样式**：业务样式只消费 `--fit-*` 语义变量，不硬编码颜色；主题经 `FitConfigProvider` 或
  `[data-fit-theme]` 驱动。

## 图标消费方式

1.x 的字符串图标名（`<FIcon icon="search" />`，依赖 UnoCSS preset-icons 类名）
已移除。2.0 图标为结构化数据 `FitIconData = { viewBox, body }`，渲染为内联
`<svg>`，颜色继承 `currentColor`（`color` prop 移除），`spin` 移除（加载动画
统一走 `FitLoading` / 按钮 `loading` spinner）。

**2.0.0 图标数据须自备**（`@fit-internal/icons` 为私有包不发布；公开数据集
是否发布留待 2.0 后 minor 版本决策，见 R01 报告立案）。两种消费方式：

方式一：直接传图标对象（推荐，天然按需）：

```ts
// icons.ts —— 自备图标数据（SVG 内部标记，不含 <svg> 外壳）
import type { FitIconData } from '@geniusmanyxh/fit-ui'

export const checkIcon: FitIconData = {
  viewBox: '0 0 24 24',
  body: '<path d="M9.55 17.05 4.5 12l1.4-1.4 3.65 3.65 8.55-8.55L19.5 7.1z"/>',
}
```

```vue
<script setup lang="ts" vapor>
import { FitIcon } from '@geniusmanyxh/fit-ui/icon'
import { checkIcon } from './icons'
</script>

<template>
  <!-- size 档位 14/16/20/24，默认 16；label 提供可访问名称 -->
  <FitIcon :icon="checkIcon" :size="16" label="完成" />
</template>
```

方式二：显式注册后按名取用（未注册名会告警并渲染空图标）：

```ts
import { registerIcons } from '@geniusmanyxh/fit-ui/icon'
import { checkIcon } from './icons'

registerIcons({ check: checkIcon })
```

```vue
<FitIcon name="check" />
```

其它组件的图标 prop（如 `FitMenuItem` / `FitAlert` 的 `icon` prop）同样接收
`FitIconData` 对象，不再接收字符串图标名；`FitButton` 的 `#icon` 插槽内直接渲染
`<FitIcon :icon="…" />`。

## ConfigProvider 与主题迁移

1.x 的全局配置与 `[data-theme]` 明暗切换统一收敛到 `FitConfigProvider` +
`[data-fit-theme]` 属性驱动：

```vue
<script setup lang="ts" vapor>
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'
</script>

<template>
  <FitConfigProvider
    theme="system"
    size="md"
    primary-color="#0e7490"
    locale="zh-CN"
    storage-key="fit-theme"
  >
    <App />
  </FitConfigProvider>
</template>
```

| Prop           | 说明                                                               |
| -------------- | ------------------------------------------------------------------ |
| `theme`        | `light`/`dark` 强制生效；`system` 跟随 OS；未设置继承上层/用户设置 |
| `size`         | 控件尺寸档位 `sm/md/lg`（28/36/44px），默认 `md`，可继承           |
| `primaryColor` | 品牌主色（hex），派生 hover/active 并以 CSS 变量注入子树           |
| `locale`       | 语言标记，默认 `zh-CN`                                             |
| `storageKey`   | 根 Provider 主题持久化 localStorage 键，默认 `fit-theme`           |

- 嵌套 Provider 可局部覆盖（如暗色预览区 `<FitConfigProvider theme="dark">`）。
- 明暗切换详见[暗色模式](/theme/dark-mode)；令牌总表见[设计令牌](/theme/tokens)。
- 两包共存时 `FitAiConfigProvider` 嵌套在 `FitConfigProvider` 内会继承主题、尺寸、品牌色与
  Teleport 配置，仅覆盖语言（配置上下文使用全局 Symbol 键）；仅安装 AI 包时也可独立使用
  `FitAiConfigProvider`（内置 `zh-CN` / `en-US`）。
- `useTheme` / `createThemeInitScript` 属内部包 `@fit-internal/composables`，
  **未公开导出**，不作为 2.0 公开 API 承诺。

## 常见迁移错误

1. **组件渲染为空 / 报 Vapor 相关错误**：入口仍用 `createApp`。改
   `createVaporApp`，或按 [Vapor 指南](/guide/vapor)做 VDOM 互操作。
2. **`require is not defined` / 导入失败**：2.0 仅 ESM，改 `import`；
   基础包沿用 `@geniusmanyxh/fit-ui`（1.x 即此包名，2.0 为主版本升级），
   AI 组件改用独立包 `@geniusmanyxh/fit-ai`。
3. **组件无样式 / 令牌缺失**：根入口是纯 JS，命名导入未引入全量样式。改用组件子路径
   （自动加载主题、自身及依赖组件样式），或根入口配合
   `import '@geniusmanyxh/fit-ui/style'`；`@geniusmanyxh/fit-ui/theme` 仅提供公共主题令牌。
4. **`type="primary"` 不生效**：FitButton/FitTag/FitBadge 已改名 `color`；
   `error`/`warn`/`default` 色值改 `danger`/`warning`/`neutral`。
5. **`size="large"` 告警或回落默认**：尺寸词表改 `sm/md/lg`。
6. **样式覆盖失效**：选择器仍是 `.f-*` / 变量仍是 `--f-*`。改 `.fit-*`
   （状态类 `is-*`）与 `--fit-*`。
7. **暗色切换失效**：仍设置 `data-theme`。改 `data-fit-theme`，或经
   `FitConfigProvider theme` 驱动。
8. **`<FitIcon name="search" />` 渲染空图标**：name 须先 `registerIcons`
   显式注册；或直接传 `:icon` 对象。字符串图标名 prop 已全面移除。
9. **`useMessage()` 调用后无消息显示**：Provider 子树内未挂
   `<FitMessageHost />`（Notification 同理挂 `<FitNotificationHost />`）。
10. **导入 `FModal` / `FToolTip` 为 undefined**：特例改名 `FitDialog` /
    `FitTooltip`，注意不是 `FitModal` / `FitToolTip`。
11. **消息不自动关闭失效**：`duration: 'notime'` 改 `duration: 0`；
    `msg`/`message` 字段统一改 `content`。
12. **`FitBreadcrumb` 的 `to` 对象点击不跳转**：2.0 移除全局 Router 访问，需在
    `FitBreadcrumb` 上传入可选 `router` prop 注入路由实例；未提供 router 时 `to` 对象降级为纯文本。
13. **`FitCheckboxGroup` / `FitRadioGroup` 的 `label` / `validateEvent` 不生效**：组组件旧
    `label`（aria-label）与 `validateEvent` props 已移除；改用原生 `aria-label` 属性或外部标签。
14. **`FitSelect` 未知值显示为原始值而非空串**：C14 起单选 / 多选统一回退 `String(value)`；
    需要显示标签请把选项放入 `options`（远程结果替换后已选项保留标签缓存）或使用 `#selected` 插槽。
15. **`FitTable` 修改数据后界面不更新**：FitTable 为浅层响应式（`shallowRef`），必须整体替换
    `data` 数组引用（如 `rows.value = rows.value.map(...)` / `[...rows.value, row]`）；
    原地修改字段或 `rows.value.push()` 不会触发更新。
16. **`FitTable` 排序事件对不上**：expose `sort()` / `clearSort()` 仅改变排序状态，不 emit `sort`；
    表头点击 emit `sort`，命令式或受控排序状态变化发 `sort-change`（C12 起）。
17. **Vapor 自动导入插件不生效**：Vapor 应用须用 `@geniusmanyxh/fit-ui/vite` /
    `@geniusmanyxh/fit-ai/vite`（源码级插件）；`unplugin-vue-components` 与 Vapor codegen 不兼容，
    `FitUIResolver` / `FitAiResolver` 仅限 VDOM 消费侧。
18. **样式重复或体积偏大**：同时使用组件子路径与全量 `/style`（或 `/full`）会重复注入全量样式；
    按需选子路径或自动导入插件，根入口命名导入才需要 `/style`。
19. **工作区源码入口下 Vite 报配置加载失败**：仓库内 `@geniusmanyxh/fit-ui/vite` 指向源码 TS
    入口，Vite 8 默认配置加载器无法解析，参考应用使用 `--configLoader runner`（会输出弃用警告）；
    发布 tarball 的 `dist/vite.js` 使用默认加载器正常，消费已发布包无需该选项（详见[已知限制](/guide/known-limitations)）。

## 已知破坏性变更

全部破坏性变更已逐项编号汇总为 **编号 BC-01 ~ BC-62、有效 61 项**（BC-34 经
订正撤销，编号保留不重排；环境与分发 7 + 全局 API 约定 4 + 组件级 50），
每项附影响组件、旧→新代码对照与来源引用，见
`docs/superpowers/reports/R01-breaking-changes.md`（仓库内报告，不随文档站发布）；
用例级权威判决见 `docs/superpowers/reports/Q01-migration-matrix.md`（332 条）。
RC.1 核对补充：Beta.1/Beta.2 新增组件与能力（B01–B06、C12–C16）未在 R01 中新增
BC 编号；R01 勘误（Select `remote`/`loading` 由 C14 重新提供、`expose sort` 旧行为、
Select 未知值回退、Breadcrumb 可选 `router` prop、CheckboxGroup/RadioGroup 的
`label`/`validateEvent` 移除等）见[上节](#rc-1-核对结论与-r01-勘误)与
`docs/superpowers/reports/RC-migration-audit.md` §五。

高影响项速览（详情与完整清单见上述报告）：

- **环境**：Vapor 强制（BC-01）、Vue/Node/Vite 门槛（BC-02）、仅 ESM（BC-03）、
  双包拆分（BC-04）、样式自动关联（BC-05）。
- **全局约定**：`F*`→`Fit*` 含特例（BC-08）、尺寸词表（BC-09）、语义色
  （BC-10）、`variant`（BC-11）、`.fit-*`/`--fit-*`（BC-06/07）。
- **组件级**：Button `circle/round/link` 移除（BC-12）、Icon 数据化（BC-14~16）、
  Dialog/Drawer/Popover `v-model:open`（BC-35/36/40）、Dropdown 结构与默认触发
  变更（BC-41/42）、Message/Notification 宿主化（BC-43~46）、Select
  `remoteMethod`/`allowCreate` 等 9 个 props 移除（BC-58；`remote`/`loading` 已由
  C14 以新语义重新提供）、CodeBlock 渲染管线更换（BC-59/60）等。

::: warning 纯移除能力
以下 1.x 能力在 2.0 无等价替代，迁移时需调整交互设计：Button `circle`/`round`、
Icon `spin`、Divider `content` prop、Tabs `border-card` 型与 `tabPosition`、
Select 的 `remoteMethod` 等内置远程请求能力（改使用方受控 `options` + `search`
事件；C14 已新增 `remote`/`loading`/`error`/`retry`/`virtual`/`maxTagCount`）等，
完整列表见报告 §三。
:::

## 参考应用

RC.1 共交付 6 个参考应用（playground、component-gallery、docs、admin-example、
ai-workspace-example、migration-example），其中与迁移直接相关的是：

- [迁移参考应用](/guide/migration-example)：`apps/migration-example/` 把典型 1.x「用户资料与权限设置」
  页面按 2.0 写法迁移为 Vapor 应用，演示组件改名、三种样式契约、Vapor 约束、Table 浅层响应式、
  宿主化消息与主题 Provider，并在页面内提供 8 项迁移前后对照。
- [订单管理参考应用](/guide/reference-app)：`apps/admin-example/` 覆盖 FitTable 远程排序与跨页选择、
  FitForm 校验、FitSelect 远程搜索、FitDateRangePicker、FitUpload、FitDrawer 与 FitDialog 等企业级流程。
- [AI 工作台参考应用](/ai/workspace-example)：`apps/ai-workspace-example/` 使用全部 14 个 AI 组件与
  本地模拟流式服务演示会话、流式回答、停止/失败重试、历史分页与来源引用。

更多问题排查见[常见问题](/guide/faq)，兼容范围与未覆盖项见[已知限制](/guide/known-limitations)。
