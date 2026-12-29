// 由构建管线生成，禁止手改。
// 来源：内部主题类型（packages/theme/src/types.ts）与内部组合式类型（FitTeleportProps）。
// 公开类型模块：包内自包含，发布声明不依赖内部包（ADR-007 §2）。

/** 主题模式：亮色 / 暗色 / 跟随系统。 */
export type FitThemeMode = 'light' | 'dark' | 'system'

/** 解析后的生效主题（system 解析为 light 或 dark）。 */
export type FitResolvedTheme = 'light' | 'dark'

/** 控件尺寸档位，md 为默认。 */
export type FitSize = 'sm' | 'md' | 'lg'

/** 组件语义色档位：主色 / 中性 / 成功 / 警告 / 危险 / 信息。 */
export type FitColor = 'primary' | 'neutral' | 'success' | 'warning' | 'danger' | 'info'

/** 组件外观变体：实心 / 描边 / 柔和底色 / 幽灵（透明带边框悬停） / 纯文本。 */
export type FitVariant = 'solid' | 'outline' | 'soft' | 'ghost' | 'text'

/** Teleport 浮层根节点需要显式绑定的主题属性（浮层脱离 Provider DOM 子树）。 */
export interface FitTeleportProps {
  /** 生效主题属性，绑定到浮层根元素。 */
  'data-fit-theme': FitResolvedTheme
  /** 自定义品牌色派生的 CSS 变量（未设置品牌色时无此键）。 */
  style?: Record<string, string>
}
