/** FitAiSender 组件元数据（契约见 @fit-internal/generators FitComponentMeta，ADR-006 §5）。 */
export default {
  name: 'FitAiSender',
  dir: 'sender',
  category: 'form',
  description: 'AI 输入框：多行自适应、Enter 发送 / Shift+Enter 换行、IME 保护、发送/停止受控切换',
  exports: ['FitAiSender'],
  docs: 'ai/sender',
  examples: ['basic', 'conversation'],
  status: 'stable',
}
