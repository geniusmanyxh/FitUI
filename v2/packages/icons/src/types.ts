/** 单个图标数据：独立 ESM SVG 数据模块（计划 6.5），零运行时依赖。 */
export interface FitIconData {
  /** SVG viewBox，本包统一 '0 0 24 24'。 */
  viewBox: string
  /** SVG 内部标记（不含 <svg> 外壳），统一 currentColor 描边、线宽 2。 */
  body: string
}
