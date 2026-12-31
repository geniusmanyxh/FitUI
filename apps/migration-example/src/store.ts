import { reactive, ref, shallowRef } from 'vue'
import {
  createMockApi,
  DEFAULT_MOCK_CONFIG,
  type MockApi,
  type MockApiConfig,
} from './api/mock-api'
import { SEED_MEMBERS, SEED_PROFILE, cloneMember, cloneProfile } from './data/seed'
import type {
  ActivityEntry,
  ProfileDraft,
  SaveProfileResult,
  TeamMember,
  UserProfile,
} from './types'
import { applyProfileToMember, normalizeProfileDraft, validateProfileDraft } from './utils/profile'

/** store 创建选项（测试可注入假 API / 初始数据 / 时钟）。 */
export interface MigrationStoreOptions {
  api?: MockApi
  initialSimulation?: Partial<MockApiConfig>
  initialProfile?: UserProfile
  initialMembers?: TeamMember[]
  now?: () => string
}

function defaultNow(): string {
  return new Date().toLocaleTimeString('zh-CN', { hour12: false })
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** 创建迁移参考应用响应式 store：保存校验/模拟异步/浅层替换成员/抽屉与确认移除。 */
export function createMigrationStore(options: MigrationStoreOptions = {}) {
  const now = options.now ?? defaultNow
  const simulation = reactive<MockApiConfig>({
    ...DEFAULT_MOCK_CONFIG,
    ...options.initialSimulation,
  })
  const api = options.api ?? createMockApi(simulation, { now })
  const disposeController = new AbortController()
  let disposed = false
  let logSeq = 0

  const profile = shallowRef<UserProfile>(cloneProfile(options.initialProfile ?? SEED_PROFILE))
  const members = shallowRef<TeamMember[]>(
    (options.initialMembers ?? SEED_MEMBERS).map(cloneMember),
  )
  const membersRevision = ref(0)
  const saving = ref(false)
  const saveError = ref('')
  const removing = ref(false)
  const removeError = ref('')
  const drawerOpen = ref(false)
  const activeMember = shallowRef<TeamMember | null>(null)
  const confirmRemoveOpen = ref(false)
  const activityLog = ref<ActivityEntry[]>([])
  const stats = reactive({
    saves: 0,
    saveFailures: 0,
    validationFailures: 0,
    removals: 0,
    removeFailures: 0,
  })

  function recordActivity(kind: ActivityEntry['kind'], title: string, detail = ''): void {
    const entry: ActivityEntry = { id: ++logSeq, time: now(), kind, title, detail }
    activityLog.value = [entry, ...activityLog.value].slice(0, 30)
  }

  async function saveProfile(draft: ProfileDraft): Promise<SaveProfileResult> {
    if (disposed || saving.value) return { ok: false }
    const validation = validateProfileDraft(draft)
    if (!validation.valid) {
      stats.validationFailures += 1
      const firstError = Object.values(validation.errors)[0] ?? ''
      recordActivity('warning', '表单校验未通过', firstError)
      return { ok: false, errors: validation.errors }
    }
    const normalized = normalizeProfileDraft(draft)
    saving.value = true
    saveError.value = ''
    recordActivity('info', '保存资料与权限', normalized.name)
    try {
      const updated = await api.saveProfile(
        { id: profile.value.id, draft: normalized },
        disposeController.signal,
      )
      if (disposed) return { ok: false }
      profile.value = updated
      members.value = members.value.map((member) =>
        member.id === updated.id ? applyProfileToMember(member, updated) : member,
      )
      membersRevision.value += 1
      stats.saves += 1
      saving.value = false
      recordActivity('success', '资料与权限已保存', `${updated.name} · ${updated.role}`)
      return { ok: true }
    } catch (caught) {
      saving.value = false
      if (disposed) return { ok: false }
      const message = errorMessage(caught)
      saveError.value = message
      stats.saveFailures += 1
      recordActivity('danger', '保存失败', message)
      return { ok: false, error: message }
    }
  }

  function openMember(member: TeamMember): void {
    activeMember.value = cloneMember(member)
    removeError.value = ''
    removing.value = false
    confirmRemoveOpen.value = false
    drawerOpen.value = true
  }

  function closeDrawer(): void {
    drawerOpen.value = false
    confirmRemoveOpen.value = false
    activeMember.value = null
    removeError.value = ''
  }

  function requestRemove(): void {
    if (!activeMember.value) return
    removeError.value = ''
    confirmRemoveOpen.value = true
  }

  function cancelRemove(): void {
    if (removing.value) return
    confirmRemoveOpen.value = false
  }

  async function confirmRemove(): Promise<boolean> {
    const target = activeMember.value
    if (disposed || !target || removing.value) return false
    removing.value = true
    removeError.value = ''
    recordActivity('info', '移除成员', target.name)
    try {
      await api.removeMember(target.id, disposeController.signal)
      if (disposed) return false
      members.value = members.value.filter((member) => member.id !== target.id)
      membersRevision.value += 1
      stats.removals += 1
      removing.value = false
      confirmRemoveOpen.value = false
      drawerOpen.value = false
      activeMember.value = null
      recordActivity('success', '成员已移除', target.name)
      return true
    } catch (caught) {
      removing.value = false
      if (disposed) return false
      const message = errorMessage(caught)
      removeError.value = message
      stats.removeFailures += 1
      recordActivity('danger', '移除成员失败', `${target.name} · ${message}`)
      return false
    }
  }

  function dispose(): void {
    if (disposed) return
    disposed = true
    disposeController.abort()
    saving.value = false
    removing.value = false
  }

  return reactive({
    profile,
    members,
    membersRevision,
    saving,
    saveError,
    removing,
    removeError,
    drawerOpen,
    activeMember,
    confirmRemoveOpen,
    simulation,
    activityLog,
    stats,
    saveProfile,
    openMember,
    closeDrawer,
    requestRemove,
    cancelRemove,
    confirmRemove,
    dispose,
  })
}

/** 应用单例 store。 */
export const migrationStore = createMigrationStore()
