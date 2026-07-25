export type CallToActionContent = {
  label: string
  target: string
}

export type SectionHeadingContent = {
  badge: string
  body: string
  title: string
}

export type HeroContent = {
  alternateTitles?: readonly string[]
  badge: string
  body: string
  ctas: readonly CallToActionContent[]
  reviewOutputs: readonly string[]
  reviewTitle: string
  title: string
}

export type PlatformContent = {
  accent: string
  focus: string
  initials?: string
  logo:
    | 'anthropic'
    | 'aws'
    | 'gemini'
    | 'meta'
    | 'microsoft'
    | 'mistral'
    | 'openai'
    | 'perplexity'
    | 'salesforce'
    | 'wordmark'
  name: string
}

export type OfferingContent = {
  controls: string
  cta: CallToActionContent
  deliverables: readonly string[]
  forWho: string
  id: string
  label: string
  nextDecision: string
  problem: string
  summary: string
  systems: string
  title: string
  work: string
}

export type AgentBusinessFunction =
  | 'Data'
  | 'Legal'
  | 'Operations'
  | 'Product'
  | 'Revenue'
  | 'Service'

export type AgentPatternContent = {
  actions: string
  businessFunction: AgentBusinessFunction
  evidence: string
  humanGate: string
  id: string
  outcome: string
  readsFrom: string
  title: string
  trigger: string
  writes: string
}

export type AgentLabScenarioContent = {
  action: string
  evaluation: string
  id: string
  label: string
  plan: readonly string[]
  reads: readonly string[]
  risk: 'controlled' | 'low'
  riskReason: string
  summary: string
  trigger: string
  write: string
}

export type UseCaseContent = {
  agentBehavior: string
  decisionEvidence: string
  exceptionPath: string
  flow: readonly string[]
  humanControls: string
  id: string
  label: string
  summary: string
  startingState: string
  systemMap: string
  title: string
}

const callsToAction = {
  heroPrimary: {
    label: 'Book a workflow review',
    target: '#schedule',
  },
  heroSecondary: {
    label: 'Open the Agent Lab',
    target: '#agent-lab',
  },
  engagement: {
    label: 'Check workflow readiness',
    target: '#readiness',
  },
  footer: {
    label: 'Book a workflow review',
    target: '#schedule',
  },
} as const satisfies Record<string, CallToActionContent>

const platforms = [
  {
    accent: '#74aa9c',
    focus: 'Assistants, tool use, model adaptation, and evaluation',
    logo: 'openai',
    name: 'OpenAI',
  },
  {
    accent: '#d4b896',
    focus: 'Knowledge work, review loops, coding agents, and governed actions',
    logo: 'anthropic',
    name: 'Anthropic',
  },
  {
    accent: '#00a1e0',
    focus: 'CRM context, service handoffs, agent actions, and record updates',
    logo: 'salesforce',
    name: 'Salesforce Agentforce',
  },
  {
    accent: '#8e75b2',
    focus: 'Workspace context, multimodal models, search, and operations support',
    logo: 'gemini',
    name: 'Google Gemini',
  },
  {
    accent: '#f25022',
    focus: 'Business copilots, Microsoft application context, and team workflows',
    logo: 'microsoft',
    name: 'Microsoft Copilot',
  },
  {
    accent: '#ff9900',
    focus: 'Cloud deployment, model access, security boundaries, and data services',
    logo: 'aws',
    name: 'AWS Bedrock',
  },
  {
    accent: '#0668e1',
    focus: 'Open-model strategy, adaptation, and private deployment paths',
    logo: 'meta',
    name: 'Meta Llama',
  },
  {
    accent: '#fa520f',
    focus: 'Efficient models, agent workflows, and private deployment',
    logo: 'mistral',
    name: 'Mistral AI',
  },
  {
    accent: '#39594d',
    focus: 'Retrieval, reranking, and enterprise knowledge systems',
    initials: 'co',
    logo: 'wordmark',
    name: 'Cohere',
  },
  {
    accent: '#20b8a7',
    focus: 'Research workflows, search, and sourced answer surfaces',
    logo: 'perplexity',
    name: 'Perplexity',
  },
] as const satisfies readonly PlatformContent[]

