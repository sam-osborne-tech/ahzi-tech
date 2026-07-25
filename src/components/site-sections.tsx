import {
  BadgeCheck,
  Boxes,
  CalendarDays,
  CircleGauge,
  FileCheck2,
  ListChecks,
  Route,
  ShieldCheck,
  Video,
  Workflow,
} from 'lucide-react'
import { motion } from 'motion/react'
import type { LandingContent } from '../content/landing-content'
import {
  siteContent,
  type HeroContent,
  type OfferingContent,
} from '../content/site-content'
import { insetPhotos, sectionPhotos } from '../lib/site-assets'
import { useHydratedReducedMotion } from '../lib/use-hydrated-reduced-motion'
import type { ReadinessResult } from '../lib/workflow-readiness'
import { ContentCarousel } from './content-carousel'
import { HeroHeadlineCarousel } from './hero-headline-carousel'
import { LeadIntakeForm } from './lead-intake-form'
import { PlatformChips } from './platform-chips'
import { WorkflowDiagnostic } from './workflow-diagnostic'
import {
  CtaBlock,
  GradientCard,
  InsetPhoto,
  ProofList,
  SectionHeading,
  SectionPhoto,
  SectionShell,
  UseCaseFlow,
  type CtaAction,
} from './marketing-components'
import { Badge } from './ui/badge'

export function AhziWordmark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-md bg-[var(--surface-raised)] text-[var(--action)] shadow-[var(--control-shadow)]">
        <svg
          aria-hidden="true"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 32 32"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M7 25 14.5 7h3L25 25" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.25" />
          <path d="M11 19h10" stroke="currentColor" strokeLinecap="round" strokeWidth="3.25" />
          <path d="M16 7v-3" stroke="currentColor" strokeLinecap="round" strokeWidth="2.25" />
          <circle cx="16" cy="4" fill="currentColor" r="2" />
        </svg>
      </span>
      <span className="text-base font-semibold leading-none text-[var(--foreground)]">Ahzi</span>
    </span>
  )
}

function SignalField() {
  return <div aria-hidden="true" className="signal-field" />
}

function HeroReviewCard({ hero }: { hero: HeroContent }) {
  return (
    <GradientCard as="div" className="p-6 sm:p-7">
      <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--foreground-subtle)]">
        {hero.reviewTitle}
      </div>
      <ProofList className="mt-5" items={hero.reviewOutputs} />
    </GradientCard>
  )
}

export function HeroSection({ hero = siteContent.hero }: { hero?: HeroContent }) {
  const reducedMotion = useHydratedReducedMotion()
  const headlines = [hero.title, ...(hero.alternateTitles ?? [])]
  const actions: CtaAction[] = [
    { ...hero.ctas[0], icon: Route },
    { ...hero.ctas[1], variant: 'outline' },
  ]

  return (
    <section className="arcade-hero relative flex min-h-[78svh] items-center px-5 pt-24 sm:px-8" id="top">
      <SectionPhoto {...sectionPhotos.hero} />
      <SignalField />
      <div className="relative z-10 mx-auto grid w-full max-w-7xl gap-10 py-16 xl:grid-cols-[minmax(0,1.28fr)_minmax(20rem,0.72fr)] xl:items-center">
        <div className="max-w-4xl">
          <Badge><BadgeCheck aria-hidden="true" className="h-4 w-4" />{hero.badge}</Badge>
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            initial={reducedMotion ? false : { opacity: 0.62, y: 10 }}
            transition={{ duration: reducedMotion ? 0 : 0.45, ease: 'easeOut' }}
          >
            <HeroHeadlineCarousel headlines={headlines} />
          </motion.div>
          <p className="mt-8 max-w-2xl text-lg leading-8 text-[var(--foreground-muted)] sm:text-xl">{hero.body}</p>
          <CtaBlock actions={actions} className="mt-10" />
        </div>
        <HeroReviewCard hero={hero} />
      </div>
    </section>
  )
}

