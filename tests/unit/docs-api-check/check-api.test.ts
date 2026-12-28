import { describe, expect, it } from 'vitest'
import {
  buildImplApi,
  compareComponent,
  normalizeDefault,
  parseEmitsInterface,
  parseMdApi,
  parsePropsInterface,
  parseSfc,
} from '../../../apps/docs/scripts/check-api.mjs'

// D03 API 检查脚本解析器单测：覆盖 md 标题变体 / 散文归属 / 表格列变体，
// 以及实现侧 types 接口、SFC 解构默认值、defineModel、defineEmits、defineExpose、插槽。

const standardMd = `# FitWidget  widget

## 实时 Props 调试

<DemoPanel demo="core/widget/basic" />

## Props

### FitWidget

| 属性     | 说明         | 类型        | 默认值                 |
| -------- | ------------ | ----------- | ---------------------- |
| color    | 语义色       | \`string\`  | \`'primary'\`（可继承） |
| disabled | 禁用         | \`boolean\` | \`false\`              |
| label    | 标签文本     | \`string\`  | —（必填）              |
| size     | 尺寸         | \`string\`  | 继承全局，缺省 \`'md'\` |

### FitWidgetGroup

| 属性 | 说明     | 类型       | 默认值 |
| ---- | -------- | ---------- | ------ |
| size | 子项尺寸 | \`string\` | —      |

### FitWidgetRule

| 字段     | 说明 | 类型        |
| -------- | ---- | ----------- |
| required | 必填 | \`boolean\` |

## Events

| 事件              | 说明 | 回调参数        |
| ----------------- | ---- | --------------- |
| update:modelValue | 变化 | \`(v: string)\` |
| change            | 切换 | —               |

FitWidgetGroup 同名事件回调参数为数组。

## Slots

| 插槽    | 说明 |
| ------- | ---- |
| default | 内容 |
| icon    | 图标 |

FitWidgetGroup：仅 \`default\`。

## Exposes

| 方法                  | 说明 |
| --------------------- | ---- |
| focus()               | 聚焦 |
| clearValidate(props?) | 清除 |

FitWidgetGroup：无。

## CSS Variables

| 变量             | 用途 |
| ---------------- | ---- |
| \`--fit-color-x\` | x    |
`

describe('parseMdApi：标准节 + 子节 + 散文归属', () => {
  const api = parseMdApi(standardMd, ['FitWidget', 'FitWidgetGroup'])

  it('Props 子节按组件归属，未知子节（FitWidgetRule）忽略', () => {
    expect(Object.keys(api.FitWidget!.props).sort()).toEqual(['color', 'disabled', 'label', 'size'])
    expect(Object.keys(api.FitWidgetGroup!.props)).toEqual(['size'])
    expect(api.FitWidgetRule).toBeUndefined()
  })

  it('默认值剥离反引号与括号注释；— 视为无默认；散文默认标记 prose', () => {
    expect(api.FitWidget!.props.color).toEqual({
      required: false,
      default: 'primary',
      prose: false,
    })
    expect(api.FitWidget!.props.disabled!.default).toBe('false')
    expect(api.FitWidget!.props.label).toEqual({ required: true, default: null, prose: false })
    expect(api.FitWidget!.props.size!.prose).toBe(true)
    expect(api.FitWidgetGroup!.props.size!.default).toBeNull()
  })

  it('共享 Events 表归主组件；「同名事件」散文复制给子组件', () => {
    expect(api.FitWidget!.events.sort()).toEqual(['change', 'update:modelValue'])
    expect(api.FitWidgetGroup!.events.sort()).toEqual(['change', 'update:modelValue'])
  })

  it('共享 Slots 表归主组件；「仅 default」散文赋子组件', () => {
    expect(api.FitWidget!.slots.sort()).toEqual(['default', 'icon'])
    expect(api.FitWidgetGroup!.slots).toEqual(['default'])
  })

  it('Exposes 去掉参数括号；「无」散文保持空集；实时 Props 调试节不误判', () => {
    expect(api.FitWidget!.exposes.sort()).toEqual(['clearValidate', 'focus'])
    expect(api.FitWidgetGroup!.exposes).toEqual([])
  })
})

