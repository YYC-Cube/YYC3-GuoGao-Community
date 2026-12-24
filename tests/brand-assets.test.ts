import { existsSync, readFileSync, statSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BrandLogo, brandLogoSrc, brandLogoSrcSet } from '@/app/(frontend)/visuals'

const publicFile = (url: string) => `public${url}`

describe('web brand logo', () => {
  it('renders the yyc3-icons mark with responsive densities', () => {
    const html = renderToStaticMarkup(
      createElement(BrandLogo, { size: 44, alt: 'YYC³（言语云）品牌标识' }),
    )
    expect(html).toContain(`src="${brandLogoSrc}"`)
    expect(html).toContain('width="44"')
    expect(html).toContain('height="44"')
    expect(html).toContain('alt="YYC³（言语云）品牌标识"')
    expect(html).toContain('draggable="false"')
    expect(html).toMatch(/srcSet=|srcset=/)
    expect(html).toContain('mipmap-mdpi/ic_launcher.png 1x')
    expect(html).toContain('mipmap-xhdpi/ic_launcher.png 2x')
    expect(html).toContain('mipmap-xxxhdpi/ic_launcher.png 3x')
  })

  it('uses decorative alt text by default', () => {
    const html = renderToStaticMarkup(createElement(BrandLogo, { size: 36 }))
    expect(html).toContain('alt=""')
    expect(brandLogoSrc).toBe('/yyc3-icons/android/mipmap-xxxhdpi/ic_launcher.png')
  })

  it('resolves every logo density to a non-empty brand asset', () => {
    const urls = [
      brandLogoSrc,
      ...brandLogoSrcSet.split(',').map((entry) => entry.trim().split(' ')[0]),
    ]
    for (const url of urls) {
      expect(url.startsWith('/yyc3-icons/')).toBe(true)
      const file = publicFile(url)
      expect(existsSync(file)).toBe(true)
      expect(statSync(file).size).toBeGreaterThan(0)
    }
  })

  it('replaces the legacy inline logo across page views', () => {
    const visuals = readFileSync('src/app/(frontend)/visuals.tsx', 'utf8')
    expect(visuals).not.toContain('logo:<')
    expect(visuals).not.toContain('favicon.svg')

    for (const view of ['community.tsx', 'public-views.tsx', 'community-ui.tsx', 'manage.tsx']) {
      const source = readFileSync(`src/app/(frontend)/${view}`, 'utf8')
      expect(source).toContain('BrandLogo')
    }
  })

  it('keeps layout icon metadata pointing at existing yyc3 brand files', () => {
    const layout = readFileSync('src/app/(frontend)/layout.tsx', 'utf8')
    const iconUrls = [...layout.matchAll(/url:\s*"([^"]+)"/g)].map((match) => match[1])
    expect(iconUrls.length).toBeGreaterThanOrEqual(4)
    for (const url of [...iconUrls, '/yyc3-icons/favicon/favicon.ico']) {
      const file = publicFile(url)
      expect(existsSync(file)).toBe(true)
      expect(statSync(file).size).toBeGreaterThan(0)
    }
    const ico = readFileSync(publicFile('/yyc3-icons/favicon/favicon.ico'))
    expect(ico.readUInt16LE(0)).toBe(0)
    expect(ico.readUInt16LE(2)).toBe(1)
    expect(layout).not.toContain('favicon.svg')
    expect(layout).not.toContain('/yyc3-logo-cloud/')
  })
})