const offerings = [
  {
    controls:
      'The workflow owner approves the boundary, names forbidden actions, and signs the build or no-build decision.',
    cta: {
      label: 'Explore the workflow selection review',
      target: '/workflow-rescue/',
    },
    deliverables: [
      'Candidate workflow map with a named trigger and owner',
      'System, data, permission, and exception boundary',
      'Representative evaluation plan and first release decision',
    ],
    forWho:
      'Operations, product, or CRM owners choosing where an agent should enter a real process.',
    id: 'offering-workflow-selection',
    label: 'Select',
    nextDecision:
      'Choose a production build, fix a prerequisite, or stop before spending on implementation.',
    problem:
      'The team has AI ideas but lacks the context, risk boundary, and accountable operator needed to choose one.',
    summary:
      'Choose a workflow with a clear owner, boundary, and release decision.',
    systems:
      'The review stays read-only across representative records and process artifacts.',
    title: 'Workflow Selection Review',
    work:
      'Ahzi traces one process from trigger to decision, tests the riskiest assumption, and defines the smallest useful agent boundary.',
  },
  {
    controls:
      'Action-level approvals, purpose-specific permissions, exception ownership, a release gate, and a documented stop path stay explicit.',
    cta: {
      label: 'Explore the Salesforce delivery path',
      target: '/salesforce-service/',
    },
    deliverables: [
      'Working agent with scoped tools and system connectors',
      'Tool and permission catalog plus approval interface',
      'Evaluation cases, deployment checks, operating runbook, and rollback path',
    ],
    forWho:
      'Leaders implementing a production AI transformation or custom system across Salesforce and the surrounding stack.',
    id: 'offering-production-agent',
    label: 'Build',
    nextDecision:
      'Approve a bounded release, hold for remediation, or keep the agent in supervised operation.',
    problem:
      'The AI initiative spans product code, records, APIs, data, and cloud infrastructure, but no one owns the complete operating path.',
    summary:
      'Implement one production agent or custom system with the controls and evidence required for release.',
    systems:
      'Salesforce or another CRM, product code, APIs, data services, cloud infrastructure, approved knowledge, and workflow queues.',
    title: 'Production AI Engineering',
    work:
      'Ahzi owns the end-to-end implementation across custom software, context assembly, tools, permissions, action paths, evaluation, deployment, and rollback.',
  },
  {
    controls:
      'Domain owners define material fields, adjudicate low-confidence records, and approve any publish or downstream update.',
    cta: {
      label: 'Explore the document intelligence path',
      target: '/contract-intelligence/',
    },
    deliverables: [
      'Target schema and source-linked extraction pipeline',
      'Review queue for missing, conflicting, or low-confidence fields',
      'Population reconciliation and publication evidence',
    ],
    forWho:
      'Legal, finance, and operations teams turning contracts, forms, or case files into structured records.',
    id: 'offering-document-intelligence',
    label: 'Extract',
    nextDecision:
      'Publish the structured data, revise the schema or checks, or hold the affected records for review.',
    problem:
      'Critical terms are trapped in inconsistent documents, and spot checks leave the full export unverified.',
    summary:
      'Turn documents into source-linked records with a review queue and population checks.',
    systems:
      'Document repository, native or selected OCR, extraction model, staging tables, exception queue, and audit store.',
    title: 'Document Intelligence System',
    work:
      'Ahzi builds ingestion, OCR, field extraction, normalization, source linking, exception routing, and deterministic population checks.',
  },
  {
    controls:
      'The customer owns the approved corpus, business structure, evaluation set, release thresholds, and every exportable artifact defined in scope.',
    cta: {
      label: 'Explore the business AI harness',
      target: '/business-ai-harness/',
    },
    deliverables: [
      'Versioned agent harness with retrieval, memory, tools, and trace capture',
      'Business ontology, memory schema, and model adaptation recipe',
      'Exportable checkpoints, adapters, or model weights when the selected license and runtime permit ownership',
    ],
    forWho:
      'Teams that need business-specific behavior, controlled memory, and portable AI assets instead of another isolated prompt.',
    id: 'offering-embedded-copilot',
    label: 'Own',
    nextDecision:
      'Deploy the business-owned harness on the selected runtime, export eligible checkpoints or adapters, or hold the model change until evaluation clears the release gate.',
    problem:
      'Business rules, examples, and operating context are scattered across prompts, documents, and individual knowledge, while behavior remains hard to reproduce.',
    summary:
      'Turn business knowledge and operating rules into a versioned AI system with controlled memory that your team can evaluate, deploy, and extend.',
    systems:
      'Approved domain corpus, business ontology, retrieval and memory stores, base model or owned checkpoint runtime, tools, evaluation data, and deployment controls.',
    title: 'Business-Specific AI Harness',
    work:
      'Ahzi structures the business ontology, retrieval and memory layers, and, where justified, a separately evaluated fine-tuning or model-weight adaptation path, tool harness, evaluation suite, and deployment interface.',
  },
  {
    controls:
      'Domain reviewers calibrate scoring, own release thresholds, inspect flagged traces, and authorize rollback or expansion.',
    cta: {
      label: 'Explore agentic engineering training',
      target: '/agentic-engineering-training/',
    },
    deliverables: [
      'Trace schema and failure taxonomy',
      'Versioned evaluation dataset with deterministic and judged checks',
      'Release gate, operating runbook, and hands-on agentic engineering workshop using the team’s system',
    ],
    forWho:
      'Teams with an existing agent or AI feature that need a dependable quality loop and engineers who can operate and extend it.',
    id: 'offering-agent-operations',
    label: 'Operate',
    nextDecision:
      'Ship the candidate, hold the release, or prioritize the failure class that needs another build cycle.',
    problem:
      'A completed run lacks proof for the tool choice, intermediate decisions, and final action.',
    summary:
      'Turn traces and failures into a release system the engineering team can operate and extend.',
    systems:
      'Existing agent runtime, traces, evaluation data, CI or release workflow, human review queue, and production telemetry.',
    title: 'Agent Operations and Engineering Training',
    work:
      'Ahzi instruments the run, builds the case set and rubric, connects failures to regression tests, and trains the team on the harness, release gate, incident path, and next build cycle.',
  },
] as const satisfies readonly OfferingContent[]

