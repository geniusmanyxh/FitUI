import type { FitFormRule } from '@geniusmanyxh/fit-ui/form'
import { DEPARTMENT_OPTIONS, PERMISSION_OPTIONS, ROLE_OPTIONS } from '../data/seed'
import type {
  ProfileDraft,
  ProfileErrors,
  ProfileValidationResult,
  TeamMember,
  UserProfile,
} from '../types'

/** 字段长度与权限数量边界。 */
export const PROFILE_LIMITS = {
  nameMin: 2,
  nameMax: 20,
  bioMax: 120,
  permissionMin: 1,
  permissionMax: 4,
} as const

/** 校验文案（纯校验与 FitForm 规则共用同一份文案）。 */
export const PROFILE_MESSAGES = {
  nameRequired: '请输入姓名',
  nameLength: '姓名长度需为 2-20 个字符',
  emailRequired: '请输入邮箱',
  emailFormat: '请输入有效的邮箱地址',
  phoneRequired: '请输入手机号',
  phoneFormat: '请输入 11 位手机号',
  departmentRequired: '请选择部门',
  departmentInvalid: '请选择有效的部门',
  roleRequired: '请选择角色',
  roleInvalid: '请选择有效的角色',
  permissionsRequired: '请至少选择一项权限',
  bioMax: '个人简介不能超过 120 个字符',
} as const

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^1\d{10}$/

/** 归一化草稿：去除首尾空白并拷贝权限数组，不修改入参。 */
export function normalizeProfileDraft(draft: ProfileDraft): ProfileDraft {
  return {
    name: draft.name.trim(),
    email: draft.email.trim(),
    phone: draft.phone.trim(),
    department: draft.department.trim(),
    role: draft.role.trim(),
    permissions: [...draft.permissions],
    notifications: draft.notifications,
    bio: draft.bio.trim(),
  }
}

/** 纯函数校验：与表单规则使用同一套文案与边界。 */
export function validateProfileDraft(draft: ProfileDraft): ProfileValidationResult {
  const normalized = normalizeProfileDraft(draft)
  const errors: ProfileErrors = {}
  if (!normalized.name) {
    errors.name = PROFILE_MESSAGES.nameRequired
  } else if (
    normalized.name.length < PROFILE_LIMITS.nameMin ||
    normalized.name.length > PROFILE_LIMITS.nameMax
  ) {
    errors.name = PROFILE_MESSAGES.nameLength
  }
  if (!normalized.email) {
    errors.email = PROFILE_MESSAGES.emailRequired
  } else if (!EMAIL_PATTERN.test(normalized.email)) {
    errors.email = PROFILE_MESSAGES.emailFormat
  }
  if (!normalized.phone) {
    errors.phone = PROFILE_MESSAGES.phoneRequired
  } else if (!PHONE_PATTERN.test(normalized.phone)) {
    errors.phone = PROFILE_MESSAGES.phoneFormat
  }
  if (!normalized.department) {
    errors.department = PROFILE_MESSAGES.departmentRequired
  } else if (!DEPARTMENT_OPTIONS.some((option) => option.value === normalized.department)) {
    errors.department = PROFILE_MESSAGES.departmentInvalid
  }
  if (!normalized.role) {
    errors.role = PROFILE_MESSAGES.roleRequired
  } else if (!ROLE_OPTIONS.some((option) => option.value === normalized.role)) {
    errors.role = PROFILE_MESSAGES.roleInvalid
  }
  if (normalized.permissions.length < PROFILE_LIMITS.permissionMin) {
    errors.permissions = PROFILE_MESSAGES.permissionsRequired
  }
  if (normalized.bio.length > PROFILE_LIMITS.bioMax) {
    errors.bio = PROFILE_MESSAGES.bioMax
  }
  return { valid: Object.keys(errors).length === 0, errors }
}

/** FitForm 规则表：与 validateProfileDraft 的文案、边界保持一致。 */
export function createProfileRules(): Record<string, FitFormRule[]> {
  return {
    name: [
      { required: true, message: PROFILE_MESSAGES.nameRequired, trigger: 'change' },
      {
        min: PROFILE_LIMITS.nameMin,
        max: PROFILE_LIMITS.nameMax,
        message: PROFILE_MESSAGES.nameLength,
        trigger: 'change',
      },
    ],
    email: [
      { required: true, message: PROFILE_MESSAGES.emailRequired, trigger: 'change' },
      { type: 'email', message: PROFILE_MESSAGES.emailFormat, trigger: 'change' },
    ],
    phone: [
      { required: true, message: PROFILE_MESSAGES.phoneRequired, trigger: 'change' },
      { pattern: PHONE_PATTERN, message: PROFILE_MESSAGES.phoneFormat, trigger: 'change' },
    ],
    department: [
      { required: true, message: PROFILE_MESSAGES.departmentRequired, trigger: 'change' },
      {
        trigger: 'change',
        validator: (_rule, value, callback) => {
          if (
            typeof value !== 'string' ||
            !DEPARTMENT_OPTIONS.some((option) => option.value === value)
          ) {
            callback(PROFILE_MESSAGES.departmentInvalid)
            return
          }
          callback()
        },
      },
    ],
    role: [
      { required: true, message: PROFILE_MESSAGES.roleRequired, trigger: 'change' },
      {
        trigger: 'change',
        validator: (_rule, value, callback) => {
          if (typeof value !== 'string' || !ROLE_OPTIONS.some((option) => option.value === value)) {
            callback(PROFILE_MESSAGES.roleInvalid)
            return
          }
          callback()
        },
      },
    ],
    permissions: [
      { required: true, message: PROFILE_MESSAGES.permissionsRequired, trigger: 'change' },
    ],
    bio: [{ max: PROFILE_LIMITS.bioMax, message: PROFILE_MESSAGES.bioMax, trigger: 'change' }],
  }
}

/** 提取表单草稿字段（去掉 id/updatedAt/status 等附加字段）。 */
export function toProfileDraft(source: ProfileDraft): ProfileDraft {
  return {
    name: source.name,
    email: source.email,
    phone: source.phone,
    department: source.department,
    role: source.role,
    permissions: [...source.permissions],
    notifications: source.notifications,
    bio: source.bio,
  }
}

/** 拷贝草稿（权限数组深拷贝）。 */
export function cloneDraft(draft: ProfileDraft): ProfileDraft {
  return { ...draft, permissions: [...draft.permissions] }
}

/** 权限数组转中文文案；未知标识原样保留，空数组显示「未分配」。 */
export function formatPermissions(permissions: string[]): string {
  if (permissions.length === 0) return '未分配'
  return permissions
    .map((permission) => {
      const option = PERMISSION_OPTIONS.find((item) => item.value === permission)
      return option?.label ?? permission
    })
    .join('、')
}

/** 用已保存资料生成新的成员行对象（浅层响应式：调用方替换整行/整组引用）。 */
export function applyProfileToMember(member: TeamMember, profile: UserProfile): TeamMember {
  return {
    ...member,
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    department: profile.department,
    role: profile.role,
    permissions: [...profile.permissions],
    notifications: profile.notifications,
    bio: profile.bio,
    updatedAt: profile.updatedAt,
  }
}
