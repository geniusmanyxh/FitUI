import { describe, expect, it } from 'vitest'
import { formatAttachmentSize, isImageAttachment, isSafeAttachmentUrl } from '../utils'

describe('formatAttachmentSize', () => {
  it('按 B/KB/MB 格式化并四舍五入保留至多一位小数', () => {
    expect(formatAttachmentSize(0)).toBe('0 B')
    expect(formatAttachmentSize(500)).toBe('500 B')
    expect(formatAttachmentSize(1023)).toBe('1023 B')
    expect(formatAttachmentSize(1024)).toBe('1 KB')
    expect(formatAttachmentSize(1536)).toBe('1.5 KB')
    expect(formatAttachmentSize(51200)).toBe('50 KB')
    expect(formatAttachmentSize(1048575)).toBe('1024 KB')
    expect(formatAttachmentSize(1048576)).toBe('1 MB')
    expect(formatAttachmentSize(2621440)).toBe('2.5 MB')
    expect(formatAttachmentSize(5 * 1024 * 1024 * 1024)).toBe('5120 MB')
  })

  it('非法/缺省大小返回空串', () => {
    expect(formatAttachmentSize(undefined)).toBe('')
    expect(formatAttachmentSize(Number.NaN)).toBe('')
    expect(formatAttachmentSize(Number.POSITIVE_INFINITY)).toBe('')
    expect(formatAttachmentSize(-1)).toBe('')
  })
})

describe('isImageAttachment', () => {
  it('type 为 image/* 时判定为图片（大小写不敏感）', () => {
    expect(isImageAttachment({ type: 'image/png' })).toBe(true)
    expect(isImageAttachment({ type: 'IMAGE/JPEG' })).toBe(true)
  })

  it('type 非空且非 image/* 时以 type 为准，不被扩展名误导', () => {
    expect(isImageAttachment({ type: 'text/plain', url: '/a.png' })).toBe(false)
    expect(isImageAttachment({ type: 'application/pdf' })).toBe(false)
  })

  it('type 缺省或为空串时按扩展名回退识别图片', () => {
    expect(isImageAttachment({ url: '/a.PNG?x=1' })).toBe(true)
    expect(isImageAttachment({ url: 'https://example.com/a.jpg#x' })).toBe(true)
    expect(isImageAttachment({ url: '/a/b.jpeg' })).toBe(true)
    expect(isImageAttachment({ url: '/a/b.gif' })).toBe(true)
    expect(isImageAttachment({ url: '/a/b.webp' })).toBe(true)
    expect(isImageAttachment({ url: '/a/b.avif' })).toBe(true)
    expect(isImageAttachment({ url: '/a/b.svg' })).toBe(true)
    expect(isImageAttachment({ type: '', url: '/a/b.png' })).toBe(true)
    expect(isImageAttachment({ url: '/a/b.pdf' })).toBe(false)
    expect(isImageAttachment({ type: '' })).toBe(false)
    expect(isImageAttachment({})).toBe(false)
  })
})

describe('isSafeAttachmentUrl', () => {
  it('允许 http/https 绝对 URL 与站内相对路径', () => {
    for (const url of [
      'https://example.com/a.png',
      'http://example.com/a.png',
      'HTTPS://EXAMPLE.COM/a.png',
      '/media/a.png',
      './a.png',
      '../a.png',
      '?x=1',
      '#hash',
      'media/a.png',
    ]) {
      expect(isSafeAttachmentUrl(url), url).toBe(true)
    }
  })

  it('拒绝危险协议、协议相对地址、控制字符与畸形 URL', () => {
    for (const url of [
      '',
      '   ',
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      'data:image/png;base64,AAAA',
      'vbscript:msgbox(1)',
      'blob:https://example.com/id',
      'file:///etc/passwd',
      'mailto:a@b.c',
      '//evil.com/a.png',
      '/\\evil.com',
      'https://example.com\\@evil.com',
      'http://',
      'https://',
      'https:example.com',
      'java\nscript:alert(1)',
      'foo:bar',
      '\u0000/a.png',
    ]) {
      expect(isSafeAttachmentUrl(url), url).toBe(false)
    }
  })
})
