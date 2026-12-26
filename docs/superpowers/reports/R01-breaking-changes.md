# R01 — FitUI 2.0 全部 BREAKING CHANGE 清单

汇总来源：`reports/Q01-migration-matrix.md`（332 条权威矩阵，下称「矩阵」）+
各任务报告破坏性变更章节（C01–C11 / C0x-review 补录）+ 计划 16.3 + ADR-002/004/005。
逐项编号（BC-xx）+ 影响组件 + 旧用法→新用法代码对照 + 来源引用。
与 Q01 矩阵不一致 / 矩阵未覆盖处集中列于 §五 差异清单，交 Lead 裁决。

统计：**编号 BC-01 ~ BC-62，其中 BC-34 经 Lead 裁决订正撤销（见该条目），
有效破坏性变更共 61 项**（环境与分发 7 + 全局 API 约定 4 + 组件级 50）。
编号保留不重排，BC-34 保留条目仅作订正记录。
矩阵 332 条用例覆盖的破坏项全部收录；报告披露但矩阵用例未覆盖的破坏项以
「来源：Cxx-report」补录（差异清单逐条标注）。

---

## 一、环境与分发（BC-01 ~ BC-07）

### BC-01 渲染模式：VDOM → Vapor

- 影响：全部组件与应用入口。
- 旧：`createApp(App).mount('#app')`；组件 Options API / `h()` / JSX 均可。
- 新：`createVaporApp(App).mount('#app')`；组件一律 `<script setup lang="ts" vapor>`。
  禁 Options API、`getCurrentInstance()`、`h()`/VNode、JSX、`globalProperties`。
  既有 VDOM 应用互操作见 `apps/docs/guide/vapor.md`。
- 来源：计划第三章 / 16.3 行 12；AGENTS.md §三；ADR-001。

### BC-02 运行时与工具链门槛：Vue ^3.6.0-rc.20 / Node 24+ / Vite 8

- 影响：消费方工程环境。
- 旧：Vue 3.x 正式版 + 任意构建工具。
- 新：`vue: ^3.6.0-rc.20`（peerDependency，需 Vapor）；Node.js 24+；推荐 Vite 8 +
  `@vitejs/plugin-vue`。Vue 3.6 预发布期间仅交付本地候选版本（计划 16.2）。
- 来源：计划 16.2/16.3；`v2/packages/ui/package.json` peerDependencies；ADR-001 冻结版。

### BC-03 模块格式：CJS Require → ESM Import

- 影响：全部入口。
- 旧：`const { FButton } = require('fit-ui')`（CJS 产物）。
- 新：`import { FitButton } from '@geniusmanyxh/fit-ui'`（`"type": "module"`，
  exports 仅 `import`/`types` 条件，无 `require` 条件，CJS 产物移除）。
- 来源：计划 16.3 行 13；`v2/packages/ui/package.json` publishConfig.exports；P01-report。

### BC-04 包拆分：单包 → fit-ui + fit-ai 双包独立版本线

- 影响：安装与导入。
- 旧：`pnpm add fit-ui`（AI 能力与基础组件同包演进）。
- 新：基础 `pnpm add @geniusmanyxh/fit-ui`；AI `pnpm add @geniusmanyxh/fit-ai`
  （独立版本线，AI 显式声明兼容的 Core 版本范围；内部包 `@fit-internal/*` 不发布）。
- 来源：计划 16.2/16.3；ADR-002 内部包规则；P01/P03-report。

### BC-05 样式引入：手动全局样式 → 组件自动样式关联 + 主题显式引入

- 影响：样式消费方式。
- 旧：手动 `import 'fit-ui/dist/index.css'` 全量样式。
- 新：组件样式随导入自动关联（sideEffects 白名单 + 子路径 `./<comp>/style.css` +
  自研 Vapor 自动导入插件 / `FitUIResolver`）；仅需显式引入一次主题：
  `import '@geniusmanyxh/fit-ui/theme'`。全量注册仍可走 `@geniusmanyxh/fit-ui/full`。
- 来源：计划 16.3 行 14；P01-report（sideEffects 白名单）；tests/treeshake 场景 1-8。

### BC-06 CSS 类名：`.f-*` → `.fit-*` BEM，状态类统一 `is-*`

- 影响：全部组件的样式覆盖 / 测试选择器 / 事件委托。
- 旧：`.f-button`、`.f-table--stripe`、`.f-pagination--disabled`、
  `.f-skeleton--active`、`.dropdown_trigger`、`.tabs_nav_item_active`、`.codeBox` 等。
- 新：`.fit-button`、`.fit-table.is-striped`、`.fit-pagination.is-disabled`、
  `.fit-skeleton.is-active`、`.fit-dropdown__trigger`、`.fit-tabs` 内 `is-active`、
  `.fit-code-block` 等（BEM + `is-*` 状态类）。
- 来源：计划 16.3 行 10；矩阵 §二 各节；C03/C07/C09/C10/C11-report 全局说明。

### BC-07 CSS 变量：`--f-*` → `--fit-*` 深海青设计令牌

