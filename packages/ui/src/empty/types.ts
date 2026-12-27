/** FitEmpty 属性。 */
export interface FitEmptyProps {
  /** 自定义插图地址（渲染 img，alt 为空视为装饰性）。 */
  image?: string
  /** 描述文案，默认语言字典（zh-CN：「暂无数据」/ en-US：No data；可被 description 插槽覆盖）。 */
  description?: string
  /** 插图容器宽高（px），默认 96。 */
  imageSize?: number
}
