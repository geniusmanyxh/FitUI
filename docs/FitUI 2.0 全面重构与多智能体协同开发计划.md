
# FitUI 2.0 全面重构与多智能体协同开发计划

**项目代号：FitUI 2.0**  
**执行模式：Superpowers + Git Worktree + 多智能体并行开发**  
**团队配置：1 名集成负责人 + 最多 3 名并行开发或评审智能体**  
**起始分支：`dev-vite8`**  
**基准提交：`f50d02d44229`**

> 本计划是所有参与开发的智能体共同遵守的项目规范。执行智能体按照任务编号领取工作，在独立 worktree 内完成开发、测试和提交。集成负责人负责架构一致性、代码评审、阶段验收和串行合并。

---

# 第一章 项目目标与技术决策

## 1.1 产品定位

FitUI 2.0 定位为面向现代 Web 应用和 AI 应用的 Vue Vapor 原生组件库。

建立四个相互协作的产品模块。

| 产品模块 | 主要职责 |
|---|---|
| FitUI Core | 通用基础组件库 |
| FitUI AI | 独立 AI 交互组件库 |
| FitUI Theme | 设计系统、主题变量、暗黑模式 |
| FitUI Docs | 交互式组件文档及在线演示 |

## 1.2 已确定的技术决策

以下决策已经由项目负责人确认，开发智能体不得自行改变。

| 决策项 | 最终方案 |
|---|---|
| Vue | Vue 3.6，纯 Vapor 模式 |
| 构建工具 | Vite 8 + Rolldown |
| 发布格式 | 仅 ESM + TypeScript 声明 |
| 历史兼容 | 允许破坏性更新 |
| 基础组件前缀 | `Fit` |
| AI 组件前缀 | `FitAi` |
| CSS 前缀 | `.fit-` |
| CSS 变量前缀 | `--fit-` |
| 主题主色 | 深海青 `#0F766E` |
| 默认控件高度 | 36px |
| 主题模式 | Light、Dark、System |
| 文档框架 | VitePress 2 |
| 文档演示 | 独立纯 Vapor 示例应用 |
| 基础组件范围 | 迁移现有全部 34 个组件目录 |
| AI 组件范围 | 首版 6 个核心组件 |
| 开发策略 | 同仓建立独立新工作区 |
| 协作方式 | Git Worktree 隔离开发 |
| 集成方式 | 集成负责人本地串行合并 |
| 远程推送及发布 | 由项目负责人控制 |

## 1.3 当前工程基线

以下为本次规划实际检查结果。

| 项目 | 当前状态 |
|---|---|
| 根项目 Vite | 7.3.1 |
| 组件库 Vite | 8.0.0 |
| Vue | 3.5.27 |
| VitePress | 1.6.4 |
| Node.js | 24.12.0 |
| pnpm | 10.27.0 |
| 组件目录 | 34 个 |
| 已定义组件导出 | 43 个，包含子组件 |
| 单元测试 | 35 个文件，332 条全部通过 |
| 静态检查 | 0 错误，7 警告 |
| 本地已有 CSS 产物 | 约 13.03 MB，未压缩 |
| 重复 SVG 样式 | 191 条不同样式，各重复 86 次 |
| 当前文档覆盖 | 6 个组件分类页面 |