const agentPatterns = [
  {
    actions:
      'Detect missing fields, retrieve account context, classify the request, draft clarifying questions, and select an allowed queue.',
    businessFunction: 'Service',
    evidence:
      'Case source links, classification rationale, approval identity, reconciled record changes, and exception status.',
    humanGate:
      'A service owner approves queue changes or customer-facing language and owns ambiguous entitlement decisions.',
    id: 'crm-service-triage',
    outcome:
      'Complete service context, an owned route, and a governed CRM update.',
    readsFrom:
      'CRM case and account records, entitlement data, approved support policy, and queue capacity.',
    title: 'CRM service triage agent',
    trigger:
      'A new case, message, or intake record arrives with missing routing information.',
    writes:
      'Propose or apply accepted case fields, create a follow-up task, and route the record through an approved CRM action.',
  },
  {
    actions:
      'Assemble job context, verify coverage and parts, compare schedule capacity, propose a technician and time window, and isolate conflicts.',
    businessFunction: 'Operations',
    evidence:
      'Work-order source links, entitlement and parts checks, schedule snapshot, dispatch approval, accepted updates, and exception status.',
    humanGate:
      'A field operations owner approves assignments and customer commitments, resolves parts or coverage conflicts, and can cancel the plan.',
    id: 'field-service-dispatch',
    outcome:
      'A dispatch-ready work order with owned exceptions and governed system updates.',
    readsFrom:
      'CRM customer and site records, field service work orders, asset history, entitlement, parts inventory, technician skills, and schedule capacity.',
    title: 'Field service dispatch agent',
    trigger:
      'A work order is created, reprioritized, rescheduled, or blocked before dispatch.',
    writes:
      'Stage an approved assignment, schedule, work-order note, and customer update while routing unresolved constraints to operations.',
  },
  {
    actions:
      'Validate completeness, normalize fields, match records, request missing items, and assemble the next-step packet.',
    businessFunction: 'Operations',
    evidence:
      'Requirement checklist, source references, missing-item log, approval state, and downstream handoff record.',
    humanGate:
      'An onboarding owner clears identity, eligibility, policy exceptions, and any step that creates external access.',
    id: 'intake-onboarding',
    outcome:
      'A complete onboarding decision, review packet, and owned handoff.',
    readsFrom:
      'Submitted forms, CRM or case records, document repository, eligibility rules, and internal checklists.',
    title: 'Intake and onboarding agent',
    trigger:
      'A prospect, customer, vendor, or employee submits the first intake package.',
    writes:
      'Update staging fields, open approved tasks, and prepare the accepted onboarding record for the system of record.',
  },
  {
    actions:
      'Run OCR when needed, identify target clauses, normalize values, compare related terms, and route uncertainty.',
    businessFunction: 'Legal',
    evidence:
      'Field-level source citations, extraction status, conflict flags, reviewer decisions, and population reconciliation.',
    humanGate:
      'A domain reviewer adjudicates material clauses, conflicting dates, missing pages, and final publication.',
    id: 'contract-intelligence',
    outcome:
      'Source-linked contract records with every conflict routed for review.',
    readsFrom:
      'Agreement files, OCR output, approved clause definitions, target schema, and reference examples.',
    title: 'Contract intelligence agent',
    trigger:
      'An agreement is uploaded, renewed, or selected for a structured contract inventory.',
    writes:
      'Write source-linked fields to staging, create exception items, and publish only the reviewer-approved record.',
  },
  {
    actions:
      'Reconcile account signals, surface recent changes, identify missing context, and draft grounded preparation notes.',
    businessFunction: 'Revenue',
    evidence:
      'Source-linked brief, stale-data warnings, unresolved questions, action approvals, and CRM activity record.',
    humanGate:
      'The account owner approves outreach, forecast changes, opportunity edits, and any external communication.',
    id: 'revenue-account-prep',
    outcome:
      'A source-linked account brief, open questions, and approved next steps.',
    readsFrom:
      'Account, contact, opportunity, activity, support, and approved product or market context.',
    title: 'Revenue and account preparation agent',
    trigger:
      'An account review, renewal discussion, pipeline inspection, or customer meeting is scheduled.',
    writes:
      'Publish an internal brief, propose CRM follow-ups, and create accepted owner tasks.',
  },
  {
    actions:
      'Retrieve authoritative sources, reconcile conflicts, produce a cited answer, and plan an allowed tool call.',
    businessFunction: 'Product',
    evidence:
      'Cited answer, retrieved-source list, tool trace, user feedback, policy outcome, and escalation record.',
    humanGate:
      'Subject owners approve restricted answers and consequential tools, while users can edit, reject, or escalate every recommendation.',
    id: 'knowledge-operations-copilot',
    outcome:
      'A cited operating answer with authorized next actions and an escalation path.',
    readsFrom:
      'Approved knowledge, operational records, internal APIs, access policy, and current user context.',
    title: 'Internal knowledge and operations copilot',
    trigger:
      'A user asks a supported operational question or requests help completing an internal task.',
    writes:
      'Draft or execute an approved internal action, attach evidence, and route unsupported requests to the right queue.',
  },
  {
    actions:
      'Compare sources, classify the defect, calculate the safe correction set, and isolate ambiguous records.',
    businessFunction: 'Data',
    evidence:
      'Before and after values, source hierarchy, validation output, approver identity, and rollback reference.',
    humanGate:
      'A data steward approves merges, ownership changes, destructive edits, and corrections that lack a single authoritative source.',
    id: 'crm-data-quality',
    outcome:
      'A governed correction set with source conflicts and rollback evidence.',
    readsFrom:
      'CRM records, duplicate candidates, ownership rules, validation policy, and approved reference systems.',
    title: 'CRM data-quality and governed action agent',
    trigger:
      'A record fails validation, a duplicate cluster appears, or an owner requests a quality review.',
    writes:
      'Stage approved field updates, merge or route records through existing controls, and record a reversible change set.',
  },
  {
    actions:
      'Run representative scenarios, score final and intermediate steps, compare versions, and classify regressions.',
    businessFunction: 'Product',
    evidence:
      'Version comparison, failed-case trace, scorer output, reviewer annotation, release result, and rollback trigger.',
    humanGate:
      'Product and domain owners calibrate the rubric, accept threshold changes, and make the final release decision.',
    id: 'agent-release-watchdog',
    outcome:
      'A release decision backed by repeatable cases, traces, and rollback triggers.',
    readsFrom:
      'Agent traces, evaluation datasets, release candidates, production feedback, and incident policy.',
    title: 'Agent evaluation and release watchdog',
    trigger:
      'A prompt, model, tool, retrieval source, or orchestration change creates a new release candidate.',
    writes:
      'Publish the release report, add approved failures to the regression set, and hold or clear the deployment gate.',
  },
] as const satisfies readonly AgentPatternContent[]

