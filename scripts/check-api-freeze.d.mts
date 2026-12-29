export interface FreezeProp {
  name: string
  type: string
  required: boolean
  default: string | null
}

export interface FreezeEvent {
  name: string
  payload: string
}

export interface FreezeSlot {
  name: string
  props: string
}

export interface FreezeExpose {
  name: string
  signature: string
}

export interface FreezeComponent {
  subpath: string
  props: FreezeProp[]
  events: FreezeEvent[]
  slots: FreezeSlot[]
  exposes: FreezeExpose[]
}

export interface FreezePackage {
  version: string
  exports: string[]
  values: string[]
  types: string[]
  typeDefinitions: Record<string, string>
  components: Record<string, FreezeComponent>
}

export interface FreezeSnapshot {
  schemaVersion: number
  packages: Record<string, FreezePackage>
}

export interface FreezeDiff {
  kind: string
  package: string
  component: string | null
  member: string | null
  message: string
}

export interface FreezeComparison {
  ok: boolean
  diffs: FreezeDiff[]
}

export const SCHEMA_VERSION: number
export const FREEZE_RELATIVE_PATH: string

export function normalizeType(text: string): string
export function buildFreezeSnapshot(root: string): FreezeSnapshot
export function serializeFreeze(snapshot: FreezeSnapshot): string
export function compareFreeze(baseline: FreezeSnapshot, current: FreezeSnapshot): FreezeComparison
export function formatDiffs(diffs: FreezeDiff[]): string
export function summarizeFreeze(snapshot: FreezeSnapshot): string
export function main(
  argv?: string[],
  options?: {
    root?: string
    logger?: { log: (...args: unknown[]) => void; error: (...args: unknown[]) => void }
  },
): number
