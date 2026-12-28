import type { FitSize } from '@fit-internal/theme'
import type { FitFormStatus } from '../form/types'
import type { FitPlacement } from '../overlay/position'

/** 选项数据：children 表示分组（分组本身不可选）。 */
export interface FitSelectOption {
  /** 选项值（唯一）。 */
  value: string | number
  /** 展示文案。 */
  label: string
  /** 禁用该选项。 */
  disabled?: boolean
  /** 分组子选项（存在时该节点为分组标题）。 */
  children?: FitSelectOption[]
}

/** 绑定值：单选 string | number，多选数组。 */
export type FitSelectValue = string | number | (string | number)[]

/** FitSelect 属性（size/disabled/status 依次继承 FormItem / ConfigProvider）。 */
export interface FitSelectProps {
  /** 绑定值（受控 v-model）：单选标量、多选数组。 */
  modelValue?: FitSelectValue
  /** 选项数据（label/value/disabled/children 分组）。 */
  options?: FitSelectOption[]
  /** 多选模式：标签展示，选中后浮层保持打开。 */
  multiple?: boolean
  /** 多选数量上限，0 表示不限制；超限不截断已选值。 */
  multipleLimit?: number
  /** 占位文本，默认语言字典（zh-CN：「请选择」/ en-US：Please select）。 */
  placeholder?: string
  /** 禁用。 */
  disabled?: boolean
  /** 只读：可聚焦查看、不可打开/修改、隐藏清空按钮；缺省继承 FormItem readonly，默认 false。 */
  readonly?: boolean
  /** 尺寸档位（sm/md/lg），默认 md。 */
  size?: FitSize
  /** 校验状态：error/success/warning 边框着色。 */
  status?: FitFormStatus
  /** 可清空：有值且悬停/聚焦时显示清空按钮。 */
  clearable?: boolean
  /** 可搜索：内嵌输入框按 label 过滤（IME 组合期间不过滤）。 */
  filterable?: boolean
  /** 远程搜索：不做本地过滤，输入变化发出 search 事件（IME 组合结束后发出），默认 false。 */
  remote?: boolean
  /** 自定义过滤方法（缺省按 label 包含、忽略大小写）。 */
  filterMethod?: (query: string, option: FitSelectOption) => boolean
  /** 浮层加载态（本地化文案），默认 false。 */
  loading?: boolean
  /** 请求错误态：显示错误文案与重试按钮，默认 false。 */
  error?: boolean
  /** 错误文案，默认语言字典（zh-CN：「加载失败」/ en-US：Failed to load）。 */
  errorText?: string
  /** 无选项数据时的提示文本，默认语言字典（zh-CN：「暂无数据」/ en-US：No data）。 */
  noDataText?: string
  /** 搜索无匹配时的提示文本，默认语言字典（zh-CN：「无匹配数据」/ en-US：No matching data）。 */
  noMatchText?: string
  /** 大列表虚拟滚动：仅渲染可视区选项，默认 false；分组选项回退普通渲染并开发期告警。 */
  virtual?: boolean
  /** 虚拟滚动固定行高（px），默认 32。 */
  optionHeight?: number
  /** 多选标签最大显示数量，0 或缺省不限制；超出显示前 N 个标签 + +M 标签。 */
  maxTagCount?: number
  /** 浮层弹出方位，默认 bottom-start。 */
  placement?: FitPlacement
  /** 浮层传送到 body（fixed 定位），false 时内联 absolute。 */
  teleport?: boolean
  /** 原生表单字段名（渲染 hidden input）。 */
  name?: string
  /** 组合框元素 id；缺省生成稳定 id（禁实例 UID）。 */
  id?: string
  /** 可访问名称（aria-label）。 */
  label?: string
  /** 必填语义：aria-required。 */
  required?: boolean
  /** 说明元素 id（aria-describedby，与 FormItem 错误 id 合并）。 */
  describedBy?: string
  /** 值变化/失焦时回报 FormItem 校验，默认 true。 */
  validateEvent?: boolean
}
