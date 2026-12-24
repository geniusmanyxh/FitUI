/** FitMenu/FitMenuItem/FitSubMenu 组件元数据（契约见 @fit-internal/generators FitComponentMeta）。 */
export default {
  name: 'FitMenu',
  dir: 'menu',
  category: 'nav',
  description:
    '导航菜单：vertical/horizontal、折叠、递归子菜单（uniqueOpened/hover）、v-model 激活跟踪与键盘导航',
  exports: ['FitMenu', 'FitMenuItem', 'FitSubMenu'],
  docs: 'components/menu',
  examples: ['basic', 'horizontal', 'collapse'],
  status: 'stable',
}