const variantMd = `# FitAlpha

## FitAlpha Props（单条展示）

| 属性    | 说明 | 类型       | 默认值   |
| ------- | ---- | ---------- | -------- |
| content | 文本 | \`string\` | —        |

## Props（FitBeta）

| 属性  | 说明 | 类型        | 默认值 |
| ----- | ---- | ----------- | ------ |
| title | 标题 | \`string\`  | —      |

## FitBeta / FitGamma Events

无（交互事件统一由 FitAlpha 发出）。

## FitBeta / FitGamma Slots

| 组件      | 插槽    | 说明 |
| --------- | ------- | ---- |
| FitBeta   | default | 列表 |
| FitGamma  | trigger | 触发 |

## Exposes

无（FitAlpha / FitBeta / FitGamma 均不暴露实例方法）。
`

describe('parseMdApi：标题内嵌组件名 / 组件列 / 无正文', () => {
  const api = parseMdApi(variantMd, ['FitAlpha', 'FitBeta', 'FitGamma'])

  it('「FitX Props（…）」与「Props（FitX）」标题归属', () => {
    expect(Object.keys(api.FitAlpha!.props)).toEqual(['content'])
    expect(Object.keys(api.FitBeta!.props)).toEqual(['title'])
    expect(api.FitGamma!.props).toEqual({})
  })

  it('多组件标题 + 「无」正文 → 各组件空集', () => {
    expect(api.FitBeta!.events).toEqual([])
    expect(api.FitGamma!.events).toEqual([])
  })

  it('首列为「组件」的表格按行归属', () => {
    expect(api.FitBeta!.slots).toEqual(['default'])
    expect(api.FitGamma!.slots).toEqual(['trigger'])
  })

  it('共享 Exposes「无（FitA / FitB / FitC…）」→ 全部空集', () => {
    expect(api.FitAlpha!.exposes).toEqual([])
    expect(api.FitBeta!.exposes).toEqual([])
    expect(api.FitGamma!.exposes).toEqual([])
  })
})

describe('parseMdApi：其余散文变体与必填标记', () => {
  it('「FitX 无事件。」（无冒号）保持空集', () => {
    const md = `## Events

| 事件  | 说明 | 回调参数 |
| ----- | ---- | -------- |
| click | 点击 | —        |

FitItem 无事件。
`
    const api = parseMdApi(md, ['FitMain', 'FitItem'])
    expect(api.FitMain!.events).toEqual(['click'])
    expect(api.FitItem!.events).toEqual([])
  })

  it('「FitA / FitB：无（…）」多组件冒号散文', () => {
    const md = `## Events

| 事件   | 说明 | 回调参数 |
| ------ | ---- | -------- |
| select | 选中 | —        |

FitItem / FitSub：无（交互事件统一由 FitMenu 发出）。
`
    const api = parseMdApi(md, ['FitMenu', 'FitItem', 'FitSub'])
    expect(api.FitMenu!.events).toEqual(['select'])
    expect(api.FitItem!.events).toEqual([])
    expect(api.FitSub!.events).toEqual([])
  })

  it('说明列「（必填，…）」标记必填；「必填星号」「显式必填」不误判', () => {
    const md = `## Props

| 属性                 | 说明                                   | 类型        | 默认值  |
| -------------------- | -------------------------------------- | ----------- | ------- |
| value                | 本选项的值（必填，与 model 全等比较）  | \`string\`  | —       |
| hideRequiredAsterisk | 隐藏必填星号                           | \`boolean\` | \`false\` |
| required             | 显式必填；缺省由规则推导               | \`boolean\` | —       |
`
    const api = parseMdApi(md, ['FitX'])
    expect(api.FitX!.props.value!.required).toBe(true)
    expect(api.FitX!.props.hideRequiredAsterisk!.required).toBe(false)
    expect(api.FitX!.props.required!.required).toBe(false)
  })

  it('动态插槽条目原样保留（比较阶段跳过）', () => {
    const md = `## Slots

| 插槽         | 说明 |
| ------------ | ---- |
| default      | 内容 |
| \`[tab.name]\` | 数据 |
`
    const api = parseMdApi(md, ['FitTabs'])
    expect(api.FitTabs!.slots).toEqual(['default', '[tab.name]'])
  })
})