- 影响：主题定制 / 样式覆盖。
- 旧：`--f-color-primary` 等 + `[data-theme='dark']` 明暗切换。
- 新：`--fit-color-primary` 等语义令牌 + `[data-fit-theme='dark']` 驱动明暗
  （经 FitConfigProvider 或容器属性）。组件只消费语义变量，禁硬编码颜色。
- 来源：计划 16.3 行 11；D01/D02-report；specs/design-system.md。

## 二、全局 API 约定（BC-08 ~ BC-11）

### BC-08 组件改名：43 个 `F*` 导出 → `Fit*`（含两个特例）

- 影响：全部 43 个原公开组件（逐一对照见迁移指南「公开导出覆盖核对表」与矩阵 §一）。
- 旧：`import { FButton, FModal, FToolTip } from 'fit-ui'`
- 新：`import { FitButton, FitDialog, FitTooltip } from '@geniusmanyxh/fit-ui'`
  （规则 `F*`→`Fit*`；特例 **FModal→FitDialog**、**FToolTip→FitTooltip**）。
- 来源：矩阵 §一（43 行全表）；计划 16.3 行 1-3。

### BC-09 尺寸词表：`small/medium/large`（含 tag `mini`）→ `sm/md/lg`

- 影响：全部带 size 的组件（28/36/44px 三档）；默认 `medium`→`md`。
- 旧：`<FButton size="large">` / `<FTag size="mini">`
- 新：`<FitButton size="lg">` / `<FitTag size="sm">`（tag mini/small 并入 sm）。
- 来源：计划 16.3 行 7-9；矩阵 §二.2#12、§二.4#3 等；C02/C04/C05/C06/C09/C11-report。

### BC-10 语义色：`type` → `color`；色值 `default→neutral`、`error→danger`、`warn→warning`

- 影响：FitButton / FitTag / FitBadge（type→color）；FitAlert（type 值 error→danger）、
  FitResult（status 值 error→danger）、FitMessage / FitNotification（type 值改词表）。
- 旧：`<FButton type="primary">` / `<FTag type="default">` / `<FAlert type="error">`
- 新：`<FitButton color="primary">` / `<FitTag color="neutral">` / `<FitAlert type="danger">`
  （统一 `FitColor = primary/neutral/success/warning/danger/info`）。
- 来源：计划 16.3 行 4；矩阵 §二.2#2、§二.4#2、§二.5#6、§二.25#2、§二.26#2；
  alert/result/message types.ts JSDoc。

### BC-11 视觉变体：`plain`/`text`（button）、`mode`（tag）→ `variant`

- 影响：FitButton / FitTag（FitVariant = solid/outline/soft/ghost/text）。
- 旧：`<FButton plain>` / `<FButton text>` / `<FTag mode="dark">`
- 新：`<FitButton variant="outline">` / `<FitButton variant="text">` /
  `<FitTag variant="solid">`（tag 旧 dark/light/plain → solid/soft/outline）。
- 来源：计划 16.3 行 5-6；矩阵 §二.2#7/#14；C02-report 破坏性变更 1。

## 三、组件级破坏性变更（BC-12 ~ BC-62）

### BC-12 Button：`circle` / `round` / `link` prop 移除（纯移除，G-2）

- 影响：FitButton。
- 旧：`<FButton circle icon="edit" />` / `<FButton round />` / `<FButton link />`
- 新：圆角走 tokens（无开关）；纯图标按钮 `<FitButton aria-label="编辑"><template #icon><FitIcon :icon="editIcon" /></template></FitButton>`；
  链接态 `<FitButton variant="text">` 或 `variant="ghost"`。
- 来源：矩阵 §二.2#5/#6/#13、§四 G-2（C01-report 未记录，Q01 补记）。

### BC-13 Button：`nativeType` → `type`

- 影响：FitButton。
- 旧：`<FButton nativeType="submit">`
- 新：`<FitButton type="submit">`（默认 `type="button"`）。
- 来源：矩阵 §二.2#8。

### BC-14 Icon：字符串图标名 → `FitIconData` 对象 / `registerIcons` 注册表

- 影响：FitIcon（及一切消费图标的组件，见 BC-20/24/40/53 等）。
- 旧：`<FIcon icon="search" />`（UnoCSS preset-icons 类名，需自配 unocss + safelist）。
- 新：`<FitIcon :icon="searchIcon" />`（`FitIconData = { viewBox, body }` 结构化对象）；
  或显式注册后按名取用：`registerIcons({ search: searchIcon })` + `<FitIcon name="search" />`。
  渲染由 `<i>` 类名图标改为内联 `<svg>`；`@fit-internal/icons` 为 private 包，
  2.0.0 图标数据须自备（公开数据集决策见迁移指南「图标消费方式」与 R01-report）。
- 来源：矩阵 §二.1#1；ADR-004 §6；C01-report（Q01 自建映射）。

### BC-15 Icon：`color` prop 移除，颜色继承 currentColor

- 影响：FitIcon。
- 旧：`<FIcon icon="search" color="#f00" />`
- 新：`<FitIcon :icon="searchIcon" style="color: var(--fit-color-danger)" />`
  （fill 解析为当前文字色）。
- 来源：矩阵 §二.1#2（e2e gallery.spec.ts:L75-79 替代断言）。

