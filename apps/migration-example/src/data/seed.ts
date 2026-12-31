import type {
  DepartmentValue,
  MemberStatus,
  OptionItem,
  PermissionValue,
  RoleValue,
  TeamMember,
  UserProfile,
} from '../types'

/** 权限选项。 */
export const PERMISSION_OPTIONS: OptionItem<PermissionValue>[] = [
  { value: 'user:manage', label: '用户管理' },
  { value: 'content:review', label: '内容审核' },
  { value: 'data:export', label: '数据导出' },
  { value: 'system:config', label: '系统设置' },
]

/** 部门选项。 */
export const DEPARTMENT_OPTIONS: OptionItem<DepartmentValue>[] = [
  { value: 'engineering', label: '研发部' },
  { value: 'product', label: '产品部' },
  { value: 'design', label: '设计部' },
  { value: 'operations', label: '运营部' },
]

/** 角色选项。 */
export const ROLE_OPTIONS: OptionItem<RoleValue>[] = [
  { value: 'admin', label: '管理员' },
  { value: 'editor', label: '编辑者' },
  { value: 'viewer', label: '访客' },
]

/** 角色标签色。 */
export const ROLE_COLORS: Record<string, 'primary' | 'success' | 'neutral'> = {
  admin: 'primary',
  editor: 'success',
  viewer: 'neutral',
}

/** 成员状态文案。 */
export const STATUS_LABELS: Record<MemberStatus, string> = {
  active: '已启用',
  pending: '待激活',
  disabled: '已停用',
}

/** 成员状态标签色。 */
export const STATUS_COLORS: Record<MemberStatus, 'success' | 'warning' | 'neutral'> = {
  active: 'success',
  pending: 'warning',
  disabled: 'neutral',
}

/** 当前登录用户种子资料。 */
export const SEED_PROFILE: UserProfile = {
  id: 'm-001',
  name: '陈墨',
  email: 'chen.mo@fitui.example.com',
  phone: '13800138000',
  department: 'engineering',
  role: 'admin',
  permissions: ['user:manage', 'content:review'],
  notifications: true,
  bio: '负责组件库研发与发布流程。',
  updatedAt: '2026-12-18 09:30',
}

/** 团队成员种子数据。 */
export const SEED_MEMBERS: TeamMember[] = [
  {
    id: 'm-001',
    name: '陈墨',
    email: 'chen.mo@fitui.example.com',
    phone: '13800138000',
    department: 'engineering',
    role: 'admin',
    permissions: ['user:manage', 'content:review'],
    notifications: true,
    bio: '负责组件库研发与发布流程。',
    status: 'active',
    updatedAt: '2026-12-18 09:30',
  },
  {
    id: 'm-002',
    name: '苏晴',
    email: 'su.qing@fitui.example.com',
    phone: '13900139002',
    department: 'product',
    role: 'editor',
    permissions: ['content:review', 'data:export'],
    notifications: true,
    bio: '负责产品需求与版本规划。',
    status: 'active',
    updatedAt: '2026-12-17 14:05',
  },
  {
    id: 'm-003',
    name: '顾远',
    email: 'gu.yuan@fitui.example.com',
    phone: '13700137003',
    department: 'design',
    role: 'editor',
    permissions: ['content:review'],
    notifications: false,
    bio: '负责设计系统与视觉规范。',
    status: 'pending',
    updatedAt: '2026-12-16 11:20',
  },
  {
    id: 'm-004',
    name: '林溪',
    email: 'lin.xi@fitui.example.com',
    phone: '13600136004',
    department: 'operations',
    role: 'viewer',
    permissions: ['data:export'],
    notifications: true,
    bio: '负责运营数据与内容发布。',
    status: 'active',
    updatedAt: '2026-12-15 16:40',
  },
  {
    id: 'm-005',
    name: '周屿',
    email: 'zhou.yu@fitui.example.com',
    phone: '13500135005',
    department: 'engineering',
    role: 'editor',
    permissions: ['user:manage', 'data:export'],
    notifications: false,
    bio: '负责基础组件与构建工具。',
    status: 'disabled',
    updatedAt: '2026-12-12 10:10',
  },
  {
    id: 'm-006',
    name: '沈知',
    email: 'shen.zhi@fitui.example.com',
    phone: '13400134006',
    department: 'product',
    role: 'viewer',
    permissions: ['content:review'],
    notifications: true,
    bio: '负责文档与迁移指引。',
    status: 'active',
    updatedAt: '2026-12-11 08:55',
  },
]

/** 克隆资料对象（权限数组深拷贝）。 */
export function cloneProfile(profile: UserProfile): UserProfile {
  return { ...profile, permissions: [...profile.permissions] }
}

/** 克隆成员行（权限数组深拷贝）。 */
export function cloneMember(member: TeamMember): TeamMember {
  return { ...member, permissions: [...member.permissions] }
}

/** 克隆全部种子成员。 */
export function cloneMembers(): TeamMember[] {
  return SEED_MEMBERS.map(cloneMember)
}
