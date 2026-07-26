import { Route, Sparkles } from 'lucide-react'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { siteContent } from '../content/site-content'
import { sectionPhotos } from '../lib/site-assets'
import {
  CardGrid,
  CtaBlock,
  GradientCard,
  ProofList,
  SectionHeading,
  SectionPhoto,
  SectionShell,
  UseCaseDetails,
} from './marketing-components'

function cssHexVariable(styles: string, name: string) {
  const value = styles.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1]

  if (!value) throw new Error(`Missing CSS variable ${name}`)
  return value
}

function relativeLuminance(hex: string) {
  const channels = [1, 3, 5].map((offset) => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

function contrastRatio(first: string, second: string) {
  const firstLuminance = relativeLuminance(first)
  const secondLuminance = relativeLuminance(second)

  return (
    (Math.max(firstLuminance, secondLuminance) + 0.05) /
    (Math.min(firstLuminance, secondLuminance) + 0.05)
  )
}

describe('marketing components', () => {
  it('renders a reusable photographed section with a focused heading and card grid', () => {
    const markup = renderToStaticMarkup(
      <SectionShell id="example" photo={sectionPhotos.audiences} surface="soft">
        <SectionHeading
          badge="Example"
          body="One section, one narrative job."
          icon={Sparkles}
          title="Focused section"
        />
        <CardGrid columns={3}>
          <GradientCard>
            <h3>First card</h3>
          </GradientCard>
          <GradientCard>
            <h3>Second card</h3>
          </GradientCard>
        </CardGrid>
      </SectionShell>,
    )

    expect(markup).toContain('<section')
    expect(markup).toContain('id="example"')
    expect(markup).toContain('bg-[var(--background-soft)]')
    expect(markup).toContain('class="section-photo"')
    expect(markup).toContain('lg:grid-cols-3')
    expect(markup.match(/class="photo-card/g)).toHaveLength(2)
  })

  it('prioritizes the above-the-fold photo without eager-loading section imagery', () => {
    const heroMarkup = renderToStaticMarkup(
      <SectionPhoto {...sectionPhotos.hero} priority />,
    )
    const sectionMarkup = renderToStaticMarkup(
      <SectionPhoto {...sectionPhotos.audiences} />,
    )

    expect(heroMarkup).toContain('fetchPriority="high"')
    expect(heroMarkup).toContain('loading="eager"')
    expect(sectionMarkup).toContain('loading="lazy"')
    expect(sectionMarkup).not.toContain('fetchPriority')
  })

  it('renders every deep use-case field in one shared detail block', () => {
    const useCase = siteContent.useCases.items[0]
    const markup = renderToStaticMarkup(<UseCaseDetails useCase={useCase} />)

    expect(markup).toContain('Starting state')
    expect(markup).toContain(useCase.startingState)
    expect(markup).toContain('System map')
    expect(markup).toContain('Agent behavior')
    expect(markup).toContain('Human controls')
    expect(markup).toContain('Exception path')
    expect(markup).toContain('Decision evidence')
    expect(markup).toContain(useCase.decisionEvidence)
  })

  it('shares proof-list and CTA treatments without flattening their meaning', () => {
    const markup = renderToStaticMarkup(
      <>
        <ProofList items={['One checked claim', 'A different checked claim']} />
        <CtaBlock
          actions={[
            { icon: Route, label: 'Review a specific workflow', target: '#contact' },
          ]}
        />
      </>,
    )

    expect(markup.match(/<li/g)).toHaveLength(2)
    expect(markup).toContain('One checked claim')
    expect(markup).toContain('Review a specific workflow')
  })

  it('opens external CTA destinations safely in a new tab', () => {
    const markup = renderToStaticMarkup(
      <CtaBlock
        actions={[
          { label: 'View live availability', target: 'https://calendar.example/review' },
        ]}
      />,
    )

    expect(markup).toContain('target="_blank"')
    expect(markup).toContain('rel="noreferrer"')
  })

  it('reveals content with a slow rise instead of a three-dimensional flip', () => {
    const styles = readFileSync('src/index.css', 'utf8')
    const reveal = styles.match(/@keyframes content-card-reveal \{([^@]+?)\}\s*\n\s*\}/s)?.[1]

    expect(styles).toContain('animation: content-card-reveal var(--duration-reveal)')
    expect(styles).toContain('@keyframes content-card-reveal')
    expect(styles).toContain('@keyframes content-card-reveal-from-top')
    expect(reveal).toContain('var(--reveal-rise)')
    expect(styles).not.toContain('rotateX')
    expect(styles).not.toContain('rotateY')
    expect(styles).not.toContain('filter: blur')
    expect(styles).toContain('.arcade-shell article:is(:hover, :focus-within)')
  })

  it('declares one motion scale and spends no raw durations on interactions', () => {
    const styles = readFileSync('src/index.css', 'utf8')
    const sharedInteraction = styles.match(
      /\.platform-chip,\n\.content-carousel__arrow,[^{]+\{([^}]+)\}/,
    )?.[1]

    for (const token of [
      '--ease-standard:',
      '--ease-settle:',
      '--ease-entrance:',
      '--duration-control:',
      '--duration-surface:',
      '--duration-crossfade-in:',
      '--duration-crossfade-out:',
      '--duration-reveal:',
      '--reveal-stagger:',
      '--marquee-duration:',
    ]) {
      expect(styles, `missing motion token ${token}`).toContain(token)
    }

    // One rule owns hover and focus timing for every interactive surface.
    expect(sharedInteraction).toContain('var(--duration-control) var(--ease-standard)')
    expect(sharedInteraction).toContain('transform var(--duration-control) var(--ease-settle)')

    // No component may reintroduce a hand-tuned duration or curve. The
    // reduced-motion block is exempt: its near-zero reset is a deliberate
    // override, not a component timing choice.
    const declarations = styles
      .slice(0, styles.indexOf('@media (prefers-reduced-motion: reduce)'))
      .split('\n')
      .filter((line) => /(?:transition|animation)(?:-duration)?:/.test(line))
    for (const declaration of declarations) {
      expect(declaration, `raw duration in: ${declaration.trim()}`).not.toMatch(
        /\b\d+ms\b/,
      )
      expect(declaration, `raw curve in: ${declaration.trim()}`).not.toContain(
        'cubic-bezier',
      )
    }
  })

  it('cross-fades the hero headline and the carousel with one shared keyframe set', () => {
    const styles = readFileSync('src/index.css', 'utf8')
    const heroMotionTokens = styles.match(
      /\.hero-headline-carousel\s*\{([^}]+)\}/,
    )?.[1]
    const activeForward = styles.match(
      /\.hero-headline-carousel__headline-layer\[data-active="true"\]\[data-animated="true"\]\[data-direction="forward"\]\s*\{([^}]+)\}/,
    )?.[1]
    const slideLeaving = styles.match(
      /\.content-carousel__slide\[data-leaving="true"\]\[data-direction="forward"\]\s*\{([^}]+)\}/,
    )?.[1]

    expect(heroMotionTokens).toContain('--headline-enter-duration: var(--duration-crossfade-in)')
    expect(heroMotionTokens).toContain('--headline-exit-duration: var(--duration-crossfade-out)')
    expect(activeForward).toContain('layer-enter-forward')

    // The outgoing carousel slide animates too, so a change dissolves.
    expect(slideLeaving).toContain('layer-exit-forward')
    expect(slideLeaving).toContain('var(--duration-crossfade-out)')

    for (const name of [
      'layer-enter-forward',
      'layer-exit-forward',
      'layer-enter-backward',
      'layer-exit-backward',
    ]) {
      expect(styles).toContain(`@keyframes ${name}`)
    }
    expect(styles).not.toContain('@keyframes hero-headline-enter-forward')
    expect(styles).not.toContain('@keyframes carousel-forward')
  })

  it('rotates the hero platform rail on its own and pauses it on hover or focus', () => {
    const styles = readFileSync('src/index.css', 'utf8')
    const heroCluster = styles.match(
      /\.arcade-hero \.platform-cluster\s*\{([^}]+)\}/,
    )?.[1]
    const track = styles.match(/\.platform-marquee__track\s*\{([^}]+)\}/)?.[1]
    const chip = styles.match(/\.arcade-hero \.platform-chip\s*\{([^}]+)\}/)?.[1]
    const reducedMotion = styles.slice(styles.indexOf('@media (prefers-reduced-motion: reduce)'))

    expect(heroCluster).toContain('width: 100vw')
    expect(heroCluster).toContain('margin-inline: calc(50% - 50vw)')
    expect(heroCluster).toContain('grid-area: platform')
    expect(track).toContain('animation: platform-marquee var(--marquee-duration) linear infinite')
    expect(chip).toContain('flex: 0 0 auto')
    expect(styles).toContain('@keyframes platform-marquee')
    expect(styles).toContain(
      '.platform-marquee:is(:hover, :focus-within) .platform-marquee__track',
    )
    expect(
      styles.match(
        /\.platform-marquee:is\(:hover, :focus-within\) \.platform-marquee__track\s*\{([^}]+)\}/,
      )?.[1],
    ).toContain('animation-play-state: paused')
    expect(styles).toContain('.arcade-hero .platform-chip-list:focus-visible')

    // Reduced motion stops the drift and restores a plain scrollable list.
    expect(reducedMotion).toContain('.platform-marquee__track')
    expect(reducedMotion).toContain('animation: none !important')
    // The echo rule has to out-specify the hero rail rule that sets display,
    // or reduced-motion readers see every platform twice.
    expect(reducedMotion).toContain('.arcade-hero .platform-chip-list--echo')
    expect(reducedMotion).toContain('overflow-x: auto')
  })

  it('uses tonal hierarchy with accessible functional boundaries', () => {
    const styles = readFileSync('src/index.css', 'utf8')
    const leadForm = readFileSync('src/components/lead-intake-form.tsx', 'utf8')
    const selectedCarouselTab = styles.match(
      /\.content-carousel__tab\[aria-selected="true"\]\s*\{([^}]+)\}/,
    )?.[1]
    const fieldBorder = cssHexVariable(styles, '--field-border')
    const fieldSurface = cssHexVariable(styles, '--surface-raised')
    const selectedBorder = cssHexVariable(styles, '--control-state-border')
    const selectedSurface = cssHexVariable(styles, '--surface-selected')

    expect(styles).toContain('--line: rgb(255 255 255 / 9%)')
    expect(styles).toContain('.control-surface--selected')
    expect(styles).toContain('outline: 2px solid var(--ring)')
    expect(leadForm).toContain('border-[var(--field-border)]')
    expect(contrastRatio(fieldBorder, fieldSurface)).toBeGreaterThanOrEqual(3)
    expect(contrastRatio(selectedBorder, selectedSurface)).toBeGreaterThanOrEqual(3)
    expect(selectedCarouselTab).toContain('background: var(--surface-selected)')
    expect(selectedCarouselTab).toContain('box-shadow: var(--control-shadow-selected)')
    expect(selectedCarouselTab).not.toContain('border-color')
    expect(styles).not.toContain('.signal-grid')
    expect(styles).not.toContain('.signal-lines')
    expect(styles).not.toContain('.arcade-hero::before')
    expect(styles).not.toContain('.reveal-in::before')
  })

  it('keeps action and proof colors readable across the dark surface system', () => {
    const styles = readFileSync('src/index.css', 'utf8')
    const action = cssHexVariable(styles, '--action')
    const actionForeground = cssHexVariable(styles, '--action-foreground')
    const proof = cssHexVariable(styles, '--proof')
    const proofMuted = cssHexVariable(styles, '--proof-muted')
    const surfaces = [
      cssHexVariable(styles, '--background'),
      cssHexVariable(styles, '--background-soft'),
      cssHexVariable(styles, '--surface-raised'),
      cssHexVariable(styles, '--surface-selected'),
    ]

    expect(contrastRatio(action, actionForeground)).toBeGreaterThanOrEqual(4.5)
    for (const surface of surfaces) {
      expect(contrastRatio(proof, surface)).toBeGreaterThanOrEqual(4.5)
      expect(contrastRatio(proofMuted, surface)).toBeGreaterThanOrEqual(4.5)
    }
  })
})