describe('parseMdApi：无正文提及非归属组件不清空（dropdown 回归）', () => {
  it('「无（经父级 FitMain 回传）」只清当前节组件', () => {
    const md = `## FitMain Events

| 事件    | 说明 | 回调参数 |
| ------- | ---- | -------- |
| command | 命令 | —        |

## FitMenu / FitItem Events

无（菜单项点击经父级 \`FitMain\` 的 \`command\` 事件统一回传）。
`
    const api = parseMdApi(md, ['FitMain', 'FitMenu', 'FitItem'])
    expect(api.FitMain!.events).toEqual(['command'])
    expect(api.FitMenu!.events).toEqual([])
    expect(api.FitItem!.events).toEqual([])
  })
})

describe('normalizeDefault', () => {
  it('字面量剥离引号/反引号/注释', () => {
    expect(normalizeDefault("`'md'`（可继承分组）")).toEqual({ value: 'md', prose: false })
    expect(normalizeDefault('`false`')).toEqual({ value: 'false', prose: false })
    expect(normalizeDefault('`16`')).toEqual({ value: '16', prose: false })
    expect(normalizeDefault("`''`")).toEqual({ value: '', prose: false })
    expect(normalizeDefault('`[]`')).toEqual({ value: '[]', prose: false })
  })

  it('— / 空 / 必填注释 → 无默认', () => {
    expect(normalizeDefault('—')).toEqual({ value: null, prose: false })
    expect(normalizeDefault('—（必填）')).toEqual({ value: null, prose: false })
    expect(normalizeDefault('—（可继承 FormItem）')).toEqual({ value: null, prose: false })
    expect(normalizeDefault('')).toEqual({ value: null, prose: false })
  })

  it('非字面量描述 → prose', () => {
    expect(normalizeDefault("继承 FitConfigProvider，缺省 `'md'`").prose).toBe(true)
    expect(normalizeDefault('首个可用标签').prose).toBe(true)
    expect(normalizeDefault('取 `label`').prose).toBe(true)
    expect(normalizeDefault('`duration === 0`').prose).toBe(true)
  })
})

const typesSource = `import type { FitSize } from '@fit-internal/theme'

/** FitWidget 属性。 */
export interface FitWidgetProps {
  /** 语义色，默认 neutral。 */
  color?: string
  /** 尺寸档位，默认 md，可继承全局配置。 */
  size?: FitSize
  /** 唯一标识（必填）。 */
  index: string
  /** 禁用：阻断点击。 */
  disabled?: boolean
  modelValue?: string
}

export interface FitWidgetEmits {
  (e: 'update:modelValue', value: string): void
  (e: 'row-click', row: unknown, index: number): void
}
`

describe('parsePropsInterface', () => {
  it('解析可选性与 JSDoc「默认 X」', () => {
    const props = parsePropsInterface(typesSource, 'FitWidgetProps')!
    expect(props.color).toEqual({ optional: true, default: 'neutral' })
    expect(props.size).toEqual({ optional: true, default: 'md' })
    expect(props.index).toEqual({ optional: false, default: null })
    expect(props.disabled).toEqual({ optional: true, default: null })
    expect(props.modelValue).toEqual({ optional: true, default: null })
  })

  it('接口不存在返回 null', () => {
    expect(parsePropsInterface(typesSource, 'FitMissingProps')).toBeNull()
  })

  it('「默认插槽」名词与「默认 boolean」类型词不误判；「默认「X」」引号剥离', () => {
    const src = `export interface FitXProps {
  /** 描述文字（可被默认插槽覆盖）。 */
  description?: string
  /** 开关值：默认 boolean，可自定义。 */
  modelValue?: unknown
  /** 空数据文案，默认「暂无数据」。 */
  emptyText?: string
}`
    const props = parsePropsInterface(src, 'FitXProps')!
    expect(props.description!.default).toBeNull()
    expect(props.modelValue!.default).toBeNull()
    expect(props.emptyText!.default).toBe('暂无数据')
  })

  it('多行函数参数对象内部行不算 prop（spanMethod 回归）', () => {
    const src = `export interface FitXProps {
  /** 合并单元格。 */
  spanMethod?: (data: {
    row: unknown
    column: unknown
    rowIndex: number
    columnIndex: number
  }) => unknown
  /** 显示合计行。 */
  showSummary?: boolean
}`
    const props = parsePropsInterface(src, 'FitXProps')!
    expect(Object.keys(props)).toEqual(['spanMethod', 'showSummary'])
  })
})

