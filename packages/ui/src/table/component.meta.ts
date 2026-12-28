/** FitTable 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitTable',
  dir: 'table',
  category: 'data',
  description:
    '数据表格：稳定 rowKey、排序/远程排序、选择/受控选择、固定列、列宽调整、树形、虚拟滚动、行展开、列配置与合并/合计/空态',
  exports: ['FitTable'],
  docs: 'components/table',
  examples: [
    'basic',
    'selection',
    'advanced',
    'composition',
    'remote-sort',
    'controlled-selection',
    'fixed-columns',
    'column-resize',
    'tree',
    'virtual',
    'expand',
    'column-config',
  ],
  status: 'stable',
}
