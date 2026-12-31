import type { MigrationItem, StyleContract } from '../types'

/** 应用内「迁移对照」数据：1.x 代码片段、2.0 代码片段与改动点（与迁移指南 / RC.1 核对一致）。 */
export const MIGRATION_ITEMS: MigrationItem[] = [
  {
    id: 'vapor-entry',
    category: 'Vapor 约束',
    title: '应用入口：createApp → createVaporApp',
    summary:
      '2.0 组件全部按 Vue Vapor 编译，应用入口与页面组件必须启用 Vapor；既有 VDOM 应用可按 Vapor 指南做互操作。',
    oldCode: `import { createApp } from 'vue'
import App from './App.vue'

createApp(App).mount('#app')`,
    newCode: `import { createVaporApp } from 'vue'
import App from './app.vue'

createVaporApp(App).mount('#app')`,
    changes: [
      '入口改用 createVaporApp()，所有页面组件使用 <script setup lang="ts" vapor>',
      '禁用 Options API、getCurrentInstance()、h()/VNode、JSX 与 globalProperties',
      'Vue 3.6 Vapor + Vite 8 + Node 24，产物仅 ESM（require 不可用）',
    ],
  },
  {
    id: 'prefix-import',
    category: '组件前缀与导入',
    title: 'F* → Fit* 与导入路径',
    summary:
      '43 个旧公开导出全部保留并改名映射（F* → Fit*；特例 FModal → FitDialog、FToolTip → FitTooltip），导入改走公开子路径或根入口 + /style。',
    oldCode: `import { FButton, FInput, FSelect, FTable, FModal } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style.css'`,
    newCode: `import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitInput } from '@geniusmanyxh/fit-ui/input'
import { FitSelect } from '@geniusmanyxh/fit-ui/select'
import { FitTable } from '@geniusmanyxh/fit-ui/table'
import { FitDialog } from '@geniusmanyxh/fit-ui/dialog'`,
    changes: [
      '组件前缀 F* → Fit*；特例：FModal → FitDialog、FToolTip → FitTooltip',
      "2.0 仅 ESM，按组件子路径导入自动关联主题、自身及依赖样式；根入口命名导入须配合 import '@geniusmanyxh/fit-ui/style'",
      '1.x 的 @geniusmanyxh/fit-ui/style.css 改为 @geniusmanyxh/fit-ui/style（全量）或直接子路径按需样式；@geniusmanyxh/fit-ui/theme 仅公共主题令牌',
      '推荐在 Vite 中启用 @geniusmanyxh/fit-ui/vite（Vapor 自动导入插件），按需注入子路径与依赖样式',
    ],
  },
  {
    id: 'props-variants',
    category: '属性与事件',
    title: '语义色、变体与尺寸词表',
    summary:
      'FButton / FTag / FBadge 的 type 改名 color，plain / text / link 并入 variant，尺寸统一为 sm / md / lg；FitSelect 移除内置远程请求 props，C14 以新语义重新提供 remote / loading。',
    oldCode: `<FButton type="primary" plain size="small" @click="save">保存</FButton>
<FTag type="default" mode="dark">草稿</FTag>
<FSelect v-model="dept" :options="departmentOptions" size="medium" clearable />`,
    newCode: `<FitButton color="primary" variant="outline" size="sm" @click="save">保存</FitButton>
<FitTag color="neutral" variant="solid">草稿</FitTag>
<FitSelect v-model="dept" :options="departmentOptions" size="md" clearable />`,
    changes: [
      'FButton / FTag / FBadge：type → color，色值词表 primary / neutral / success / warning / danger / info（default → neutral、error → danger、warn → warning）',
      'plain → variant="outline"，text / link → variant="text" / variant="ghost"；FTag 的 mode 并入 variant（solid / soft / outline）',
      '尺寸词表 small / medium / large → sm / md / lg（28 / 36 / 44px），FTag 的 mini / small 并入 sm',
      'FitSelect 移除 remoteMethod / allowCreate / collapseTags 等 9 个 props；remote 与 loading 已由 C14 以新语义重新提供，未知值回退 String(value)',
    ],
  },
  {
    id: 'form-validation',
    category: '表单校验',
    title: 'FForm / FCheckboxGroup → FitForm / FitCheckboxGroup',
    summary:
      '表单校验能力保留并增强：validate() 返回 Promise<boolean>，新增 validateField / clearValidate / scrollToField / readonly；规则引擎与控件语义有若干破坏性调整。',
    oldCode: `<FForm :model="form" :rules="rules" label-width="96px">
  <FFormItem label="姓名" prop="name">
    <FInput v-model="form.name" placeholder="请输入姓名" />
  </FFormItem>
  <FFormItem label="权限" prop="permissions">
    <FCheckboxGroup v-model="form.permissions" label="权限">
      <FCheckbox label="用户管理" value="user:manage" />
      <FCheckbox label="内容审核" value="content:review" />
    </FCheckboxGroup>
  </FFormItem>
</FForm>`,
    newCode: `<script setup lang="ts" vapor>
import { reactive, useTemplateRef } from 'vue'
import { FitForm, FitFormItem, type FitFormRule } from '@geniusmanyxh/fit-ui/form'
import { FitInput } from '@geniusmanyxh/fit-ui/input'
import { FitCheckbox, FitCheckboxGroup, type FitCheckboxValue } from '@geniusmanyxh/fit-ui/checkbox'

const formRef = useTemplateRef<{ validate: () => Promise<boolean> }>('form')
const form = reactive({ name: '', permissions: [] as string[] })
const rules: Record<string, FitFormRule[]> = {
  name: [{ required: true, message: '请输入姓名', trigger: 'change' }],
  permissions: [{ required: true, message: '请至少选择一项权限', trigger: 'change' }],
}
function onPermissionsChange(value: FitCheckboxValue[]): void {
  form.permissions = value.filter((item): item is string => typeof item === 'string')
}
</script>

<template>
  <FitForm ref="form" :model="form" :rules="rules" label-position="top">
    <FitFormItem label="姓名" prop="name">
      <FitInput v-model="form.name" label="姓名" placeholder="请输入姓名" />
    </FitFormItem>
    <FitFormItem label="权限" prop="permissions">
      <FitCheckboxGroup
        :model-value="form.permissions"
        aria-label="权限"
        @update:model-value="onPermissionsChange"
      >
        <FitCheckbox label="用户管理" value="user:manage" />
        <FitCheckbox label="内容审核" value="content:review" />
      </FitCheckboxGroup>
    </FitFormItem>
  </FitForm>
</template>`,
    changes: [
      'FForm → FitForm、FFormItem → FitFormItem；validate() 返回 Promise<boolean>，新增 validateField / clearValidate / scrollToField / readonly',
      '规则引擎移除 enum / hex，number 的 min / max 改为数值比较；resetFields 恢复字段注册时的快照（不删除 model 键）',
      'FCheckboxGroup / FRadioGroup 移除 label（aria-label）与 validateEvent props：改用原生 aria-label 属性；ARIA 语义移至视觉隐藏的原生 input',
      'FitFormItem 仅在显式传入 for 时渲染 label for；错误提示节点为 role="alert"，支持 error 插槽与外部 error 文案',
    ],
  },
  {
    id: 'table-shallow',
    category: 'Table 响应式',
    title: 'FTable → FitTable 与浅层响应式',
    summary:
      '单元格插槽由 #cell 改为默认插槽；FitTable 采用浅响应式消费，数据更新须整体替换数组引用，rowKey 收紧且新增 sort-change 等企业能力。',
    oldCode: `<FTable :data="rows" :columns="columns" row-key="id">
  <template #cell="{ row, column }">
    <FTag v-if="column.key === 'role'" :label="row.role" />
  </template>
</FTable>`,
    newCode: `<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitTable, type FitTableColumn, type FitTableRow } from '@geniusmanyxh/fit-ui/table'
import { FitTag } from '@geniusmanyxh/fit-ui/tag'

const rows = ref<FitTableRow[]>([{ id: 'm-001', name: '陈墨', role: '管理员' }])
const columns: FitTableColumn[] = [
  { key: 'name', label: '姓名' },
  { key: 'role', label: '角色' },
]

function renameRow(id: string, name: string): void {
  rows.value = rows.value.map((row) => (row.id === id ? { ...row, name } : row))
}
</script>

<template>
  <FitTable :data="rows" :columns="columns" row-key="id">
    <template #default="{ row, column }">
      <FitTag v-if="column.key === 'role'" :label="String(row.role)" color="primary" variant="soft" />
      <template v-else>{{ row[column.key] }}</template>
    </template>
  </FitTable>
</template>`,
    changes: [
      'FTable → FitTable；单元格插槽由 #cell 改为默认插槽 #default="{ row, column }"',
      'Table 为浅响应式消费：更新数据必须整体替换数组引用（rows.value = rows.value.map(...)），深层原地修改与 push() 不在契约内',
      'rowKey 收紧：缺省按对象身份生成稳定键并告警，不再默认 id 或索引兜底',
      'expose sort / clearSort 本就不 emit sort；C12 起排序状态变化发出 sort-change，selection-change 在集合相等时跳过',
    ],
  },
  {
    id: 'overlay-message',
    category: '浮层与消息',
    title: 'FModal / FDrawer / FMessage → FitDialog / FitDrawer / FitMessage',
    summary:
      '浮层显隐统一为 v-model:open 并新增 close(reason) 与焦点圈定；消息改为宿主化：Provider 子树内挂载 FitMessageHost 后经 useMessage() 入队。',
    oldCode: `<FModal v-model="dialogOpen" title="确认移除">...</FModal>
<FDrawer v-model:visible="drawerOpen" size="small" title="成员详情">...</FDrawer>

const { success, error } = useMessage()
success('资料已保存')
error('保存失败', { duration: 'notime' })`,
    newCode: `<script setup lang="ts" vapor>
import { ref } from 'vue'
import { FitDialog } from '@geniusmanyxh/fit-ui/dialog'
import { FitDrawer } from '@geniusmanyxh/fit-ui/drawer'
import { FitMessageHost, useMessage } from '@geniusmanyxh/fit-ui/message'

const dialogOpen = ref(false)
const drawerOpen = ref(false)
const { success, danger } = useMessage()

function notifySaved(): void {
  success({ content: '资料已保存' })
  danger({ content: '保存失败', duration: 0 })
}
</script>

<template>
  <FitDialog v-model:open="dialogOpen" title="确认移除">...</FitDialog>
  <FitDrawer v-model:open="drawerOpen" size="sm" title="成员详情">...</FitDrawer>
  <FitMessageHost />
</template>`,
    changes: [
      'FModal → FitDialog、FDrawer → FitDrawer；显隐由 v-model / v-model:visible 改为 v-model:open，新增 close(reason)（close-button / overlay / escape / confirm / cancel）与焦点圈定',
      'FDrawer size 的 small / large → sm / lg（md 默认 500px），数字仍为自定义 px',
      'FMessage → FitMessage（宿主化）：Provider 子树内先挂 <FitMessageHost />，再 const { success, danger } = useMessage()',
      "消息字段 msg → content，duration: 'notime' → 0，error → danger、warn → warning、default → info；dangerouslyUseHTMLString / appendTo / zIndex / offset 移除，content 纯文本（富文本走默认插槽），同 type+content 经 grouping 合并计数",
    ],
  },
  {
    id: 'theme-provider',
    category: '主题 Provider',
    title: '全局配置与明暗主题：FitConfigProvider + [data-fit-theme]',
    summary:
      '1.x 的全局配置与 [data-theme] 明暗切换收敛到 FitConfigProvider + [data-fit-theme] 属性驱动，类名与 CSS 变量前缀同步替换。',
    oldCode: `:root { --f-color-primary: #409eff; }
[data-theme='dark'] { --f-color-bg-page: #111; }
.f-button { border-radius: 6px; }`,
    newCode: `<script setup lang="ts" vapor>
import { FitConfigProvider } from '@geniusmanyxh/fit-ui/config-provider'

const theme = 'dark'
</script>

<template>
  <FitConfigProvider :theme="theme" locale="zh-CN" storage-key="fit-theme">
    <App />
  </FitConfigProvider>
</template>

<style>
:root { --fit-color-primary: #0e7490; }
[data-fit-theme='dark'] { --fit-color-bg-page: #111; }
.fit-button { border-radius: 6px; }
</style>`,
    changes: [
      '1.x 的全局配置与 [data-theme] 明暗切换收敛到 FitConfigProvider + [data-fit-theme]；theme 支持 light / dark / system，storageKey 默认 fit-theme',
      '类名前缀 .f-* → .fit-*（状态类 is-*）；CSS 变量前缀 --f-* → --fit-*',
      '嵌套 FitConfigProvider 可局部覆盖主题与品牌色；useTheme / createThemeInitScript 属内部包，未公开导出',
    ],
  },
  {
    id: 'style-contract',
    category: '样式引入',
    title: 'style.css → 子路径按需 / 根入口 + /style / /theme',
    summary:
      '2.0 样式契约：组件子路径自动关联主题、自身及依赖样式；Vite 自动导入插件按需注入；根入口命名导入配合 /style 全量样式；/theme 仅公共令牌。',
    oldCode: `// 1.x：手动全量样式，组件从根入口导入
import { FButton, FInput } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style.css'`,
    newCode: `// 2.0 方式一：组件子路径按需，自动加载主题、自身及依赖样式
import { FitButton } from '@geniusmanyxh/fit-ui/button'
import { FitInput } from '@geniusmanyxh/fit-ui/input'

// 2.0 方式二：根入口命名导入 + 全量样式
import { FitConfigProvider } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'

// 2.0 方式三：Vite 自动导入插件按需注入子路径与样式
// vite.config.ts -> import fitVaporPlugin from '@geniusmanyxh/fit-ui/vite'

// 2.0 主题定制：仅公共主题令牌，不包含任何组件样式
import '@geniusmanyxh/fit-ui/theme'`,
    changes: [
      '1.x 的 style.css 改为 @geniusmanyxh/fit-ui/style（精确子路径，无 .css）；根入口命名导入须显式配合',
      '默认推荐组件子路径按需导入；Vite 项目可启用 @geniusmanyxh/fit-ui/vite 自动导入插件（enforce: pre 的 Vapor 源码级注入，替代不兼容的 unplugin-vue-components）',
      '@geniusmanyxh/fit-ui/theme 仅包含公共主题令牌，用于主题定制，不包含任何组件样式',
    ],
  },
]