### BC-16 Icon：`spin` prop 移除（纯移除，G-2）

- 影响：FitIcon。
- 旧：`<FIcon icon="loading" spin />`
- 新：加载动画统一走 `<FitLoading />` 或按钮 `loading` spinner。
- 来源：矩阵 §二.1#3、§四 G-2。

### BC-17 Divider：`content` prop 移除（纯移除，G-2）；`borderStyle` → `lineStyle`

- 影响：FitDivider。
- 旧：`<FDivider content="文字" border-style="dashed" />`
- 新：`<FitDivider line-style="dashed">文字</FitDivider>`（文字仅经默认插槽）。
- 来源：矩阵 §二.3#3/#4、§四 G-2。

### BC-18 Tag：自定义色 `color` → `customColor`；`label` 插槽 → `default` 插槽

- 影响：FitTag（`color` 名字让位给语义色，见 BC-10）。
- 旧：`<FTag color="#ff0000"><template #label>文字</template></FTag>`
- 新：`<FitTag custom-color="#ff0000">文字</FitTag>`（default 插槽覆盖 label prop）。
- 来源：矩阵 §二.4#9/#10；C02-report 破坏性变更 1。

### BC-19 Tag：`bgColor`/`textColor`/`borderColor` prop 与 `close` 插槽移除

- 影响：FitTag。
- 旧：`<FTag bg-color="#eee" text-color="#333" border-color="#ccc"><template #close>×</template></FTag>`
- 新：`<FitTag custom-color="#eee" />`（底色走 customColor 或语义 tokens；文字/边框色
  不再单独开放；关闭图标固定内置原生按钮，不可替换）。
- 来源：C02-report 破坏性变更 1（评审 minor-1 补录；矩阵用例未覆盖，见 §五-2）。

### BC-20 Avatar：`icon` 字符串 → `FitIconData`；`gap` prop 移除

- 影响：FitAvatar。
- 旧：`<FAvatar icon="user" />`
- 新：`<FitAvatar :icon="userIcon" />`（注册表机制不适用于头像回退，须传对象）。
- 来源：矩阵 §二.6#6；C02-report 破坏性变更 3。

### BC-21 Badge：`dot` → `isDot`

- 影响：FitBadge。
- 旧：`<FBadge dot />`
- 新：`<FitBadge is-dot />`
- 来源：矩阵 §二.5#4。

### BC-22 Badge：`offset`/`badgeClass`/`badgeStyle`/`showZero`/自定义底色 `color` 移除；数值字符串不再参与 max 溢出

- 影响：FitBadge。
- 旧：`<FBadge :value="'100'" :max="99" :offset="[4,4]" show-zero badge-class="my-badge" />`
- 新：`<FitBadge :value="100" :max="99" color="danger" />`（定位/配色走语义 tokens；
  0 恒显示；max 仅对 `typeof value === 'number'` 生效，字符串原样显示）。
- 来源：C02-report 破坏性变更 2（评审 minor-1 补录；矩阵用例未覆盖，见 §五-2）。

### BC-23 Progress：dashboard 形态简化；`backgroundColor` 默认值变更；`textInside` 受 `showText` 约束

- 影响：FitProgress。
- 旧：`<FProgress type="dashboard" />`（带刻度指针）；轨道默认 `#e5e7eb`；
  `text-inside` 独立生效。
- 新：dashboard 为 270° 弧（无刻度/指针）；轨道默认 `var(--fit-color-border)`
  （明暗自适应）；内嵌文本须 `show-text && text-inside`。
- 来源：矩阵 §二.7#3/#10；C02-report 破坏性变更 4（textInside 约束矩阵标「等价」，见 §五-3）。

### BC-24 Result：`status` 值 `error→danger`，`404`/`500` 移除；`icon` 字符串 → `FitIconData`

- 影响：FitResult。
- 旧：`<FResult status="error" />` / `<FResult status="404" />` / `<FResult icon="search" />`
- 新：`<FitResult status="danger" />`（404/500 场景用 title/subTitle 自行表达）/
  `<FitResult :icon="searchIcon" />`。
- 来源：矩阵 §二.11#2/#4；C03-report。

### BC-25 Skeleton：`type="custom"`/`type="image"` 语义变更；SkeletonItem 变体尺寸走 tokens

- 影响：FitSkeleton / FitSkeletonItem。
- 旧：`custom` 是 text 别名（仍渲染 title+段落，不渲染默认插槽）；`image` 为头像+文本骨架；
  Item `p` 高 14px、`h3` 宽 50% 高 18px 等硬编码。
- 新：`custom` 渲染默认插槽自定义骨架；`image` 为头像+单图片占位；Item 尺寸统一
  tokens（`p` 16px、`h3`/`h1`/`caption` 宽 100%）。
- 来源：C03-report §「形态构成对照」（矩阵 §二.10#3 标「等价」，见 §五-4）。

### BC-26 Checkbox / Radio：ARIA 语义由 label 根移到视觉隐藏原生 input

- 影响：FitCheckbox / FitRadio（含 Group）。
- 旧：`<label class="f-checkbox" role="checkbox" aria-checked="true">`（语义挂根）。
- 新：label 根包裹视觉隐藏 `<input type="checkbox|radio">`，role/aria-checked 由原生
  input 承载；读屏与键盘走原生（Space / 方向键）。依赖旧根节点 ARIA 的测试/选择器需改写。
