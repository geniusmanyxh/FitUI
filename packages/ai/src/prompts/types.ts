import type { FitAiPrompt } from '../types'

/** 尺寸档位（与全局 FitSize 对齐；公开类型禁引用内部包，ADR-006 §2）。 */
export type FitAiPromptsSize = 'sm' | 'md' | 'lg'

/** 提示词分组（分组展示形态；扁平 items 为默认形态）。 */
export interface FitAiPromptGroup {
  /** 分组唯一标识。 */
  id: string
  /** 分组标题。 */
  label: string
  /** 组内提示词。 */
  items: FitAiPrompt[]
}

/** FitAiPrompts 属性（受控 items/groups；size 继承 ConfigProvider）。 */
export interface FitAiPromptsProps {
  /** 提示词列表（扁平默认形态）。 */
  items?: FitAiPrompt[]
  /** 分组展示：提供时优先于 items。 */
  groups?: FitAiPromptGroup[]
  /** 可访问名称（根节点 aria-label），默认语言字典（zh-CN：「提示词」/ en-US：Prompts）。 */
  label?: string
  /** 尺寸档位（sm/md/lg），默认 md（可继承 ConfigProvider）。 */
  size?: FitAiPromptsSize
}