describe('parseEmitsInterface', () => {
  it('解析调用签名事件名', () => {
    expect(parseEmitsInterface(typesSource, 'FitWidgetEmits')!.sort()).toEqual([
      'row-click',
      'update:modelValue',
    ])
    expect(parseEmitsInterface(typesSource, 'FitMissingEmits')).toBeNull()
  })

  it('调用签名换行书写（多行参数）也能解析事件名', () => {
    const src = `export interface FitWideEmits {
  /** 行点击。 */
  (e: 'row-click', row: unknown): void
  /** 单元格点击（多行参数）。 */
  (
    e: 'cell-click',
    row: unknown,
    column: unknown,
    value: unknown,
    event: MouseEvent,
  ): void
}`
    expect(parseEmitsInterface(src, 'FitWideEmits')!.sort()).toEqual(['cell-click', 'row-click'])
  })
})

const sfcSource = `<script setup lang="ts" vapor>
const {
  modelValue = '',
  type = 'text',
  size: sizeProp = undefined,
  disabled = false,
} = defineProps<FitWidgetProps>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
}>()
defineExpose({
  /** 聚焦内部原生 input。 */
  focus: () => inputRef.value?.focus(),
  clear,
  validate: (a: string, b: string) => {
    doThing(a, b)
  },
})
</script>

<template>
  <div>
    <slot />
    <slot name="icon" />
    <slot :name="tab.name" />
  </div>
</template>
`

describe('parseSfc', () => {
  const sfc = parseSfc(sfcSource)

  it('解构默认值（含重命名与 undefined）', () => {
    expect(sfc.propsInterface).toBe('FitWidgetProps')
    expect(sfc.propDefaults).toEqual({
      modelValue: "''",
      type: "'text'",
      size: 'undefined',
      disabled: 'false',
    })
  })

  it('defineModel 名称与默认值', () => {
    expect(sfc.models).toEqual({ open: { default: 'false' } })
  })

  it('内联 defineEmits（含引号键）', () => {
    expect(sfc.emitsInline!.sort()).toEqual(['change', 'update:modelValue'])
    expect(sfc.emitsInterface).toBeNull()
  })

  it('defineExpose 顶层键（嵌套函数体/注释干扰）', () => {
    expect(sfc.exposes.sort()).toEqual(['clear', 'focus', 'validate'])
  })

  it('插槽：default / 具名 / 动态', () => {
    expect(sfc.slots.sort()).toEqual(['default', 'icon'])
    expect(sfc.dynamicSlots).toBe(true)
  })

  it('props 变量形式与接口 emits 引用', () => {
    const sfc2 = parseSfc(`<script setup lang="ts" vapor>
const props = defineProps<FitGroupProps>()
const emit = defineEmits<FitWidgetEmits>()
</script>
<template><slot name="trigger" /></template>
`)
    expect(sfc2.propsInterface).toBe('FitGroupProps')
    expect(sfc2.propDefaults).toEqual({})
    expect(sfc2.emitsInline).toBeNull()
    expect(sfc2.emitsInterface).toBe('FitWidgetEmits')
    expect(sfc2.slots).toEqual(['trigger'])
    expect(sfc2.dynamicSlots).toBe(false)
    expect(sfc2.exposes).toEqual([])
  })
})

