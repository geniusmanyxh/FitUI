// R05 迁移参考应用：纯校验与数据映射单测（必填/格式/词表/权限数量/长度/规则一致性/浅层更新映射）。
import { describe, expect, it } from 'vitest'
import {
  DEPARTMENT_OPTIONS,
  PERMISSION_OPTIONS,
  ROLE_OPTIONS,
  SEED_MEMBERS,
  SEED_PROFILE,
} from '../data/seed'
import type { ProfileDraft, TeamMember } from '../types'
import {
  applyProfileToMember,
  cloneDraft,
  createProfileRules,
  formatPermissions,
  normalizeProfileDraft,
  PROFILE_LIMITS,
  PROFILE_MESSAGES,
  toProfileDraft,
  validateProfileDraft,
} from '../utils/profile'

function validDraft(patch: Partial<ProfileDraft> = {}): ProfileDraft {
  return {
    name: '陈墨',
    email: 'chen.mo@fitui.example.com',
    phone: '13800138000',
    department: 'engineering',
    role: 'admin',
    permissions: ['user:manage'],
    notifications: true,
    bio: '负责组件库研发。',
    ...patch,
  }
}

describe('资料校验：必填、格式与词表', () => {
  it('合法草稿通过校验且无错误项', () => {
    expect(validateProfileDraft(validDraft())).toEqual({ valid: true, errors: {} })
  })

  it('姓名：空值/过短/过长分别给出对应文案，2 与 20 字符边界通过', () => {
    expect(validateProfileDraft(validDraft({ name: '' })).errors.name).toBe(
      PROFILE_MESSAGES.nameRequired,
    )
    expect(validateProfileDraft(validDraft({ name: '   ' })).errors.name).toBe(
      PROFILE_MESSAGES.nameRequired,
    )
    expect(validateProfileDraft(validDraft({ name: '陈' })).errors.name).toBe(
      PROFILE_MESSAGES.nameLength,
    )
    expect(validateProfileDraft(validDraft({ name: '陈'.repeat(21) })).errors.name).toBe(
      PROFILE_MESSAGES.nameLength,
    )
    expect(validateProfileDraft(validDraft({ name: '陈墨' })).valid).toBe(true)
    expect(validateProfileDraft(validDraft({ name: '陈'.repeat(20) })).valid).toBe(true)
  })

  it('邮箱：空值/格式错误给出对应文案，合法邮箱通过', () => {
    expect(validateProfileDraft(validDraft({ email: '' })).errors.email).toBe(
      PROFILE_MESSAGES.emailRequired,
    )
    expect(validateProfileDraft(validDraft({ email: 'not-an-email' })).errors.email).toBe(
      PROFILE_MESSAGES.emailFormat,
    )
    expect(validateProfileDraft(validDraft({ email: 'a@b' })).errors.email).toBe(
      PROFILE_MESSAGES.emailFormat,
    )
    expect(validateProfileDraft(validDraft({ email: 'a.b+c@fitui.example.com' })).valid).toBe(true)
  })

  it('手机号：空值/非 11 位 1 开头数字给出对应文案', () => {
    expect(validateProfileDraft(validDraft({ phone: '' })).errors.phone).toBe(
      PROFILE_MESSAGES.phoneRequired,
    )
    expect(validateProfileDraft(validDraft({ phone: '12345' })).errors.phone).toBe(
      PROFILE_MESSAGES.phoneFormat,
    )
    expect(validateProfileDraft(validDraft({ phone: '23800138000' })).errors.phone).toBe(
      PROFILE_MESSAGES.phoneFormat,
    )
    expect(validateProfileDraft(validDraft({ phone: '13800138000' })).valid).toBe(true)
  })

  it('部门与角色：空值与未知取值分别给出必填/非法文案', () => {
    expect(validateProfileDraft(validDraft({ department: '' })).errors.department).toBe(
      PROFILE_MESSAGES.departmentRequired,
    )
    expect(validateProfileDraft(validDraft({ department: 'unknown' })).errors.department).toBe(
      PROFILE_MESSAGES.departmentInvalid,
    )
    expect(validateProfileDraft(validDraft({ role: '' })).errors.role).toBe(
      PROFILE_MESSAGES.roleRequired,
    )
    expect(validateProfileDraft(validDraft({ role: 'unknown' })).errors.role).toBe(
      PROFILE_MESSAGES.roleInvalid,
    )
    for (const option of DEPARTMENT_OPTIONS) {
      expect(validateProfileDraft(validDraft({ department: option.value })).valid).toBe(true)
    }
    for (const option of ROLE_OPTIONS) {
      expect(validateProfileDraft(validDraft({ role: option.value })).valid).toBe(true)
    }
  })

  it('权限至少一项；个人简介不超过 120 字', () => {
    expect(validateProfileDraft(validDraft({ permissions: [] })).errors.permissions).toBe(
      PROFILE_MESSAGES.permissionsRequired,
    )
    expect(validateProfileDraft(validDraft({ bio: '字'.repeat(120) })).valid).toBe(true)
    expect(validateProfileDraft(validDraft({ bio: '字'.repeat(121) })).errors.bio).toBe(
      PROFILE_MESSAGES.bioMax,
    )
  })

  it('校验前归一化首尾空白，且不修改原草稿', () => {
    const draft = validDraft({
      name: '  陈墨  ',
      email: ' chen.mo@fitui.example.com ',
      phone: ' 13800138000 ',
      bio: ' 负责组件库研发。 ',
    })
    expect(validateProfileDraft(draft).valid).toBe(true)
    expect(draft.name).toBe('  陈墨  ')
    const normalized = normalizeProfileDraft(draft)
    expect(normalized.name).toBe('陈墨')
    expect(normalized.email).toBe('chen.mo@fitui.example.com')
    expect(normalized.phone).toBe('13800138000')
    expect(normalized.bio).toBe('负责组件库研发。')
    expect(normalized.permissions).not.toBe(draft.permissions)
  })
})

