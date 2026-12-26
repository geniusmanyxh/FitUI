import { nextTick } from 'vue'

/** 按事件类型选择合适的事件构造器，保证 jsdom 与真实浏览器行为一致。 */
function createEvent(type: string, init: Record<string, unknown>): Event {
  const base: EventInit = { bubbles: true, cancelable: true, ...init }
  if (type.startsWith('key')) return new KeyboardEvent(type, base)
  if (type.startsWith('composition')) return new CompositionEvent(type, base)
  if (type === 'input') return new InputEvent(type, base)
  if (type === 'click' || type.startsWith('mouse') || type.startsWith('pointer')) {
    return new MouseEvent(type, base)
  }
  const event = new Event(type, base)
  // Event 构造器不接受 detail 等扩展字段，手动补齐
  for (const [key, value] of Object.entries(init)) {
    if (!(key in event)) Object.defineProperty(event, key, { value })
  }
  return event
}

/** 派发任意事件并等待 Vue 更新；init 附加字段（如 detail/data）会挂到事件对象上。 */
export async function trigger(
  el: Element,
  type: string,
  init: Record<string, unknown> = {},
): Promise<void> {
  el.dispatchEvent(createEvent(type, init))
  await nextTick()
}

/** 真实 MouseEvent 点击（冒泡、可取消）。 */
export async function click(el: Element): Promise<void> {
  await trigger(el, 'click', { button: 0 })
}

/** 按下并释放按键：依次派发 keydown / keyup。 */
export async function pressKey(
  el: Element,
  key: string,
  init: Record<string, unknown> = {},
): Promise<void> {
  await trigger(el, 'keydown', { key, ...init })
  await trigger(el, 'keyup', { key, ...init })
}

/** 通过原型原生 setter 写值，绕过框架对 value 的劫持，再派发 input。 */
function setNativeValue(input: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const proto =
    input instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
  if (setter) setter.call(input, value)
  else input.value = value
}

/** 模拟键盘输入文本：写入值并派发一次 input 事件。 */
export async function typeText(
  input: HTMLInputElement | HTMLTextAreaElement,
  value: string,
): Promise<void> {
  setNativeValue(input, value)
  await trigger(input, 'input', { data: value, isComposing: false })
}

/**
 * 模拟中文输入法（IME）整段上屏：
 * compositionstart → input(isComposing) → compositionend(data) → input(最终值)。
 */
export async function compositionType(
  input: HTMLInputElement | HTMLTextAreaElement,
  text: string,
): Promise<void> {
  await trigger(input, 'compositionstart', { data: '' })
  setNativeValue(input, text)
  await trigger(input, 'input', { data: text, isComposing: true })
  await trigger(input, 'compositionend', { data: text })
  await trigger(input, 'input', { data: text, isComposing: false })
}
