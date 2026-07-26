import { FaAws, FaMicrosoft } from 'react-icons/fa'
import type { IconType } from 'react-icons'
import type { CSSProperties, KeyboardEvent } from 'react'
import {
  SiAnthropic,
  SiGooglegemini,
  SiMeta,
  SiMistralai,
  SiOpenai,
  SiPerplexity,
  SiSalesforce,
} from 'react-icons/si'
import {
  siteContent,
  type PlatformContent,
} from '../content/site-content'

const platformLogos: Record<
  Exclude<PlatformContent['logo'], 'wordmark'>,
  IconType
> = {
  anthropic: SiAnthropic,
  aws: FaAws,
  gemini: SiGooglegemini,
  meta: SiMeta,
  microsoft: FaMicrosoft,
  mistral: SiMistralai,
  openai: SiOpenai,
  perplexity: SiPerplexity,
  salesforce: SiSalesforce,
}

function scrollPlatformRail(event: KeyboardEvent<HTMLUListElement>) {
  const rail = event.currentTarget
  const maxScrollLeft = rail.scrollWidth - rail.clientWidth
  const step = Math.max(rail.clientWidth * 0.8, 240)
  let nextScrollLeft: number | undefined

  if (event.key === 'ArrowLeft') {
    nextScrollLeft = rail.scrollLeft - step
  } else if (event.key === 'ArrowRight') {
    nextScrollLeft = rail.scrollLeft + step
  } else if (event.key === 'Home') {
    nextScrollLeft = 0
  } else if (event.key === 'End') {
    nextScrollLeft = maxScrollLeft
  }

  if (nextScrollLeft === undefined) return

  event.preventDefault()
  rail.scrollTo({
    behavior: 'auto',
    left: Math.max(0, Math.min(nextScrollLeft, maxScrollLeft)),
  })
}

function PlatformChip({
  accent,
  decorative = false,
  focus,
  initials,
  logo,
  name,
}: PlatformContent & { decorative?: boolean }) {
  const Logo = logo === 'wordmark' ? undefined : platformLogos[logo]

  return (
    <li
      aria-label={decorative ? undefined : `${name}: ${focus}`}
      className="platform-chip"
      data-platform-chip={decorative ? undefined : name}
      style={{ '--platform-accent': accent } as CSSProperties}
      title={decorative ? undefined : focus}
    >
      <span aria-hidden="true" className="platform-chip__mark">
        {Logo ? <Logo className="h-4 w-4" /> : initials}
      </span>
      <span>{name}</span>
    </li>
  )
}

export function PlatformChips() {
  return (
    <div
      className="platform-cluster platform-cluster--hero-rail"
      data-platform-rail="true"
    >
      <div className="grid gap-2 sm:grid-cols-[minmax(0,0.55fr)_minmax(0,1.45fr)] sm:items-end sm:gap-8">
        <h2
          className="text-lg font-semibold text-[var(--foreground)]"
          id="platform-integration-heading"
        >
          {siteContent.platforms.heading}
        </h2>
        <p
          className="text-sm leading-6 text-[var(--foreground-muted)]"
          id="platform-integration-description"
        >
          {siteContent.platforms.body}
        </p>
      </div>
      {/* The rail drifts on its own so the hero reads as live. The second group
          is a decorative copy that makes the loop seamless, and it carries no
          labels or data attributes so it stays out of the accessibility tree
          and out of the rendered platform inventory. Motion pauses on hover and
          on focus, and reduced motion turns the rail back into a plain
          scrollable list. */}
      <div className="platform-marquee" data-platform-marquee="true">
        <div className="platform-marquee__track">
          <ul
            aria-describedby="platform-integration-description platform-integration-disclaimer"
            aria-labelledby="platform-integration-heading"
            className="platform-chip-list platform-chip-list--rail"
            onKeyDown={scrollPlatformRail}
            tabIndex={0}
          >
            {siteContent.platforms.items.map((platform) => (
              <PlatformChip key={platform.name} {...platform} />
            ))}
          </ul>
          <ul
            aria-hidden="true"
            className="platform-chip-list platform-chip-list--rail platform-chip-list--echo"
          >
            {siteContent.platforms.items.map((platform) => (
              <PlatformChip decorative key={`echo-${platform.name}`} {...platform} />
            ))}
          </ul>
        </div>
      </div>
      <p
        className="text-xs leading-5 text-[var(--foreground-subtle)]"
        id="platform-integration-disclaimer"
      >
        {siteContent.platforms.disclaimer}
      </p>
    </div>
  )
}