- 来源：矩阵 §二.12#1/#7、§二.13#1/#7；C04-report 破坏性变更 1。

### BC-27 Switch：根 `div` → 原生 `button role="switch"`

- 影响：FitSwitch。
- 旧：`<div class="f-switch" role="switch" tabindex="0">` + Enter keydown 自定义。
- 新：`<button class="fit-switch" role="switch">`，Space/Enter 原生按钮语义。
- 来源：矩阵 §二.14#1/#6；C04-report 破坏性变更 2。

### BC-28 Form：`resetFields`/`resetField` 恢复初始值快照（旧为删除 model 键）

- 影响：FitForm / FitFormItem。
- 旧：`form.resetFields()` → `model.x = undefined`（键被删）。
- 新：恢复 FormItem 注册时 `structuredClone` 初始值快照并清除校验状态。
- 来源：矩阵 §二.15#7/#17；C04-report 破坏性变更 5。

### BC-29 Form：label `for` 仅显式传入才渲染；根新增 `novalidate`

- 影响：FitFormItem / FitForm。
- 旧：`<FFormItem label="名">` 无条件渲染 `for`；原生校验气泡未被禁用。
- 新：`<FitFormItem label="名" for="name-input">` 才输出 `for`；
  `<form novalidate>` 关闭浏览器原生气泡，统一走组件校验。
- 来源：矩阵 §二.15#10；C04-report 破坏性变更 3/6。

### BC-30 Form 校验规则：`enum`/`hex` 类型删除；`number` 型 min/max 改数值比较

- 影响：FitForm rules。
- 旧：`{ type: 'enum', enum: [...] }` / `{ type: 'hex' }`（旧引擎恒判失败，缺陷）；
  `{ type: 'number', min: 5 }` 按 String 长度比较（缺陷）。
- 新：enum 用 `validator` 自定义；number min/max 按数值比较。
- 来源：C04-report 破坏性变更 7（矩阵用例未覆盖，见 §五-5）。

### BC-31 Input：`type="textarea"` 移除 → FitTextarea

- 影响：FitInput / FitTextarea。
- 旧：`<FInput type="textarea" :rows="4" />`
- 新：`<FitTextarea :rows="4" />`（rows/字数统计等能力随迁）。
- 来源：矩阵 §二.16#4/#5/#14；C05-report §三。

### BC-32 Input：`invalid: boolean` → `status`；`describedby` → `describedBy`；图标 props 收 `FitIconData`

- 影响：FitInput / FitTextarea / FitInputNumber。
- 旧：`<FInput invalid describedby="help-id" prefix-icon="search" />`
- 新：`<FitInput status="error" described-by="help-id" />`（status =
  `'error'|'success'|'warning'`，可继承 FormItem；图标经插槽传 FitIconData）。
- 来源：矩阵 §二.16#9/#24；C05-report §三。

### BC-33 InputNumber：`controlsPosition="right"` 渲染上下双按钮；`change` 仅值变化触发；清空 oldValue 修正

- 影响：FitInputNumber。
- 旧：right 仅渲染增加按钮（缺陷）；同值提交也发 `change`；清空时 oldValue 误传 null。
- 新：right 上下双按钮（上加下减）；`change(value, oldValue)` 仅实际变化触发，
  清空传真实旧值。依赖旧事件频次的逻辑需复核。
- 来源：矩阵 §二.17#8；C05-report §三（缺陷修正型行为变更）。

### BC-34 Textarea：原生 `maxlength`/`minlength`（已订正撤销，不计入破坏性变更）

- 影响：FitTextarea。
- **订正（Lead 裁决）**：ea495b5 已恢复原生 `maxlength`/`minlength` 绑定——
  textarea.vue L190-191 + 单测 L101-121 + docs/components/textarea.md L6-7/L69-70
  三处一致，与 1.x 原生硬限制语义相同，**非破坏**。原条目基于 C05-review
  时点的旧快照，已过时。
- 编号保留不重排；本条不计入统计（总数 62→61）。
- 来源：C05-review minor-A（已过时）；订正依据 ea495b5（见 §五-6）。

### BC-35 Dialog（原 FModal）：`modelValue` → `v-model:open`

- 影响：FitDialog。
- 旧：`<FModal v-model="show" />`
- 新：`<FitDialog v-model:open="show" />`（新增 `open` 与 `close(reason)` 事件：
  close-button / overlay / escape / confirm / cancel 五种，见 dialog/types.ts；
  面板新增 role=dialog + 焦点圈定）。
- 来源：矩阵 §二.19#1；C06-report 破坏性变更 1/5。

### BC-36 Drawer：`visible` → `v-model:open`；尺寸档位 `small/large` → `sm/lg`

- 影响：FitDrawer。
- 旧：`<FDrawer :visible="show" size="small" />`
- 新：`<FitDrawer v-model:open="show" size="sm" />`（默认 md=500px，数字 px 保留；
  新增 close(reason) 事件）。
- 来源：矩阵 §二.20#1/#3；C06-report 破坏性变更 1/2。

