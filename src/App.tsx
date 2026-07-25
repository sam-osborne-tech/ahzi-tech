import { AgentCatalog } from './components/agent-catalog'
import { AgentLab } from './components/agent-lab'
import { ScrollProgress } from './components/scroll-progress'
import {
  AhziWordmark,
  BookingSection,
  ConversionSection,
  EngagementSection,
  HeroSection,
  LandingFocusSection,
  OfferingsSection,
  ProofSection,
  ReadinessSection,
  UseCasesSection,
} from './components/site-sections'
import { useProtectedContact } from './components/use-protected-contact'
import { useSectionReveals } from './components/use-section-reveals'
import { useStableHashNavigation } from './components/use-stable-hash-navigation'
import { Button } from './components/ui/button'
import { landingForPath } from './content/landing-content'
import { siteContent } from './content/site-content'
import { footerLinkClass, foregroundHoverClass } from './lib/style-classes'

function SiteHeader() {
  const headerLinks = siteContent.nav.filter(({ target }) => target !== '#schedule')

  return (
    <header className="arcade-header fixed inset-x-0 top-0 z-50 bg-[var(--background-glass)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <a
          aria-label="Ahzi home"
          className={`flex items-center gap-3 ${foregroundHoverClass}`}
          href="#top"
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
      <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <span>{siteContent.footer.tagline}</span>
        <a className={footerLinkClass} href={siteContent.footer.cta.target}>
          {siteContent.footer.cta.label}
        </a>
      </div>
    </footer>
  )
}

function App() {
  const { contactNotice, prepareLeadDraft } = useProtectedContact()
  const landing = landingForPath(
    typeof window === 'undefined' ? '/' : window.location.pathname,
  )

  useSectionReveals()
  useStableHashNavigation()

  return (
    <main className="arcade-shell min-h-screen overflow-x-clip bg-[var(--background)] text-[var(--foreground)]">
      <a className="skip-link" href="#top">Skip to main content</a>
      <SiteHeader />
      <HeroSection hero={landing?.hero} />
      {landing ? <LandingFocusSection landing={landing} /> : null}
      <AgentLab initialScenarioId={landing?.agentLabScenarioId} />
      <OfferingsSection initialItemId={landing?.carouselDefaults.offeringId} />
      <AgentCatalog initialAgentId={landing?.carouselDefaults.agentId} />
      <UseCasesSection initialItemId={landing?.carouselDefaults.useCaseId} />
      <ProofSection />
      <EngagementSection />
      <ReadinessSection />
      <BookingSection />
      <ConversionSection contactNotice={contactNotice} onPrepareDraft={prepareLeadDraft} />
      <SiteFooter />
      <ScrollProgress />
    </main>
  )
}

export default App
