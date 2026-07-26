/// <reference types="node" />

import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { gzipSync } from 'node:zlib'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import App from '../App'
import { siteContent } from '../content/site-content'
import {
  insetPhotos,
  metadataImageFiles,
  sectionPhotos,
  siteImageFiles,
} from './site-assets'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const styles = readFileSync(join(repoRoot, 'src/index.css'), 'utf8')
const publicDirectory = join(repoRoot, 'public')
const buildDirectory = mkdtempSync(join(tmpdir(), 'ahzi-assets-'))

// Bound by what the section says: designing the flow, reviewing what a run
// produced, and watching shipped work run under a person's control.
const expectedBackgrounds = [
  ['top', sectionPhotos.hero],
  ['build-plan', sectionPhotos.designSession],
  ['workflows', sectionPhotos.runReview],
  ['offerings', sectionPhotos.audiences],
  ['proof', sectionPhotos.oversight],
  ['schedule', sectionPhotos.contact],
] as const

const expectedPhotoCardCounts = [
  ['top', 1],
  ['build-plan', siteContent.build.phases.length],
  // Six workflow cards plus the one shared stage diagram above them.
  ['workflows', siteContent.useCases.items.length + 1],
  ['offerings', siteContent.offerings.items.length],
  ['proof', 1],
  ['schedule', 2],
] as const

const minimumDesktopPhotoContribution = 0.08
const minimumMobilePhotoContribution = 0.06
const minimumPhotoCardOpacity = 1
const minimumTextContrast = 4.5
const inspectedBrandRasterHashes = {
  'ahzi-logo.png': '1f6c54774cc7e8a202b865900d51684b471d6481c806c7ec157674781e4d5b56',
  'ahzi-social-v2.png': 'e7b09031d8b6262cf12e72e733c23a6f59a2e2ef911ca8ed5ca754e7cbcee6be',
} as const

beforeAll(async () => {
  const previousNodeEnvironment = process.env.NODE_ENV
  process.env.NODE_ENV = 'production'
  try {
    await build({
      build: { outDir: buildDirectory },
      configFile: join(repoRoot, 'vite.config.ts'),
      logLevel: 'silent',
      mode: 'production',
    })
  } finally {
    if (previousNodeEnvironment === undefined) {
      delete process.env.NODE_ENV
    } else {
      process.env.NODE_ENV = previousNodeEnvironment
    }
  }
})

afterAll(() => {
  rmSync(buildDirectory, { force: true, recursive: true })
})

function renderedSection(markup: string, id: string) {
  const marker = `id="${id}"`
  const markerIndex = markup.indexOf(marker)
  const sectionStart = markup.lastIndexOf('<section', markerIndex)
  const sectionEnd = markup.indexOf('</section>', markerIndex)

  expect(markerIndex, `Missing rendered section ${id}`).toBeGreaterThanOrEqual(0)
  expect(sectionStart, `Missing start for rendered section ${id}`).toBeGreaterThanOrEqual(0)
  expect(sectionEnd, `Missing end for rendered section ${id}`).toBeGreaterThan(sectionStart)
  return markup.slice(sectionStart, sectionEnd)
}

function webpDimensions(bytes: Buffer) {
  expect(bytes.subarray(0, 4).toString()).toBe('RIFF')
  expect(bytes.subarray(8, 12).toString()).toBe('WEBP')
  expect(bytes.subarray(12, 16).toString()).toBe('VP8 ')

  return {
    height: bytes.readUInt16LE(28) & 0x3fff,
    width: bytes.readUInt16LE(26) & 0x3fff,
  }
}

function treatmentContribution(scope: string) {
  const value = (name: string, suffix = '') => {
    const match = scope.match(new RegExp(`--${name}:\\s*([\\d.]+)${suffix}`))
    return Number(match?.[1])
  }

  const brightness = value('section-photo-brightness')
  const opacity = value('section-photo-opacity')
  const overlayAlpha = value('section-photo-overlay-alpha', '%') / 100

  return brightness * opacity * (1 - overlayAlpha)
}