### BC-37 vLoading：VDOM 对象指令 → Vapor 函数指令；`background`/`customClass`/`target` 参数移除

- 影响：vLoading 指令。
- 旧：`app.directive('loading', FLoading)`（`{ mounted, updated, unmounted }` 对象），
  支持 background/customClass/target。
- 新：`import { vLoading } from '@geniusmanyxh/fit-ui'`，函数指令，value 为取值函数
  `() => boolean`（模板编译自动包装，业务写法仍 `v-loading="busy"`）；
  遮罩色走语义 token，全屏走 `v-loading.fullscreen`。
- 来源：C06-report 破坏性变更 4（ADR-005 §4；矩阵 loading 4 条未含指令用例，见 §五-7）。

### BC-38 Tooltip：`position` → `placement`，默认 `left` → `top`

- 影响：FitTooltip。
- 旧：`<FToolTip content="提示" position="right" />`（默认 left）
- 新：`<FitTooltip content="提示" placement="right" />`（默认 top，含四角侧，
  flip/shift 后标注实际方位）。
- 来源：矩阵 §二.22#2；C07-report 破坏性变更 1。

### BC-39 Tooltip：`mode`/`modeTextColor`/`modeBgColor`/`zIndex`/`rawContent`/`maxWidth`/`popperClass`/`persistent` 移除

- 影响：FitTooltip。
- 旧：`<FToolTip mode="dark" :z-index="3000" raw-content="<b>粗体</b>" />`
- 新：暗色经嵌套 `<FitConfigProvider theme="dark">` 主题继承（teleportProps）；
  z-index 统一 `overlay/nextZIndex()`（基数 2000 递增）；content 仅纯文本渲染
  （v-html 移除，消除 XSS 面）。
- 来源：矩阵 §二.22#3/#4；C07-report 破坏性变更 2/3/8（rawContent 等矩阵未覆盖，见 §五-8）。

### BC-40 Popover：`visible` → `v-model:open`；`hideAfter`/`showAfter` → `delay`；`transition`/`popperClass`/`popperStyle`/`persistent`/`tabindex` 移除

- 影响：FitPopover。
- 旧：`<FPopover :visible="show" :show-after="200" :hide-after="300" popper-class="my-pop" />`
- 新：`<FitPopover v-model:open="show" :delay="200" />`（新增 open/close(reason) 事件：
  outside/escape/trigger；默认 trigger 仍 click）。
- 来源：矩阵 §二.23#1/#2；C07-report 破坏性变更 4（delay/移除清单矩阵未覆盖，见 §五-8）。

### BC-41 Dropdown：default 插槽 → `menu` 插槽 + `FitDropdownItem`；`defaultOpen` → `v-model:open`；默认 trigger hover → click；teleport 默认 false → true

- 影响：FitDropdown / FitDropdownMenu / FitDropdownItem。
- 旧：`<FDropdown><template #default><ul>…</ul></template></FDropdown>`（DOM 推断导航，
  默认 hover 触发，不 teleport）。
- 新：`<FitDropdown><span>菜单</span><template #menu><FitDropdownMenu><FitDropdownItem command="a">项 A</FitDropdownItem></FitDropdownMenu></template></FitDropdown>`
  （显式注册表导航；默认 click；默认 teleport body）。触发器 wrapper 为 role=button，
  插槽内不得嵌可聚焦后代（axe nested-interactive）。
- 来源：矩阵 §二.24#1；C07-report 破坏性变更 5/7。

### BC-42 Dropdown：`visible-change` 事件与 `contextmenu`/`splitButton`/`type`/`size`/`menuWidth`/`maxHeight`/`popperClass`/`clickOutside`/`showTimeout`/`hideTimeout` prop 移除；ARIA listbox → menu

- 影响：FitDropdown。
- 旧：`@visible-change="fn"`；`aria-haspopup="listbox"` + `role="option"`。
- 新：保留 `open`/`close`/`command` 事件；`aria-haspopup="menu"` + `role="menuitem"` +
  aria-expanded/aria-controls。
- 来源：C07-report 破坏性变更 5/6（矩阵 §二.24#3 覆盖 ARIA；props 清单见 §五-8）。

### BC-43 Message / Notification：隐式 createApp 挂载 → 显式宿主组件

- 影响：FitMessage / FitNotification 及 useMessage / useNotification。
- 旧：`useMessage().success('ok')`（每条消息内部 createApp/h 动态建应用挂载）。
- 新：Provider 子树内显式挂 `<FitMessageHost />` / `<FitNotificationHost />`，
  `const { success } = useMessage(); success('ok')`（队列驱动，Vapor 禁 h()/动态应用）。
- 来源：C08-report 破坏性清单 #1；ADR-005 §3；矩阵 §二.26/27。

### BC-44 Message：`msg` → `content`；Notification：`message` 字段 → `content`

- 影响：useMessage / useNotification 入参。
- 旧：`message({ msg: 'hi' })` / `notify({ title: 't', message: 'm' })`
- 新：`message({ content: 'hi' })` / `notify({ title: 't', content: 'm' })`
  （字符串简写等价 `{ content }`）。
- 来源：矩阵 §二.26#1、§二.27#3；C08-report 破坏性清单 #5。

