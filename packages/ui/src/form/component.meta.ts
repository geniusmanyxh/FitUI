/** FitForm/FitFormItem 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitForm',
  dir: 'form',
  category: 'form',
  description:
    '表单与表单项：嵌套/数组路径、动态规则、关联校验、异步竞态保护、局部校验与重置、首个错误定位、readonly 上下文',
  exports: ['FitForm', 'FitFormItem'],
  docs: 'components/form',
  examples: [
    'basic',
    'validate',
    'async-validate',
    'reset',
    'nested',
    'array',
    'dynamic-rules',
    'dependencies',
    'async-race',
    'dialog-form',
    'drawer-form',
    'readonly',
  ],
  status: 'stable',
}
