export interface PropDoc {
  required: boolean
  default: string | null
  prose: boolean
}

export interface ComponentDoc {
  props: Record<string, PropDoc>
  events: string[]
  slots: string[]
  exposes: string[]
}

export type MdApi = Record<string, ComponentDoc>

export interface ComponentImpl {
  props: Record<string, PropDoc>
  events: string[]
  slots: string[]
  exposes: string[]
  dynamicSlots: boolean
}

export interface SfcApi {
  propsInterface: string | null
  propDefaults: Record<string, string>
  fallbackDefaults: Record<string, string>
  models: Record<string, { default: string | null }>
  emitsInline: string[] | null
  emitsInterface: string | null
  exposes: string[]
  slots: string[]
  dynamicSlots: boolean
}

export interface ApiDiff {
  component: string
  kind: 'props' | 'events' | 'slots' | 'exposes' | 'required' | 'default'
  item: string
  doc: string | null
  impl: string | null
  message: string
}

export function normalizeDefault(raw: string): { value: string | null; prose: boolean }
export function parseMdApi(md: string, componentNames: string[]): MdApi
export function parsePropsInterface(
  source: string,
  name: string,
  seen?: Set<string>,
): Record<string, { optional: boolean; default: string | null }> | null
export function parseEmitsInterface(source: string, name: string): string[] | null
export function parseSfc(source: string): SfcApi
export function buildImplApi(
  componentName: string,
  sources: { typesSource: string; sfcSource: string },
): ComponentImpl
export function compareComponent(
  component: string,
  doc: ComponentDoc | undefined,
  impl: ComponentImpl,
): ApiDiff[]
export function main(): void
