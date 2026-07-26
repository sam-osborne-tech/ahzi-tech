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

// Every workflow diagram runs through the same five stages in the same order,
// so a stage kind is derived from its position instead of repeated per workflow.
export const flowStageKinds = [
  'trigger',
  'context',
  'work',
  'checkpoint',
  'outcome',
] as const

export type FlowStageKind = (typeof flowStageKinds)[number]

export type FlowStageContent = {
  detail: string
  label: string
  proof: string
}

export type BuildPhaseContent = {
  ahzi: string
  client: string
  id: string
  output: string
  title: string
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
    label: 'See the build steps',
    target: '#build-plan',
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

export const siteContent = {
  // One spine a first-time reader can follow in order: what a run is, the
  // workflows it runs, what you can buy, the evidence behind it, how to start.
  narrativeOrder: [
    'top',
    'build-plan',
    'workflows',
    'offerings',
    'proof',
    'schedule',
    'contact',
  ],
  nav: [
    { label: 'The build', target: '#build-plan' },
    { label: 'Workflows', target: '#workflows' },
    { label: 'Offerings', target: '#offerings' },
    { label: 'Proof', target: '#proof' },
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
  build: {
    heading: {
      badge: 'The build',
      body:
        'Four steps, run in order. You bring the workflow and hold the decisions; Ahzi builds the agent, its controls, and the evidence around it.',
      title: 'From one named workflow to a system your team operates.',
    },
    phases: [
      {
        ahzi: 'Trace one workflow from its trigger to the decision it ends in.',
        client: 'Name the workflow owner and open representative records.',
        id: 'build-scope',
        output: 'A written boundary: the trigger, the records, the allowed actions.',
        title: 'Scope one workflow',
      },
      {
        ahzi: 'Test the assumption most likely to break before any build starts.',
        client: 'Confirm which actions need approval and which stay forbidden.',
        id: 'build-prove',
        output: 'A build, fix-a-prerequisite, or stop decision with its evidence.',
        title: 'Prove the risky part',
      },
      {
        ahzi: 'Build the agent, its tools, the approval gate, and the exception route.',
        client: 'Review the approval interface and sign off on the action list.',
        id: 'build-agent',
        output: 'A working agent inside the boundary, with every action traced.',
        title: 'Build the agent and its controls',
      },
      {
        ahzi: 'Wire the evaluation cases, release gate, runbook, and rollback path.',
        client: 'Take ownership of thresholds, exceptions, and the release call.',
        id: 'build-handover',
        output: 'Your engineers run it, extend it, and decide when it ships.',
        title: 'Hand over the operating system',
      },
    ] satisfies readonly BuildPhaseContent[],
    roleLabels: {
      ahzi: 'Ahzi builds',
      client: 'You provide',
      output: 'You end up with',
    },
  },
  // One canonical shape, shown once. Every workflow below runs these stages in
  // this order, which is why each workflow lists only its own concrete steps.
  flowStages: [
    {
      detail: 'A named business event starts the run.',
      label: 'Trigger',
      proof: 'Event source',
    },
    {
      detail: 'The agent reads only the records you approved.',
      label: 'Context',
      proof: 'Source links',
    },
    {
      detail: 'Scoped tools assemble the proposed change.',
      label: 'Tool work',
      proof: 'Step trace',
    },
    {
      detail: 'A named owner approves anything consequential.',
      label: 'Checkpoint',
      proof: 'Approver identity',
    },
    {
      detail: 'The write, evidence, and exception route land together.',
      label: 'Outcome',
      proof: 'Audit record',
    },
  ] satisfies readonly FlowStageContent[],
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
  useCases: {
    heading: {
      badge: 'Workflow walkthroughs',
      body: 'Each one lists its own steps, its controls, and the evidence it leaves.',
      title: 'Run these workflows from event to accountable action.',
    },
    stagesNote: 'Every workflow below runs the same five stages in this order.',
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
      badge: 'Start the conversation',
      body:
        'Book a live 30-minute review, or send the workflow context first. Both paths start with the owner, system, bottleneck, and decision boundary.',
      title: 'Bring one real workflow. Choose how to start.',
    },
    logistics: [
      '30 minutes on Google Meet',
      'Weekday availability in Eastern Time',
      'At least 24 hours of notice',
      'No sales deck required',
    ],
  },
  conversion: {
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