const agentLabScenarios = [
  {
    action:
      'Propose a queue, case category, and clarifying questions through the allowed service tools.',
    evaluation:
      'Verify required context, allowed action scope, accepted field changes, and a complete trace.',
    id: 'service-triage',
    label: 'Service triage',
    plan: [
      'Complete the missing service context from recorded entitlement data.',
      'Classify the request, propose the route, and prepare a reversible CRM update.',
    ],
    reads: [
      'Sample Salesforce Case and Account',
      'Sample entitlement record',
      'Approved service routing policy',
      'Current queue ownership',
    ],
    risk: 'controlled',
    riskReason:
      'The run proposes a customer-record update, so the write requires an accountable service owner.',
    summary:
      'A service request arrives with an unclear category and missing entitlement context.',
    trigger: 'Sample case received from a web intake channel.',
    write:
      'Update the sample case after approval, then record the before and after values.',
  },
  {
    action:
      'Prepare a technician, time window, parts plan, and allowed updates through the field service tools.',
    evaluation:
      'Verify source coverage, schedule and parts constraints, approval ownership, accepted updates, and trace completeness.',
    id: 'field-service-dispatch',
    label: 'Field dispatch',
    plan: [
      'Reconcile the work order with site, asset, entitlement, parts, and schedule context.',
      'Propose a dispatch plan and separate routine updates from customer or assignment commitments.',
    ],
    reads: [
      'Sample field service work order',
      'Sample customer, site, and asset records',
      'Sample parts and technician capacity',
      'Approved dispatch and entitlement policy',
    ],
    risk: 'controlled',
    riskReason:
      'The run can change an assignment or customer commitment, so the field operations owner must approve the dispatch plan.',
    summary:
      'A work order needs a technician and time window, but parts, coverage, and schedule context sit across separate systems.',
    trigger:
      'Sample work order submitted for dispatch preparation.',
    write:
      'Apply the approved sample assignment and notes, then record accepted values and unresolved exceptions.',
  },
  {
    action:
      'Extract the target terms, compare related dates, and send conflicts to the document exception queue.',
    evaluation:
      'Check every required field, source citation, exception rule, and the full sample population manifest.',
    id: 'contract-extraction',
    label: 'Contract extraction',
    plan: [
      'Run OCR only where the source lacks usable text and preserve page references.',
      'Normalize the requested clauses, isolate conflicts, and stage the result for review.',
    ],
    reads: [
      'Sample agreement pages',
      'Target contract schema',
      'Approved clause definitions',
      'Reference extraction cases',
    ],
    risk: 'controlled',
    riskReason:
      'Conflicting renewal language affects publication, so a domain reviewer must adjudicate the staged record.',
    summary:
      'A newly uploaded agreement contains inconsistent renewal and notice language.',
    trigger: 'Sample agreement added to the document intake folder.',
    write:
      'Publish approved structured terms or keep the record in the exception queue.',
  },
  {
    action:
      'Assemble a source-linked account brief and propose internal preparation tasks.',
    evaluation:
      'Check citation coverage, stale-record warnings, unsupported inferences, and trace completeness.',
    id: 'account-preparation',
    label: 'Account preparation',
    plan: [
      'Reconcile current account, opportunity, activity, and support context.',
      'Create an internal brief that separates known facts from unanswered questions.',
    ],
    reads: [
      'Sample CRM account and opportunity',
      'Sample activity history',
      'Sample support summary',
      'Approved product knowledge',
    ],
    risk: 'low',
    riskReason:
      'The output is an internal, source-linked brief. Customer records and communications stay unchanged.',
    summary:
      'An account owner needs a grounded briefing before an internal pipeline review.',
    trigger: 'Sample account review requested by the opportunity owner.',
    write:
      'Save the sample internal brief and proposed tasks. Keep source CRM records unchanged.',
  },
  {
    action:
      'Assemble approved business context, controlled memory, and allowed tools through the versioned harness.',
    evaluation:
      'Compare the baseline and candidate across representative tasks, source use, memory behavior, tool constraints, and artifact ownership.',
    id: 'business-harness',
    label: 'Business AI harness',
    plan: [
      'Map the request to the approved business ontology and retrieve only the permitted context.',
      'Apply the memory policy, prepare an allowed tool plan, and capture the complete trace for evaluation.',
    ],
    reads: [
      'Sample approved domain corpus',
      'Sample business ontology',
      'Versioned controlled-memory schema',
      'Allowed tool and artifact catalog',
    ],
    risk: 'controlled',
    riskReason:
      'The run can update controlled memory or call a business tool, so the system owner must approve the proposed action.',
    summary:
      'A team needs repeatable business-specific behavior across approved knowledge, memory, and tools.',
    trigger:
      'Sample business task submitted to the versioned harness.',
    write:
      'Store the approved result, trace, and memory update, then attach the evaluation outcome to the candidate version.',
  },
  {
    action:
      'Compare versions, isolate regressions, and prepare a ship, hold, remediate, or rollback decision.',
    evaluation:
      'Verify case coverage, threshold ownership, trace completeness, regression evidence, and rollback triggers.',
    id: 'release-evaluation',
    label: 'Release evaluation',
    plan: [
      'Run the candidate and baseline across the approved regression set.',
      'Score final answers, retrieval, tool calls, approvals, and exception handling.',
    ],
    reads: [
      'Versioned representative cases',
      'Step-level execution traces',
      'Deterministic scorer output',
      'Domain reviewer annotations',
    ],
    risk: 'controlled',
    riskReason:
      'The run can change deployment state, so the release owner must approve the ship, hold, or rollback decision.',
    summary:
      'A prompt, model, tool, or retrieval change is ready for a release decision.',
    trigger:
      'Sample agent release candidate submitted with its representative case set.',
    write:
      'Record the decision, freeze or promote the candidate, and attach failed cases to the next remediation cycle.',
  },
] as const satisfies readonly AgentLabScenarioContent[]

