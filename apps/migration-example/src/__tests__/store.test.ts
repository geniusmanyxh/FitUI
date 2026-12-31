// R05 迁移参考应用：响应式 store 单测（保存校验/成功/失败/防重入/浅层替换/抽屉/确认移除/清理）。
import { describe, expect, it, vi } from 'vitest'
import type { MockApi, SaveProfileInput } from '../api/mock-api'
import { SEED_MEMBERS, SEED_PROFILE, cloneMember } from '../data/seed'
import { createMigrationStore, type MigrationStoreOptions } from '../store'
import type { ProfileDraft, UserProfile } from '../types'

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function createFakeApi(): MockApi {
  return {
    saveProfile: vi.fn<MockApi['saveProfile']>(),
    removeMember: vi.fn<MockApi['removeMember']>(),
    reset: vi.fn<MockApi['reset']>(),
  }
}

function draftOf(profile: UserProfile, patch: Partial<ProfileDraft> = {}): ProfileDraft {
  return {
    name: profile.name,
    email: profile.email,
    phone: profile.phone,
    department: profile.department,
    role: profile.role,
    permissions: [...profile.permissions],
    notifications: profile.notifications,
    bio: profile.bio,
    ...patch,
  }
}

function profileFrom(input: SaveProfileInput, updatedAt = '2026-12-31 10:00'): UserProfile {
  return { id: input.id, ...input.draft, updatedAt }
}

function createStore(options: Partial<MigrationStoreOptions> = {}) {
  return createMigrationStore({ now: () => '10:00:00', ...options })
}

function logs(store: ReturnType<typeof createStore>): string[] {
  return store.activityLog.map((entry) => entry.title)
}

describe('store：初始状态', () => {
  it('加载种子资料与 6 位成员，统计/抽屉/模拟配置均为默认值', () => {
    const store = createStore()
    expect(store.profile).toEqual(SEED_PROFILE)
    expect(store.members).toHaveLength(6)
    expect(store.members.map((member) => member.id)).toEqual(SEED_MEMBERS.map((m) => m.id))
    expect(store.membersRevision).toBe(0)
    expect(store.saving).toBe(false)
    expect(store.saveError).toBe('')
    expect(store.removing).toBe(false)
    expect(store.removeError).toBe('')
    expect(store.drawerOpen).toBe(false)
    expect(store.activeMember).toBeNull()
    expect(store.confirmRemoveOpen).toBe(false)
    expect(store.activityLog).toEqual([])
    expect(store.stats).toEqual({
      saves: 0,
      saveFailures: 0,
      validationFailures: 0,
      removals: 0,
      removeFailures: 0,
    })
    expect(store.simulation).toEqual({
      delayMs: 240,
      failNextSave: false,
      failNextRemove: false,
    })
    store.dispose()
  })

  it('可注入初始资料/成员/模拟配置，且与种子对象不共享引用', () => {
    const api = createFakeApi()
    const store = createStore({
      api,
      initialSimulation: { delayMs: 0 },
      initialProfile: { ...SEED_PROFILE, name: '测试用户' },
      initialMembers: [{ ...cloneMember(SEED_MEMBERS[0]!), name: '测试用户' }],
    })
    expect(store.profile.name).toBe('测试用户')
    expect(store.members).toHaveLength(1)
    expect(store.simulation.delayMs).toBe(0)
    store.profile.permissions.push('system:config')
    expect(SEED_PROFILE.permissions).not.toContain('system:config')
    store.dispose()
  })
})