describe('表单规则：与纯校验文案一致且覆盖全部字段', () => {
  it('规则表覆盖 7 个字段且均声明 change 触发', () => {
    const rules = createProfileRules()
    expect(Object.keys(rules).sort()).toEqual([
      'bio',
      'department',
      'email',
      'name',
      'permissions',
      'phone',
      'role',
    ])
    for (const [field, fieldRules] of Object.entries(rules)) {
      expect(fieldRules.length, field).toBeGreaterThan(0)
      for (const rule of fieldRules) {
        expect(rule.trigger, field).toBe('change')
      }
    }
  })

  it('规则文案与 PROFILE_MESSAGES 一致，邮箱走内置 email 类型、手机号走正则', () => {
    const rules = createProfileRules()
    const text = JSON.stringify(rules)
    for (const message of [
      PROFILE_MESSAGES.nameRequired,
      PROFILE_MESSAGES.nameLength,
      PROFILE_MESSAGES.emailRequired,
      PROFILE_MESSAGES.emailFormat,
      PROFILE_MESSAGES.phoneRequired,
      PROFILE_MESSAGES.phoneFormat,
      PROFILE_MESSAGES.departmentRequired,
      PROFILE_MESSAGES.roleRequired,
      PROFILE_MESSAGES.permissionsRequired,
      PROFILE_MESSAGES.bioMax,
    ]) {
      expect(text).toContain(message)
    }
    expect(rules.email?.some((rule) => rule.type === 'email')).toBe(true)
    expect(rules.phone?.some((rule) => rule.pattern?.source === '^1\\d{10}$')).toBe(true)
    expect(rules.name?.some((rule) => rule.min === PROFILE_LIMITS.nameMin)).toBe(true)
    expect(rules.name?.some((rule) => rule.max === PROFILE_LIMITS.nameMax)).toBe(true)
    expect(rules.bio?.some((rule) => rule.max === PROFILE_LIMITS.bioMax)).toBe(true)
    expect(rules.permissions?.some((rule) => rule.required === true)).toBe(true)

    function validatorMessage(field: string, value: unknown): string {
      const rule = rules[field]?.find((item) => typeof item.validator === 'function')
      let message = ''
      rule?.validator?.(
        rule,
        value,
        (error) => {
          message = typeof error === 'string' ? error : (error?.message ?? '')
        },
        { model: {}, prop: field },
      )
      return message
    }
    expect(validatorMessage('department', 'unknown')).toBe(PROFILE_MESSAGES.departmentInvalid)
    expect(validatorMessage('department', 'product')).toBe('')
    expect(validatorMessage('role', 'unknown')).toBe(PROFILE_MESSAGES.roleInvalid)
    expect(validatorMessage('role', 'editor')).toBe('')
  })
})