describe('buildImplApi', () => {
  it('types 接口 + 解构默认值 + defineModel + update:model 事件合成', () => {
    const impl = buildImplApi('FitWidget', { typesSource, sfcSource })
    expect(impl.props.index).toEqual({ required: true, default: null, prose: false })
    expect(impl.props.color).toEqual({ required: false, default: 'neutral', prose: false })
    // 解构 undefined 回退 JSDoc 默认
    expect(impl.props.size!.default).toBe('md')
    expect(impl.props.disabled!.default).toBe('false')
    expect(impl.props.modelValue!.default).toBe('')
    // defineModel 注入 open prop 与 update:open 事件
    expect(impl.props.open).toEqual({ required: false, default: 'false', prose: false })
    expect(impl.events.sort()).toEqual(['change', 'update:modelValue', 'update:open'])
    expect(impl.exposes.sort()).toEqual(['clear', 'focus', 'validate'])
    expect(impl.dynamicSlots).toBe(true)
  })

  it('显式 undefined 解构默认 → 继承语义 prose；props.X ?? 字面量兜底', () => {
    const impl = buildImplApi('FitWidget', {
      typesSource: `export interface FitGroupProps {
  /** 选中值数组。 */
  modelValue?: string[]
  /** 禁用。 */
  disabled?: boolean
}`,
      sfcSource: `<script setup lang="ts" vapor>
const { disabled: disabledProp = undefined } = defineProps<FitGroupProps>()
const model = computed(() => props.modelValue ?? [])
</script>
<template><div /></template>
`,
    })
    expect(impl.props.disabled!.prose).toBe(true)
    expect(impl.props.modelValue!.default).toBe('[]')
  })

  it('脚本侧 slots.x 引用计入插槽（breadcrumb separator 回归）', () => {
    const sfc = parseSfc(`<script setup lang="ts" vapor>
const slots = useSlots()
const sep = slots.separator ? defineVaporComponent(() => slots.separator!()) : null
</script>
<template><slot name="item" /><slot v-else /></template>
`)
    expect(sfc.slots.sort()).toEqual(['default', 'item', 'separator'])
  })

  it('emits 接口引用 + 无 props 接口（宿主组件）', () => {
    const impl = buildImplApi('FitWidget', {
      typesSource,
      sfcSource: `<script setup lang="ts" vapor>
const emit = defineEmits<FitWidgetEmits>()
</script>
<template><div /></template>
`,
    })
    expect(impl.events.sort()).toEqual(['row-click', 'update:modelValue'])
    expect(impl.props).toEqual({})
    expect(impl.slots).toEqual([])
  })
})

describe('compareComponent', () => {
  const impl = buildImplApi('FitWidget', { typesSource, sfcSource })

  it('名称集合一致 + 必填/默认值一致 → 无差异', () => {
    const md = `## Props

| 属性       | 说明     | 类型        | 默认值      |
| ---------- | -------- | ----------- | ----------- |
| color      | 语义色   | \`string\`  | \`'neutral'\` |
| size       | 尺寸     | \`string\`  | \`'md'\`    |
| index      | 唯一标识 | \`string\`  | —（必填）   |
| disabled   | 禁用     | \`boolean\` | \`false\`   |
| modelValue | 绑定值   | \`string\`  | \`''\`      |
| open       | 显隐     | \`boolean\` | \`false\`   |

## Events

| 事件              | 说明 | 回调参数 |
| ----------------- | ---- | -------- |
| update:modelValue | 变化 | —        |
| change            | 切换 | —        |
| update:open       | 显隐 | —        |

## Slots

| 插槽         | 说明 |
| ------------ | ---- |
| default      | 内容 |
| icon         | 图标 |
| \`[tab.name]\` | 动态 |

## Exposes

| 方法       | 说明 |
| ---------- | ---- |
| focus()    | 聚焦 |
| clear()    | 清空 |
| validate() | 校验 |
`
    const doc = parseMdApi(md, ['FitWidget']).FitWidget!
    expect(compareComponent('FitWidget', doc, impl)).toEqual([])
  })

  it('文档缺失 / 文档多出 / 必填不符 / 默认值不符分别报差异', () => {
    const md = `## Props

| 属性     | 说明   | 类型        | 默认值    |
| -------- | ------ | ----------- | --------- |
| color    | 语义色 | \`string\`  | \`'danger'\` |
| index    | 标识   | \`string\`  | —         |
| ghost    | 幽灵   | \`boolean\` | \`false\` |

## Events

| 事件   | 说明 | 回调参数 |
| ------ | ---- | -------- |
| change | 切换 | —        |

## Slots

| 插槽    | 说明 |
| ------- | ---- |
| default | 内容 |

## Exposes

| 方法    | 说明 |
| ------- | ---- |
| focus() | 聚焦 |
`
    const doc = parseMdApi(md, ['FitWidget']).FitWidget!
    const diffs = compareComponent('FitWidget', doc, impl)
    const by = (kind: string, item: string) => diffs.find((d) => d.kind === kind && d.item === item)
    expect(by('default', 'color')).toMatchObject({ doc: 'danger', impl: 'neutral' })
    expect(by('required', 'index')).toMatchObject({ doc: '可选', impl: '必填' })
    expect(by('props', 'ghost')).toMatchObject({ impl: null })
    expect(by('props', 'size')).toMatchObject({ doc: null })
    expect(by('events', 'update:open')).toMatchObject({ doc: null })
    expect(by('slots', 'icon')).toMatchObject({ doc: null })
    expect(by('exposes', 'validate')).toMatchObject({ doc: null })
  })

  it('Props 表缺默认值列（3 列表）：末列（类型）作默认列，落 prose 跳过默认值对照', () => {
    const md = `## Props

| 属性 | 说明 | 类型       |
| ---- | ---- | ---------- |
| size | 尺寸 | \`string\` |
`
    const doc = parseMdApi(md, ['FitWidget']).FitWidget!
    expect(doc.props.size).toEqual({ required: false, default: null, prose: true })
    const implNoDefaultCol = {
      props: { size: { required: false, default: 'md', prose: false } },
      events: [],
      slots: [],
      exposes: [],
      dynamicSlots: false,
    }
    expect(compareComponent('FitWidget', doc, implNoDefaultCol)).toEqual([])
  })

  it('散文默认值跳过严格比较；未文档化组件（空 doc）与空实现一致', () => {
    const md = `## Props

| 属性 | 说明 | 类型       | 默认值                          |
| ---- | ---- | ---------- | ------------------------------- |
| size | 尺寸 | \`string\` | 继承 FitConfigProvider，缺省 \`'md'\` |
`
    const doc = parseMdApi(md, ['FitWidget']).FitWidget!
    const diffs = compareComponent('FitWidget', doc, impl)
    expect(diffs.find((d) => d.kind === 'default' && d.item === 'size')).toBeUndefined()
    const empty = buildImplApi('FitWidgetHost', {
      typesSource,
      sfcSource: '<template><div /></template>',
    })
    expect(compareComponent('FitWidgetHost', undefined, empty)).toEqual([])
  })
})

