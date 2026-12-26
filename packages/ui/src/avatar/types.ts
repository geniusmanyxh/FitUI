import type { FitSize } from '@fit-internal/theme'
import type { FitIconData } from '../icon/types'

/** FitAvatar 属性。回退链：src（未失败）→ icon → text → default 插槽。 */
export interface FitAvatarProps {
  /** 图片地址。 */
  src?: string
  /** 原生 srcset（多分辨率适配）。 */
  srcSet?: string
  /** 图片替代文本，默认空串（装饰性头像）；有意义时请提供描述。 */
  alt?: string
  /** 尺寸：预设档位 sm/md/lg（28/36/44px）或自定义像素数；缺省回退 ConfigProvider size，再默认 md。 */
  size?: FitSize | number
  /** 形状，默认 circle。 */
  shape?: 'circle' | 'square'
  /** 图标回退（数据对象，破坏性变更：旧版为字符串图标名）。 */
  icon?: FitIconData
  /** 文字回退。 */
  text?: string
  /** 图片 object-fit，默认 cover。 */
  fit?: 'fill' | 'contain' | 'cover' | 'none' | 'scale-down'
}