describe('store：保存资料（校验 / 成功 / 失败 / 防重入）', () => {
  it('校验失败：返回字段错误、累计 validationFailures、不调用 API、记录警告日志', async () => {
    const api = createFakeApi()
    const store = createStore({ api })
    const result = await store.saveProfile(
      draftOf(SEED_PROFILE, { name: '', email: 'bad', permissions: [] }),
    )
    expect(result.ok).toBe(false)
    expect(result.errors).toMatchObject({
      name: '请输入姓名',
      email: '请输入有效的邮箱地址',
      permissions: '请至少选择一项权限',
    })
    expect(result.error).toBeUndefined()
    expect(api.saveProfile).not.toHaveBeenCalled()
    expect(store.stats.validationFailures).toBe(1)
    expect(store.stats.saves).toBe(0)
    expect(store.saving).toBe(false)
    expect(store.saveError).toBe('')
    expect(store.activityLog[0]).toMatchObject({ kind: 'warning', title: '表单校验未通过' })
    store.dispose()
  })

  it('保存成功：归一化提交、进入 saving、更新资料并整体替换成员数组、修订号递增', async () => {
    const api = createFakeApi()
    const pending = deferred<UserProfile>()
    vi.mocked(api.saveProfile).mockReturnValue(pending.promise)
    const store = createStore({ api })
    const beforeMembers = store.members
    const saving = store.saveProfile(
      draftOf(SEED_PROFILE, {
        name: '  林晓  ',
        email: ' lin.xiao@fitui.example.com ',
        department: 'product',
        role: 'admin',
        permissions: ['user:manage', 'data:export'],
        notifications: false,
        bio: ' 负责产品与权限。 ',
      }),
    )
    expect(store.saving).toBe(true)
    expect(api.saveProfile).toHaveBeenCalledTimes(1)
    const [input, signal] = vi.mocked(api.saveProfile).mock.calls[0]!
    expect(input).toEqual({
      id: SEED_PROFILE.id,
      draft: {
        name: '林晓',
        email: 'lin.xiao@fitui.example.com',
        phone: SEED_PROFILE.phone,
        department: 'product',
        role: 'admin',
        permissions: ['user:manage', 'data:export'],
        notifications: false,
        bio: '负责产品与权限。',
      },
    })
    expect(signal).toBeInstanceOf(AbortSignal)

    pending.resolve(profileFrom(input!))
    await expect(saving).resolves.toEqual({ ok: true })
    expect(store.saving).toBe(false)
    expect(store.profile).toMatchObject({
      id: SEED_PROFILE.id,
      name: '林晓',
      email: 'lin.xiao@fitui.example.com',
      department: 'product',
      role: 'admin',
      permissions: ['user:manage', 'data:export'],
      notifications: false,
      bio: '负责产品与权限。',
      updatedAt: '2026-12-31 10:00',
    })
    expect(store.members).not.toBe(beforeMembers)
    expect(store.members).toHaveLength(6)
    const updatedMember = store.members.find((member) => member.id === SEED_PROFILE.id)
    expect(updatedMember).toMatchObject({
      id: SEED_PROFILE.id,
      name: '林晓',
      email: 'lin.xiao@fitui.example.com',
      phone: SEED_PROFILE.phone,
      department: 'product',
      role: 'admin',
      permissions: ['user:manage', 'data:export'],
      notifications: false,
      bio: '负责产品与权限。',
      status: 'active',
      updatedAt: '2026-12-31 10:00',
    })
    expect(store.members[1]).toEqual(SEED_MEMBERS[1])
    expect(store.membersRevision).toBe(1)
    expect(store.stats.saves).toBe(1)
    expect(store.saveError).toBe('')
    expect(logs(store)).toEqual(['资料与权限已保存', '保存资料与权限'])
    store.dispose()
  })

  it('保存失败：记录 saveFailures 与错误信息，资料与成员数组保持不变', async () => {
    const api = createFakeApi()
    vi.mocked(api.saveProfile).mockRejectedValue(new Error('保存失败（模拟）'))
    const store = createStore({ api })
    const beforeMembers = store.members
    const beforeProfile = store.profile
    const result = await store.saveProfile(draftOf(SEED_PROFILE))
    expect(result).toEqual({ ok: false, error: '保存失败（模拟）' })
    expect(store.saving).toBe(false)
    expect(store.saveError).toBe('保存失败（模拟）')
    expect(store.stats.saveFailures).toBe(1)
    expect(store.stats.saves).toBe(0)
    expect(store.profile).toBe(beforeProfile)
    expect(store.members).toBe(beforeMembers)
    expect(store.membersRevision).toBe(0)
    expect(store.activityLog[0]).toMatchObject({ kind: 'danger', title: '保存失败' })
    store.dispose()
  })

  it('保存中再次调用直接拒绝且不重复请求 API', async () => {
    const api = createFakeApi()
    const pending = deferred<UserProfile>()
    vi.mocked(api.saveProfile).mockReturnValue(pending.promise)
    const store = createStore({ api })
    const first = store.saveProfile(draftOf(SEED_PROFILE))
    await expect(store.saveProfile(draftOf(SEED_PROFILE))).resolves.toEqual({ ok: false })
    expect(api.saveProfile).toHaveBeenCalledTimes(1)
    const [input] = vi.mocked(api.saveProfile).mock.calls[0]!
    pending.resolve(profileFrom(input!))
    await expect(first).resolves.toEqual({ ok: true })
    store.dispose()
  })

  it('dispose 后中止进行中的保存：不记失败、不更新资料；dispose 后再保存直接拒绝', async () => {
    const api = createFakeApi()
    const pending = deferred<UserProfile>()
    vi.mocked(api.saveProfile).mockReturnValue(pending.promise)
    const store = createStore({ api })
    const beforeMembers = store.members
    const saving = store.saveProfile(draftOf(SEED_PROFILE, { name: '待中止' }))
    store.dispose()
    expect(store.saving).toBe(false)
    pending.reject(Object.assign(new Error('操作已取消'), { name: 'AbortError' }))
    await expect(saving).resolves.toEqual({ ok: false })
    expect(store.stats.saveFailures).toBe(0)
    expect(store.saveError).toBe('')
    expect(store.profile.name).toBe(SEED_PROFILE.name)
    expect(store.members).toBe(beforeMembers)
    expect(store.membersRevision).toBe(0)
    expect(logs(store)).not.toContain('保存失败')
    await expect(store.saveProfile(draftOf(SEED_PROFILE))).resolves.toEqual({ ok: false })
    expect(api.saveProfile).toHaveBeenCalledTimes(1)
  })

  it('活动日志最多保留 30 条', async () => {
    const api = createFakeApi()
    const store = createStore({ api })
    for (let index = 0; index < 34; index += 1) {
      await store.saveProfile(draftOf(SEED_PROFILE, { name: '' }))
    }
    expect(store.stats.validationFailures).toBe(34)
    expect(store.activityLog).toHaveLength(30)
    store.dispose()
  })
})

