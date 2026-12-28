import { ContactSection } from './components/contact-section'
import { HeroSection } from './components/hero-section'
import { LandingFocusSection } from './components/landing-focus-section'
import { LoginCheck } from './components/login-check'
import { MethodSection } from './components/method-section'
import { OwnHarnessSection } from './components/own-harness-section'
import { PracticesSection } from './components/practices-section'
import { ScrollProgress } from './components/scroll-progress'
import { SiteFooter } from './components/site-footer'
import { SiteHeader } from './components/site-header'
import { TeamSection } from './components/team-section'
import { useProtectedContact } from './components/use-protected-contact'
import { useSectionReveals } from './components/use-section-reveals'
import { useStableHashNavigation } from './components/use-stable-hash-navigation'
import {
  harnessPractice,
  landingForPath,
  salesforcePractice,
  type LandingPage,
} from './content/landing-content'

export type AppProps = {
  pathname?: string
}

// The home page tells the whole story. A focused page keeps to its own practice:
// Salesforce pages show the team, harness pages how the work is written down.
function PageSections({ landing }: { landing?: LandingPage }) {
  const showsHarness = landing?.practice !== salesforcePractice
  const showsSalesforce = landing?.practice !== harnessPractice

  return (
    <>
      {landing ? <LandingFocusSection landing={landing} /> : <PracticesSection />}
      {showsHarness ? <MethodSection /> : null}
      {showsSalesforce ? <TeamSection /> : null}
      {showsHarness ? <OwnHarnessSection /> : null}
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
      <ScrollProgress />
    </div>
  )
}

export default App
