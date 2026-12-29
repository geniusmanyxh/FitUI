// D05 主题编辑器纯逻辑模型：CSS 变量生成 / 演示 props 组装 / 主题 CSS 序列化。
// 无 Vue / VitePress 依赖，jsdom 可单测（tests/unit/theme-editor.test.ts）。
// 品牌派生复用主题包唯一事实源（相对路径引用，docs 无 theme alias，勿加）。
import {
  FIT_STATE_MATRIX_STATES,
  derivePrimaryPalette,
  normalizeHex,
  type FitResolvedTheme,
  type FitSize,
  type FitStateDefinition,
} from '../../../../../packages/theme/src/index'

/** 编辑器状态：明暗 / 品牌色 / 控件尺寸 / 基础圆角。 */
export interface ThemeEditorState {
  mode: FitResolvedTheme
  brandColor: string
  size: FitSize
  radius: number
}

/** 默认品牌色（与 semantic.css light 默认一致）。 */
export const DEFAULT_BRAND_COLOR = '#0f766e'

/** dark 语义默认主色（默认品牌色在 dark 下跟随语义，导出时须与预览一致）。 */
const DARK_DEFAULT_PRIMARY = '#2dd4bf'

/** 重置目标：light / 默认品牌色 / md / 圆角 6（primitive.css 默认组 4/6/10/12）。 */
export const DEFAULT_STATE: ThemeEditorState = {
  mode: 'light',
  brandColor: DEFAULT_BRAND_COLOR,
  size: 'md',
  radius: 6,
}

/** 控件高度档位（计划第六章主题 API：28/36/44）。 */
export const CONTROL_HEIGHTS: Record<FitSize, number> = { sm: 28, md: 36, lg: 44 }

/** 品牌预设色（design-system 语义色主档）。 */
export const BRAND_PRESETS: { label: string; value: string }[] = [
  { label: '青碧（默认）', value: DEFAULT_BRAND_COLOR },
  { label: '海蓝', value: '#0369a1' },
  { label: '松绿', value: '#15803d' },
  { label: '琥珀', value: '#b45309' },
  { label: '绯红', value: '#b91c1c' },
]

/** 五个实时预览演示（阶段4已合并的 core/<dir>/basic）。 */
export const EDITOR_DEMOS: { id: string; title: string }[] = [
  { id: 'core/button/basic', title: 'Button 按钮' },
  { id: 'core/input/basic', title: 'Input 输入框' },
  { id: 'core/card/basic', title: 'Card 卡片' },
  { id: 'core/dialog/basic', title: 'Dialog 对话框' },
  { id: 'core/table/basic', title: 'Table 表格' },
]

/** 圆角钳制 0..16 并取整（滑杆与输入共用）。 */
export function clampRadius(radius: number): number {
  return Math.max(0, Math.min(16, Math.round(radius)))
}

/** 品牌色是否为自定义（非默认值，归一化后比较）。 */
function isCustomBrand(state: ThemeEditorState): boolean {
  return normalizeHex(state.brandColor) !== DEFAULT_BRAND_COLOR
}

/** 品牌四变量：由品牌色按当前明暗派生 hover/active/on-primary。 */
function brandVariables(brand: string, mode: FitResolvedTheme): Record<string, string> {
  const palette = derivePrimaryPalette(brand, mode)
  return {
    '--fit-color-primary': palette.primary,
    '--fit-color-primary-hover': palette.hover,
    '--fit-color-primary-active': palette.active,
    '--fit-color-on-primary': palette.onPrimary,
  }
}

/**
 * 生成预览 CSS 变量集（经 demo:update-props 的 style 下发，attrs fallthrough 到演示根）。
 * - 品牌四变量仅自定义品牌色时生成：默认跟随明暗语义（dark 默认 primary #2dd4bf）。
 * - 高度恒写 md 档：演示组件默认 md，冻结协议无法下发 size 上下文（报告披露）。
 * - 圆角组：sm=r-2（不为负）/ md=r / card=r+4 / dialog=r+6。
 */
export function buildThemeVariables(state: ThemeEditorState): Record<string, string> {
  const radius = clampRadius(state.radius)
  const vars: Record<string, string> = {}
  if (isCustomBrand(state)) {
    Object.assign(vars, brandVariables(state.brandColor, state.mode))
  }
  vars['--fit-control-height-md'] = `${CONTROL_HEIGHTS[state.size]}px`
  vars['--fit-radius-sm'] = `${Math.max(0, radius - 2)}px`
  vars['--fit-radius-md'] = `${radius}px`
  vars['--fit-radius-card'] = `${radius + 4}px`
  vars['--fit-radius-dialog'] = `${radius + 6}px`
  return vars
}

/**
 * 组装单演示的 update-props 载荷。
 * Dialog 演示根是 FitConfigProvider：自定义品牌时追加其声明 prop primaryColor，
 * 使 teleportProps 把品牌四变量带上 Teleport 浮层根节点（style 变量不达浮层）。
 */
export function buildDemoProps(state: ThemeEditorState, demoId: string): Record<string, unknown> {
  const props: Record<string, unknown> = { style: buildThemeVariables(state) }
  if (demoId === 'core/dialog/basic' && isCustomBrand(state)) {
    props.primaryColor = normalizeHex(state.brandColor)
  }
  return props
}

/**
 * 序列化为可导出 / 复制的完整主题 CSS。
 * 与预览不同：品牌四变量恒导出（默认品牌取当前明暗的语义默认主色，保证文件自包含）。
 */
export function serializeThemeCss(state: ThemeEditorState): string {
  const brand = isCustomBrand(state)
    ? state.brandColor
    : state.mode === 'dark'
      ? DARK_DEFAULT_PRIMARY
      : DEFAULT_BRAND_COLOR
  const vars = { ...brandVariables(brand, state.mode), ...buildThemeVariables(state) }
  const selector =
    state.mode === 'light' ? ":root,\n[data-fit-theme='light']" : "[data-fit-theme='dark']"
  const body = Object.entries(vars)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join('\n')
  return `${selector} {\n${body}\n}\n`
}

/** 状态预览项（与状态矩阵共享同一份状态定义）。 */
export interface StatePreviewItem {
  state: FitStateDefinition['key']
  label: string
  description: string
}

/** 状态预览项：与状态矩阵共享同一份状态定义（E05）。 */
export const STATE_PREVIEW_ITEMS: readonly StatePreviewItem[] = FIT_STATE_MATRIX_STATES.map(
  (state) => ({ state: state.key, label: state.label, description: state.description }),
)

/**
 * 生成状态预览根节点的 CSS 变量集：品牌四变量恒输出（默认品牌取当前明暗语义默认），
 * 并联动控件高度与圆角变量，使预览随编辑器状态实时更新。
 */
export function buildStatePreviewVars(state: ThemeEditorState): Record<string, string> {
  const brand = isCustomBrand(state)
    ? state.brandColor
    : state.mode === 'dark'
      ? DARK_DEFAULT_PRIMARY
      : DEFAULT_BRAND_COLOR
  return { ...brandVariables(brand, state.mode), ...buildThemeVariables(state) }
}

/** 导出文件名含主题模式。 */
export function themeCssFileName(mode: FitResolvedTheme): string {
  return `fit-theme-${mode}.css`
}