function customProperty(name: string) {
  const match = styles.match(new RegExp(`--${name}:\\s*([^;]+);`))

  expect(match, `Missing --${name}`).not.toBeNull()
  return match?.[1].trim() ?? ''
}

function colorOpacity(value: string) {
  if (/^#[\da-f]{3,8}$/i.test(value)) {
    return value.length === 5 || value.length === 9
      ? Number.parseInt(value.slice(-2), 16) / 255
      : 1
  }

  const alpha = value.match(/\/\s*([\d.]+)(%)?\s*\)/)
  if (!alpha) return 1

  const parsed = Number(alpha[1])
  return alpha[2] ? parsed / 100 : parsed
}

function finalLinearGradient(value: string) {
  const start = value.lastIndexOf('linear-gradient(')

  expect(start, 'Missing opaque base linear gradient').toBeGreaterThanOrEqual(0)
  if (start < 0) return ''

  const openingParenthesis = value.indexOf('(', start)
  let depth = 0
  for (let index = openingParenthesis; index < value.length; index += 1) {
    if (value[index] === '(') depth += 1
    if (value[index] === ')') depth -= 1
    if (depth === 0) return value.slice(start, index + 1)
  }

  throw new Error('Unclosed base linear gradient')
}

function gradientBaseOpacity(value: string) {
  const gradient = finalLinearGradient(value)
  const referencedTokens = [...gradient.matchAll(/var\(--([^)]+)\)/g)].map(
    (match) => match[1],
  )

  expect(gradient).not.toContain('transparent')
  expect(gradient).not.toMatch(/(?:rgba|hsla)\(/)
  expect(gradient.match(/color-mix\(/g)?.length ?? 0).toBeGreaterThanOrEqual(2)
  expect(new Set(referencedTokens).size).toBeGreaterThanOrEqual(3)

  return Math.min(...referencedTokens.map((token) => colorOpacity(customProperty(token))))
}

type Rgb = [number, number, number]

function tokenRgb(name: string): Rgb {
  const value = customProperty(name)

  expect(value, `--${name} must be an opaque six-digit color`).toMatch(/^#[\da-f]{6}$/i)
  return [
    Number.parseInt(value.slice(1, 3), 16),
    Number.parseInt(value.slice(3, 5), 16),
    Number.parseInt(value.slice(5, 7), 16),
  ]
}

function mixRgb(first: Rgb, firstPercent: number, second: Rgb): Rgb {
  const firstWeight = firstPercent / 100

  return first.map((channel, index) =>
    channel * firstWeight + second[index] * (1 - firstWeight),
  ) as Rgb
}

function luminance([red, green, blue]: Rgb) {
  const linear = [red, green, blue].map((channel) => {
    const normalized = channel / 255
    return normalized <= 0.04045
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4
  })

  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722
}

function contrastRatio(first: Rgb, second: Rgb) {
  const lighter = Math.max(luminance(first), luminance(second))
  const darker = Math.min(luminance(first), luminance(second))
  return (lighter + 0.05) / (darker + 0.05)
}

function gradientBaseColors(value: string) {
  const gradient = finalLinearGradient(value)
  const mixPattern =
    /color-mix\(in srgb,\s*var\(--([^)]+)\)\s*([\d.]+)%,\s*var\(--([^)]+)\)\)/g
  const mixedColors = [...gradient.matchAll(mixPattern)].map((match) =>
    mixRgb(tokenRgb(match[1]), Number(match[2]), tokenRgb(match[3])),
  )
  const directColors = [
    ...gradient
      .replace(mixPattern, '')
      .matchAll(/var\(--([^)]+)\)/g),
  ].map((match) => tokenRgb(match[1]))

  return [...mixedColors, ...directColors]
}

function cssRule(selector: string) {
  const start = styles.indexOf(`${selector} {`)
  const end = styles.indexOf('}', start)

  expect(start, `Missing CSS rule for ${selector}`).toBeGreaterThanOrEqual(0)
  expect(end, `Unclosed CSS rule for ${selector}`).toBeGreaterThan(start)
  return styles.slice(start, end + 1)
}

