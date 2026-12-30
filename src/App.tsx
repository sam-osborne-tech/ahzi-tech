import { CompaniesBand } from './components/companies-band'
import { ContactSection } from './components/contact-section'
import { HeroSection } from './components/hero-section'
import { LandingFocusSection } from './components/landing-focus-section'
import { LoginCheck } from './components/login-check'
import { PracticesSection } from './components/practices-section'
import { ProcessSection } from './components/process-section'
import { SiteFooter } from './components/site-footer'
import { SiteHeader } from './components/site-header'
import { TeamSection } from './components/team-section'
import { useProtectedContact } from './components/use-protected-contact'
import { useSectionReveals } from './components/use-section-reveals'
import { useStableHashNavigation } from './components/use-stable-hash-navigation'
import { isGuide } from './lib/guides'
import {
  harnessPractice,
  landingForPath,
  salesforcePractice,
  type LandingPage,
} from './content/landing-content'

export type AppProps = {
  pathname?: string
}

// The home page shows everything. A focused page keeps to its own practice: Salesforce
// pages show the team, and harness pages how a harness gets made.
function PageSections({ landing }: { landing?: LandingPage }) {
  const showsHarness = landing?.practice !== salesforcePractice
  const showsSalesforce = landing?.practice !== harnessPractice

  return (
    <>
      {landing ? <LandingFocusSection landing={landing} /> : <PracticesSection />}
      {showsHarness ? <ProcessSection /> : null}
      {showsSalesforce ? <TeamSection /> : null}
      {landing && isGuide(landing) ? <CompaniesBand /> : null}
    </>
  )
}

function App({ pathname }: AppProps = {}) {
  const { contactNotice, prepareLeadDraft } = useProtectedContact()
  const landing = landingForPath(
    pathname ?? (typeof window === 'undefined' ? '/' : window.location.pathname),
  )

  useSectionReveals()
  useStableHashNavigation()

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">Skip to Main Content</a>
      <SiteHeader landing={landing} />
      <main id="main-content" tabIndex={-1}>
        {landing?.tool ? <LoginCheck landing={landing} /> : <HeroSection landing={landing} />}
        <PageSections landing={landing} />
        <ContactSection contactNotice={contactNotice} onPrepareDraft={prepareLeadDraft} />
      </main>
      <SiteFooter />
    </div>
  )
}

export default App