export function LandingFocusSection({ landing }: { landing: LandingContent }) {
  return (
    <SectionShell id="focus" photo={sectionPhotos.approach} spacing="compact" surface="soft">
      <div className="mx-auto max-w-7xl">
        <SectionHeading
          badge="Buyer brief"
          body={landing.sectionBody}
          icon={ListChecks}
          title={landing.sectionTitle}
        />
        <div className="mt-10 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <GradientCard as="div" className="p-6">
            <h3 className="text-lg font-semibold text-[var(--foreground)]">
              What the review covers
            </h3>
            <ProofList className="mt-5" items={landing.proof} />
          </GradientCard>
          <GradientCard as="div" className="p-6">
            <h3 className="text-lg font-semibold text-[var(--foreground)]">
              Questions for the workflow owner
            </h3>
            <ol className="mt-5 grid gap-4">
              {landing.buyerQuestions.map((question, index) => (
                <li className="flex items-start gap-3 text-sm leading-6 text-[var(--foreground-muted)]" key={question}>
                  <span className="font-semibold text-[var(--proof)]">0{index + 1}</span>
                  {question}
                </li>
              ))}
            </ol>
            <div className="quiet-panel mt-6 rounded-md p-4">
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--proof)]">
                Target outcome
              </div>
              <p className="mt-3 text-sm leading-6 text-[var(--foreground)]">
                {landing.outcome}
              </p>
            </div>
          </GradientCard>
        </div>
      </div>
    </SectionShell>
  )
}

function OfferingDetail({ body, label }: { body: string; label: string }) {
  return (
    <div className="detail-surface p-4">
      <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--proof)]">
        {label}
      </dt>
      <dd className="mt-2 text-sm leading-6 text-[var(--foreground-muted)]">{body}</dd>
    </div>
  )
}

function offeringId(offering: OfferingContent) {
  return offering.id
}

function OfferingSummary({ label, summary, title }: OfferingContent) {
  return (
    <span className="grid gap-2 text-left sm:grid-cols-[7rem_minmax(12rem,0.8fr)_minmax(16rem,1.2fr)] sm:items-center sm:gap-5">
      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--proof)]">
        {label}
      </span>
      <span className="text-lg font-semibold text-[var(--foreground)]">{title}</span>
      <span className="text-sm leading-6 text-[var(--foreground-muted)]">{summary}</span>
    </span>
  )
}

function OfferingPanel({
  activeBookingLabel,
  activeOfferingId,
  offering,
}: {
  activeBookingLabel?: string
  activeOfferingId?: string
  offering: OfferingContent
}) {
  const cta =
    activeOfferingId && offering.id === activeOfferingId
      ? {
          label: activeBookingLabel?.replace(/^Book /, 'Continue to ') ?? 'Continue to scheduling',
          target: '#schedule',
        }
      : offering.cta
  const actions: CtaAction[] = [
    { ...cta, variant: 'outline' },
  ]

  return (
    <div className="p-5 sm:p-6">
      <dl className="grid gap-4 lg:grid-cols-2">
        <OfferingDetail body={offering.forWho} label="For" />
        <OfferingDetail body={offering.problem} label="Problem" />
        <OfferingDetail body={offering.work} label="Work" />
        <OfferingDetail body={offering.systems} label="Boundary" />
      </dl>
      <div className="mt-5">
        <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--proof)]">
          Deliverables
        </div>
        <ProofList className="mt-3" items={offering.deliverables} />
      </div>
      <dl className="mt-5 grid gap-4 lg:grid-cols-2">
        <OfferingDetail body={offering.controls} label="Controls" />
        <OfferingDetail body={offering.nextDecision} label="Next decision" />
      </dl>
      <CtaBlock actions={actions} className="mt-5" />
    </div>
  )
}

function useCaseId(useCase: (typeof siteContent.useCases.items)[number]) {
  return useCase.id
}

export function OfferingsSection({
  activeBookingLabel,
  activeOfferingId,
  initialItemId,
}: {
  activeBookingLabel?: string
  activeOfferingId?: string
  initialItemId?: string
}) {
  return (
    <SectionShell id="offerings" photo={sectionPhotos.audiences} spacing="compact">
      <div className="mx-auto max-w-7xl">
        <SectionHeading icon={Boxes} {...siteContent.offerings.heading} />
        <ContentCarousel
          ariaLabel="Ahzi offerings"
          className="mt-12"
          getItemId={offeringId}
          getItemLabel={({ title }) => title}
          groupId="offerings"
          initialItemId={initialItemId}
          items={siteContent.offerings.items}
          renderPanel={(offering) => (
            <OfferingPanel
              activeBookingLabel={activeBookingLabel}
              activeOfferingId={activeOfferingId}
              offering={offering}
            />
          )}
          renderSummary={(offering) => <OfferingSummary {...offering} />}
        />
        <PlatformChips />
      </div>
    </SectionShell>
  )
}

