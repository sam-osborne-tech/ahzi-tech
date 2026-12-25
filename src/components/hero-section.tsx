import type { LandingPage } from '../content/landing-content'
import { siteContent } from '../content/site-content'
import { ArrowGlyph } from './arrow-glyph'
import { Engraving } from './engraving'
import { HarnessRun } from './harness-run'
import { SplitWords } from './split-words'
import { Button } from './ui/button'

type HeroProps = {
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
        <Button href={hero.cta.target}>{landing?.cta ?? hero.cta.label}</Button>
        {landing ? null : <HeroLinks />}
      </div>
    </div>
  )
}

// The first screen says what Ahzi does. A focused page puts its own statement in
// the same frame.
export function HeroSection({ landing }: HeroProps) {
  const className = landing ? 'hero hero--page' : 'hero'

  return (
    <section className={className} data-clear data-engraved id="top">
      <Engraving className="line-field" kind="drape" />
      <h1 className="display hero__title" data-clears>
        <SplitWords text={landing?.title ?? hero.title} />
      </h1>
      <HarnessRun opensWith={landing?.opensWith} />
      <HeroFoot landing={landing} />
    </section>
  )
}
