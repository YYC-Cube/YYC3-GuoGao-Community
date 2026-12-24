import { describe, expect, it } from 'vitest'
import { makeSiteSettings, sanitizeHtmlAttribute } from '@/lib/make-site-settings'

describe('makeSiteSettings', () => {
  it('loads the exported site settings JSON', () => {
    expect(makeSiteSettings).toBeTypeOf('object')
    expect(makeSiteSettings.title).toBe('国高 · 科研用户社区')
    expect(makeSiteSettings.description).toContain('科研用户')
    expect(makeSiteSettings.language).toBe('zh-CN')
    expect(makeSiteSettings.robots).toEqual({ index: false })
  })
})

describe('sanitizeHtmlAttribute', () => {
  it('keeps only safe identifier characters', () => {
    expect(sanitizeHtmlAttribute('G-12345_abc-DEF')).toBe('G-12345_abc-DEF')
    expect(sanitizeHtmlAttribute('zh-CN')).toBe('zh-CN')
  })

  it('strips whitespace, quotes, angle brackets and script payloads', () => {
    expect(sanitizeHtmlAttribute('  en US ')).toBe('enUS')
    expect(sanitizeHtmlAttribute('" onload="alert(1)')).toBe('onloadalert1')
    expect(sanitizeHtmlAttribute('<script>alert(1)</script>')).toBe('scriptalert1script')
  })

  it('returns an empty string for missing values', () => {
    expect(sanitizeHtmlAttribute(undefined)).toBe('')
    expect(sanitizeHtmlAttribute('')).toBe('')
  })
})
