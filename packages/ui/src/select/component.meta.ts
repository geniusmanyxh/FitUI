/** FitSelect 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitSelect',
  dir: 'select',
  category: 'form',
  description:
    '选择器：受控 v-model 单选/多选、分组、搜索（IME 保护）、远程搜索、加载/错误态、只读、虚拟滚动、自定义插槽、标签缓存与折叠、清空与 listbox 键盘模式',
  exports: ['FitSelect'],
  docs: 'components/select',
  examples: [
    'basic',
    'multiple',
    'filterable',
    'form',
    'remote',
    'readonly',
    'virtual',
    'custom',
    'tags',
  ],
  status: 'stable',
}