/** 三种样式引入契约及本应用中的实际使用位置。 */
export const STYLE_CONTRACTS: StyleContract[] = [
  {
    id: 'subpath-auto-import',
    title: '按需子路径 + Vapor 自动导入插件',
    summary:
      '组件从子路径按需导入并自动关联主题、自身及依赖样式；Vite 中启用 @geniusmanyxh/fit-ui/vite 后，模板使用的 Fit* 组件自动注入子路径 import。',
    code: `// vite.config.ts
import vue from '@vitejs/plugin-vue'
import fitVaporPlugin from '@geniusmanyxh/fit-ui/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue(), fitVaporPlugin()],
})`,
    usedInApp: true,
    usage:
      '本应用：profile-form.vue 与 simulation-panel.vue 不手写 Fit* 导入，由插件按需注入；team-table.vue 等显式按子路径导入。',
  },
  {
    id: 'root-style',
    title: '根入口 + /style 全量样式',
    summary: '从包根命名导入组件时，必须显式引入 @geniusmanyxh/fit-ui/style 加载全量样式。',
    code: `import { FitConfigProvider, FitMessageHost } from '@geniusmanyxh/fit-ui'
import '@geniusmanyxh/fit-ui/style'`,
    usedInApp: true,
    usage:
      '本应用：main.ts 引入 /style，app.vue 从根入口导入 FitConfigProvider 与 FitMessageHost。',
  },
  {
    id: 'theme-tokens',
    title: '/theme 仅公共主题令牌',
    summary: '@geniusmanyxh/fit-ui/theme 只包含公共主题令牌，用于主题定制，不包含任何组件样式。',
    code: `import '@geniusmanyxh/fit-ui/theme'`,
    usedInApp: true,
    usage: '本应用：main.ts 引入 /theme 令牌并配合 /style；styles.css 只消费 --fit-* 语义变量。',
  },
]