### BC-45 Message：`duration: 'notime'` → `duration: 0`；type 缺省 `'default'` → `'info'`

- 影响：useMessage / FitMessage。
- 旧：`message({ msg: 'hi', duration: 'notime' })`
- 新：`message({ content: 'hi', duration: 0 })`（0 = 不自动关闭，默认显示关闭按钮）。
- 来源：矩阵 §二.26#6；C08-report 破坏性清单 #3/附。

### BC-46 Message / Notification：`dangerouslyUseHTMLString`/`appendTo`/`zIndex`/`offset`/`icon` 字符串/`onShow` 移除；DOM 判重 → `grouping`；Notification `visible` 受控移除

- 影响：useMessage / useNotification。
- 旧：`message({ msg, dangerouslyUseHTMLString: true, appendTo: '#box', zIndex: 3000, icon: 'info' })`
- 新：`message({ content, grouping: true })`（content 纯文本，富文本走 FitMessage
  默认插槽；固定 Teleport body；nextZIndex 统一分配；类型内置图标；同 type+content
  合并计数；notification 队列驱动 + 句柄 close()，四象限独立堆叠）。
- 来源：C08-report 破坏性清单 #2/#6/#7/附；矩阵 §二.26#7、§二.27#4。

### BC-47 Table：单元格插槽 `cell` → `default`

- 影响：FitTable。
- 旧：`<FTable :data="rows"><template #cell="{ row }">…</template></FTable>`
- 新：`<FitTable :data="rows"><template #default="{ row, column, index }">…</template></FitTable>`
- 来源：矩阵 §二.28#19；C09-report §3-1。

### BC-48 Table：`rowKey` 禁 `'id'` 默认与索引兜底；expose `sort/clearSort` 不 emit `sort`；选择集合无变化不 emit `selection-change`

- 影响：FitTable。
- 旧：缺省按 `row.id` / 索引兜底；`table.sort(...)` 触发 sort 事件；
  `clearSelection()` 恒 emit `[]`。
- 新：缺省 WeakMap 身份键 + DEV 告警一次（建议显式 row-key）；命令式 sort/clearSort
  不 emit（仅表头点击 emit）；applySelection/clearSelection 集合相等即跳过 emit。
- 来源：矩阵 §二.28#21；C09-report §3-4/5/12（rowKey/selection 矩阵未覆盖，见 §五-9）。

### BC-49 Pagination：`pageCount` 生效、`layout` 顺序渲染、`spanMethod` 0 跨隐藏、jumper 钳制（旧缺陷修正型行为变更）

- 影响：FitPagination / FitTable。
- 旧：pageCount 声明但忽略；layout 仅控显隐；0 跨单元格仍渲染；jumper NaN emit NaN。
- 新：显式 pageCount 优先于 total 推算；layout 按数组顺序渲染；跨 0 隐藏；
  非法输入回退当前页 + `max(1, pageCount)` 钳制。
- 来源：C09-report §3-7/8/9/10（矩阵标「等价」，见 §五-9）。

### BC-50 Menu：`theme` prop 及自定义颜色 props 移除，明暗由容器 `data-fit-theme` 决定

- 影响：FitMenu。
- 旧：`<FMenu theme="dark" />`（默认 light 主题类）。
- 新：`<FitConfigProvider theme="dark"><FitMenu /></FitConfigProvider>`（组件不设主题类）。
- 来源：矩阵 §二.30#1/#3；C10-report。

### BC-51 Menu：`select` 回调 `(key, item)` → 仅 `(key)`；`router` prop 移除

- 影响：FitMenu / FitMenuItem。
- 旧：`<FMenu router @select="(key, item) => …" />`（运行时 require('vue-router')）。
- 新：`<FitMenu @select="(key) => router.push(key)" />`（导航由使用方自行调用 router）。
- 来源：矩阵 §二.30#5；C10-report 全局破坏性变更。

### BC-52 Menu：`defaultActive` → `modelValue`；`uniqueOpened` 收窄为同级；`ellipsis`/`collapseTransition` 移除；项根改原生 button

- 影响：FitMenu / FitMenuItem / FitSubMenu。
- 旧：`<FMenu default-active="/a" unique-opened ellipsis :collapse-transition="false" />`
  （uniqueOpened 关闭所有层级；项为 li/div）。
- 新：`<FitMenu v-model="/a" unique-opened />`（仅关闭同级其他子菜单；标签恒省略号；
  过渡走 tokens；项为 `<button class="fit-menu__item">`，disabled 走原生属性）。
- 来源：C10-report 全局破坏性变更 + minor-1 补录；矩阵 §二.30#4（collapseTransition）。

### BC-53 Menu：`icon` 字符串图标名 → `FitIconData`

- 影响：FitMenuItem / FitSubMenu。
- 旧：`<FMenuItem icon="home" />`
- 新：`<FitMenuItem :icon="homeIcon" />`（或 #icon 插槽传 FitIconData）。
- 来源：C10-report minor-1 补录（ADR-004 §6；矩阵用例未覆盖，见 §五-10）。

### BC-54 Tabs：`activeKey` → `modelValue`（v-model）；TabPane `key` → `name`；`tabClick` → `tab-click`；`tab-change` → `change`