describe('parsePropsInterface / parseEmitsInterface：泛型与 extends 继承', () => {
  const genericSource = `export interface FitBaseProps {
  /** 远程排序：默认 false。 */
  remoteSort?: boolean
  /** 行键。 */
  rowKey?: string
}

export interface FitChildProps<Row = Record<string, unknown>> extends FitBaseProps {
  /** 数据。 */
  data?: Row[]
  /** 覆盖父级说明。 */
  rowKey?: string
}

export interface FitGenericEmits<Row = Record<string, unknown>> {
  /** 选中。 */
  (e: 'select', row: Row): void
  /** 排序状态变化。 */
  (e: 'sort-change', state: { prop: string } | null): void
}`

  it('泛型 Props 接口解析并合并 extends 父接口（子接口覆盖父级）', () => {
    const props = parsePropsInterface(genericSource, 'FitChildProps')!
    expect(props.remoteSort).toEqual({ optional: true, default: 'false' })
    expect(props.rowKey).toEqual({ optional: true, default: null })
    expect(props.data).toEqual({ optional: true, default: null })
    expect(Object.keys(props)).toEqual(['remoteSort', 'rowKey', 'data'])
  })

  it('泛型 Emits 接口解析调用签名事件名', () => {
    expect(parseEmitsInterface(genericSource, 'FitGenericEmits')).toEqual(['select', 'sort-change'])
  })

  it('buildImplApi 支持泛型 Props/Emits 接口引用', () => {
    const impl = buildImplApi('FitChild', {
      typesSource: genericSource,
      sfcSource: `<script setup lang="ts" vapor>
const { remoteSort = false } = defineProps<FitChildProps>()
const emit = defineEmits<FitGenericEmits>()
</script>
<template><div /></template>`,
    })
    expect(impl.props.remoteSort).toEqual({ required: false, default: 'false', prose: false })
    expect(impl.props.rowKey).toEqual({ required: false, default: null, prose: false })
    expect(impl.events.sort()).toEqual(['select', 'sort-change'])
  })
})
