/** 主题模式。 */
export type ThemeMode = 'light' | 'dark'

/** 权限标识。 */
export type PermissionValue = 'user:manage' | 'content:review' | 'data:export' | 'system:config'

/** 部门标识。 */
export type DepartmentValue = 'engineering' | 'product' | 'design' | 'operations'

/** 角色标识。 */
export type RoleValue = 'admin' | 'editor' | 'viewer'

/** 成员状态。 */
export type MemberStatus = 'active' | 'pending' | 'disabled'

/** 下拉选项。 */
export interface OptionItem<T extends string = string> {
  value: T
  label: string
}

/** 资料表单草稿（type alias 以兼容 FitForm model 的 Record 约束）。 */
export type ProfileDraft = {
  name: string
  email: string
  phone: string
  department: string
  role: string
  permissions: string[]
  notifications: boolean
  bio: string
}

/** 当前用户资料。 */
export type UserProfile = ProfileDraft & {
  id: string
  updatedAt: string
}

/** 团队成员行（type alias 以兼容 FitTable 行数据的 Record 索引约束）。 */
export type TeamMember = {
  id: string
  name: string
  email: string
  phone: string
  department: string
  role: string
  permissions: string[]
  notifications: boolean
  bio: string
  status: MemberStatus
  updatedAt: string
}

/** 可校验的字段。 */
export type ProfileField =
  | 'name'
  | 'email'
  | 'phone'
  | 'department'
  | 'role'
  | 'permissions'
  | 'bio'

/** 字段错误表。 */
export type ProfileErrors = Partial<Record<ProfileField, string>>

/** 校验结果。 */
export interface ProfileValidationResult {
  valid: boolean
  errors: ProfileErrors
}

/** 保存结果：errors 表示校验失败，error 表示模拟接口失败。 */
export interface SaveProfileResult {
  ok: boolean
  error?: string
  errors?: ProfileErrors
}

/** 操作日志条目。 */
export interface ActivityEntry {
  id: number
  time: string
  kind: 'info' | 'success' | 'warning' | 'danger'
  title: string
  detail: string
}

/** 应用内迁移对照项。 */
export interface MigrationItem {
  id: string
  category: string
  title: string
  summary: string
  oldCode: string
  newCode: string
  changes: string[]
}

/** 样式引入契约说明项。 */
export interface StyleContract {
  id: string
  title: string
  summary: string
  code: string
  usedInApp: boolean
  usage: string
}