export const siteContent = {
  narrativeOrder: [
    'top',
    'proof',
    'agent-lab',
    'offerings',
    'agent-catalog',
    'use-cases',
    'engagement',
    'readiness',
    'schedule',
    'contact',
  ],
  nav: [
    { label: 'Proof', target: '#proof' },
    { label: 'Agent Lab', target: '#agent-lab' },
    { label: 'Offerings', target: '#offerings' },
    { label: 'Workflow paths', target: '#use-cases' },
    { label: 'Check fit', target: '#readiness' },
    { label: 'Book a review', target: '#schedule' },
  ],
  hero: {
    alternateTitles: [
      'Build the agent around the workflow your team already owns.',
      'Connect the records, approvals, and exceptions behind the decision.',
      'Move from an agent demo to a governed workflow your team can run.',
      'Make every agent action traceable to its source, policy, and owner.',
      'Test the riskiest boundary before you fund the full build.',
    ],
    badge: 'Forward-deployed AI systems',
    body:
      'Ahzi maps the system boundary, builds the agent and its tools, and leaves behind the tests, approval path, and runbook needed for a release decision.',
    ctas: [callsToAction.heroPrimary, callsToAction.heroSecondary],
    reviewOutputs: [
      'A named trigger, owner, and exception path',
      'The records, tools, and writes inside the boundary',
      'Evidence for a build, prerequisite, or no-build decision',
    ],
    reviewTitle: 'What the first review produces',
    title:
      'Turn one manual workflow into an agent your team can inspect, approve, and operate.',
  },
  agentLab: {
    heading: {
      badge: 'Agent Lab',
      body: 'Choose an agent. Set the approval policy. Run the trace.',
      title: 'Trace the workflow from trigger to proof.',
    },
    policies: [
      {
        body:
          'Every proposed write pauses for a named reviewer before the run can continue.',
        id: 'review-every-action',
        label: 'Approve every write',
      },
      {
        body:
          'Low-risk internal outputs continue when all policy checks pass. Controlled actions still stop for review.',
        id: 'bounded-autonomy',
        label: 'Autonomy within policy',
      },
    ] as const,
    scenarios: agentLabScenarios,
  },
  offerings: {
    heading: {
      badge: 'Core offerings',
      body:
        'Senior AI engineering for production agents and custom development, grounded in two decades of Salesforce and cross-stack delivery. Ahzi builds custom harnesses and business-specific model systems, then trains your team to evaluate, release, and extend them.',
      title: 'AI transformation from system design through team ownership.',
    },
    items: offerings,
  },
  platforms: {
    body:
      'Examples of model, CRM, cloud, and open-model systems that connect through versioned interfaces inside a customer-owned harness.',
    disclaimer:
      'Names and logos identify integration targets, not sponsorship, certification, reseller status, or formal partnerships. Scope and implementation depth depend on project requirements.',
    heading: 'Platform integration options',
    items: platforms,
  },
  agentCatalog: {
    filters: ['All', 'Service', 'Operations', 'Legal', 'Revenue', 'Product', 'Data'] as const,
    heading: {
      badge: 'Agents we build',
      body:
        'Filter by function, then browse each agent by trigger, reads, actions, writes, human gate, and proof.',
      title: 'Start with an owned business event.',
    },
    items: agentPatterns,
  },
  useCases: {
    heading: {
      badge: 'Workflow walkthroughs',
      body:
        'Browse each path from its source systems through controls, exceptions, and proof.',
      title: 'Run these workflows from event to accountable action.',
    },
    items: [
      {
        agentBehavior:
          'The agent completes permitted context, classifies the request, proposes a route, drafts follow-up questions, and calls only the actions assigned to this workflow.',
        decisionEvidence:
          'Representative intake cases, permission tests, accepted and rejected approval paths, before-and-after reconciliation, and exception ownership support the release decision.',
        exceptionPath:
          'Missing entitlement, conflicting account state, or an unsupported request stops the write and opens a service-owner review item with source context attached.',
        flow: [
          'Intake event',
          'CRM context assembly',
          'Policy and ownership check',
          'Human-approved record action',
          'Reconciliation and audit',
        ],
        humanControls:
          'The service owner defines eligible queues and writes, approves customer-record changes, edits proposed language, and can stop or reroute the run.',
        id: 'use-case-service-triage',
        label: 'Salesforce and CRM intake',
        summary:
          'Complete missing case context, route the work, and govern the CRM update.',
        startingState:
          'Requests arrive with incomplete details, forcing the service team to search account history before it can classify or assign the work.',
        systemMap:
          'Intake channel to CRM case and account to entitlement and routing policy to service queue, with an approval record and audit store alongside the write.',
        title: 'A supervised service triage path',
      },
      {
        agentBehavior:
          'The agent assembles the work-order context, checks entitlement and parts constraints, proposes a dispatch plan, and stages only the permitted updates.',
        decisionEvidence:
          'Representative routine, urgent, incomplete, rescheduled, and rejected jobs, plus schedule checks, accepted updates, and exception ownership support release.',
        exceptionPath:
          'Missing parts, conflicting asset records, coverage gaps, or a customer constraint stops the update and opens an operations review with source context.',
        flow: [
          'Work-order event',
          'Site, asset, and entitlement context',
          'Parts and schedule check',
          'Dispatch owner approval',
          'System updates and reconciliation',
        ],
        humanControls:
          'The field service owner defines eligible assignments and updates, approves customer commitments, resolves exceptions, and can cancel or reroute the plan.',
        id: 'use-case-field-service',
        label: 'Field service dispatch',
        summary:
          'Prepare a dispatch decision across service systems while keeping commitments and exceptions owned.',
        startingState:
          'Dispatchers reconcile work orders, customer context, asset history, parts, and schedules across systems before they can commit the next action.',
        systemMap:
          'Intake and CRM to field service records, entitlement, inventory, and scheduling to an approved dispatch action, with exception and audit records beside each update.',
        title: 'An owned field service dispatch path',
      },
      {
        agentBehavior:
          'The pipeline detects whether OCR is required, extracts the target terms, normalizes values, links every field to its source, and classifies uncertainty.',
        decisionEvidence:
          'A field-level reference set, source coverage, exception tests, record counts, deterministic cross-checks, and the reviewer ledger support publication.',
        exceptionPath:
          'Unreadable pages, absent fields, conflicting clauses, and invalid normalized values enter review before any target record is written.',
        flow: [
          'Document intake',
          'Text and page extraction',
          'Clause normalization',
          'Domain exception review',
          'Population verification and publish',
        ],
        humanControls:
          'Domain owners set the schema and materiality rules, adjudicate flagged fields, approve the export, and can rerun the affected population.',
        id: 'use-case-contract-data',
        label: 'Contracts and document data',
        summary:
          'Extract source-linked contract terms, route conflicts, and verify the full population.',
        startingState:
          'Terms live across inconsistent files, while manual copying and sample review leave the full data population unverified.',
        systemMap:
          'Document repository to native or selected OCR to extraction and normalization to staging and exception queues to a controlled data target and audit store.',
        title: 'A source-linked contract data pipeline',
      },
      {
        agentBehavior:
          'The agent reconciles the approved inputs, identifies source conflicts, prepares the renewal or forecast decision, and stages permitted CRM and planning updates.',
        decisionEvidence:
          'Representative new, renewal, incomplete, override, and rejected cases, source-priority checks, calculation tests, approvals, and reconciliation support release.',
        exceptionPath:
          'Conflicting dates, values, ownership, stage, or customer context holds the recommendation and routes a cited conflict packet to the revenue owner.',
        flow: [
          'Revenue event',
          'CRM, contract, and billing context',
          'Source reconciliation and calculation',
          'Revenue owner decision',
          'Approved updates and audit',
        ],
        humanControls:
          'Revenue operations owns the source hierarchy and calculations, approves forecast and ownership changes, and controls customer-facing follow-up.',
        id: 'use-case-revenue-operations',
        label: 'Revenue operations',
        summary:
          'Replace spreadsheet reconciliation with a source-linked renewal or forecast decision.',
        startingState:
          'Revenue teams copy CRM, contract, billing, support, and planning inputs into spreadsheets before they can resolve a renewal or forecast decision.',
        systemMap:
          'CRM, contract, billing, support, and capacity records to a reconciled decision packet to governed planning and CRM actions, with conflicts held for review.',
        title: 'A source-linked revenue decision path',
      },
      {
        agentBehavior:
          'The copilot retrieves approved context, cites the relevant source, plans an allowed tool call, records intermediate decisions, and surfaces uncertainty.',
        decisionEvidence:
          'Versioned evaluation cases, step-level traces, deterministic checks, calibrated review, override tests, regression results, and an operating plan support rollout.',
        exceptionPath:
          'Restricted topics, missing evidence, unavailable tools, or a failed release scorer produce a safe refusal or owner escalation instead of a partial action.',
        flow: [
          'User intent',
          'Approved retrieval',
          'Tool and policy plan',
          'Owner gate or safe refusal',
          'Release evaluation and feedback',
        ],
        humanControls:
          'Product owners choose the sources and evaluation cases, approve consequential actions, control the feature flag, and own rollback and incident response.',
        id: 'use-case-embedded-copilot',
        label: 'Embedded product and internal copilot',
        summary:
          'Ground the copilot, constrain its tools, and hold every release to an owned gate.',
        startingState:
          'A useful prompt or prototype exists, but the application lacks version comparison, tool constraints, and regression gates.',
        systemMap:
          'Product interface to identity and approved knowledge to model and tool gateway to application action, with tracing, evaluation, and release controls around the path.',
        title: 'An embedded copilot with a release gate',
      },
      {
        agentBehavior:
          'The evaluation runner compares the baseline and candidate, scores final and intermediate steps, classifies regressions, and prepares the release decision.',
        decisionEvidence:
          'Versioned cases, baseline comparison, step-level traces, deterministic checks, calibrated review, regression ownership, and rollback triggers support the gate.',
        exceptionPath:
          'A failed threshold, missing trace, unowned regression, or rollback gap holds the release and creates a remediation item with the failed evidence attached.',
        flow: [
          'Release candidate',
          'Representative case run',
          'Step and result scoring',
          'Release owner decision',
          'Deploy, hold, or rollback record',
        ],
        humanControls:
          'Product and domain owners calibrate the rubric, own threshold changes, approve the release state, and retain rollback authority.',
        id: 'use-case-agent-release',
        label: 'Agent release operations',
        summary:
          'Turn traces and failures into a repeatable ship, hold, remediate, or rollback decision.',
        startingState:
          'A demo appears useful, but the team lacks a versioned case set, comparable traces, owned thresholds, and an explicit rollback decision.',
        systemMap:
          'Release candidate and baseline to representative cases and trace capture to scoring and review queues to the deployment gate and rollback record.',
        title: 'A versioned agent release gate',
      },
    ] satisfies UseCaseContent[],
  },
  proof: {
    claims: [
      {
        body:
          'Ahzi has run contract intelligence across more than 5,000 agreements with population-level verification.',
        context: 'Completed contract intelligence delivery',
        title: 'Contract data at population scale',
      },
      {
        body:
          'Two decades of custom software work, including Salesforce delivery across CRM, applications, APIs, data platforms, and cloud infrastructure, shape how Ahzi connects AI to existing systems.',
        context: 'Salesforce and cross-stack delivery',
        title: 'AI connected to real enterprise systems',
      },
      {
        body:
          'Internal MCP tools, review queues, benchmarks, evaluation runners, and custom agent harnesses run Ahzi operating workflows.',
        context: 'Live Ahzi toolchain',
        title: 'Operator-owned AI tooling',
      },
      {
        body:
          'AI delivery inside a utility-scale enterprise informs the permission, ownership, exception, and release controls used in the build process.',
        context: 'Enterprise operating experience',
        title: 'Enterprise delivery context',
      },
    ],
    controls: [
      'Context boundary: approved sources and purpose-specific access',
      'Action boundary: reversible tools and approval for consequential writes',
      'Quality boundary: representative cases, deterministic checks, and domain review',
      'Operating boundary: trace capture, exception ownership, release gate, and rollback path',
    ],
    heading: {
      badge: 'Relevant delivery experience',
      body:
        'Delivery evidence sits beside the permissions, approvals, evaluation, and rollback path.',
      title: 'Proof from shipped work. Controls for the next build.',
    },
  },
  engagement: {
    cta: callsToAction.engagement,
    heading: {
      badge: 'Engagement path',
      body:
        'Map the trigger, records, actions, owner, and first test in one focused review.',
      title: 'Bring one workflow. Leave with a decision.',
    },
    steps: [
      {
        body:
          'Share the event that starts the work, the current system, representative examples, the owner, and the failure or delay that matters.',
        title: 'Bring the workflow',
      },
      {
        body:
          'Ahzi maps reads, writes, permissions, exceptions, evaluation evidence, and the first assumption worth testing.',
        title: 'Review the boundary',
      },
      {
        body:
          'Leave with a concrete offering, a prerequisite to fix, or a documented stop decision.',
        title: 'Make the buying decision',
      },
    ],
  },
  readiness: {
    heading: {
      badge: 'Workflow readiness check',
      body:
        'Answer five operating questions to see whether a workflow is ready for a focused review or needs a prerequisite first.',
      title: 'Check the workflow before you fund the build.',
    },
  },
  booking: {
    bookingUrl: 'https://calendar.app.google/iZFNmHDbrXwZFbQv5',
    details: [
      {
        body: 'Bring one owned workflow, the system it runs through, and the current bottleneck.',
        title: 'What to bring',
      },
      {
        body: 'Map the trigger, reads, writes, owner, exception path, and first decision.',
        title: 'What we will do',
      },
      {
        body: 'Leave with a build direction, a prerequisite to fix, or a reason to stop.',
        title: 'What you leave with',
      },
    ],
    heading: {
      badge: '30-minute workflow review',
      body:
        'Choose a live slot. The booking form asks for your company, role, workflow, system, and current bottleneck so the conversation starts with context.',
      title: 'Put one real workflow on the calendar.',
    },
    logistics: [
      '30 minutes on Google Meet',
      'Weekday availability in Eastern Time',
      'At least 24 hours of notice',
      'No sales deck required',
    ],
  },
  conversion: {
    formTitle: 'Share the workflow context',
    heading: {
      badge: 'Prefer email',
      body:
        'Name the trigger, system, owner, handoff, and action that needs a stronger control. Your browser prepares an email draft for you to review before sending.',
      title: 'Send the workflow context first.',
    },
  },
  callsToAction: Object.values(callsToAction),
  footer: {
    cta: callsToAction.footer,
    tagline: 'Ahzi // Agents built around owned workflows.',
  },
} as const