当前 Vue 官方版本仍处于 [3.6 RC 阶段](https://github.com/vuejs/core/releases)，VitePress 为 [2.0.0-alpha.21](https://github.com/vuejs/vitepress/releases)。

项目接受预发布版本风险，因此必须锁定工具链版本，并设置独立的兼容性验证阶段。

---

# 第二章 整体架构设计

## 2.1 迁移策略

采用同仓并行重建。

迁移期间保留现有 `packages/fit-ui`、`packages/fit-docs`、`packages/fit-test`，作为行为对照和迁移参考。

在仓库根目录建立独立的 `v2/` 工作区，使用自己的 pnpm workspace、依赖清单和锁文件，避免 Vue 3.5 与 Vue 3.6 编译器相互影响。

```text
FitUI/
├── packages/                      # 现有 1.x 源码，迁移期保留
├── docs/
│   └── superpowers/
│       ├── specs/                 # 架构及设计规范
│       ├── plans/                 # 分阶段实施计划
│       ├── tasks/                 # 独立智能体任务卡
│       └── reports/               # 验收及交付报告
│
├── v2/
│   ├── apps/
│   │   ├── docs/                  # VitePress 2
│   │   ├── playground/            # 纯 Vapor 示例应用
│   │   └── benchmark/             # 性能基准
│   │
│   ├── packages/
│   │   ├── ui/                    # 基础组件及发布入口
│   │   ├── ai/                    # AI 组件及发布入口
│   │   ├── theme/                 # 设计系统
│   │   ├── icons/                 # SVG 图标
│   │   ├── composables/           # 组合式 API
│   │   └── shared/                # 通用工具和类型
│   │
│   ├── internal/
│   │   ├── build/                 # 构建与产物处理
│   │   ├── config/                # 工程共享配置
│   │   ├── generators/            # 组件生成器
│   │   └── testing/               # 测试工具
│   │
│   ├── tests/
│   │   ├── e2e/
│   │   ├── visual/
│   │   ├── fixtures/
│   │   ├── accessibility/
│   │   └── migration/
│   │
│   ├── scripts/
│   ├── package.json
│   ├── pnpm-workspace.yaml
│   ├── pnpm-lock.yaml
│   └── tsconfig.json
│
├── .github/
├── .husky/
├── AGENTS.md
└── .gitignore
```

所有阶段验收完成后，由集成负责人统一将 `v2/` 内容提升至仓库根目录，更新路径和 CI，完成最终切换。

旧版本保留在原有 Git 分支及历史提交中。

## 2.2 包管理及依赖边界

| 模块 | npm 包名或内部名称 | 独立发布 |
|---|---|---|
| ui | `@geniusmanyxh/fit-ui` | 是 |
| ai | `@geniusmanyxh/fit-ai` | 是 |
| theme | `@fit-internal/theme` | 否 |
| icons | `@fit-internal/icons` | 否 |
| shared | `@fit-internal/shared` | 否 |
| composables | `@fit-internal/composables` | 否 |
| build | `@fit-internal/build` | 否 |
| testing | `@fit-internal/testing` | 否 |

依赖方向固定如下。

```text
              FitUI Docs
                  │
          Vapor Playground
             ┌────┴────┐
             │         │
          FitUI AI   FitUI Core
             │         │
             └────► Core
                       │
           ┌───────────┼───────────┐
           │           │           │
         Theme       Icons    Composables
                                   │
                                 Shared
```

强制规则：

- Core 禁止依赖 AI。
- AI 通过 Core 的公开 API 使用基础组件。
- Shared 禁止依赖 Vue。
- Theme 禁止依赖具体业务组件。
- 组件之间禁止循环依赖。
- 内部私有包在构建时打包或复制到公开产物，禁止泄漏无法安装的内部包路径。
- Vue 作为外部 peer dependency，禁止打包第二份 Vue 运行时。
- AI 的 Markdown、代码高亮等依赖不得进入基础组件的默认依赖图。

## 2.3 工具链

| 类别 | 技术方案 |
|---|---|
| 运行环境 | Node.js 24 LTS |
| 包管理 | pnpm 10.27.0 |
| Vue | 3.6.0-rc.20 作为初始验证版本 |
| Vue 编译器 | 与 Vue 运行时严格对齐 |
| Vite | 8.x，优先验证 8.3.4 |
| Vue 插件 | `@vitejs/plugin-vue` 6.x |
| TypeScript | 严格模式 |
| 构建 | Vite Library + Rolldown |
| 类型声明 | vue-tsc + 声明文件产物检查 |
| 样式 | 原生 CSS + CSS Variables |
| CSS 工具 | PostCSS，必要时使用 Lightning CSS |
| 图标 | 独立 SVG 模块 |
| 单元测试 | Vitest 4 |
| 浏览器测试 | Playwright |
| 无障碍测试 | axe-core |
| 静态检查 | Oxlint |
| 格式化 | Oxfmt |
| Git Hooks | Husky |
| 提交检查 | Commitlint |
| 版本管理 | Changesets |
| 文档 | VitePress 2.0.0-alpha.21 |

VitePress 2 的依赖清单已经采用 Vite 8，但其 Vue 依赖与纯 Vapor 应用存在版本边界，文档应用和示例应用分别安装运行时。[VitePress 依赖清单](https://github.com/vuejs/vitepress/blob/v2.0.0-alpha.21/package.json)

所有具体补丁版本由工程负责人在阶段 0 完成兼容性验证后写入锁文件。开发智能体不得自行升级。

---

# 第三章 Vapor 原生组件规范

## 3.1 组件模式

所有对外发布的 Vue 单文件组件必须使用 Vapor。

```vue
<script setup lang="ts" vapor>
import { computed } from 'vue'
import type { ButtonProps, ButtonEmits } from './types'

defineOptions({
  name: 'FitButton',
  inheritAttrs: false,
})

const props = withDefaults(defineProps<ButtonProps>(), {
  variant: 'solid',
  color: 'primary',
  size: 'md',
  disabled: false,
  loading: false,
})

const emit = defineEmits<ButtonEmits>()

const isDisabled = computed(
  () => props.disabled || props.loading,
)

function handleClick(event: MouseEvent) {
  if (!isDisabled.value) {
    emit('click', event)
  }
}
</script>

<template>
  <button
    v-bind="$attrs"
    class="fit-button"
    :disabled="isDisabled"
    :aria-busy="loading"
    @click="handleClick"
  >
    <slot />
  </button>
</template>
```

以上代码定义基础编写方式，完整按钮样板由阶段 2 交付。

## 3.2 Vapor 禁止项

依据 [Vue 官方 Vapor 兼容性说明](https://github.com/vuejs/core/releases/tag/v3.6.0-rc.1)，统一执行以下规则。

| 禁止或限制的实现 | 替代方案 |
|---|---|
| Options API | Composition API |
| `getCurrentInstance()` | `useId()`、provide/inject |
| `instance.proxy` | 显式响应式状态 |
| `component.$el` | DOM 模板引用 |
| `h()`、VNode 渲染函数 | Vapor SFC |
| JSX/TSX 组件渲染 | Vue 模板 |
| 解析 `slots.default()` 的 VNode | 父子组件注册机制 |
| `app.config.globalProperties` | 类型安全的依赖注入 |
| 依赖 `this` 的逻辑 | 独立 composable |
| VDOM 生命周期指令对象 | Vapor 指令接口 |
| 发布包中的 `vaporInteropPlugin` | 纯 Vapor 组件组合 |

示例应用统一采用 `createVaporApp()`，禁止为通过测试而隐式引入 VDOM 互操作插件。

## 3.3 旧组件迁移重点

| 原组件 | 新组件 | 必须解决的问题 |
|---|---|---|
| FButton | FitButton | 统一变体、尺寸、图标及状态 |
| FInput | FitInput | 移除实例 UID 依赖 |
| FInputNumber | FitInputNumber | 使用稳定 ID 和显式输入状态 |
| FTextarea | FitTextarea | 移除实例依赖 |
| FSelect | FitSelect | 重构 ID、键盘导航、浮层 |
| FTabs | FitTabs | 移除 VNode 插槽解析 |
| FDropdown | FitDropdown | 移除 `$el` 依赖 |
| FModal | FitDialog | 重构焦点管理及主题继承 |
| FToolTip | FitTooltip | 统一命名和浮层定位 |
| FMessage | FitMessage | 使用 Vapor 消息宿主与响应式队列 |
| FLoading | FitLoading | 适配 Vapor 指令 |
| FBreadcrumb | FitBreadcrumb | 移除全局 Router 实例访问 |
| FMenu | FitMenu | 移除运行时 `require` |
| FTable | FitTable | 稳定行标识、插槽和大量数据更新 |

其余组件以 `F` 替换为 `Fit` 为默认迁移规则，保留原有子组件能力。

---

# 第四章 组件架构与代码规范

## 4.1 标准组件目录

以 Button 为例。

```text
packages/ui/src/button/
├── index.ts
├── button.vue
├── button-group.vue
├── types.ts
├── use-button.ts
├── component.meta.ts
├── style/
│   ├── index.css
│   └── tokens.css
├── __tests__/
│   ├── button.test.ts
│   └── button-group.test.ts
└── examples/
    ├── basic.vue
    ├── variants.vue
    ├── sizes.vue
    └── loading.vue
```

| 文件 | 职责 |
|---|---|
| `index.ts` | 公开组件、类型及样式关联 |
| `button.vue` | 模板、交互和属性绑定 |
| `types.ts` | Props、Emits、Slots、Expose 类型 |
| `use-button.ts` | 可复用的复杂交互逻辑，简单组件可以省略 |
| `component.meta.ts` | 导出、自动导入、文档分类及示例元数据 |
| `tokens.css` | 组件级 CSS 变量 |
| `index.css` | 组件样式 |
| `__tests__` | 行为测试 |
| `examples` | 文档和浏览器测试共用的真实示例 |

禁止由各组件智能体分别修改全局入口文件。通过元数据统一生成导出、自动导入映射、文档导航和组件清单。

## 4.2 命名规范

| 对象 | 规则 | 示例 |
|---|---|---|
| 组件 | PascalCase | `FitInputNumber` |
| AI 组件 | PascalCase | `FitAiBubbleList` |
| 组件目录 | kebab-case | `input-number` |
| Vue 文件 | kebab-case | `input-number.vue` |
| Composable | camelCase | `useInputNumber` |
| 类型 | PascalCase | `InputNumberProps` |
| 常量 | UPPER_SNAKE_CASE | `DEFAULT_Z_INDEX` |
| CSS 类名 | BEM | `.fit-button__icon` |
| 状态类 | `is-*` | `.is-disabled` |
| CSS 变量 | kebab-case | `--fit-button-bg` |
| 注入键 | 类型安全 Symbol | `FORM_CONTEXT_KEY` |

## 4.3 公共 API 规范

统一尺寸。

```ts
export type FitSize = 'sm' | 'md' | 'lg'
```

统一语义颜色。

```ts
export type FitColor =
  | 'primary'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
```

统一按钮、标签等支持变体的组件。

```ts
export type FitVariant =
  | 'solid'
  | 'outline'
  | 'soft'
  | 'ghost'
  | 'text'
```

统一主题模式。

```ts
export type FitThemeMode = 'light' | 'dark' | 'system'
```

其他公共约定：

- 双向绑定优先使用 `defineModel()`。
- 默认双向绑定名称统一为 `modelValue`。
- Dialog、Drawer、Popover 等可见性统一使用 `v-model:open`。
- 弹层关闭原因通过事件参数传递。
- 表单组件统一支持 `disabled`、`readonly`、`size`、`status`。
- 组件通过 `defineExpose()` 明确公开能力。
- 事件使用类型声明，模板监听采用 kebab-case。
- 所有公开 Props、事件、方法、插槽必须提供中文 JSDoc。
- 旧版 `type="primary"` 迁移为 `color="primary"`，按钮原生类型使用 `type="button | submit | reset"`。

## 4.4 TypeScript 与代码质量

- 所有文本文件必须以 UTF-8 读取和写入。
- 统一使用 LF 换行、两个空格缩进、单引号、无行末分号。
- 开启 `strict`、`noUncheckedIndexedAccess`。
- 禁止无说明的 `any`、`@ts-ignore` 和类型强制断言。
- 确有必要使用 `@ts-expect-error` 时必须说明原因并关联测试。
- 使用 `import type` 引入类型。
- 优先使用 `computed` 表达派生状态。
- 禁止使用 `watch` 重复维护能够直接计算出的数据。
- 禁止组件内部重复实现公共工具函数。
- 禁止通过 DOM 查询推断父子组件业务关系。
- 所有计时器、监听器、观察器及异步任务必须具备清理机制。
- 禁止提交调试日志和临时测试开关。
- 业务组件禁止硬编码主题颜色。
- 禁止组件源码导入 `dist` 内部文件。
- 禁止使用未经处理的外部 HTML 内容。

原有 `docs/COMPONENT_DEVELOPMENT_SPEC.md` 适用于旧版工程。新版规范落地后，在文档开头明确其适用版本，避免智能体同时执行两套冲突规则。

---

# 第五章 UI 视觉设计系统

## 5.1 设计方向

**品牌风格采用深海青、克制留白、精细边框、低饱和背景和轻量阴影。**

面向后台管理、开发工具、SaaS 和 AI 应用等使用场景。

设计原则：

- 信息层级清晰。
- 控件保持适中的信息密度。
- 优先通过间距、边框和背景建立层级。
- 主色集中用于关键操作、选中状态和焦点。
- 图标保持统一线宽和视觉尺寸。
- 避免大面积渐变、过度发光和装饰性动画。
- 普通控件、表格和 AI 聊天区域共享视觉基础。

## 5.2 品牌色板

| 色阶 | 色值 |
|---|---|
| Teal 50 | `#F0FDFA` |
| Teal 100 | `#CCFBF1` |
| Teal 200 | `#99F6E4` |
| Teal 300 | `#5EEAD4` |
| Teal 400 | `#2DD4BF` |
| Teal 500 | `#14B8A6` |
| Teal 600 | `#0D9488` |
| Teal 700 | `#0F766E` |
| Teal 800 | `#115E59` |
| Teal 900 | `#134E4A` |
| Teal 950 | `#042F2E` |

## 5.3 明暗主题语义色

| 语义变量 | Light | Dark |
|---|---|---|
| Primary | `#0F766E` | `#2DD4BF` |
| Primary Hover | `#115E59` | `#5EEAD4` |
| Primary Active | `#134E4A` | `#14B8A6` |
| On Primary | `#FFFFFF` | `#102421` |
| Page | `#F8FAFA` | `#101416` |
| Surface | `#FFFFFF` | `#191E21` |
| Elevated | `#FFFFFF` | `#22292D` |
| Text Primary | `#182322` | `#E8EFEE` |
| Text Secondary | `#526563` | `#A1B1AF` |
| Border | `#DFE7E6` | `#343E40` |
| Control Border | `#647B79` | `#657D7B` |
| Success | `#15803D` | `#4ADE80` |
| Warning | `#B45309` | `#FBBF24` |
| Danger | `#B91C1C` | `#F87171` |
| Info | `#0369A1` | `#7DD3FC` |

明暗主题分别定义背景、前景和交互状态。禁止通过简单反转颜色生成暗黑主题。

当前候选主色的文字对比度已经计算：

- 浅色主按钮配白色文字约为 5.47:1。
- 暗色主按钮配深色文字约为 8.70:1。

其他组合必须通过自动化对比度测试。

## 5.4 尺寸系统

| 规范 | 设计值 |
|---|---|
| 基础间距单位 | 4px |
| 间距序列 | 4、8、12、16、20、24、32、40、48px |
| Small | 28px |
| Medium | 36px |
| Large | 44px |
| 默认正文 | 14px / 22px |
| 辅助文字 | 12px / 18px |
| 组件标题 | 16px / 24px |
| 页面标题 | 28px / 36px |
| 小圆角 | 4px |
| 默认圆角 | 6px |
| 卡片圆角 | 10px |
| 弹窗圆角 | 12px |
| 默认边框 | 1px |
| 焦点轮廓 | 2px，外偏移 2px |
| 图标尺寸 | 14、16、20、24px |
| 快速动画 | 120ms |
| 默认动画 | 180ms |
| 浮层动画 | 240ms |

统一使用系统字体栈，覆盖 Windows、macOS 和中文环境。代码字体优先使用系统等宽字体。

## 5.5 三级 Design Tokens

```text
Primitive Tokens
    └── 基础色板、字体、尺寸、间距

Semantic Tokens
    └── 品牌色、文字、背景、边框、状态

Component Tokens
    └── Button、Input、Dialog、Table 等组件变量
```

```css
:root {
  --fit-teal-700: #0f766e;

  --fit-color-primary: var(--fit-teal-700);
  --fit-color-on-primary: #ffffff;

  --fit-control-height-md: 36px;
  --fit-radius-md: 6px;

  --fit-button-bg: var(--fit-color-primary);
  --fit-button-color: var(--fit-color-on-primary);
}
```

组件变量应在组件选择器或属性使用位置解析，以保证局部主题覆盖能够正确传递。

## 5.6 全局主题 API

```vue
<FitConfigProvider
  theme="system"
  size="md"
  primary-color="#0F766E"
  locale="zh-CN"
>
  <App />
</FitConfigProvider>
```

```ts
const {
  theme,
  resolvedTheme,
  isDark,
  setTheme,
  toggleTheme,
} = useTheme()
```

必须支持：

- Light、Dark、System 三种模式。
- 跟随操作系统主题变化。
- 保存用户主动选择的全局主题。
- 嵌套 ConfigProvider 局部覆盖。
- Teleport 浮层继承所属主题。
- 页面首次加载减少主题闪烁。
- 支持自定义品牌色。
- 支持 `prefers-reduced-motion`。
- 多个 Vue 应用实例之间状态隔离。

主题优先级为局部显式配置、上层 Provider、全局用户设置、操作系统偏好。

## 5.7 UI 样板验收

在大规模组件开发开始前，必须完成以下样板。

- FitButton
- FitIcon
- FitDivider
- FitConfigProvider

样板需要包含浅色和暗黑两套视图，以及默认、悬浮、按下、聚焦、禁用、加载状态。

后续组件的尺寸、颜色、圆角、动效及 CSS 写法以验收后的样板为准。

---

# 第六章 按需加载与构建系统

## 6.1 开发者使用目标

### 手动按需导入

```vue
<script setup lang="ts" vapor>
import {
  FitButton,
  FitInput,
} from '@geniusmanyxh/fit-ui'
</script>

<template>
  <FitInput v-model="username" />
  <FitButton color="primary">登录</FitButton>
</template>
```

组件样式自动生效，无需业务项目额外导入 CSS。

### 自动按需导入

```ts
import Components from 'unplugin-vue-components/vite'
import { FitUIResolver } from '@geniusmanyxh/fit-ui/resolver'
import { FitAiResolver } from '@geniusmanyxh/fit-ai/resolver'

Components({
  resolvers: [
    FitAiResolver(),
    FitUIResolver(),
  ],
})
```

```vue
<template>
  <FitButton>提交</FitButton>
  <FitAiSender v-model="content" />
</template>
```

两个 Resolver 必须使用各自的组件白名单，避免基础 Resolver 错误匹配 `FitAi` 组件。

### 全量引入

```ts
import FitUI from '@geniusmanyxh/fit-ui/full'
```

### 异步引入

```ts
const FitTable = defineAsyncComponent(
  () => import('@geniusmanyxh/fit-ui/table')
    .then(module => module.FitTable),
)
```

组件代码及相关样式随异步模块加载。

## 6.2 产物结构

```text
dist/
├── index.js
├── index.d.ts
├── full.js
├── full.d.ts
├── theme.css
├── style.css
├── resolver/
│   ├── index.js
│   └── index.d.ts
├── button/
│   ├── index.js
│   ├── index.d.ts
│   └── style.css
├── input/
│   ├── index.js
│   ├── index.d.ts
│   └── style.css
└── table/
    ├── index.js
    ├── index.d.ts
    └── style.css
```

## 6.3 核心构建规则

1. 使用 `build.rolldownOptions`。
2. 使用多入口构建，保留组件边界。
3. 显式开启 CSS 分割。
4. 每个组件入口关联对应的独立 CSS 文件。
5. 根入口仅包含可静态分析的命名再导出。
6. 全量注册逻辑放入 `/full` 独立入口。
7. `sideEffects` 精确声明 CSS 和必要的副作用入口。
8. 公共主题 CSS 通过同一模块路径引入并去重。
9. Resolver 使用生成的组件清单。
10. package.json 的 `exports` 同步生成并验证。
11. 发布包中禁止出现源码别名及本地绝对路径。
12. 所有测试必须包含实际打包后的 npm tarball 消费场景。

Vite 库模式默认关闭 CSS 分割，因此仅修改源码引入方式不足以完成目标，需要验证最终消费端的模块依赖图。[Vite 构建选项](https://vite.dev/config/build-options#build-csscodesplit)

## 6.4 自动导入兼容性

阶段 0 必须使用实际 Vapor 模板验证 `unplugin-vue-components` 对当前编译结果的识别能力。

若验证失败，采用 FitUI 自有的 Vite 前置转换插件，在 Vue 编译前解析 SFC 并为白名单组件补充静态导入。

对外保持同样的组件使用体验，提供 `/vite` 插件入口。禁止以全局注册全部组件作为自动导入的降级方案。

## 6.5 图标系统

现有 UnoCSS 图标白名单是样式膨胀的重要原因之一，新版统一重构。

- 图标按独立 ESM SVG 数据模块提供。
- 组件内部使用的图标采用直接静态导入。
- `FitIcon` 支持传入单个图标对象。
- 动态字符串图标通过显式注册表或异步加载器解析。
- 禁止默认导入完整图标集。
- 禁止将完整图标集生成到全局 CSS。
- 图标颜色默认继承 `currentColor`。
- 图标尺寸通过 `size` 或主题变量控制。
- 装饰性图标使用 `aria-hidden`。

## 6.6 构建验收预算

以下为首版工程目标，统一使用固定消费端示例、生产构建及 gzip 统计。

| 项目 | 首版验收目标 |
|---|---|
| Button 独立样式 | ≤ 8 KB gzip，包含必要主题 |
| Button 独立 JS | ≤ 10 KB gzip，不计 Vue |
| 公共主题 CSS | ≤ 5 KB gzip |
| Core 全量 CSS | ≤ 100 KB gzip，不含可选图标集 |
| 空应用引入未使用组件 | 无组件业务代码和组件样式残留 |
| Button 单组件示例 | 不包含 Table、AI、Shiki |
| 图标重复注册 | 0 |
| 公开导出路径失效 | 0 |
| 未解析的内部依赖 | 0 |

预算调整必须提交分析报告，说明具体依赖、体积差异及原因，由集成负责人记录到架构决策文档。

---

# 第七章 基础组件交付清单

首版覆盖当前 34 个组件目录及其子组件，额外增加 `FitConfigProvider`。

| 任务编号 | 开发范围 | 组件目录数量 |
|---|---|---:|
| C01 | Icon、Button、Divider | 3 |
| C02 | Tag、Badge、Avatar、Progress | 4 |
| C03 | Card、Empty、Skeleton、Result | 4 |
| C04 | Checkbox、Radio、Switch、Form | 4 |
| C05 | Input、InputNumber、Textarea | 3 |
| C06 | Dialog、Drawer、Loading | 3 |
| C07 | Tooltip、Popover、Dropdown | 3 |
| C08 | Alert、Message、Notification | 3 |
| C09 | Table、Pagination | 2 |
| C10 | Menu、Tabs、Breadcrumb | 3 |
| C11 | Select、CodeBlock | 2 |
| **合计** | | **34** |

### 子组件交付要求

以下组件必须包含对应子组件的公开 API、测试和文档。

- FitButtonGroup
- FitCheckboxGroup
- FitRadioGroup
- FitFormItem
- FitTabPane
- FitDropdownMenu
- FitDropdownItem
- FitBreadcrumbItem
- FitSkeletonItem

### 复杂组件专项要求

**Form 系列**

- 使用独立类型安全的表单上下文。
- 支持同步及异步校验。
- 支持重置、清除错误和字段校验。
- 防止过期异步结果覆盖最新输入。
- 支持键盘操作和可访问的错误提示。

**Dialog、Drawer、Popover 系列**

- 使用公共浮层管理模块。
- 统一层级、定位、滚动锁定及主题继承。
- Dialog、Drawer 支持焦点限制和关闭后焦点恢复。
- 支持 Esc、点击外部、嵌套弹层。
- 卸载后清理全局监听器。

**Table**

- 支持稳定 `rowKey`。
- 支持选择、排序、分页组合、列插槽及空状态。
- 支持合并单元格和现有主要交互。
- 避免整份数据不必要的深层响应式转换。
- 建立独立性能基准。
- 虚拟滚动列为后续增强项。

**Message 与 Notification**

- 使用 Vapor 应用上下文和响应式消息队列。
- 支持多条消息、关闭、超时、关闭全部。
- 支持主题继承。
- 不通过解析 DOM 文本判断消息状态。
- 不为每一条消息创建独立 Vue 应用。

---

# 第八章 FitUI AI 独立组件体系

## 8.1 首版范围

```text
packages/ai/src/
├── chat/
├── bubble/
├── bubble-list/
├── sender/
├── markdown/
└── prompts/
```

| 组件 | 功能 |
|---|---|
| FitAiChat | 聊天界面布局及消息、输入区域组合 |
| FitAiBubble | 单条消息展示 |
| FitAiBubbleList | 消息列表、滚动与新增消息提示 |
| FitAiSender | 多行输入、发送、停止生成 |
| FitAiMarkdown | Markdown 渲染、代码块及链接 |
| FitAiPrompts | 快捷提示词及分组展示 |

## 8.2 统一数据模型

```ts
export type FitAiRole =
  | 'user'
  | 'assistant'
  | 'system'

export type FitAiMessageStatus =
  | 'pending'
  | 'streaming'
  | 'completed'
  | 'cancelled'
  | 'error'

export interface FitAiMessage {
  id: string
  role: FitAiRole
  content: string
  status?: FitAiMessageStatus
  createdAt?: number
}

export interface FitAiPrompt {
  id: string
  label: string
  content: string
  description?: string
  disabled?: boolean
}
```

## 8.3 使用方式

```vue
<script setup lang="ts" vapor>
import { ref } from 'vue'
import {
  FitAiChat,
  FitAiBubbleList,
  FitAiSender,
  FitAiPrompts,
} from '@geniusmanyxh/fit-ai'
import type {
  FitAiMessage,
  FitAiPrompt,
} from '@geniusmanyxh/fit-ai'

const messages = ref<FitAiMessage[]>([])
const prompts = ref<FitAiPrompt[]>([])
const input = ref('')
const loading = ref(false)

function send(content: string) {
  const text = content.trim()
  if (!text || loading.value) return

  messages.value.push({
    id: crypto.randomUUID(),
    role: 'user',
    content: text,
    status: 'completed',
  })

  input.value = ''
}
</script>

<template>
  <FitAiChat>
    <FitAiBubbleList :items="messages" />

    <FitAiPrompts
      :items="prompts"
      @select="input = $event.content"
    />

    <FitAiSender
      v-model="input"
      :loading="loading"
      @submit="send"
    />
  </FitAiChat>
</template>
```

## 8.4 AI 交互规范

- 模型请求、鉴权和流式数据接收由业务项目负责。
- 组件接受受控属性、响应式内容和状态。
- 支持消息逐段更新。
- 用户主动向上滚动时暂停自动跟随。
- 返回底部后恢复自动跟随。
- Sender 支持 Enter 发送、Shift + Enter 换行。
- 中文输入法组合期间禁止误发送。
- 支持发送中、停止、错误及取消状态。
- Markdown 默认禁用原始 HTML，限制危险链接协议。
- 代码高亮按需异步加载。
- 示例使用本地模拟数据，禁止依赖真实模型账户或密钥。
- AI 组件独立执行浅色、暗色及移动端测试。

首版不包含真实模型 SDK、会话数据库、Agent 执行引擎、附件上传服务和语音服务。

---

# 第九章 VitePress 2 文档系统

## 9.1 顶部导航

```text
FitUI     指南    基础组件    AI 组件    主题设计    Playground    更新日志

                                    搜索    主题切换    GitHub
```

## 9.2 强制分类隔离

**基础组件与 AI 组件在文档展示中必须独立。**

| 功能 | 基础组件 | AI 组件 |
|---|---|---|
| 页面路径 | `/components/` | `/ai/` |
| 组件总览 | 独立 | 独立 |
| 侧边栏 | 独立 | 独立 |
| 安装说明 | 独立 | 独立 |
| 搜索结果 | 默认限定基础组件 | 默认限定 AI 组件 |
| 示例目录 | `core` | `ai` |
| 包名 | fit-ui | fit-ai |
| 主题设计 | 共享 | 共享 |

文档首页可以分别提供两个产品入口。

禁止将 AI 组件添加到基础组件分类、基础组件列表或基础组件侧边栏中。

## 9.3 文档页面结构

```text
docs/
├── index.md
├── guide/
│   ├── introduction.md
│   ├── installation.md
│   ├── quick-start.md
│   ├── vapor.md
│   └── migration.md
├── components/
│   ├── index.md
│   ├── button.md
│   ├── input.md
│   └── table.md
├── ai/
│   ├── index.md
│   ├── installation.md
│   ├── chat.md
│   ├── bubble.md
│   ├── bubble-list.md
│   ├── sender.md
│   ├── markdown.md
│   └── prompts.md
├── theme/
│   ├── colors.md
│   ├── dark-mode.md
│   ├── tokens.md
│   └── editor.md
└── changelog/
```

## 9.4 文档展示布局

桌面端采用顶部导航、左侧组件导航、中间内容、右侧目录布局。

```text
┌──────────────────────────────────────────────────────────────┐
│ FitUI      指南   基础组件   AI组件   主题       搜索   主题 │
├──────────────┬─────────────────────────────────┬─────────────┤
│ 基础组件      │ Button 按钮                     │ 本页目录    │
│              │                                 │             │
│ Basic        │ 用于触发业务操作。                │ 基础用法    │
│  Button      │                                 │ 颜色        │
│  Icon        │ ┌─────────────────────────────┐ │ 尺寸        │
│  Tag         │ │  [主要按钮]   [次要按钮]     │ │ 加载状态    │
│              │ │                             │ │ API         │
│ Form         │ ├─────────────────────────────┤ │             │
│  Input       │ │ Size   [sm] [md] [lg]       │ │             │
│  Select      │ │ Color  [Primary         ▼]  │ │             │
│              │ │ Loading               [○]   │ │             │
│ Data         │ ├─────────────────────────────┤ │             │
│  Table       │ │ 查看源码   复制   独立打开    │ │             │
│              │ └─────────────────────────────┘ │             │
└──────────────┴─────────────────────────────────┴─────────────┘
```

布局规格：

- 顶部导航高 64px。
- 左侧导航默认宽 248px。
- 右侧目录宽 200px。
- 正文最大宽 960px。
- 小于 1280px 隐藏右侧目录。
- 小于 960px 使用抽屉式左侧导航。
- 移动端演示区允许局部横向滚动，页面禁止整体水平溢出。

## 9.5 纯 Vapor 演示架构

```text
VitePress 2
    │
    ├── Markdown 正文
    ├── Props 控制面板
    ├── 示例源码
    └── DemoFrame
            │
            │ postMessage
            ▼
      Vapor Playground
            │
            ├── 基础组件示例
            ├── AI 组件示例
            └── 主题预览
```

VitePress 负责内容、导航及操作面板。独立 Playground 使用 `createVaporApp()`，通过 iframe 嵌入组件演示。

双方采用具备版本号和示例 ID 的消息协议。

```ts
type FitDemoEvent =
  | 'demo:ready'
  | 'demo:update-props'
  | 'demo:update-theme'
  | 'demo:resize'
  | 'demo:reset'
  | 'demo:error'
```

必须校验消息来源、目标窗口和示例 ID。传递经过定义的可序列化属性，禁止执行来自消息的任意代码。

示例使用 `import.meta.glob` 动态加载，源码按示例读取，禁止首次进入文档站时加载全部组件示例源码。

## 9.6 每个组件文档的验收模板

- [ ] 中文组件介绍。
- [ ] 安装及导入示例。
- [ ] 基础用法。
- [ ] 主要交互属性演示。
- [ ] 明暗模式切换。
- [ ] 实时 Props 调试。
- [ ] 同步更新的源码。
- [ ] 一键复制。
- [ ] 独立打开 Playground。
- [ ] Props 表格。
- [ ] Events 表格。
- [ ] Slots 表格。
- [ ] Exposes 表格。
- [ ] CSS Variables 表格。
- [ ] 无障碍说明。
- [ ] Vue 3.6 Vapor 使用说明。
- [ ] 源码链接。

不适用的 API 分类明确标记无对应能力。

## 9.7 在线主题编辑器

首版提供：

- 品牌色调整。
- Light、Dark 切换。
- 控件尺寸调整。
- 圆角调整。
- Button、Input、Card、Dialog、Table 实时预览。
- 重置主题。
- 复制 CSS Variables。
- 导出主题 CSS 文件。

首版不提供任意 Vue 源码在线编译沙盒。

---

# 第十章 Git Worktree 多智能体协同机制

## 10.1 组织架构

```text
                    项目负责人
                         │
                  集成智能体 Lead
                         │
          ┌──────────────┼──────────────┐
          │              │              │
       Agent A        Agent B        Agent C
          │              │              │
      Worktree A     Worktree B     Worktree C
          │              │              │
       独立分支        独立分支        独立分支
          │              │              │
          └──────────────┼──────────────┘
                         │
                 fit2/integration
```

角色按任务动态分配。评审智能体占用并行智能体名额。

| 角色 | 职责 |
|---|---|
| Lead | 任务分派、架构决策、公共配置、依赖、集成、最终验收 |
| Agent A | 当前批次独立模块 |
| Agent B | 当前批次独立模块 |
| Agent C | 当前批次独立模块或独立评审 |

同一时间最多运行四名智能体。

## 10.2 分支命名

```text
dev-vite8                         # 保留原始基线
fit2/integration                  # 2.0 集成分支

fit2/p01-build
fit2/p02-theme
fit2/p03-testing

fit2/c01-button
fit2/c02-basic
fit2/c03-display

fit2/a01-markdown
fit2/a02-sender

fit2/d01-docs-shell
fit2/q01-e2e
```

分支命名格式：

```text
fit2/<任务编号小写>-<英文任务名称>
```

每个任务一个新分支，禁止两个智能体同时检出或修改同一分支。

## 10.3 Worktree 目录

优先使用执行环境提供的原生 worktree 管理能力。使用 Git 手工管理时，统一放置在：

```text
H:\MyCodeSpace\FitUI\.worktrees\
├── integration\
├── p01\
├── p02\
├── p03\
└── ...
```

创建前必须检查已有 worktree，并确保 `.worktrees/` 已被 Git 忽略。初始忽略可通过本地仓库的 Git exclude 配置完成，随后在集成分支正式维护 `.gitignore`。

以下命令为未来执行阶段使用，本次规划阶段不执行。

```powershell
git status --short --branch
git worktree list
git rev-parse dev-vite8

git worktree add -b fit2/integration `
  .worktrees/integration f50d02d44229
```

完成阶段 0 并提交基础规范后，创建首批任务分支。

```powershell
git worktree add -b fit2/p01-build `
  .worktrees/p01 fit2/integration

git worktree add -b fit2/p02-theme `
  .worktrees/p02 fit2/integration

git worktree add -b fit2/p03-testing `
  .worktrees/p03 fit2/integration
```

每个任务在自己的工作目录执行依赖安装。

```powershell
Set-Location .worktrees/p01/v2

pnpm install --frozen-lockfile
```

pnpm 可以共享全局 store，各 worktree 独立维护自己的 `node_modules`、缓存、构建输出和测试报告。

禁止通过链接共享整个 `node_modules`。

## 10.4 端口分配

| 智能体 | Playground | Docs | 测试服务 |
|---|---:|---:|---:|
| Lead | 5100 | 5200 | 5300 |
| Agent A | 5101 | 5201 | 5301 |
| Agent B | 5102 | 5202 | 5302 |
| Agent C | 5103 | 5203 | 5303 |

使用独立环境变量传递端口并启用 `strictPort`，避免服务自动占用其他智能体端口。

每个开发智能体的 Vitest worker 上限为 2，Playwright 默认使用 1 个 worker。完整浏览器矩阵由 Lead 串行执行。

## 10.5 文件所有权

| 文件或目录 | 唯一负责人 |
|---|---|
| 根目录配置 | Lead |
| `v2/package.json` | Lead |
| `pnpm-lock.yaml` | Lead |
| `pnpm-workspace.yaml` | Lead |
| `tsconfig` 公共配置 | Lead |
| `.github/workflows` | Lead |
| `.husky` | Lead |
| `AGENTS.md` | Lead |
| 任务清单及架构规范 | Lead |
| `internal/build` | 构建任务负责人 |
| `packages/theme` | 主题任务负责人 |
| `packages/ui/src/button` | Button 任务负责人 |
| `packages/ai/src/sender` | Sender 任务负责人 |
| 文档主题及页面框架 | 文档任务负责人 |
| 组件自己的示例和文档内容 | 对应组件任务负责人 |

其他智能体需要新增依赖时，提交依赖申请，说明包名、版本、用途和替代方案。Lead 统一修改依赖和锁文件并提交。

跨模块导出通过生成器完成，禁止多人编辑同一个全局注册清单。

## 10.6 每个智能体的任务领取协议

每张任务卡必须包含以下内容。

```yaml
id: C01
title: 基础按钮与图标样板
branch: fit2/c01-button
worktree: .worktrees/c01
depends_on:
  - P01
  - P02
  - P03

allowed_paths:
  - v2/packages/ui/src/button/
  - v2/packages/ui/src/icon/
  - v2/packages/ui/src/divider/
  - v2/packages/icons/
  - v2/apps/docs/docs/components/button.md
  - v2/apps/docs/docs/components/icon.md
  - v2/apps/docs/docs/components/divider.md

acceptance:
  - vapor-native
  - unit-tests
  - dark-mode
  - accessible
  - automatic-css
  - documentation
```

Lead 在分发时写入实际基准提交 SHA、工作目录绝对路径、端口以及已合并的前置依赖。

任务状态统一为：

```text
BACKLOG
   ↓
READY
   ↓
IN_PROGRESS
   ↓
SELF_TESTED
   ↓
IN_REVIEW
   ↓
APPROVED
   ↓
MERGED
   ↓
ACCEPTED
```

出现阻塞时进入 `BLOCKED`，记录阻塞原因、需要的接口和负责人。

任务状态由 Lead 统一维护，开发智能体提交独立交付报告，避免多人修改同一份进度文件。

---

# 第十一章 Superpowers 执行流程

所有执行智能体使用 Superpowers 工作流。对于本计划已经确定的需求，直接依据任务卡执行。

| 工作环节 | 使用技能 |
|---|---|
| 新增需求或架构变更 | `superpowers:brainstorming` |
| 子任务实施计划 | `superpowers:writing-plans` |
| 工作区隔离 | `superpowers:using-git-worktrees` |
| 独立任务并发 | `superpowers:dispatching-parallel-agents` |
| 按任务执行 | `superpowers:executing-plans` |
| 测试驱动开发 | `superpowers:test-driven-development` |
| 问题定位 | `superpowers:systematic-debugging` |
| 申请代码评审 | `superpowers:requesting-code-review` |
| 处理评审意见 | `superpowers:receiving-code-review` |
| 完成前验证 | `superpowers:verification-before-completion` |
| 分支收尾 | `superpowers:finishing-a-development-branch` |

每个智能体使用独立上下文，仅接收本计划、项目规范、任务卡、必要依赖接口和已确认的设计决策。

## 11.1 标准开发流程

每个功能遵循 Red → Green → Refactor。

- [ ] 阅读 `AGENTS.md`、任务卡和关联规范。
- [ ] 确认当前 worktree、任务分支和基准 SHA。
- [ ] 确认允许修改范围。
- [ ] 安装锁定依赖。
- [ ] 运行任务基线检查。
- [ ] 编写最小失败测试。
- [ ] 验证测试因目标行为缺失而失败。
- [ ] 编写最小实现。
- [ ] 验证测试通过。
- [ ] 重构并重新运行测试。
- [ ] 完成主题与交互状态。
- [ ] 补充文档示例。
- [ ] 完成类型、静态检查和构建。
- [ ] 检查 Git diff。
- [ ] 提交代码。
- [ ] 输出交付报告。
- [ ] 等待独立评审和集成。

## 11.2 智能体禁止行为

- 禁止修改其他智能体的 worktree。
- 禁止跨任务修改未授权目录。
- 禁止直接修改公共锁文件。
- 禁止自行增加团队约定之外的技术框架。
- 禁止通过删除测试、跳过测试或降低覆盖率要求解决失败。
- 禁止通过忽略类型错误完成交付。
- 禁止未经评审批量更新视觉快照。
- 禁止执行 `git reset --hard`、`git clean -fd`、强制推送。
- 禁止跳过 Git Hooks。
- 禁止自行合并到集成分支。
- 禁止远程推送、发包、部署或创建正式发布标签。
- 禁止调用真实 AI 模型服务完成测试。

---

# 第十二章 分阶段实施与并行排期

各阶段以验收结果作为进入下一阶段的条件。

## 阶段 0 — 工程准备和技术验证

**负责人：Lead**

- [ ] 建立集成 worktree。
- [ ] 创建独立 `v2/` 工作区。
- [ ] 建立新版 `AGENTS.md`。
- [ ] 在 `docs/superpowers/` 固化本计划、设计规范与任务卡。
- [ ] 固化 34 个组件目录、43 个公开组件和 332 条旧测试的迁移清单。
- [ ] 锁定 Vue 3.6、编译器、Vite 8 等版本。
- [ ] 验证纯 Vapor SFC 编译。
- [ ] 验证 `createVaporApp()` 挂载。
- [ ] 验证组件 Props、事件、插槽及双向绑定。
- [ ] 验证 `vue-tsc` 声明生成。
- [ ] 验证自动导入方案。
- [ ] 验证 VitePress 和 Vapor 示例应用隔离。
- [ ] 建立基础 CI 和任务运行命令。

**交付物**

- 工程骨架。
- 技术兼容矩阵。
- 架构决策记录。
- 完整任务清单。
- 可运行的最小 Vapor 示例。
- 锁定依赖版本。
- 旧版行为基线。

**验收门槛**

纯 Vapor 从源码编译、浏览器渲染、生产构建到类型消费全部跑通。

如 RC 版本存在阻塞，记录最小复现并集中调整版本。禁止单个智能体自行退回 Vue 3.5 或 VDOM 实现。

---

## 阶段 1 — 基础设施并行建设

| 智能体 | 任务编号 | 内容 |
|---|---|---|
| Agent A | P01 | 构建系统、组件清单、Resolver、类型声明 |
| Agent B | P02 | Design Tokens、暗黑主题、ConfigProvider、useTheme |
| Agent C | P03 | Vitest、Vapor 测试宿主、Playwright、视觉测试 |
| Lead | I01 | 任务调度、公共配置、代码规范、集成评审 |

### P01 构建系统

- 多入口库构建。
- 自动生成组件导出。
- CSS 拆分与自动引入。
- Resolver 生成。
- ESM 发布结构。
- npm tarball 产物检查。
- 开发命令及组件生成器。

### P02 主题系统

- 基础色板。
- 语义变量。
- 尺寸和排版。
- 明暗主题。
- 局部主题覆盖。
- 主题持久化。
- 动效与焦点规范。

### P03 测试系统

- Vitest 项目配置。
- 基于真实 Vapor 应用挂载的测试工具。
- DOM 查询和事件测试。
- Playwright 项目。
- 视觉快照及无障碍工具。
- 公共 fixture 管理。

**阶段验收**

三部分合并后，能够使用统一命令生成、构建、测试并预览一个纯 Vapor 组件。

---

## 阶段 2 — 设计样板与文档框架

| 智能体 | 任务编号 | 内容 |
|---|---|---|
| Agent A | C01 | FitButton、FitIcon、FitDivider |
| Agent B | D01 | VitePress 首页、导航、主题、分类隔离 |
| Agent C | D02 | Vapor Playground、DemoFrame、Props 调试、源码同步 |
| Lead | I02 | 构建产物及整体视觉验收 |

**阶段验收**

- Button 覆盖五种变体及全部语义颜色。
- 三种尺寸符合 28、36、44px 规范。
- 所有状态具备两套主题。
- 手动导入无需额外引入 CSS。
- 自动导入在真实 Vapor 模板有效。
- 异步加载组件时关联 CSS 正确加载。
- 文档可以修改 Button 属性并复制同步源码。
- 基础组件与 AI 组件导航完全隔离。
- 样板视觉快照经过独立评审。

该阶段通过后冻结基础视觉规则、组件目录模板和公共 API 契约。

---

## 阶段 3 — 基础及表单组件

### 批次 3A

| 智能体 | 任务 |
|---|---|
| Agent A | C02 · Tag、Badge、Avatar、Progress |
| Agent B | C03 · Card、Empty、Skeleton、Result |
| Agent C | C04 · Checkbox、Radio、Switch、Form |

### 批次 3B

| 智能体 | 任务 |
|---|---|
| Agent A | C05 · Input、InputNumber、Textarea |
| Agent B | C06 · Dialog、Drawer、Loading，交付公共浮层管理 |
| Agent C | C08 · Alert、Message、Notification |

C08 的消息状态与生命周期可独立开发，最终浮层联调依赖 C06 和已冻结的浮层接口。

**阶段验收**

- 表单输入、双向绑定、校验和重置通过。
- 键盘操作及中文输入法通过。
- 弹层焦点恢复、关闭和层级通过。
- 嵌套主题及暗色浮层通过。
- 所有已迁移组件拥有独立文档和测试。

---

## 阶段 4 — 复杂交互与数据组件

### 批次 4A

| 智能体 | 任务 |
|---|---|
| Agent A | C07 · Tooltip、Popover、Dropdown |
| Agent B | C09 · Table、Pagination |
| Agent C | C10 · Menu、Tabs、Breadcrumb |

### 批次 4B

| 智能体 | 任务 |
|---|---|
| Agent A | C11 · Select、CodeBlock |
| Agent B | D03 · 基础组件文档总览、搜索及 API 文档检查 |
| Agent C | Q01 · 基础组件全量 E2E 与迁移对照 |

**阶段验收**

- 全部 34 个旧组件目录完成对应实现。
- 43 个已有公开组件能力全部进入迁移矩阵。
- 原始 332 条测试均有对应行为测试，或具有明确的破坏性变更说明和替代测试。
- 无新增 VDOM 依赖。
- Table、Select、Tabs 和弹层专项测试通过。
- 基础组件文档覆盖率达到 100%。

---

## 阶段 5 — AI 组件体系

### 批次 5A

| 智能体 | 任务 |
|---|---|
| Agent A | A01 · FitAiMarkdown、FitAiBubble |
| Agent B | A02 · FitAiSender、FitAiPrompts |
| Agent C | D04 · AI 独立文档区及聊天示例框架 |

### 批次 5B

| 智能体 | 任务 |
|---|---|
| Agent A | A03 · FitAiBubbleList、FitAiChat |
| Agent B | D05 · 在线主题编辑器 |
| Agent C | Q02 · AI 交互、流式更新及 Markdown 测试 |

**阶段验收**

- 6 个 AI 组件完整交付。
- 支持本地模拟流式聊天。
- 支持发送、停止、错误、取消及滚动控制。
- AI 文档侧边栏和基础组件彻底分离。
- Core 独立安装和构建时不引入 AI 模块。
- AI 组件能够继承 Core 主题系统。

---

## 阶段 6 — 性能、质量与发布候选

| 智能体 | 任务 |
|---|---|
| Agent A | Q03 · 性能基准、构建体积、Tree Shaking |
| Agent B | Q04 · 无障碍、视觉回归、移动端兼容 |
| Agent C | R01 · 迁移指南、发布说明、Changesets |
| Lead | I06 · 全量集成、最终切换、候选版本验收 |

- [ ] 完成全量测试。
- [ ] 完成构建产物检查。
- [ ] 完成干净消费项目验证。
- [ ] 完成旧 API 到新 API 的迁移指南。
- [ ] 完成文档静态构建及部署路径测试。
- [ ] 更新根目录工程结构。
- [ ] 更新 CI、Husky 和 README。
- [ ] 运行发布前检查。
- [ ] 生成本地候选版本 tarball。
- [ ] 输出最终验收报告。

最终交付停留在本地 `fit2/integration` 分支，等待项目负责人决定远程集成和发布。

---

# 第十三章 测试和质量验收

## 13.1 统一执行命令

以下为阶段 0 和阶段 1 需要建立的新版脚本接口，迁移期间在 `v2/` 工作区执行。

| 命令 | 功能 |
|---|---|
| `pnpm dev` | 启动 Vapor Playground |
| `pnpm docs:dev` | 启动文档站及关联示例 |
| `pnpm build` | 构建两个公开组件包 |
| `pnpm build:ui` | 构建基础组件 |
| `pnpm build:ai` | 构建 AI 组件 |
| `pnpm docs:build` | 构建文档及示例应用 |
| `pnpm lint` | Oxlint 静态检查 |
| `pnpm format:check` | 格式检查 |
| `pnpm typecheck` | TypeScript 与 Vue 类型检查 |
| `pnpm test:unit` | 单元测试 |
| `pnpm test:coverage` | 测试覆盖率 |
| `pnpm test:e2e` | 浏览器交互测试 |
| `pnpm test:visual` | 视觉回归 |
| `pnpm test:a11y` | 无障碍测试 |
| `pnpm test:package` | tarball 消费测试 |
| `pnpm test:treeshake` | 按需加载验证 |
| `pnpm test:perf` | 性能基准 |
| `pnpm verify` | 全量交付检查 |

## 13.2 单元测试规范

每个组件至少覆盖适用的以下行为。

| 类别 | 测试内容 |
|---|---|
| 默认行为 | 默认值、结构、可访问名称 |
| Props | 参数变化、边界值 |
| Events | 触发次数、参数 |
| Slots | 默认插槽、具名插槽、作用域插槽 |
| Model | 初始值、输入、父级更新 |
| 状态 | 禁用、加载、只读、错误 |
| 主题 | 明暗模式、局部覆盖 |
| 键盘 | Tab、Enter、Space、Esc、方向键 |
| 生命周期 | 挂载、卸载、重新挂载 |
| 清理 | 定时器、监听器、观察器 |
| 类型 | 公开泛型、合法及非法调用 |

测试优先验证最终 DOM 和用户可见行为。禁止依赖 Vue 私有实例内部结构完成测试。

## 13.3 覆盖率目标

| 指标 | 最低目标 |
|---|---:|
| Statements | 90% |
| Lines | 90% |
| Functions | 90% |
| Branches | 85% |
| 公共工具函数 Lines | 95% |
| 核心交互行为 | 100% 有对应测试 |
| 当前计划内文档覆盖率 | 100% |

对生成代码、声明文件和纯示例代码设置明确排除规则，禁止通过排除业务逻辑提高覆盖率。

## 13.4 浏览器测试

Playwright 至少覆盖：

- Chromium
- Firefox
- WebKit

视口矩阵：

| 设备 | 尺寸 |
|---|---|
| 桌面 | 1440 × 900 |
| 小型桌面 | 1280 × 800 |
| 平板 | 768 × 1024 |
| 手机 | 390 × 844 |

关键场景包括：

1. Button 的禁用和加载。
2. Input 中文输入法。
3. Form 校验及重置。
4. Select 搜索、选择、清空。
5. Dialog 焦点循环。
6. Drawer 和 Dialog 嵌套。
7. Dropdown 外部点击关闭。
8. Table 排序、选择和分页。
9. Tabs 键盘切换。
10. Message 自动销毁。
11. 暗黑模式及局部主题。
12. AI 流式更新。
13. AI 发送与停止。
14. 文档 Props 调试与源码同步。
15. 文档分类隔离。

## 13.5 视觉回归

- 每个组件至少建立 Light、Dark 两组基准截图。
- 交互控件额外覆盖 Hover、Focus、Disabled 等关键状态。
- 固定截图环境、字体和视口。
- 截图前关闭动画并等待字体加载。
- 默认允许的像素差异比例为 0.2%。
- 含排版、配色、尺寸或布局变化的差异需要人工或独立评审智能体确认。
- 禁止将批量更新快照作为修复测试失败的手段。

## 13.6 无障碍验收

依据 WCAG 2.2 AA 的相关要求。

- 普通文本对比度至少 4.5:1。
- 大号文字对比度至少 3:1。
- 必要控件边界与状态提示对比度至少 3:1。
- 所有交互控件具备可见焦点。
- 所有可点击图标具有可访问名称。
- 弹窗具有正确的角色、名称和焦点管理。
- 表单错误与控件关联。
- 动态消息具备适当的 live region。
- axe-core 不允许出现未处理的严重及关键问题。

参考 [WCAG 文字对比度](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)、[非文字对比度](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) 和 [Dialog 交互规范](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)。

## 13.7 性能验收

建立以下独立测试场景。

| 场景 | 测试规模 |
|---|---:|
| Button 首次挂载 | 1,000 个 |
| Button 状态更新 | 1,000 个 |
| Input 受控更新 | 500 个 |
| Table 渲染 | 1,000 行 × 10 列 |
| Table 排序 | 1,000 行 |
| BubbleList | 500 条消息 |
| Streaming | 连续 1,000 次内容增量 |
| Dialog 挂载与卸载 | 100 次 |

使用同一设备、同一浏览器版本和相同数据进行对比。每个场景预热 3 次，正式执行 10 次，记录中位数、P95 和内存趋势。

以阶段 2 和对应旧版可复现场景建立基准。后续同一场景中位数退化超过 10% 时阻止集成，完成原因分析后重新评审。

不得提前宣称 Vapor 已经产生具体性能提升。

## 13.8 按需加载验收矩阵

| 消费场景 | 预期结果 |
|---|---|
| 仅导入 FitButton | 自动加载 Button 和必要主题 |
| 同时导入 Button、Input | 公共主题只出现一次 |
| 未使用导入 | 不保留未使用组件样式 |
| 使用 Resolver | 自动导入 JS、类型和 CSS |
| 异步导入 Table | 首屏不加载 Table 专属资源 |
| 仅使用 Core | 无 AI、Markdown、Shiki 业务依赖 |
| 使用 AI Bubble | 不自动引入完整 AI 组件库 |
| 使用单个 Icon | 不引入完整图标集合 |
| 全量入口 | 所有组件正常注册及展示 |
| npm tarball 安装 | 独立项目可完成构建及类型检查 |

所有场景都必须基于独立消费项目验证，禁止仅通过源码路径别名判断发布包可用性。

---

# 第十四章 Git 代码提交规范

## 14.1 Conventional Commits

沿用仓库现有 Commitlint 支持的类型。

```text
<type>(<scope>): <中文描述>
```

| 类型 | 用途 |
|---|---|
| feat | 新功能 |
| fix | 问题修复 |
| refactor | 代码重构 |
| perf | 性能优化 |
| style | 代码格式调整 |
| test | 测试 |
| docs | 文档 |
| build | 构建及依赖 |
| ci | 持续集成 |
| chore | 工程维护 |
| revert | 回滚 |

统一要求：

- 标题最多 100 个字符。
- 新版提交必须包含 scope。
- scope 使用小写英文和短横线。
- 中文描述明确说明本次改动。
- 一个提交只处理一个可独立理解的变更。
- 禁止使用“更新代码”“修改问题”“完成任务”等模糊描述。
- 禁止提交与当前任务无关的代码。
- 禁止提交构建产物、缓存和临时文件。
- 破坏性变更必须提供 `BREAKING CHANGE` 说明。

## 14.2 推荐提交示例

```text
build(workspace): 初始化 FitUI 2.0 独立工作区

feat(theme): 增加深海青主题及语义颜色变量

feat(button): 实现 Vapor 原生按钮及加载状态

test(button): 覆盖禁用状态下的点击行为

fix(dialog): 修复嵌套弹窗关闭后的焦点恢复

perf(icons): 移除全量图标样式并支持独立导入

feat(ai-sender): 支持中文输入法和停止生成

docs(button): 增加实时属性调试示例

ci(test): 增加浏览器测试和按需加载检查
```

破坏性变更示例：

```text
feat(button)!: 统一按钮颜色和变体属性

BREAKING CHANGE: FButton 更名为 FitButton，
原 type 语义迁移至 color，原生按钮类型使用 type。
```

## 14.3 提交前检查

每次提交必须执行：

```powershell
git status --short
git diff --check
git diff --stat

pnpm lint
pnpm format:check
pnpm typecheck
```

同时运行本任务关联的单元测试。

仅暂存任务范围内的文件，避免使用 `git add .` 导致无关内容进入提交。

---

# 第十五章 代码评审和集成规范

## 15.1 两阶段评审

每个独立任务至少经过两类检查。

### 第一轮：需求符合性评审

- 是否完整覆盖任务卡。
- 是否满足纯 Vapor 约束。
- 是否遵循已冻结的组件 API。
- 是否正确支持按需加载。
- 是否支持明暗主题。
- 是否超出授权修改范围。
- 是否满足基础组件与 AI 组件隔离要求。

### 第二轮：工程质量评审

- TypeScript 类型质量。
- 响应式逻辑。
- 生命周期清理。
- 样式隔离。
- 性能和包体积。
- 测试有效性。
- 无障碍和键盘操作。
- 是否存在重复实现。
- 文档与实际 API 是否一致。

评审不得完全依赖开发智能体提供的自测结果。评审者需要查看实际 diff 并运行关键验证。

## 15.2 问题等级

| 等级 | 说明 | 处理方式 |
|---|---|---|
| P0 | 构建失败、核心功能不可用、架构违规 | 阻止合并 |
| P1 | 功能缺失、主题异常、资源泄漏、关键交互错误 | 阻止合并 |
| P2 | 一般体验缺陷、非关键文档缺失 | 原则上合并前修复 |
| P3 | 可选优化和建议 | 记录后续任务 |

## 15.3 集成顺序

```text
任务完成
   ↓
查看任务 Diff
   ↓
需求符合性评审
   ↓
工程质量评审
   ↓
集成负责人合并
   ↓
运行集成测试
   ↓
记录验收结果
   ↓
分发下一批任务
```

仅 Lead 允许执行集成分支合并操作。

采用 `--no-ff` 保留每个任务独立的合并边界，便于出现问题时按任务回滚。

```powershell
git -C .worktrees/integration merge `
  --no-ff fit2/c01-button `
  -m "chore(integration): 合并 C01 基础组件样板"
```

合并后执行受影响模块测试和依赖检查。每一批次结束后运行完整 `pnpm verify`。

出现冲突时：

1. 立即暂停当前合并。
2. 确认冲突文件的唯一负责人。
3. 由 Lead 协调所属智能体解决。
4. 重新运行双方相关测试。
5. 重新进行关键代码评审。
6. 验证通过后完成集成。

禁止使用无差别覆盖的方式消除冲突。

## 15.4 Worktree 回收

满足以下条件后，由 Lead 回收任务 worktree。

- 分支已合并。
- Git 工作区干净。
- 无未提交文件。
- 任务报告已归档。
- 集成测试通过。
- 相关开发服务器已停止。

使用 `git worktree remove` 正常回收。禁止强制移除存在未提交内容的工作区。

---

# 第十六章 CI/CD 与版本发布

## 16.1 CI 改造

当前仓库仍存在 Node.js 16 的部署流程、重复的 Pages 部署工作流及分支推送触发发布机制，需要统一调整。

新版 CI 拆分为以下任务。

```text
Install
   │
   ├── Lint
   ├── Format Check
   ├── Type Check
   ├── Unit Tests
   │
   └── Build
         ├── Package Consumer Tests
         ├── Tree Shaking Tests
         ├── Documentation Build
         ├── E2E Tests
         └── Visual / Accessibility Tests
```

统一要求：

- 固定 Node.js 和 pnpm 版本。
- 使用 `pnpm install --frozen-lockfile`。
- 工程检查覆盖集成分支和目标 PR。
- 防止 CI 依赖本地环境文件。
- 禁止提交 `.vitepress/cache` 或生成的静态站点文件。
- 文档构建阶段只生成部署产物。
- 正式发布改为项目负责人手动触发。
- 禁止开发任务分支触发 npm 发布。

## 16.2 版本策略

使用 Changesets 管理两个公开包。

```text
@geniusmanyxh/fit-ui
    2.0.0-alpha.1
    2.0.0-beta.1
    2.0.0-rc.1
    2.0.0

@geniusmanyxh/fit-ai
    1.0.0-alpha.1
    1.0.0-beta.1
    1.0.0-rc.1
    1.0.0
```

基础组件库和 AI 组件库独立维护版本号，AI 显式声明兼容的 Core 版本范围。

Vue 3.6 仍处于预发布阶段时，FitUI 可以交付本地发布候选版本，并明确标注上游版本要求。正式公开发布由项目负责人另行决定。

## 16.3 迁移指南

必须提供以下内容。

| 旧版 | 新版 |
|---|---|
| `FButton` | `FitButton` |
| `FModal` | `FitDialog` |
| `FToolTip` | `FitTooltip` |
| `type="primary"` | `color="primary"` |
| `plain` | `variant="outline"` |
| `text` | `variant="text"` |
| `size="small"` | `size="sm"` |
| `size="medium"` | `size="md"` |
| `size="large"` | `size="lg"` |
| `.f-*` | `.fit-*` |
| `--f-*` | `--fit-*` |
| 普通 Vue 应用 | Vue 3.6 Vapor 应用 |
| CJS Require | ESM Import |
| 手动全局样式 | 组件自动样式关联 |

每一项原公开组件及 API 的保留、改名、替换和移除结果均记录在迁移矩阵中。

---

# 第十七章 智能体交付模板

每个开发智能体完成任务后，使用以下格式提交交付报告。

```markdown
# 任务交付报告

## 一、任务信息

- 任务编号
- 任务名称
- 开发分支
- Worktree 路径
- 基准 SHA
- 最终提交 SHA

## 二、完成内容

- 已实现功能
- 新增或修改的公开 API
- 组件及主题支持情况
- 文档更新内容

## 三、修改范围

- 新增文件
- 修改文件
- 删除文件
- 是否涉及公共接口
- 是否涉及依赖变更

## 四、测试证据

- 实际执行的测试命令
- 单元测试通过数量
- 覆盖率
- 类型检查结果
- 静态检查结果
- 构建结果
- 明暗模式截图
- 浏览器测试结果
- 按需加载验证结果

## 五、风险及依赖

- 已知限制
- 未完成事项
- 依赖其他任务的内容
- 是否存在破坏性变更

## 六、提交记录

- Commit SHA
- Commit Message

## 七、交付状态

READY_FOR_REVIEW / BLOCKED
```

禁止使用“应该可以”“理论上没问题”作为测试证据。所有通过结论必须关联实际运行结果。

---

# 第十八章 最终交付标准

## 18.1 工程架构

- [ ] Vue 3.6 纯 Vapor 模式。
- [ ] Vite 8 + Rolldown。
- [ ] 独立 ESM 与类型声明。
- [ ] 无循环依赖。
- [ ] 无未公开的内部依赖泄漏。
- [ ] 自动组件注册清单。
- [ ] 公共工具和业务组件职责清晰。

## 18.2 基础组件

- [ ] 34 个现有组件目录全部完成迁移。
- [ ] 43 个旧组件及子组件完成行为对照。
- [ ] FitConfigProvider 和 useTheme 可用。
- [ ] 所有交互组件支持键盘操作。
- [ ] 所有组件支持暗黑模式。
- [ ] 所有组件支持按需加载和自动样式。

## 18.3 AI 组件

- [ ] 6 个 AI 核心组件交付。
- [ ] 独立 npm 包。
- [ ] 完整聊天示例。
- [ ] 模拟流式交互。
- [ ] 与基础包依赖正确隔离。

## 18.4 文档系统

- [ ] VitePress 2 文档站。
- [ ] 基础组件及 AI 组件导航完全独立。
- [ ] 所有计划内组件具备文档。
- [ ] 实时 Props 调试可用。
- [ ] 示例源码同步及复制可用。
- [ ] 独立 Vapor Playground 可用。
- [ ] 主题编辑器可用。
- [ ] 暗黑模式和移动端通过验收。

## 18.5 质量保障

- [ ] 全量单元测试通过。
- [ ] 类型检查无错误。
- [ ] 新版静态检查无警告和错误。
- [ ] 视觉回归通过。
- [ ] 无障碍测试通过。
- [ ] 浏览器测试通过。
- [ ] 构建体积符合预算。
- [ ] 版本迁移指南完整。
- [ ] 两个 npm tarball 在独立项目安装验证通过。
- [ ] Git 工作区干净。
- [ ] 无未解决 P0、P1 问题。

---

# 第十九章 交给集成智能体的启动指令

以下内容可以直接作为后续多智能体开发的主控指令。

```text
你是 FitUI 2.0 项目的集成负责人 Lead。

请严格按照《FitUI 2.0 全面重构与多智能体协同开发计划》
组织开发，使用 Superpowers 工作流和 Git Worktree。

项目基础信息

1. 当前仓库为 H:\MyCodeSpace\FitUI。
2. 以 dev-vite8 的 f50d02d44229 为基准。
3. 保留原始分支和现有 1.x 工程作为对照。
4. 在独立集成 worktree 建立 v2 工作区。
5. 使用 Vue 3.6 纯 Vapor、Vite 8、ESM。
6. 所有文件均以 UTF-8 编码读取和写入。
7. 最多 1 名 Lead 和 3 名并行开发或评审智能体。
8. 每个开发任务必须使用独立的 Git worktree 和任务分支。
9. 只有 Lead 可以修改锁文件、根配置、公共接口及集成分支。
10. 未经项目负责人明确授权，不得推送、发布或部署。

立即执行阶段 0。

首先将本计划固化到 docs/superpowers/plans/，
将技术架构、UI 规范、组件规范和协作规则分别写入
docs/superpowers/specs/，并建立新版 AGENTS.md。

根据计划生成独立任务卡，写清每个任务的依赖、
文件所有权、交付物和验收命令。

阶段 0 验证纯 Vapor 编译、构建、类型、自动导入、
样式关联及 VitePress 隔离。

阶段 0 通过后，分别分派 P01、P02、P03 给三个独立智能体。

每个任务严格执行测试驱动开发、独立评审、完成前验证。
不得提前并行开展依赖尚未完成的任务。

每个阶段向项目负责人汇报已完成任务、实际测试结果、
提交 SHA、当前风险和下一阶段目标。

所有任务由 Lead 串行合并到 fit2/integration。

最终完成全部本地验收、迁移文档及候选发布包，
保留本地集成分支，等待项目负责人决定远程发布。
```

---

**计划交付说明**

本计划已经纳入已确认的技术方向、组件命名、UI 配色、AI 范围、文档隔离和多智能体协作方式。性能预算、覆盖率、目录划分和阶段批次为本计划制定的工程默认值。

当前处于计划模式，尚未修改仓库文件、安装新版依赖、创建 worktree 或启动开发智能体。现有项目的 332 条单元测试已实际通过，新版 Vapor、构建产物和视觉效果将在各自交付阶段验证。