- 影响：FitTabs / FitTabPane。
- 旧：`<FTabs v-model:active-key="k" @tabClick="fn" @tab-change="fn2"><FTabPane key="a" /></FTabs>`
- 新：`<FitTabs v-model="k" @tab-click="fn" @change="fn2"><FitTabPane name="a" /></FitTabs>`
  （name 必填唯一标识；标签根改原生 `<button role="tab">`）。
- 来源：矩阵 §二.31#3/#4/#5/#8；C10-report（tab-change→change 矩阵未列，见 §五-10）。

### BC-55 Tabs：type `default` → `line`；`border-card` 型与 `tabPosition` 移除；单项 closable 语义增强

- 影响：FitTabs。
- 旧：`<FTabs type="border-card" tab-position="left" />`；单项 closable 需全局开启。
- 新：type 仅 `line`/`card` 两型（方位固定顶部）；`tab.closable ?? (closable || editable)`
  允许单项在全局 false 时独立启用。
- 来源：矩阵 §二.31#8；C10-report 全局破坏性变更。

### BC-56 Breadcrumb：`separatorIcon` prop 移除 → `separator` 插槽

- 影响：FitBreadcrumb。
- 旧：`<FBreadcrumb separator-icon="arrow-right" />`
- 新：`<FitBreadcrumb><template #separator><FitIcon :icon="chevronRightIcon" /></template>…</FitBreadcrumb>`
- 来源：矩阵 §二.32#5；C10-report。

### BC-57 Select：clearable 清空按钮常驻 → 悬停显示

- 影响：FitSelect。
- 旧：有值即常驻清空按钮（旧 index.vue:L186 showClear 无 hover 条件）。
- 新：悬停（或聚焦）时显示清空按钮，点击 clear + 置空 + change。
- 来源：矩阵 §二.33#6、§四 G-3；C11-report。

### BC-58 Select：`remote`/`remoteMethod`/`loading`/`allowCreate`/`collapseTags`/`collapseTagsTooltip`/`maxCollapseTags`/`reserveKeyword`/`defaultFirstOption`/`popperClass`/`tagType` 移除；`placement` 收敛为联合类型

- 影响：FitSelect。
- 旧：`<FSelect remote :remote-method="search" collapse-tags popper-class="my-select" />`
- 新：远程搜索由使用方受控更新 `options`；标签恒全量展示（multipleLimit 控上限）；
  浮层样式经 `--fit-` 变量主题化；placement 仅 FitPlacement 冻结方位集。
- 来源：C11-report 全局破坏性变更（矩阵 §二.33 用例未覆盖，见 §五-11）。

### BC-59 CodeBlock：`lang` → `language`；`theme` prop 移除（祖先 `data-fit-theme` 驱动）

- 影响：FitCodeBlock。
- 旧：`<FCodeBlock lang="ts" theme="dark" />`
- 新：`<FitConfigProvider theme="dark"><FitCodeBlock language="ts" /></FitConfigProvider>`
- 来源：矩阵 §二.34#2/#4、§四 G-3；C11-report。

### BC-60 CodeBlock：`showCode`（折叠）与全屏按钮移除；shiki+v-html → 自研 tokenizer；全局 useMessage 提示 → 组件内 role=status

- 影响：FitCodeBlock。
- 旧：shiki 高亮 + v-html 注入；复制成功走全局消息。
- 新：自研异步 tokenizer + span 插值（不再注入 HTML）；`lineNumbers` 新增；
  复制反馈为组件内 `role="status"`（零全局依赖）。
- 来源：C11-report 全局破坏性变更（矩阵用例未覆盖，见 §五-11）。

### BC-61 Alert：`icon` 字符串图标名 → `FitIconData`

- 影响：FitAlert。
- 旧：`<FAlert icon="info" />`
- 新：`<FitAlert :icon="infoIcon" />`（type 值 error→danger 见 BC-10）。
- 来源：C08-report 破坏性清单附行；alert/types.ts JSDoc。

### BC-62 主题明暗属性：`[data-theme]` → `[data-fit-theme]`；全局配置统一 FitConfigProvider

- 影响：主题切换 / SSR 初始化脚本 / 样式覆盖。
- 旧：`document.documentElement.dataset.theme = 'dark'` + `--f-*` 覆盖。
- 新：`<FitConfigProvider theme="dark" size="md" primary-color="#0e7490" locale="zh-CN" storage-key="fit-theme">`
  注入子树（根 Provider 持久化 localStorage）；明暗由 `data-fit-theme` 属性驱动。
  `useTheme`/`createThemeInitScript` 属 `@fit-internal/composables`，**未公开导出**。
- 来源：D01/D02/D05-report；config-provider/types.ts；矩阵（全局约定）。

---

## 四、非破坏性但可观测的行为增强（不构成 BREAKING CHANGE，随迁移指南提示）

- Input id 改稳定计数器（矩阵 §二.16#23）；Select 单测由 vm 内部方法驱动改真实
  DOM/键盘（断言增强，矩阵 §二.33）；Dialog/Drawer 焦点圈定与 ESC 顶层栈（旧无）；
  Table aria-sort、Checkbox/Radio/Switch aria 增强；Menu 折叠新增原生 title。

