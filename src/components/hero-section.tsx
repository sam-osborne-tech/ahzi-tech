import { useState, type ReactNode } from 'react'
import type { LandingPage } from '../content/landing-content'
import { siteContent } from '../content/site-content'
import { RunCard } from '../films/run-card'
import { isGuide } from '../lib/guides'
import { Scene, type Signal } from '../scenes/scene'
import { ArrowGlyph } from './arrow-glyph'
import { CompaniesBand } from './companies-band'
import { LineGround } from './line-ground'
import { SplitWords } from './split-words'
import { Button } from './ui/button'

type HeroProps = {
  // A page with a tool shows it here in place of the sculpture.
  children?: ReactNode
  landing?: LandingPage
}

const { hero } = siteContent

function HeroWords({ landing }: Pick<HeroProps, 'landing'>) {
  return (
    <div className="hero__words">
      <h1 className="display hero__title">
        <SplitWords text={landing?.title ?? hero.title} />
      </h1>
      <p className="hero__lede">{landing?.lede ?? hero.lede}</p>
      <div className="hero__actions">
        <Button href={hero.cta.target} variant={landing?.tool ? 'quiet' : 'solid'}>
          {landing?.cta ?? hero.cta.label}
          <ArrowGlyph />
        </Button>
        {landing ? null : (
          <Button href={hero.more.target} variant="quiet">
            {hero.more.label}
          </Button>
        )}
      </div>
    </div>
  )
}

// The company's mark as a sculpture. The light that runs down it follows the example on
// the card beside it.
function HeroStage({ landing }: Pick<HeroProps, 'landing'>) {
  const [signal, setSignal] = useState<Signal>()

  return (
    <div className="hero__stage">
      <Scene className="hero__scene" kind="mark" signal={signal} />
      <RunCard onSignal={setSignal} opensWith={landing?.opensWith} />
    </div>
  )
}

// The first screen says what Ahzi does. A focused page puts its own statement in the
// same frame.
export function HeroSection({ children, landing }: HeroProps) {
  const kind = landing?.tool ? ' hero--tool' : ''
  const showsCompanies = !landing || !isGuide(landing)

  return (
    <section className={`hero${kind}`} data-clear id="top">
      <LineGround />
      <HeroWords landing={landing} />
      {children ?? <HeroStage landing={landing} />}
      {showsCompanies ? <CompaniesBand /> : null}
    </section>
  )
}
