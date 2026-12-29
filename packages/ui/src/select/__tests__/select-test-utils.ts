import { computed } from 'vue'
import type { Block } from 'vue'
import { expect, vi } from 'vitest'

export function combobox(h: { container: HTMLElement }): HTMLElement {
  const el = h.container.querySelector<HTMLElement>('[role="combobox"]')
  expect(el).not.toBeNull()
  return el!
}

export function dropdown(): HTMLElement {
  const el = document.querySelector<HTMLElement>('.fit-select__dropdown')
  expect(el).not.toBeNull()
  return el!
}

export function isOpen(): boolean {
  return dropdown().style.display !== 'none'
}

export function optionEls(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('.fit-select__option'))
}

export function click(el: Element): void {
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
}

export function key(el: Element | Document, k: string): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })
  el.dispatchEvent(event)
  return event
}

export function type(input: HTMLInputElement, value: string): void {
  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

export function el(tag: string, text: string): Block {
  const node = document.createElement(tag)
  node.textContent = text
  return node as unknown as Block
}

export function formItemContext(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    errorId: 'fit-form-item-error-test',
    describedBy: computed(() => 'fit-form-item-error-test'),
    status: computed(() => 'error' as const),
    size: computed(() => 'lg' as const),
    disabled: computed(() => false),
    readonly: computed(() => false),
    validate: vi.fn(),
    ...overrides,
  }
}

export function cleanupDropdowns(): void {
  document.querySelectorAll('.fit-select__dropdown').forEach((node) => node.remove())
}
