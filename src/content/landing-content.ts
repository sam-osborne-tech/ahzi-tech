import type { HeroContent } from './site-content'

export type LandingContent = {
  agentLabScenarioId?: string
  booking: {
    ctaLabel: string
    title: string
  }
  buyerQuestions: readonly string[]
  carouselDefaults: {
    agentId?: string
    offeringId?: string
    useCaseId?: string
  }
  hero: HeroContent
  id: string
  outcome: string
  path: string
  proof: readonly string[]
  sectionBody: string
  sectionTitle: string
}

const sharedCtas = [
  { label: 'Book a workflow review', target: '#schedule' },
  { label: 'Check workflow readiness', target: '#readiness' },
] as const

export const landingPages = [
  {
    agentLabScenarioId: 'service-triage',
    booking: {
      ctaLabel: 'Book the workflow rescue review',
      title: 'Put the spreadsheet-bound handoff on the calendar.',
    },
    buyerQuestions: [
      'Which event creates or changes the spreadsheet record?',
      'Which system or source is authoritative when values conflict?',
      'Where must a person approve, resolve an exception, or stop the workflow?',
    ],
    carouselDefaults: {
      agentId: undefined,
      offeringId: 'offering-workflow-selection',
      useCaseId: undefined,
    },
    hero: {
      badge: 'Workflow rescue',
      body:
        'Trace one spreadsheet-bound handoff from intake to decision, define the source and approval boundary, and replace only the steps that are safe to automate.',
      ctas: sharedCtas,
      reviewOutputs: [
        'A current-state map with the manual handoff and accountable owner',
        'The source records, allowed actions, approval gate, and exception path',
        'Representative cases for a build, prerequisite, or no-build decision',
      ],
      reviewTitle: 'What the workflow rescue produces',
      title: 'Replace one spreadsheet-bound handoff with a governed agent workflow.',
    },
    id: 'workflow-rescue',
    outcome:
      'One high-friction handoff removed without hiding ownership, exceptions, or the source of truth.',
    path: '/workflow-rescue/',
    proof: [
      'Maps the intake event, spreadsheet fields, source systems, owners, and downstream decisions',
      'Separates read-only recommendations from consequential writes and customer-facing actions',
      'Tests normal, incomplete, conflicting, rejected, and exception cases before release',
      'Ends with a build direction, an operating prerequisite, or a documented reason to stop',
    ],
    sectionBody:
      'Start with the handoff people copy, reconcile, or chase today, then define the smallest automation boundary that preserves accountable control.',
    sectionTitle: 'Rescue the handoff before replacing the whole process.',
  },
  {
    agentLabScenarioId: 'service-triage',
    booking: {
      ctaLabel: 'Book the Salesforce service review',
      title: 'Put one Salesforce service workflow on the calendar.',
    },
    buyerQuestions: [
      'Which case event should trigger the agent?',
      'Which records and policies are authoritative?',
      'Which field, queue, or customer action requires approval?',
    ],
    carouselDefaults: {
      agentId: 'crm-service-triage',
      offeringId: 'offering-production-agent',
      useCaseId: 'use-case-service-triage',
    },
    hero: {
      badge: 'Salesforce service operations',
      body:
        'Connect case, account, entitlement, and routing context to a bounded agent that proposes the next action and preserves accountable approval.',
      ctas: sharedCtas,
      reviewOutputs: [
        'A case trigger and named service owner',
        'The Salesforce reads, allowed actions, and approval gate',
        'Representative cases for a build or no-build decision',
      ],
      reviewTitle: 'What the Salesforce review produces',
      title: 'Turn Salesforce case triage into an owned, auditable agent workflow.',
    },
    id: 'salesforce-service',
    outcome:
      'Complete service context, an owned route, and governed record changes with before and after evidence.',
    path: '/salesforce-service/',
    proof: [
      'Reads only the Case, Account, entitlement, policy, and queue context approved for the workflow',
      'Drafts classifications, clarifying questions, and routes before any consequential write',
      'Requires an accountable service owner for queue changes or customer-facing language',
      'Tests accepted, rejected, incomplete, and exception cases before a release decision',
    ],
    sectionBody:
      'Start with the service event, the records needed to decide it, and the actions a service owner is willing to govern.',
    sectionTitle: 'Define the case boundary before adding autonomy.',
  },
  {
    agentLabScenarioId: 'field-service-dispatch',
    booking: {
      ctaLabel: 'Book the field service review',
      title: 'Put one field service handoff on the calendar.',
    },
    buyerQuestions: [
      'Which event creates or changes the work order?',
      'Which system is authoritative for the customer, site, asset, schedule, and required part?',
      'Who approves dispatch changes, customer commitments, and exception handling?',
    ],
    carouselDefaults: {
      agentId: 'field-service-dispatch',
      offeringId: 'offering-production-agent',
      useCaseId: 'use-case-field-service',
    },
    hero: {
      badge: 'Field service operations',
      body:
        'Connect work orders, asset and site context, scheduling, inventory, and service policy to a bounded agent that prepares dispatch decisions and stops at the right approval.',
      ctas: sharedCtas,
      reviewOutputs: [
        'A field service trigger and accountable operations owner',
        'The CRM, field service, ERP, parts, and scheduling boundary',
        'Representative cases for a build, prerequisite, or no-build decision',
      ],
      reviewTitle: 'What the field service review produces',
      title: 'Turn field service coordination into an owned, auditable workflow.',
    },
    id: 'field-service-operations',
    outcome:
      'Dispatch-ready work orders, explicit exceptions, and approved updates across service systems.',
    path: '/field-service-operations/',
    proof: [
      'Maps intake, entitlement, work order, dispatch, parts, service-level, and customer communication steps',
      'Separates proposed schedules, routes, notes, and assignments from approved system updates',
      'Routes missing parts, conflicting asset records, coverage gaps, and customer exceptions to a named owner',
      'Tests normal, urgent, incomplete, rejected, and rescheduled work before a release decision',
    ],
    sectionBody:
      'Start with one dispatch or work-order handoff, then define the sources, allowed updates, approval points, and exception route around it.',
    sectionTitle: 'Connect the service systems without hiding the dispatch decision.',
  },
  {
    agentLabScenarioId: 'contract-extraction',
    booking: {
      ctaLabel: 'Book the contract intelligence review',
      title: 'Put one contract data workflow on the calendar.',
    },
    buyerQuestions: [
      'Which fields or clauses change a business decision?',
      'What source evidence must accompany every value?',
      'Who adjudicates missing, conflicting, or low-confidence records?',
    ],
    carouselDefaults: {
      agentId: 'contract-intelligence',
      offeringId: 'offering-document-intelligence',
      useCaseId: 'use-case-contract-data',
    },
    hero: {
      badge: 'Contract intelligence',
      body:
        'Turn inconsistent agreements into source-linked structured records, with targeted OCR, material exception review, and full-population reconciliation.',
      ctas: sharedCtas,
      reviewOutputs: [
        'A target schema tied to business decisions',
        'The source, OCR, extraction, and review boundary',
        'Population checks for publish, revise, or hold',
      ],
      reviewTitle: 'What the contract review produces',
      title: 'Extract contract data your operators can trace back to the page.',
    },
    id: 'contract-intelligence',
    outcome:
      'Source-linked contract records with every material conflict routed to a named reviewer.',
    path: '/contract-intelligence/',
    proof: [
      'Uses native text first and applies OCR only where the source requires it',
      'Preserves page-level evidence for every material extracted field',
      'Routes missing, conflicting, and low-confidence values instead of silently publishing them',
      'Reconciles the complete population rather than relying on a clean sample',
    ],
    sectionBody:
      'Start with the fields that drive renewal, obligation, risk, or reporting decisions, then design the evidence and exception path around them.',
    sectionTitle: 'Build the review queue into the data pipeline.',
  },
  {
    agentLabScenarioId: 'account-preparation',
    booking: {
      ctaLabel: 'Book the revenue operations review',
      title: 'Put one revenue operations handoff on the calendar.',
    },
    buyerQuestions: [
      'Which event should trigger a renewal, forecast, territory, or capacity decision?',
      'Which CRM, contract, billing, support, or planning record is authoritative when values conflict?',
      'Who approves ownership, forecast, pricing, and customer-facing changes?',
    ],
    carouselDefaults: {
      agentId: 'revenue-account-prep',
      offeringId: 'offering-production-agent',
      useCaseId: 'use-case-revenue-operations',
    },
    hero: {
      badge: 'Revenue operations',
      body:
        'Replace spreadsheet reconciliation across CRM, planning, billing, support, and reporting with a source-linked workflow that prepares the decision and preserves accountable approval.',
      ctas: sharedCtas,
      reviewOutputs: [
        'A revenue event, decision, and accountable owner',
        'The source hierarchy, calculations, allowed updates, and approval gate',
        'Representative cases for a build, prerequisite, or no-build decision',
      ],
      reviewTitle: 'What the revenue operations review produces',
      title: 'Turn revenue operations handoffs into a governed decision workflow.',
    },
    id: 'revenue-operations',
    outcome:
      'A source-linked revenue decision with an explicit owner, accepted updates, and unresolved conflicts held for review.',
    path: '/revenue-operations/',
    proof: [
      'Maps opportunity, contract, usage, billing, support, planning, and reporting context needed for the decision',
      'Defines a source hierarchy for conflicting dates, amounts, ownership, stage, and forecast inputs',
      'Prepares recommendations before any CRM, plan, forecast, or customer-facing action',
      'Tests new, renewal, incomplete, conflicting, override, and rejected cases before release',
    ],
    sectionBody:
      'Start with one forecast, renewal, territory, or capacity handoff that still depends on spreadsheet reconciliation and manual follow-up.',
    sectionTitle: 'Make the revenue decision traceable before automating the update.',
  },
  {
    agentLabScenarioId: 'release-evaluation',
    booking: {
      ctaLabel: 'Book the agent evaluation review',
      title: 'Put one agent release decision on the calendar.',
    },
    buyerQuestions: [
      'Which representative cases define an acceptable release?',
      'Which intermediate decisions and tool calls need scoring?',
      'Who owns thresholds, exceptions, rollback, and the next release?',
    ],
    carouselDefaults: {
      agentId: 'agent-release-watchdog',
      offeringId: 'offering-agent-operations',
      useCaseId: 'use-case-agent-release',
    },
    hero: {
      badge: 'Agent evaluation and operations',
      body:
        'Turn traces, failures, and representative cases into a repeatable release gate with named ownership and an explicit rollback path.',
      ctas: sharedCtas,
      reviewOutputs: [
        'A failure taxonomy and representative case set',
        'Deterministic and reviewed scoring at the right steps',
        'A ship, hold, remediate, or rollback decision',
      ],
      reviewTitle: 'What the evaluation review produces',
      title: 'Know why an agent release is safer, not just whether the demo passed.',
    },
    id: 'agent-evaluation',
    outcome:
      'A release decision backed by versioned cases, step-level traces, regression evidence, and rollback triggers.',
    path: '/agent-evaluation/',
    proof: [
      'Scores the final result and the intermediate retrieval, reasoning, and tool steps that produced it',
      'Combines deterministic checks with calibrated domain review where judgment is required',
      'Promotes production failures into the regression set and assigns an exception owner',
      'Keeps release thresholds, deployment holds, and rollback authority explicit',
    ],
    sectionBody:
      'Start with the decision a release owner must make, then collect only the traces and tests that make that decision defensible.',
    sectionTitle: 'Make evaluation part of the operating system.',
  },
] as const satisfies readonly LandingContent[]

function normalizePathname(pathname: string) {
  const routePath = pathname
    .split('?')[0]
    .split('#')[0]
    .replace(/\/index\.html$/i, '/')
  const routeKey = routePath.replace(/^\/+|\/+$/g, '')

  return routeKey ? `/${routeKey}/` : '/'
}

export function landingForPath(pathname: string) {
  const normalized = normalizePathname(pathname)
  return landingPages.find(({ path }) => path === normalized)
}
