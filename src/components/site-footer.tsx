import { landingPages } from '../content/landing-content'
import { siteContent } from '../content/site-content'
import { AhziLogo } from './ahzi-logo'

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <AhziLogo />
      <nav aria-label="Pages" className="site-footer__pages">
        {landingPages.map(({ navLabel, path }) => (
          <a className="link" href={path} key={path}>
            {navLabel}
          </a>
        ))}
      </nav>
      <p className="site-footer__legal">{siteContent.footer.legal}</p>
    </footer>
  )
}
