import { useRef } from 'react'
import type { LandingPage } from '../content/landing-content'
import { siteContent, type NavLinkContent } from '../content/site-content'
import { AhziLogo } from './ahzi-logo'
import { Button } from './ui/button'
import { useLiveHeader } from './use-live-header'

type HeaderProps = {
  landing?: LandingPage
}

const homePath = '/'
const { cta, links } = siteContent.nav

// A focused page links to the section when it has it, then to the service's own
// page, and otherwise back to the section on the home page.
function linkHref({ page, practice, target }: NavLinkContent, landing?: LandingPage) {
  if (!landing || landing.practice === practice) return target
  return page ?? `${homePath}${target}`
}

function PrimaryNav({ landing }: HeaderProps) {
  return (
    <nav aria-label="Primary" className="site-nav">
      {links.map((link) => (
        <a className="link" href={linkHref(link, landing)} key={link.target}>
          {link.label}
        </a>
      ))}
    </nav>
  )
}

export function SiteHeader({ landing }: HeaderProps) {
  const ref = useRef<HTMLElement>(null)

  useLiveHeader(ref)
  return (
    <header className="site-header" data-clear data-clears ref={ref}>
      <a aria-label="Ahzi home" className="site-header__home" href={homePath}>
        <AhziLogo />
      </a>
      <PrimaryNav landing={landing} />
      <Button href={cta.target} variant="outline">
        {cta.label}
      </Button>
    </header>
  )
}