## 五、与 Q01 矩阵交叉审计差异清单（交 Lead 裁决）

矩阵为 332 条**用例级**权威审计；以下差异均为「任务报告披露、矩阵用例未覆盖或
结论标注不一致」，无方向性矛盾（新旧结论指向一致），R01 已按报告补录入本清单：

1. **C01 无迁移对照表**（矩阵 §三.1 已立案）：button circle/round/link、icon
   color/spin、divider content 移除由 Q01 自建映射补记 → 本清单 BC-12/15/16/17 以矩阵为准。
2. **C02 移除类 props 矩阵未覆盖**：tag bgColor/textColor/borderColor/close 插槽
   （BC-19）、badge offset/badgeClass/badgeStyle/showZero/自定义底色/数值字符串 max
   （BC-22）——旧用例未覆盖这些 API，矩阵无行；以 C02-report（评审 minor-1 补录）为准。
3. **C02 progress `textInside` 结论不一致**：矩阵 §二.7#6 标「等价」，C02-report
   破坏性变更 4 称「现受 showText 约束（旧独立生效）」。**实质行为差异**，本清单按
   报告收录（BC-23）；建议 Lead 让 Q01 矩阵将该行改判「破坏替代」或补替代测试。
4. **C03 skeleton 形态语义结论不一致**：矩阵 §二.10#3「type variants」标「等价」，
   C03-report 明确 custom/image 语义破坏性变更 + SkeletonItem 变体尺寸不等价
   （p/h3/h1/caption）。本清单按报告收录（BC-25）；建议矩阵改判并补行。
5. **C04 校验规则 type 变更矩阵未覆盖**：enum/hex 删除、number min/max 数值比较
   （BC-30），旧用例无对应行；以 C04-report 破坏性变更 7 为准。
6. **C05 textarea 原生 maxlength/minlength 解绑（已裁决订正）**：C05-review
   minor-A 基于旧快照；ea495b5 已恢复原生绑定（textarea.vue L190-191 + 单测
   L101-121 + docs textarea.md L6-7/L69-70 三处一致）。**BC-34 订正撤销，
   不计入破坏性变更（总数 62→61），编号保留不重排**。
7. **C06 vLoading 指令形态矩阵未覆盖**：矩阵 loading 仅 4 条组件用例，无指令行；
   以 C06-report 破坏性变更 4（ADR-005 §4）为准（BC-37）。
8. **C07 移除类清单矩阵未覆盖**：tooltip rawContent/maxWidth/popperClass/persistent
   （BC-39）、popover delay 合并与 transition/popperClass/popperStyle/persistent/tabindex
   移除（BC-40）、dropdown 大量 props/visible-change 移除 + 默认 trigger hover→click +
   teleport 默认变更（BC-41/42）——矩阵 §二.22-24 仅覆盖有用例的 API；以 C07-report 为准。
9. **C09 行为收紧/缺陷修正矩阵标注偏宽**：rowKey 收紧、selection-change 集合相等
   不 emit（BC-48）、pageCount/layout/spanMethod/jumper（BC-49）矩阵部分标「等价」；
   以 C09-report §3（评审 MINOR-3/4 补披露后版本）为准。
10. **C10 补录项矩阵未覆盖**：menu router/uniqueOpened 收窄/defaultActive/ellipsis/
    icon（BC-51/52/53）、tabs tab-change→change 与 closable 增强（BC-54/55）——
    矩阵 §二.30/31 仅覆盖有用例的行；以 C10-report（minor-1 补录后版本）为准。
11. **C11 移除类清单矩阵未覆盖**：select 11 个 props 移除 + placement 收敛（BC-58）、
    codeblock showCode/全屏移除 + 渲染管线更换（BC-60）——矩阵 §二.33/34 落定的是
    17 条用例判决；以 C11-report 全局破坏性变更为准。
12. **C09-review MAJOR-1 已修复不构成变更**：排序触发区域曾破坏（仅图标可点），
    评审后恢复 th 整格点击（C09-report §10），新旧等价，不收录。
13. **Q01 §四 O-1/O-2/O-3 为实现/环境观察项**，非公开 API 破坏性变更，不收录
    （form-item 跨 trigger 错误清除、docs preview 瞬时连接失败、firefox 高负载 flaky，
    均由 Lead 另行评估）。

## 六、覆盖核对

- 矩阵 332 条中全部「破坏替代 / 改名」行 → 已映射到 BC-06~11（全局）与
  BC-12~62（组件级）；43 导出逐条结果见迁移指南覆盖表（链接矩阵 §一）。
- 各 C 报告破坏性变更章节逐节核对：C01（经矩阵补记）/C02（4 项）/C03（形态+变体）/
  C04（7 项）/C05（§三表 + review minor-A）/C06（5 项）/C07（8 项）/C08（7+5 项）/
  C09（12 项）/C10（全局 8 项 + 逐行）/C11（全局 6 项）——全部收录或归入 §四/§五。
- P02-report 明示「破坏性变更：无」；P01/P03/D0x/A0x/Q02 无组件级破坏项
  （环境/分发级已收录 BC-01~07）。
