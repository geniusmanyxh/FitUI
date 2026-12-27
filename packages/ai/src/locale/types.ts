/** FitAiConfigProvider 属性（AI 包独立语言配置，不依赖 Core 安装）。 */
export interface FitAiConfigProviderProps {
  /** 语言标记，默认 zh-CN，可继承上层 Provider；内置 zh-CN / en-US，未识别值回退 zh-CN。 */
  locale?: string
}
