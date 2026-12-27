import { describe, expect, it } from 'vitest'
import {
  click,
  compositionType,
  mountVapor,
  pressKey,
  trigger,
  typeText,
} from '../../../internal/testing/src/index'
import HostTarget from './host-target.vue'
import ImeTarget from './ime-target.vue'

describe('事件工具：真实 DOM 事件派发', () => {
  it('click 触发 Vapor 组件交互', async () => {
    const wrapper = mountVapor(HostTarget)
    await click(wrapper.container.querySelector<HTMLButtonElement>('.fit-host-target__btn')!)
    expect(wrapper.emitted().ping).toEqual([[1]])
    wrapper.unmount()
  })

  it('pressKey 派发 keydown/keyup 并冒泡', async () => {
    const wrapper = mountVapor(HostTarget)
    const btn = wrapper.container.querySelector<HTMLButtonElement>('.fit-host-target__btn')!
    const seen: string[] = []
    btn.addEventListener('keydown', () => seen.push('keydown'))
    btn.addEventListener('keyup', () => seen.push('keyup'))

    await pressKey(btn, 'Enter')
    expect(seen).toEqual(['keydown', 'keyup'])
    expect(wrapper.emitted().key).toEqual([['Enter']])
    wrapper.unmount()
  })

  it('typeText 使用原生 setter 写值并派发 input', async () => {
    const input = document.createElement('input')
    document.body.appendChild(input)
    const seen: string[] = []
    input.addEventListener('input', () => seen.push(input.value))

    await typeText(input, 'hello')
    expect(input.value).toBe('hello')
    expect(seen).toEqual(['hello'])
    input.remove()
  })

  it('compositionType 模拟 IME：compositionstart → input → compositionend → input', async () => {
    const wrapper = mountVapor(ImeTarget)
    const input = wrapper.container.querySelector<HTMLInputElement>('.fit-ime-target')!

    await compositionType(input, '中文')
    expect(input.value).toBe('中文')
    expect(wrapper.emitted().record).toEqual([
      ['compositionstart', ''],
      ['input', '中文'],
      ['compositionend', '中文'],
      ['input', '中文'],
    ])
    wrapper.unmount()
  })

  it('trigger 派发自定义事件并携带附加字段', async () => {
    const el = document.createElement('div')
    let received: Event | null = null
    el.addEventListener('fit-custom', (e) => {
      received = e
    })
    await trigger(el, 'fit-custom', { detail: 42 })
    expect(received).not.toBeNull()
    expect((received as unknown as { detail: number }).detail).toBe(42)
    expect(received!.bubbles).toBe(true)
  })
})

describe('事件工具边界补充（E02）', () => {
  it('typeText 支持 textarea 原生 setter 写值', async () => {
    const textarea = document.createElement('textarea')
    document.body.appendChild(textarea)
    const received: InputEvent[] = []
    textarea.addEventListener('input', (event) => {
      received.push(event as InputEvent)
    })
    await typeText(textarea, '多行文本')
    expect(textarea.value).toBe('多行文本')
    expect(received[0]).toBeInstanceOf(InputEvent)
    expect(received[0]?.data).toBe('多行文本')
    textarea.remove()
  })

  it('trigger 自定义事件 init 已存在字段时不覆盖原生属性', async () => {
    const el = document.createElement('div')
    let received: Event | null = null
    el.addEventListener('fit-custom', (event) => {
      received = event
    })
    await trigger(el, 'fit-custom', { bubbles: false, detail: 7 })
    expect(received).not.toBeNull()
    expect(received!.bubbles).toBe(false)
    expect((received as unknown as { detail: number }).detail).toBe(7)
  })
})
