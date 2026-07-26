import { FileCheck2 } from 'lucide-react'
import {
  siteContent,
  type UseCaseContent,
} from '../content/site-content'
import { sectionPhotos } from '../lib/site-assets'
import { AgentFlowDiagram } from './agent-flow-diagram'
import {
  GradientCard,
  SectionHeading,
  SectionShell,
  UseCaseDetails,
} from './marketing-components'
import { Disclosure } from './ui/disclosure'

/**
 * The concrete steps for one workflow. These are plain text because the shared
 * five-stage shape is already drawn once above; repeating the diagram per card
 * would show the reader nothing new.
 */
function WorkflowSteps({ steps, title }: { steps: readonly string[]; title: string }) {
  return (
    <ol aria-label={`${title} steps`} className="workflow-steps">
      {steps.map((step, index) => (
        <li
          className="quiet-panel workflow-steps__step text-xs leading-5 text-[var(--foreground-muted)]"
          key={step}
        >
          <span aria-hidden="true" className="workflow-steps__index">
            {String(index + 1).padStart(2, '0')}
          </span>
          {step}
        </li>
      ))}
    </ol>
  )
}

function WorkflowCard({ useCase }: { useCase: UseCaseContent }) {
  return (
    <GradientCard
      as="article"
      className="workflow-card scroll-mt-24 p-5 sm:p-6"
      interactive
    >
      <div className="workflow-card__header" id={useCase.id}>
        <span className="workflow-card__label">{useCase.label}</span>
        <h3 className="mt-3 text-xl font-semibold leading-snug text-[var(--foreground)]">
          {useCase.title}
        </h3>
        <p className="mt-3 text-sm leading-6 text-[var(--foreground-muted)]">
          {useCase.summary}
        </p>
      </div>
      <WorkflowSteps steps={useCase.flow} title={useCase.title} />
      <Disclosure
        className="mt-5"
        meta={<span>6 details</span>}
        summary="Inside this workflow"
      >
        <UseCaseDetails className="px-4 pb-4" useCase={useCase} />
      </Disclosure>
    </GradientCard>
  )
}

export function WorkflowGallery() {
  return (
    <SectionShell id="workflows" photo={sectionPhotos.runReview} spacing="compact">
      <div className="mx-auto max-w-7xl">
        <SectionHeading icon={FileCheck2} {...siteContent.useCases.heading} />
        {/* The one diagram on the page. Every workflow shares this shape, and a
            five-node sequence with the evidence each node leaves is the one
            thing here that prose cannot show compactly. */}
        <GradientCard as="div" className="mt-10 grid content-center p-5 sm:p-7">
          <p className="text-sm font-semibold leading-6 text-[var(--foreground-muted)]">
            {siteContent.useCases.stagesNote}
          </p>
          <AgentFlowDiagram
            className="mt-5"
            label="Stages every workflow runs"
            stages={siteContent.flowStages}
          />
        </GradientCard>
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          {siteContent.useCases.items.map((useCase) => (
            <WorkflowCard key={useCase.id} useCase={useCase} />
          ))}
        </div>
      </div>
    </SectionShell>
  )
}
