import { FaAws, FaMicrosoft } from 'react-icons/fa'
import type { IconType } from 'react-icons'
import type { CSSProperties } from 'react'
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

function PlatformChip({
  accent,
  focus,
  initials,
  logo,
  name,
}: PlatformContent) {
  const Logo = logo === 'wordmark' ? undefined : platformLogos[logo]

  return (
    <li
      aria-label={`${name}: ${focus}`}
      className="platform-chip"
      data-platform-chip={name}
      style={{ '--platform-accent': accent } as CSSProperties}
      title={focus}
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
    <div className="platform-cluster mt-10">
      <div className="grid gap-2 sm:grid-cols-[minmax(0,0.55fr)_minmax(0,1.45fr)] sm:items-end sm:gap-8">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">
          {siteContent.platforms.heading}
        </h2>
        <p className="text-sm leading-6 text-[var(--foreground-muted)]">
          {siteContent.platforms.body}
        </p>
      </div>
      <ul className="platform-chip-list mt-5">
        {siteContent.platforms.items.map((platform) => (
          <PlatformChip key={platform.name} {...platform} />
        ))}
      </ul>
      <p className="mt-4 text-xs leading-5 text-[var(--foreground-subtle)]">
        {siteContent.platforms.disclaimer}
      </p>
    </div>
  )
}