function photoCardClassNames(section: string) {
  return [...section.matchAll(/<(?:article|aside|div|form|li)\b[^>]*class="([^"]*)"/g)]
    .map((match) => match[1])
    .filter((className) => className.split(/\s+/).includes('photo-card'))
}

describe('stock image backgrounds', () => {
  it('renders every intended background from an exact local WebP', () => {
    const markup = renderToStaticMarkup(createElement(App))

    for (const [sectionId, image] of expectedBackgrounds) {
      const bytes = readFileSync(join(publicDirectory, image.file))
      const section = renderedSection(markup, sectionId)

      expect(bytes.length, `${image.file} must not be empty`).toBeGreaterThan(1024)
      expect(webpDimensions(bytes)).toEqual({ height: image.height, width: image.width })
      expect(section).toContain('class="section-photo"')
      expect(section).toContain(`src="${image.src}"`)
      expect(section).toContain(`height="${image.height}"`)
      expect(section).toContain(`width="${image.width}"`)
    }

    const proof = renderedSection(markup, 'proof')
    const hero = renderedSection(markup, 'top')

    expect(proof).not.toContain('class="inset-photo')
    // Replacement photography is pending, so no section carries an inset yet.
    // The .inset-photo convention stays available for when it lands.
    expect(markup).not.toContain('class="inset-photo')
    expect(styles).toContain('.inset-photo {')
    expect(markup).not.toContain('id="use-cases"')
    expect(markup).not.toContain('id="engagement"')
    expect(markup).not.toContain('id="agent-catalog"')
    expect(markup).not.toContain('id="agent-lab"')
    expect(hero).toContain('sizes="100vw"')
    expect(hero).toContain(
      'srcSet="/photos/hero-san-francisco-480.webp 480w, /photos/hero-san-francisco-720.webp 720w, /photos/hero-san-francisco.webp 936w"',
    )
    for (const variant of sectionPhotos.hero.variants) {
      const bytes = readFileSync(join(publicDirectory, variant.file))
      expect(webpDimensions(bytes).width).toBe(variant.width)
      expect(bytes.length).toBeLessThan(
        readFileSync(join(publicDirectory, sectionPhotos.hero.file)).length,
      )
    }
  })

  it('keeps displaced photo slots declared so a swap back stays one line', () => {
    const markup = renderToStaticMarkup(createElement(App))
    const boundFiles = new Set(expectedBackgrounds.map(([, image]) => image.file))
    const unbound = Object.entries(sectionPhotos)
      .filter(([, image]) => !boundFiles.has(image.file))
      .map(([name]) => name)

    // Abstract backdrops displaced by the photography of people, plus the two
    // slots left over from removed sections. The files stay on disk and stay
    // declared, so restoring one is a single binding change. This fails if a
    // slot is silently added or dropped.
    expect(unbound.sort()).toEqual([
      'approach',
      'benefits',
      'firstSprint',
      'outputs',
      'why',
    ])
    expect(Object.keys(insetPhotos)).toEqual(['firstSprint'])
    for (const name of unbound) {
      expect(markup).not.toContain(sectionPhotos[name as keyof typeof sectionPhotos].src)
    }
    expect(markup).not.toContain(insetPhotos.firstSprint.src)
  })

  it('describes the photography of people and leaves backdrops decorative', () => {
    const markup = renderToStaticMarkup(createElement(App))
    const described = ['designSession', 'runReview', 'oversight'] as const
    const decorative = ['hero', 'audiences', 'contact'] as const

    for (const name of described) {
      const image = sectionPhotos[name]

      // Real description of the photo, not the section heading and not a pitch.
      expect(image.alt, `${name} needs alt text`).toBeTruthy()
      expect(image.alt!.length).toBeGreaterThan(40)
      expect(image.alt).toMatch(/colleagues|person/i)
      expect(markup).toContain(`alt="${image.alt}"`)
      // Cover crops these hard, so each one states the subject to keep.
      expect(image.position, `${name} needs a crop position`).toBeTruthy()
      expect(markup).toContain(`object-position:${image.position}`)
    }

    for (const name of decorative) {
      expect(sectionPhotos[name].alt).toBeUndefined()
    }

    // A described photo stays in the accessibility tree; a backdrop does not.
    const figures = [...markup.matchAll(/<figure([^>]*)class="section-photo"/g)].map(
      (match) => match[1],
    )
    expect(figures).toHaveLength(expectedBackgrounds.length)
    expect(figures.filter((attrs) => attrs.includes('aria-hidden'))).toHaveLength(
      decorative.length,
    )

    // No section heading is reused as alt text.
    const headings = [
      siteContent.build.heading.title,
      siteContent.useCases.heading.title,
      siteContent.proof.heading.title,
    ]
    for (const name of described) {
      expect(headings).not.toContain(sectionPhotos[name].alt)
    }
  })

  it('copies every image to the production build with root-relative paths', () => {
    const builtIndex = readFileSync(join(buildDirectory, 'index.html'), 'utf8')
    const builtJavaScript = readdirSync(join(buildDirectory, 'assets'))
      .filter((file) => file.endsWith('.js'))
      .map((file) => readFileSync(join(buildDirectory, 'assets', file), 'utf8'))
      .join('\n')

    for (const file of siteImageFiles) {
      expect(readFileSync(join(publicDirectory, file)).length).toBeGreaterThan(0)
      expect(readFileSync(join(buildDirectory, file)).length).toBeGreaterThan(0)
    }

    for (const image of [
      ...Object.values(sectionPhotos),
      ...Object.values(insetPhotos),
    ]) {
      expect(builtJavaScript).toContain(image.file)
    }

    expect(builtJavaScript).toMatch(/src:`\/\$\{[^}]+\}`/)
    expect(builtJavaScript).not.toMatch(/src:`\.\/\$\{[^}]+\}`/)
    expect(builtIndex).toContain('href="/favicon.svg"')
    for (const file of metadataImageFiles) {
      expect(builtIndex).toContain(file)
    }

    const socialImage = readFileSync(join(publicDirectory, 'ahzi-social-v2.png'))
    expect(socialImage.subarray(1, 4).toString()).toBe('PNG')
    expect(socialImage.readUInt32BE(16)).toBe(1200)
    expect(socialImage.readUInt32BE(20)).toBe(630)
  })

  it('keeps production code and responsive hero assets within explicit budgets', () => {
    const assetFiles = readdirSync(join(buildDirectory, 'assets'))
    const javascript = assetFiles
      .filter((file) => file.endsWith('.js'))
      .map((file) => readFileSync(join(buildDirectory, 'assets', file)))
    const css = assetFiles
      .filter((file) => file.endsWith('.css'))
      .map((file) => readFileSync(join(buildDirectory, 'assets', file)))

    expect(javascript.reduce((total, bytes) => total + bytes.length, 0))
      .toBeLessThanOrEqual(380_000)
    expect(
      javascript.reduce(
        (total, bytes) => total + gzipSync(bytes).length,
        0,
      ),
    ).toBeLessThanOrEqual(120_000)
    expect(css.reduce((total, bytes) => total + bytes.length, 0))
      .toBeLessThanOrEqual(55_000)
    expect(
      css.reduce((total, bytes) => total + gzipSync(bytes).length, 0),
    ).toBeLessThanOrEqual(11_000)
    expect(
      readFileSync(
        join(publicDirectory, 'photos/hero-san-francisco-480.webp'),
      ).length,
    ).toBeLessThanOrEqual(70_000)
    expect(
      readFileSync(
        join(publicDirectory, 'photos/hero-san-francisco-720.webp'),
      ).length,
    ).toBeLessThanOrEqual(140_000)
    expect(
      readFileSync(join(publicDirectory, sectionPhotos.hero.file)).length,
    ).toBeLessThanOrEqual(210_000)
  })

  it('keeps backdrop pixels visible on desktop and mobile', () => {
    const desktopStart = styles.indexOf('.section-photo {')
    const mobileStart = styles.indexOf('@media (max-width: 639px)')
    const desktopTreatment = styles.slice(desktopStart, styles.indexOf('}', desktopStart) + 1)
    const mobileTreatment = styles.slice(mobileStart)

    expect(treatmentContribution(desktopTreatment)).toBeGreaterThanOrEqual(
      minimumDesktopPhotoContribution,
    )
    expect(treatmentContribution(mobileTreatment)).toBeGreaterThanOrEqual(
      minimumMobilePhotoContribution,
    )
    expect(styles).toContain('brightness(var(--section-photo-brightness))')
    expect(styles).toContain('opacity: var(--section-photo-opacity)')
    expect(styles).toContain('rgb(6 6 6 / var(--section-photo-overlay-alpha))')
    expect(styles).toContain('object-fit: cover')
  })

  it('keeps active brand sources inside the approved complementary palette', () => {
    const sourceFiles = ['favicon.svg', 'ahzi_logo_source.svg', 'ahzi_social_source.svg']
    const allowedChannels = new Set([
      '#000000',
      '#050505',
      '#0a0a0a',
      '#101010',
      '#949494',
      '#b3b3b3',
      '#c7c7c7',
      '#d4d4d4',
      '#e6a15a',
      '#e5e5e5',
      '#f0b36d',
      '#f5f5f5',
      '#fafafa',
      '#ffffff',
      '#78b8ae',
      '#9acdc5',
    ])

    for (const file of sourceFiles) {
      const source = readFileSync(join(publicDirectory, file), 'utf8')
      const colors = source.match(/#[\da-f]{6}/gi) ?? []

      expect(colors.length, `${file} must declare its palette`).toBeGreaterThan(0)
      colors.forEach((color) =>
        expect(allowedChannels, `${file} contains an unapproved brand color ${color}`)
          .toContain(color.toLowerCase()),
      )
    }
  })

  it('ships the inspected complementary brand raster renders', () => {
    for (const [file, expectedHash] of Object.entries(inspectedBrandRasterHashes)) {
      const bytes = readFileSync(join(publicDirectory, file))
      const hash = createHash('sha256').update(bytes).digest('hex')

      expect(hash, `${file} must be regenerated and visually inspected`).toBe(expectedHash)
    }
  })

  it('keeps every content card over photography opaque with layered palette gradients', () => {
    const markup = renderToStaticMarkup(createElement(App))

    for (const [sectionId, expectedCount] of expectedPhotoCardCounts) {
      const classNames = photoCardClassNames(renderedSection(markup, sectionId))

      expect(classNames, `${sectionId} photo card inventory`).toHaveLength(expectedCount)
      for (const className of classNames) {
        expect(className, `${sectionId} must not override the solid card surface`).not.toMatch(
          /(?:^|\s)(?:bg-|hover:bg-|focus(?:-within)?:bg-)/,
        )
      }
    }

    for (const token of [
      'photo-card-surface',
      'photo-card-hover-surface',
      'photo-card-ink-surface',
    ]) {
      const gradient = customProperty(token)

      expect(gradient.match(/(?:radial|linear)-gradient\(/g)?.length ?? 0).toBeGreaterThanOrEqual(
        2,
      )
      expect(gradientBaseOpacity(gradient), `--${token} base opacity`).toBeGreaterThanOrEqual(
        minimumPhotoCardOpacity,
      )

      const textColor = token === 'photo-card-ink-surface'
        ? tokenRgb('ink-muted')
        : tokenRgb('foreground-muted')
      for (const backgroundColor of gradientBaseColors(gradient)) {
        expect(contrastRatio(textColor, backgroundColor), `--${token} text contrast`)
          .toBeGreaterThanOrEqual(minimumTextContrast)
      }
    }

    expect(cssRule('.photo-card')).toContain('background: var(--photo-card-surface)')
    expect(cssRule('.photo-card--ink')).toContain(
      'background: var(--photo-card-ink-surface)',
    )
    expect(cssRule('.photo-card-interactive:is(:hover, :focus-within)')).toContain(
      'background: var(--photo-card-hover-surface)',
    )
  })
})
