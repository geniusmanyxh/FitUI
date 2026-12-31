import type { ProfileDraft, UserProfile } from '../types'

/** 本地模拟配置（由 store 以 reactive 持有，便于界面切换一次性失败与延迟）。 */
export interface MockApiConfig {
  delayMs: number
  failNextSave: boolean
  failNextRemove: boolean
}

/** 默认模拟配置。 */
export const DEFAULT_MOCK_CONFIG: MockApiConfig = {
  delayMs: 240,
  failNextSave: false,
  failNextRemove: false,
}

/** 保存资料入参。 */
export interface SaveProfileInput {
  id: string
  draft: ProfileDraft
}

/** 本地模拟 API：无真实网络请求，仅计时器与内存数据。 */
export interface MockApi {
  saveProfile(input: SaveProfileInput, signal: AbortSignal): Promise<UserProfile>
  removeMember(id: string, signal: AbortSignal): Promise<{ id: string }>
  reset(): void
}

/** 模拟 API 选项。 */
export interface MockApiOptions {
  now?: () => string
}

function defaultNow(): string {
  return new Date().toLocaleString('zh-CN', { hour12: false })
}

function abortError(): Error {
  const error = new Error('操作已取消')
  error.name = 'AbortError'
  return error
}

/** 创建本地模拟 API：支持延迟、一次性失败与中止信号清理。 */
export function createMockApi(config: MockApiConfig, options: MockApiOptions = {}): MockApi {
  const now = options.now ?? defaultNow

  function wait(delayMs: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      if (signal.aborted) {
        reject(abortError())
        return
      }
      let timer: ReturnType<typeof setTimeout> | undefined
      const onAbort = () => {
        if (timer !== undefined) clearTimeout(timer)
        timer = undefined
        reject(abortError())
      }
      timer = setTimeout(
        () => {
          signal.removeEventListener('abort', onAbort)
          timer = undefined
          resolve()
        },
        Math.max(0, delayMs),
      )
      signal.addEventListener('abort', onAbort, { once: true })
    })
  }

  return {
    async saveProfile(input, signal) {
      await wait(config.delayMs, signal)
      if (config.failNextSave) {
        config.failNextSave = false
        throw new Error('保存失败（模拟）')
      }
      return {
        id: input.id,
        ...input.draft,
        permissions: [...input.draft.permissions],
        updatedAt: now(),
      }
    },
    async removeMember(id, signal) {
      await wait(config.delayMs, signal)
      if (config.failNextRemove) {
        config.failNextRemove = false
        throw new Error('移除成员失败（模拟）')
      }
      return { id }
    },
    reset() {
      config.failNextSave = false
      config.failNextRemove = false
    },
  }
}
