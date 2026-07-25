import { useState } from 'react'
import { AgentCatalog } from './components/agent-catalog'
import { AgentLab } from './components/agent-lab'
import { ScrollProgress } from './components/scroll-progress'
import {
  AhziWordmark,
  BookingSection,
  ConversionSection,
  HeroSection,
  LandingFocusSection,
  OfferingsSection,
  ProofSection,
  ReadinessSection,
} from './components/site-sections'
import { useProtectedContact } from './components/use-protected-contact'
import { useSectionReveals } from './components/use-section-reveals'
import { useStableHashNavigation } from './components/use-stable-hash-navigation'
import { Button } from './components/ui/button'
import { landingForPath, landingPages } from './content/landing-content'
import { siteContent } from './content/site-content'
import { footerLinkClass, foregroundHoverClass } from './lib/style-classes'
import type { ReadinessResult } from './lib/workflow-readiness'

function SiteHeader({ focused = false }: { focused?: boolean }) {
  const focusedHiddenTargets = new Set(['#agent-catalog', '#agent-lab'])
  const headerLinks = siteContent.nav.filter(
    ({ target }) =>
      target !== '#schedule' &&
      (!focused || !focusedHiddenTargets.has(target)),
  )

  return (
    <header className="arcade-header fixed inset-x-0 top-0 z-50 bg-[var(--background-glass)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <a
          aria-label="Ahzi home"
          className={`flex items-center gap-3 ${foregroundHoverClass}`}
          href="/"
        >
          <AhziWordmark />
        </a>
        <nav
          aria-label="Primary"
          className="hidden items-center gap-3 text-[var(--foreground-muted)] lg:flex xl:gap-6"
        >
          {headerLinks.map(({ label, target }) => (
            <a className={foregroundHoverClass} href={target} key={target}>
              {label}
            </a>
          ))}
        </nav>
        <Button
          href="#schedule"
          size="sm"
          variant="outline"
        >
          Book a review
        </Button>
      </div>
    </header>
  )
}

function SiteFooter() {
  return (
    <footer className="bg-[var(--background-soft)] px-5 py-8 text-sm text-[var(--foreground-subtle)] sm:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <span>{siteContent.footer.tagline}</span>
          <a className={footerLinkClass} href={siteContent.footer.cta.target}>
            {siteContent.footer.cta.label}
          </a>
        </div>
        <nav
          aria-label="Workflow solution pages"
          className="mt-6 grid gap-x-6 gap-y-3 border-t border-[var(--line)] pt-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {landingPages.map((page) => (
            <a className={footerLinkClass} href={page.path} key={page.path}>
              {page.hero.badge}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  )
}

export type AppProps = {
  pathname?: string
}

function App({ pathname }: AppProps = {}) {
  const { contactNotice, prepareLeadDraft } = useProtectedContact()
  const [readinessResult, setReadinessResult] = useState<ReadinessResult | null>(null)
  const landing = landingForPath(
    pathname ?? (typeof window === 'undefined' ? '/' : window.location.pathname),
  )

  useSectionReveals()
  useStableHashNavigation()

  return (
    <div className="arcade-shell min-h-screen overflow-x-clip bg-[var(--background)] text-[var(--foreground)]">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <SiteHeader focused={Boolean(landing)} />
      <main className="focus:outline-none" id="main-content" tabIndex={-1}>
        <HeroSection hero={landing?.hero} showPlatforms={!landing} />
        {landing ? <LandingFocusSection landing={landing} /> : null}
        <OfferingsSection
          activeBookingLabel={landing?.booking.ctaLabel}
          activeOfferingId={landing?.offeringId}
          initialItemId={landing?.offeringId}
        />
        {landing ? null : (
          <>
            <AgentCatalog />
            <AgentLab />
          </>
        )}
        <ProofSection />
        <ReadinessSection onResult={setReadinessResult} />
        <BookingSection landing={landing} />
        <ConversionSection
          contactNotice={contactNotice}
          onPrepareDraft={prepareLeadDraft}
          readinessResult={readinessResult}
        />
      </main>
      <SiteFooter />
      <ScrollProgress />
    </div>
  )
}

export default App
