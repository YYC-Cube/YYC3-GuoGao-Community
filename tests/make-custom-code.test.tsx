import { createElement, Fragment } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/script', async () => {
  const React = await import('react')
  return {
    default: ({ children, strategy: _strategy, ...props }: Record<string, unknown>) =>
      React.createElement('script', props, children as React.ReactNode),
  }
})

import { BodyCustomCode, renderHeadCustomCode } from '@/lib/make-custom-code'

const render = (node: React.ReactNode) => renderToStaticMarkup(createElement(Fragment, null, node))

describe('renderHeadCustomCode', () => {
  it('returns null when no custom head code is configured', () => {
    expect(renderHeadCustomCode(undefined, 'head-start')).toBeNull()
    expect(renderHeadCustomCode('', 'head-end')).toBeNull()
  })

  it('renders supported head elements and drops body-only markup', () => {
    const html = [
      '<meta name="description" content="科研社区">',
      '<link rel="canonical" href="https://example.com/">',
      '<title>国高社区</title>',
      '<div class="leak">不能进入 head</div>',
      'plain text should be dropped',
    ].join('\n')
    const output = render(renderHeadCustomCode(html, 'head-start'))
    expect(output).toContain('<meta name="description" content="科研社区"/>')
    expect(output).toContain('<link rel="canonical" href="https://example.com/"/>')
    expect(output).toContain('<title>国高社区</title>')
    expect(output).not.toContain('leak')
    expect(output).not.toContain('plain text')
  })

  it('converts inline and external scripts into Next Script elements with stable ids', () => {
    const html = [
      '<script>window.dataLayer = [];</script>',
      '<script id="custom-id">console.log("custom")</script>',
      '<script src="https://example.com/analytics.js"></script>',
      '<script></script>',
    ].join('')
    const output = render(renderHeadCustomCode(html, 'head-end'))
    expect(output).toContain('<script id="figma-custom-code-head-end-0">window.dataLayer = [];</script>')
    expect(output).toContain('<script id="custom-id">console.log("custom")</script>')
    expect(output).toContain('<script src="https://example.com/analytics.js" id="figma-custom-code-head-end-2"></script>')
    expect(output).toContain('<script id="figma-custom-code-head-end-3"></script>')
    expect(output.match(/custom-id/g)).toHaveLength(1)
  })

  it('preserves attributes on nested elements inside supported head tags', () => {
    const html = '<noscript><link rel="stylesheet" href="/fallback.css"><img src="/pixel.gif" alt=""></noscript>'
    const output = render(renderHeadCustomCode(html, 'head-start'))
    expect(output).toContain('<noscript>')
    expect(output).toContain('href="/fallback.css"')
    expect(output).toContain('<img src="/pixel.gif" alt=""/>')
  })
})

describe('BodyCustomCode', () => {
  it('renders nothing when body custom code is empty', () => {
    expect(BodyCustomCode({ html: undefined })).toBeNull()
    expect(BodyCustomCode({ html: '' })).toBeNull()
  })

  it('injects body html into a hydration-suppressed wrapper', () => {
    const output = render(BodyCustomCode({ html: '<div class="banner">活动公告</div>' }))
    expect(output).toBe('<div class="figma-custom-code-fragment"><div class="banner">活动公告</div></div>')
  })
})
