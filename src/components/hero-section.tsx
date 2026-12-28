import type { ReactNode } from 'react'
import type { LandingPage } from '../content/landing-content'
import { siteContent } from '../content/site-content'
import { ArrowGlyph } from './arrow-glyph'
import { Engraving } from './engraving'
import { HarnessRun } from './harness-run'
import { SplitWords } from './split-words'
import { Button } from './ui/button'

type HeroProps = {
  // A page with a tool shows it here in place of the harness.
  children?: ReactNode
  landing?: LandingPage
}

const { hero } = siteContent

function HeroLinks() {
  return hero.links.map(({ label, target }) => (
    <a className="arrow-link" href={target} key={target}>
      {label}
      <ArrowGlyph />
    </a>
  ))
}

function HeroFoot({ landing }: HeroProps) {
  return (
    <div className="hero__foot" data-clears>
      <p className="hero__lede">{landing?.lede ?? hero.lede}</p>
      <div className="hero__actions">
        <Button href={hero.cta.target} variant={landing?.tool ? 'outline' : 'solid'}>
          {landing?.cta ?? hero.cta.label}
        </Button>
        {landing ? null : <HeroLinks />}
      </div>
    </div>
  )
}

// The first screen says what Ahzi does. A focused page puts its own statement in
// the same frame.
export function HeroSection({ children, landing }: HeroProps) {
  const page = landing ? 'hero hero--page' : 'hero'
  const className = landing?.tool ? `${page} hero--tool` : page

  return (
    <section className={className} data-clear data-engraved id="top">
      <Engraving className="line-field" kind="drape" />
      <h1 className="display hero__title" data-clears>
        <SplitWords text={landing?.title ?? hero.title} />
      </h1>
      {children ?? <HarnessRun opensWith={landing?.opensWith} />}
      <HeroFoot landing={landing} />
    </section>
  )
}
