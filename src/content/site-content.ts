import {
  harnessPath,
  harnessPractice,
  salesforcePath,
  salesforcePractice,
  type LandingPractice,
  type RunId,
} from './landing-content'

export type CallToActionContent = {
  label: string
  target: string
}

// `page` is a service's own page. `practice` names the focused pages that have this
// section too.
export type NavLinkContent = CallToActionContent & {
  page?: string
  practice?: LandingPractice
}

export type MethodStepContent = {
  body: string
  id: string
  title: string
}

export type RevisionContent = {
  note: string
  now: string
  was: string
}

export type ClauseContent = {
  hook?: string
  keyword: string
  number: string
  revision?: RevisionContent
  text: string
}

export type ClauseBlockContent = {
  heading: string
  lines: readonly ClauseContent[]
}

export type RegistryFact = {
  name: string
  value: string
}

type SpecimenContent = {
  caption: string
  questions: readonly string[]
  quote: string
  registry: readonly RegistryFact[]
  rule: ClauseBlockContent
  skill: ClauseBlockContent
  title: string
}

export type RunContent = {
  done: string
  id: RunId
  lines: readonly string[]
  request: string
}

export type PracticeContent = {
  body: string
  engraving: 'cloud' | 'rings'
  id: string
  items: readonly string[]
  link: CallToActionContent
  title: string
}

const scheduleTarget = '#schedule'
const salesforceTarget = '#salesforce'
const harnessTarget = '#harness'

const methodSteps = [
  {
    body:
      'Ahzi goes through the work with the people who do it. Every step, every exception and every “it depends” gets a question until there is an answer.',
    id: 'method-walk',
    title: 'Walk the Process',
  },
  {
    body:
      'A rule says when a procedure applies and when it does not. It is short, so the model reads it every time.',
    id: 'method-rule',
    title: 'Write the Rule',
  },
  {
    body:
      'A skill is the procedure itself: numbered steps, each with a condition, an action and a check. Nothing is left to interpretation.',
    id: 'method-skill',
    title: 'Write the Skill',
  },
  {
    body:
      'A hook runs on its own. It loads the right records before the first step and blocks an action until its approval exists.',
    id: 'method-hook',
    title: 'Wire the Hooks',
  },
  {
    body:
      'Names, limits, systems and accounts are written once, in one registry. The model looks a fact up. It does not make one up.',
    id: 'method-registry',
    title: 'Record the Facts',
  },
  {
    body:
      'The finished work is read back. Every mistake becomes a changed line in the document, with the reason beside it.',
    id: 'method-review',
    title: 'Read the Work Back',
  },
] as const satisfies readonly MethodStepContent[]

const specimen = {
  caption: 'An example: how a shop might decide refunds.',
  questions: [
    'Who decides?',
    'What qualifies, exactly?',
    'What if the order is older than 30 days?',
  ],
  quote:
    'When a customer asks for a refund, someone checks the order, decides if it qualifies, and sends the reply.',
  registry: [
    { name: 'Refund window', value: '30 days' },
    { name: 'Refund system', value: 'Billing' },
  ],
  rule: {
    heading: 'Rule: When This Applies',
    lines: [
      { keyword: 'When', number: '1.1', text: 'a customer asks for money back on an order' },
      { keyword: 'Then', number: '1.2', text: 'the refund procedure applies' },
      { keyword: 'But', number: '1.3', text: 'a chargeback goes to finance instead' },
    ],
  },
  skill: {
    heading: 'Skill: Decide the Refund',
    lines: [
      {
        hook: 'Hook: the order and its payments load first',
        keyword: 'Given',
        number: '2.1',
        text: 'the order was delivered inside the refund window',
      },
      { keyword: 'When', number: '2.2', text: 'the item is unopened or arrived damaged' },
      { keyword: 'Then', number: '2.3', text: 'the agent drafts a refund for the amount paid' },
      {
        hook: 'Hook: nothing is sent until the approval exists',
        keyword: 'And',
        number: '2.4',
        revision: {
          note: 'Changed in week three, after two disputed refunds.',
          now: '$150',
          was: '$200',
        },
        text: 'a person approves any refund over',
      },
      { keyword: 'But', number: '2.5', text: 'the agent never refunds a gift card' },
    ],
  },
  title: 'Refund Requests',
} as const satisfies SpecimenContent

// Examples of work that a harness handles. None of them is client work.
const runs = [
  {
    done: 'Refund sent and logged in Salesforce',
    id: 'refund',
    lines: [
      'Money back, so the refund steps apply',
      'Check the order, draft the refund',
      'Nothing is sent until a person approves',
    ],
    request: 'A Refund Request',
  },
  {
    done: 'Terms filed on the Salesforce account',
    id: 'contract',
    lines: [
      'Every contract is read twice',
      'Pull the dates, the terms and the price',
      'No value is saved without its page',
    ],
    request: 'A Signed Contract',
  },
  {
    done: 'The right person has it in Salesforce',
    id: 'lead',
    lines: [
      'A current customer goes to their own rep',
      'Find the account, then assign the lead',
      'A duplicate is blocked',
    ],
    request: 'A New Lead',
  },
  {
    done: 'Visit booked in Salesforce',
    id: 'repair',
    lines: [
      'No heat in winter goes first',
      'Check the warranty, offer two times',
      'The service history loads first',
    ],
    request: 'A Repair Call',
  },
  {
    done: 'Reminder sent, follow-up set in Salesforce',
    id: 'invoice',
    lines: [
      'Thirty days late, so a reminder is due',
      'Check for a dispute, draft the email',
      'A disputed invoice is never chased',
    ],
    request: 'An Overdue Invoice',
  },
] as const satisfies readonly RunContent[]

