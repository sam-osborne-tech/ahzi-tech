import { FileCheck2 } from 'lucide-react'
import {
  siteContent,
  type UseCaseContent,
} from '../content/site-content'
import { toFlowStages } from '../lib/flow-stages'
import { insetPhotos, sectionPhotos } from '../lib/site-assets'
import { AgentFlowDiagram } from './agent-flow-diagram'
import {
  GradientCard,
  InsetPhoto,
  SectionHeading,
  SectionShell,
  UseCaseDetails,
} from './marketing-components'
import { Disclosure } from './ui/disclosure'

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
      <AgentFlowDiagram
        className="mt-6"
        label={`${useCase.title} sequence`}
        stages={toFlowStages(useCase.flow)}
      />
      <Disclosure
        className="mt-6"
        meta={<span className="workflow-card__meta">6 details</span>}
        summary="Inside this workflow"
      >
        <UseCaseDetails className="px-4 pb-4" useCase={useCase} />
      </Disclosure>
    </GradientCard>
  )
}

export function WorkflowGallery() {
  return (
    <SectionShell id="workflows" photo={sectionPhotos.benefits} spacing="compact">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,0.45fr)] lg:items-end">
          <SectionHeading icon={FileCheck2} {...siteContent.useCases.heading} />
          <InsetPhoto className="workflow-inset" photo={insetPhotos.outputs} />
        </div>
        <div className="mt-12 grid gap-5 xl:grid-cols-2">
          {siteContent.useCases.items.map((useCase) => (
            <WorkflowCard key={useCase.id} useCase={useCase} />
          ))}
        </div>
      </div>
    </SectionShell>
  )
}