export function UseCasesSection({ initialItemId }: { initialItemId?: string }) {
  return (
    <SectionShell id="use-cases" photo={sectionPhotos.benefits} spacing="compact">
      <div className="mx-auto max-w-7xl">
        <SectionHeading align="center" icon={FileCheck2} {...siteContent.useCases.heading} />
        <ContentCarousel
          ariaLabel="Workflow walkthroughs"
          className="mx-auto mt-10 max-w-5xl"
          getItemId={useCaseId}
          getItemLabel={({ title }) => title}
          groupId="use-cases"
          initialItemId={initialItemId}
          items={siteContent.useCases.items}
          renderPanel={(useCase) => <UseCaseFlow useCase={useCase} />}
          renderSummary={({ label, summary, title }) => (
            <span className="grid gap-2 text-left sm:grid-cols-[minmax(12rem,0.8fr)_minmax(18rem,1.2fr)] sm:items-center sm:gap-6">
              <span>
                <span className="block text-xs font-semibold uppercase tracking-[0.14em] text-[var(--proof)]">
                  {label}
                </span>
                <span className="mt-2 block text-lg font-semibold text-[var(--foreground)]">
                  {title}
                </span>
              </span>
              <span className="text-sm leading-6 text-[var(--foreground-muted)]">{summary}</span>
            </span>
          )}
        />
      </div>
    </SectionShell>
  )
}

export function ProofSection() {
  const evidencePath = [
    {
      body: 'Purpose-specific records and access',
      title: 'Approved sources',
    },
    {
      body: 'Reads, actions, and exceptions',
      title: 'Trace captured',
    },
    {
      body: 'Consequential writes stay gated',
      title: 'Owner approval',
    },
    {
      body: 'Evaluation, decision record, and rollback',
      title: 'Release evidence',
    },
  ] as const

  return (
    <SectionShell id="proof" photo={sectionPhotos.why} spacing="compact" surface="soft">
      <div className="mx-auto max-w-7xl">
        <SectionHeading icon={ShieldCheck} {...siteContent.proof.heading} />
        <GradientCard as="div" className="mt-10 grid gap-8 p-6 lg:grid-cols-2">
          <div>
            <h3 className="text-xl font-semibold text-[var(--foreground)]">Delivery proof</h3>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {siteContent.proof.claims.map(({ body, context, title }) => (
                <div className="detail-surface p-4" key={title}>
                  <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--proof)]">
                    {context}
                  </div>
                  <h4 className="mt-2 font-semibold text-[var(--foreground)]">{title}</h4>
                  <p className="mt-2 text-sm leading-6 text-[var(--foreground-muted)]">{body}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="text-xl font-semibold text-[var(--foreground)]">Build controls</h3>
            <ProofList className="mt-5" items={siteContent.proof.controls} />
          </div>
          <div className="quiet-panel rounded-md p-5 lg:col-span-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <h3 className="text-xl font-semibold text-[var(--foreground)]">Evidence path</h3>
              <p className="text-sm text-[var(--foreground-subtle)]">
                One inspectable chain from source to release.
              </p>
            </div>
            <ol aria-label="Evidence path" className="evidence-chain mt-5">
              {evidencePath.map(({ body, title }, index) => (
                <li key={title}>
                  <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <strong>{title}</strong>
                  <small>{body}</small>
                </li>
              ))}
            </ol>
          </div>
        </GradientCard>
      </div>
    </SectionShell>
  )
}

export function EngagementSection() {
  const actions: CtaAction[] = [{ ...siteContent.engagement.cta, icon: Route }]

  return (
    <SectionShell id="engagement" photo={sectionPhotos.firstSprint} spacing="compact">
      <div className="mx-auto max-w-7xl">
        <SectionHeading icon={Workflow} {...siteContent.engagement.heading} />
        <GradientCard as="div" className="mt-10 grid gap-6 p-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <ol className="grid gap-5 sm:grid-cols-3">
              {siteContent.engagement.steps.map(({ body, title }, index) => (
                <li className="detail-surface p-4" key={title}>
                  <span className="text-xs font-semibold text-[var(--proof)]">
                    0{index + 1}
                  </span>
                  <h3 className="mt-2 font-semibold text-[var(--foreground)]">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--foreground-muted)]">{body}</p>
                </li>
              ))}
            </ol>
            <CtaBlock actions={actions} className="mt-6" />
          </div>
          <InsetPhoto className="engagement-inset" photo={insetPhotos.firstSprint} />
        </GradientCard>
      </div>
    </SectionShell>
  )
}