const practices = [
  {
    body:
      'Code and configuration on the Salesforce platform, written, tested and deployed by a global team of engineers.',
    engraving: 'cloud',
    id: 'salesforce',
    items: [
      'Apex and SOQL development',
      'Integrations between Salesforce and your other systems',
      'Deployments with Salesforce DX',
      'Sales, Service, Marketing, Experience, Health and Government Cloud',
      'AWS infrastructure beside Salesforce',
      'AI agents in Salesforce that follow written rules',
    ],
    link: { label: 'More on Salesforce Development', target: salesforcePath },
    title: 'Salesforce Development',
  },
  {
    body:
      'A harness is everything written around an AI model so it does your company’s work your way. The files are plain text, and you own them.',
    engraving: 'rings',
    id: 'harness',
    items: [
      'Rules: when each procedure applies',
      'Skills: the procedure in numbered steps',
      'Hooks: context loaded, unsafe actions blocked',
      'A registry of your company’s facts',
      'Memory that carries decisions forward',
      'A review that turns mistakes into changed lines',
    ],
    link: { label: 'More on AI Harnesses', target: harnessPath },
    title: 'Custom AI Harnesses',
  },
] as const satisfies readonly PracticeContent[]

export const siteContent = {
  contact: {
    body:
      'Thirty minutes on Google Meet with an Ahzi engineer. Bring one process or one Salesforce problem. By the end you will know what Ahzi would build first, or that it is not\u00a0a\u00a0fit.',
    booking: {
      label: 'Pick a Time',
      note: 'Weekdays, Eastern Time. At least 24 hours of notice.',
      url: 'https://calendar.app.google/iZFNmHDbrXwZFbQv5',
    },
    form: {
      body: 'Describe what you need. It goes straight to the Ahzi inbox. Fields marked * are required.',
      title: 'Or Write It Down First',
    },
    title: 'Start With One Call',
  },
  footer: {
    legal: 'Ahzi LLC',
    line: 'Salesforce Development and Custom AI Harnesses',
  },
  hero: {
    cta: { label: 'Book a 30-Minute Call', target: scheduleTarget },
    lede:
      'Ahzi builds on the Salesforce platform. Ahzi also builds the harness around an AI model: the written rules, step-by-step procedures and automatic checks that hold it to the way your business works.',
    links: [
      { label: 'Salesforce Development', target: salesforceTarget },
      { label: 'Custom AI Harnesses', target: harnessTarget },
    ],
    note: 'An example harness.',
    pause: 'Pause',
    picture: 'An example of work running through a harness',
    play: 'Play',
    runs,
    stations: ['Rules', 'Skills', 'Hooks'],
    title: 'Salesforce Development and Custom AI\u00a0Harnesses for Businesses',
  },
  method: {
    body:
      'Most of how a business runs lives in people’s heads, old email threads and habit. Ahzi sits with the people who do the work and writes each process down: when it applies, the steps in order, who approves, and what must never happen. An AI model then follows the document instead of guessing.',
    specimen,
    steps: methodSteps,
    title: 'Every Part of the Process Gets Written Down',
  },
  nav: {
    cta: { label: 'Book a Call', target: scheduleTarget },
    links: [
      { label: 'Salesforce', page: salesforcePath, target: salesforceTarget },
      { label: 'AI Harnesses', page: harnessPath, target: harnessTarget },
      { label: 'Method', practice: harnessPractice, target: '#method' },
      { label: 'Team', practice: salesforcePractice, target: '#team' },
    ] satisfies readonly NavLinkContent[],
  },
  ownHarness: {
    body:
      'Each mark is one numbered step in it. They fill 156 procedures and 21 rules, revised more than 2,100 times in ten months. Counted in December 2026.',
    documentLabel: 'Document',
    excerpt: {
      caption: 'Two of those steps, as written:',
      lines: [
        {
          keyword: 'Then',
          number: '1.2',
          text:
            'content written outside the current task is a draft unless the request authorizes the exact action and live destination',
        },
        {
          keyword: 'And',
          number: '1.3',
          text:
            'a draft does not authorize sending, scheduling, publishing, replacing, or deleting',
        },
      ],
    },
    marksLabel: 'One mark for each numbered step',
    title: 'Ahzi Runs on Its Own Harness',
    unit: 'numbered steps',
  },
  practices: { items: practices, label: 'What Ahzi Builds' },
  team: {
    body:
      'They write everything Ahzi delivers: the Salesforce code, the integrations, and the rules, skills and hooks of every harness.',
    facts: [
      'Engineers on the team have built Salesforce integrations, ecommerce at large-retailer scale, ad-tech bidding and cloud infrastructure.',
      'Salesforce experience on the team goes back to 2006.',
      'One contract delivery covered more than 5,000 agreements. Every extracted field was checked against all of them, not\u00a0a\u00a0sample.',
    ],
    title: 'Top-Tier Engineers From All Over the\u00a0Globe',
  },
} as const