describe('数据映射：草稿转换、权限文案与浅层成员替换', () => {
  it('toProfileDraft 去掉 id 与 updatedAt，cloneDraft 深拷贝权限数组', () => {
    const draft = toProfileDraft(SEED_PROFILE)
    expect(draft).toEqual({
      name: SEED_PROFILE.name,
      email: SEED_PROFILE.email,
      phone: SEED_PROFILE.phone,
      department: SEED_PROFILE.department,
      role: SEED_PROFILE.role,
      permissions: SEED_PROFILE.permissions,
      notifications: SEED_PROFILE.notifications,
      bio: SEED_PROFILE.bio,
    })
    const clone = cloneDraft(draft)
    expect(clone).toEqual(draft)
    clone.permissions.push('system:config')
    expect(draft.permissions).not.toContain('system:config')
  })

  it('formatPermissions 输出中文标签，未知值原样保留，空数组显示未分配', () => {
    expect(formatPermissions(['user:manage', 'content:review'])).toBe('用户管理、内容审核')
    expect(formatPermissions(['unknown:perm'])).toBe('unknown:perm')
    expect(formatPermissions([])).toBe('未分配')
  })

  it('applyProfileToMember 返回新对象并保留成员状态，权限数组为副本', () => {
    const member: TeamMember = {
      ...SEED_MEMBERS[1]!,
      permissions: [...SEED_MEMBERS[1]!.permissions],
    }
    const profile = {
      ...SEED_PROFILE,
      id: member.id,
      name: '苏晴',
      email: 'su.qing@fitui.example.com',
      phone: '13900139002',
      department: 'product',
      role: 'admin',
      permissions: ['user:manage', 'system:config'],
      notifications: false,
      bio: '负责产品与权限。',
      updatedAt: '2026-12-31 10:00',
    }
    const updated = applyProfileToMember(member, profile)
    expect(updated).not.toBe(member)
    expect(updated.id).toBe(member.id)
    expect(updated.status).toBe(member.status)
    expect(updated).toMatchObject({
      name: '苏晴',
      email: 'su.qing@fitui.example.com',
      phone: '13900139002',
      department: 'product',
      role: 'admin',
      permissions: ['user:manage', 'system:config'],
      notifications: false,
      bio: '负责产品与权限。',
      updatedAt: '2026-12-31 10:00',
    })
    expect(updated.permissions).not.toBe(profile.permissions)
    expect(member.name).toBe(SEED_MEMBERS[1]!.name)
  })

  it('种子数据完整：成员 id 唯一且每位成员都通过同一套校验', () => {
    expect(SEED_MEMBERS.length).toBe(6)
    expect(new Set(SEED_MEMBERS.map((member) => member.id)).size).toBe(SEED_MEMBERS.length)
    for (const member of SEED_MEMBERS) {
      expect(validateProfileDraft(toProfileDraft(member)).valid, member.id).toBe(true)
    }
    const permissionValues = new Set(PERMISSION_OPTIONS.map((option) => option.value))
    for (const member of SEED_MEMBERS) {
      for (const permission of member.permissions) {
        expect(permissionValues.has(permission as never), `${member.id}:${permission}`).toBe(true)
      }
    }
    expect(validateProfileDraft(toProfileDraft(SEED_PROFILE)).valid).toBe(true)
  })
})