export function ReadinessSection({
  onResult,
}: {
  onResult?: (result: ReadinessResult | null) => void
}) {
  return (
    <SectionShell id="readiness" photo={sectionPhotos.approach} spacing="compact" surface="soft">
      <div className="mx-auto max-w-7xl">
        <SectionHeading icon={CircleGauge} {...siteContent.readiness.heading} />
        <div className="mt-10">
          <WorkflowDiagnostic onResult={onResult} />
        </div>
      </div>
    </SectionShell>
  )
}

export function BookingSection({ landing }: { landing?: LandingContent }) {
  const actions: CtaAction[] = [
    {
      icon: CalendarDays,
      label: landing?.booking.ctaLabel ?? 'View live availability',
      target: siteContent.booking.bookingUrl,
    },
  ]
  const heading = landing
    ? { ...siteContent.booking.heading, title: landing.booking.title }
    : siteContent.booking.heading

  return (
    <SectionShell id="schedule" photo={sectionPhotos.contact} spacing="compact" surface="ink">
      <div className="mx-auto max-w-7xl">
        <SectionHeading icon={CalendarDays} tone="ink" {...heading} />
        <GradientCard
          as="div"
          className="mt-10 grid gap-8 p-6 lg:grid-cols-[1.15fr_0.85fr]"
          tone="ink"
        >
          <div>
            <div className="grid gap-5 sm:grid-cols-3">
              {siteContent.booking.details.map(({ body, title }, index) => (
                <div className="detail-surface p-4" key={title}>
                  <span className="text-xs font-semibold text-[var(--proof-strong)]">
                    0{index + 1}
                  </span>
                  <h3 className="mt-2 font-semibold text-[var(--ink-foreground)]">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">{body}</p>
                </div>
              ))}
            </div>
            <CtaBlock actions={actions} className="mt-7" />
            <p className="mt-4 text-xs leading-5 text-[var(--ink-muted)]">
              Opens the Ahzi booking page in Google Calendar. Available times are shown in
              your local time zone.
            </p>
          </div>
          <div>
            <div className="flex items-center gap-3 text-[var(--ink-foreground)]">
              <Video aria-hidden="true" className="h-5 w-5 text-[var(--proof-strong)]" />
              <h3 className="font-semibold">Booking details</h3>
            </div>
            <ProofList className="mt-5" items={siteContent.booking.logistics} tone="ink" />
          </div>
        </GradientCard>
      </div>
    </SectionShell>
  )
}

export function ConversionSection({
  contactNotice,
  onPrepareDraft,
  readinessResult,
}: {
  contactNotice: string
  onPrepareDraft: (mailTo: string) => boolean
  readinessResult?: ReadinessResult | null
}) {
  return (
    <SectionShell id="contact" photo={sectionPhotos.contact} spacing="compact" surface="soft">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
        <SectionHeading icon={Route} {...siteContent.conversion.heading} />
        <div>
          {contactNotice ? (
            <div
              className="quiet-panel mb-4 rounded-md p-4 text-sm text-[var(--foreground)]"
              role="alert"
            >
              {contactNotice}
            </div>
          ) : null}
          <LeadIntakeForm
            formTitle={siteContent.conversion.formTitle}
            onPrepareDraft={onPrepareDraft}
            readinessResult={readinessResult}
          />
        </div>
      </div>
    </SectionShell>
  )
}