describe('store：成员抽屉与确认移除', () => {
  it('打开/关闭成员抽屉：克隆成员对象，关闭时清理确认弹窗与错误', () => {
    const store = createStore()
    const member = store.members[1]!
    store.openMember(member)
    expect(store.drawerOpen).toBe(true)
    expect(store.activeMember).toEqual(member)
    expect(store.activeMember).not.toBe(member)
    expect(store.confirmRemoveOpen).toBe(false)

    store.requestRemove()
    expect(store.confirmRemoveOpen).toBe(true)
    store.removeError = '历史错误'
    store.cancelRemove()
    expect(store.confirmRemoveOpen).toBe(false)

    store.requestRemove()
    store.closeDrawer()
    expect(store.drawerOpen).toBe(false)
    expect(store.activeMember).toBeNull()
    expect(store.confirmRemoveOpen).toBe(false)
    expect(store.removeError).toBe('')
    store.dispose()
  })

  it('确认移除成功：整体替换成员数组、修订号递增、关闭抽屉与弹窗', async () => {
    const api = createFakeApi()
    const pending = deferred<{ id: string }>()
    vi.mocked(api.removeMember).mockReturnValue(pending.promise)
    const store = createStore({ api })
    const target = store.members[1]!
    const beforeMembers = store.members
    store.openMember(target)
    store.requestRemove()
    const removing = store.confirmRemove()
    expect(store.removing).toBe(true)
    expect(api.removeMember).toHaveBeenCalledWith(target.id, expect.any(AbortSignal))
    pending.resolve({ id: target.id })
    await expect(removing).resolves.toBe(true)
    expect(store.removing).toBe(false)
    expect(store.members).not.toBe(beforeMembers)
    expect(store.members).toHaveLength(5)
    expect(store.members.some((member) => member.id === target.id)).toBe(false)
    expect(store.membersRevision).toBe(1)
    expect(store.stats.removals).toBe(1)
    expect(store.drawerOpen).toBe(false)
    expect(store.activeMember).toBeNull()
    expect(store.confirmRemoveOpen).toBe(false)
    expect(store.removeError).toBe('')
    expect(store.activityLog[0]).toMatchObject({ kind: 'success', title: '成员已移除' })
    store.dispose()
  })

  it('确认移除失败：保留抽屉与成员、记录 removeFailures；重试成功后移除', async () => {
    const api = createFakeApi()
    vi.mocked(api.removeMember)
      .mockRejectedValueOnce(new Error('移除成员失败（模拟）'))
      .mockResolvedValueOnce({ id: SEED_MEMBERS[1]!.id })
    const store = createStore({ api })
    const target = store.members[1]!
    const beforeMembers = store.members
    store.openMember(target)
    store.requestRemove()
    await expect(store.confirmRemove()).resolves.toBe(false)
    expect(store.removing).toBe(false)
    expect(store.removeError).toBe('移除成员失败（模拟）')
    expect(store.stats.removeFailures).toBe(1)
    expect(store.stats.removals).toBe(0)
    expect(store.members).toBe(beforeMembers)
    expect(store.members).toHaveLength(6)
    expect(store.membersRevision).toBe(0)
    expect(store.drawerOpen).toBe(true)
    expect(store.activeMember?.id).toBe(target.id)
    expect(store.confirmRemoveOpen).toBe(true)
    expect(store.activityLog[0]).toMatchObject({ kind: 'danger', title: '移除成员失败' })

    await expect(store.confirmRemove()).resolves.toBe(true)
    expect(store.stats.removals).toBe(1)
    expect(store.stats.removeFailures).toBe(1)
    expect(store.members).toHaveLength(5)
    expect(store.membersRevision).toBe(1)
    store.dispose()
  })

  it('无激活成员或移除中再次确认：直接返回 false 且不重复调用 API', async () => {
    const api = createFakeApi()
    const pending = deferred<{ id: string }>()
    vi.mocked(api.removeMember).mockReturnValue(pending.promise)
    const store = createStore({ api })
    await expect(store.confirmRemove()).resolves.toBe(false)
    const target = store.members[1]!
    store.openMember(target)
    store.requestRemove()
    const first = store.confirmRemove()
    await expect(store.confirmRemove()).resolves.toBe(false)
    expect(api.removeMember).toHaveBeenCalledTimes(1)
    pending.resolve({ id: target.id })
    await expect(first).resolves.toBe(true)
    store.dispose()
  })

  it('dispose 后中止进行中的移除：不记失败且成员保持', async () => {
    const api = createFakeApi()
    const pending = deferred<{ id: string }>()
    vi.mocked(api.removeMember).mockReturnValue(pending.promise)
    const store = createStore({ api })
    const target = store.members[1]!
    const beforeMembers = store.members
    store.openMember(target)
    store.requestRemove()
    const removing = store.confirmRemove()
    store.dispose()
    expect(store.removing).toBe(false)
    pending.reject(Object.assign(new Error('操作已取消'), { name: 'AbortError' }))
    await expect(removing).resolves.toBe(false)
    expect(store.stats.removeFailures).toBe(0)
    expect(store.removeError).toBe('')
    expect(store.members).toBe(beforeMembers)
    expect(store.membersRevision).toBe(0)
    await expect(store.confirmRemove()).resolves.toBe(false)
    expect(api.removeMember).toHaveBeenCalledTimes(1)
  })
})
