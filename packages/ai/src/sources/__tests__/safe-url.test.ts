import { describe, expect, it } from 'vitest'
import { isSafeSourceUrl } from '../safe-url'

describe('isSafeSourceUrl', () => {
  it('允许 http/https 绝对 URL 与站内相对路径', () => {
    for (const url of [
      'https://example.com',
      'https://example.com/path?q=1#sec',
      'http://example.com/a',
      'HTTPS://EXAMPLE.COM/Path',
      'https://example.com:8443/x',
      '  https://example.com  ',
      '/path',
      '/path?x=1',
      './guide/intro',
      '../guide/intro',
      '?q=1',
      '#section',
      'guide/intro',
    ]) {
      expect(isSafeSourceUrl(url), url).toBe(true)
    }
  })

  it('拒绝危险协议、协议相对地址、控制字符与畸形 URL', () => {
    for (const url of [
      '',
      '   ',
      'javascript:alert(1)',
      'JAVASCRIPT:alert(1)',
      ' javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
      'mailto:a@b.c',
      'tel:123',
      'blob:https://example.com/id',
      '//evil.com',
      '///evil.com',
      '/\\evil.com',
      'http://example.com\\@evil.com',
      'http://',
      'https://',
      'https:example.com',
      'java\nscript:alert(1)',
      'java\tscript:alert(1)',
      'https://exa mple.com',
      'foo:bar',
      '\u0000https://example.com',
    ]) {
      expect(isSafeSourceUrl(url), url).toBe(false)
    }
  })
})
