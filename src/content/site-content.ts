import {
  harnessPath,
  harnessPractice,
  salesforcePath,
  salesforcePractice,
  type LandingPractice,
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

export type CompanyContent = {
  file: string
  height: number
  name: string
  product: string
  width: number
}

export type PracticeContent = {
  body: string
  id: string
  link: CallToActionContent
  practice: LandingPractice
  title: string
}

export type StepId = 'hooks' | 'rules' | 'skills' | 'walk'

export type StepContent = {
  body: string
  id: StepId
  title: string
}

const scheduleTarget = '#schedule'
const salesforceTarget = '#salesforce'
const harnessTarget = '#harness'

// Whose technology the team builds with, and what we use of theirs.
const companies = [
  { file: 'amazon', height: 181, name: 'Amazon', product: 'AWS', width: 602 },
  { file: 'google', height: 89, name: 'Google', product: 'Google Cloud', width: 270 },
  { file: 'microsoft', height: 72, name: 'Microsoft', product: 'Azure', width: 338 },
  { file: 'meta', height: 191, name: 'Meta', product: 'React', width: 948 },
  { file: 'apple', height: 1000, name: 'Apple', product: 'Swift', width: 814 },
  { file: 'salesforce', height: 191, name: 'Salesforce', product: 'Apex', width: 273 },
  { file: 'ibm', height: 401, name: 'IBM', product: 'Terraform', width: 1000 },
  { file: 'oracle', height: 30, name: 'Oracle', product: 'Java', width: 231 },
  { file: 'cisco', height: 114, name: 'Cisco', product: 'Splunk', width: 216 },
  { file: 'broadcom', height: 32, name: 'Broadcom', product: 'Spring', width: 231 },
] as const satisfies readonly CompanyContent[]

const practices = [
  {
    body: 'We write the Apex, connect your other systems and run the releases.',
    id: 'salesforce',
    link: { label: 'See Salesforce Development', target: salesforcePath },
    practice: salesforcePractice,
    title: 'Salesforce Development',
  },
  {
    body: 'The rules, skills and hooks around an AI model, so it does your company’s work your way. You own the files.',
    id: 'harness',
    link: { label: 'See Custom AI Harnesses', target: harnessPath },
    practice: harnessPractice,
    title: 'Custom AI Harnesses',
  },
] as const satisfies readonly PracticeContent[]

const steps = [
  {
    body: 'We sit with the people who do the work and ask until every exception has an answer.',
    id: 'walk',
    title: 'Walk the Process',
  },
  {
    body: 'A rule tells the model which procedure applies, and when it does not.',
    id: 'rules',
    title: 'Write the Rules',
  },
  {
    body: 'A skill is the procedure itself, one step after another.',
    id: 'skills',
    title: 'Write the Skills',
  },
  {
    body: 'A hook loads the right record first and stops what nobody has approved.',
    id: 'hooks',
    title: 'Wire the Hooks',
  },
] as const satisfies readonly StepContent[]

export const siteContent = {
  companies: { items: companies, title: 'We Build With Technology From' },
  contact: {
    body: 'Thirty minutes on Google Meet with an engineer. Bring one process or one Salesforce problem.',
    booking: {
      label: 'Pick a Time',
      note: 'Weekdays, Eastern Time.',
      url: 'https://calendar.app.google/iZFNmHDbrXwZFbQv5',
    },
    form: { title: 'Or Write to Us' },
    title: 'Start With One Call',
  },
  footer: { legal: 'Ahzi LLC' },
  hero: {
    cta: { label: 'Book a Call', target: scheduleTarget },
    lede: 'We build in Salesforce. We also build the rules, skills and hooks that make an AI model do your company’s work the way you do it.',
    more: { label: 'See What We Build', target: salesforceTarget },
    title: 'Salesforce Development and Custom AI Harnesses',
  },
  method: { steps, title: 'We Define Every Part of the Process' },
  nav: {
    cta: { label: 'Book a Call', target: scheduleTarget },
    links: [
      { label: 'Salesforce', page: salesforcePath, target: salesforceTarget },
      { label: 'AI Harnesses', page: harnessPath, target: harnessTarget },
      { label: 'Process', practice: harnessPractice, target: '#process' },
      { label: 'Team', practice: salesforcePractice, target: '#team' },
    ] satisfies readonly NavLinkContent[],
  },
  practices: { items: practices, label: 'What We Build' },
  team: {
    body: 'They write everything we deliver: the Salesforce code, the integrations, and every rule, skill and hook.',
    title: 'Top-Tier Engineers From All Over the Globe',
  },
} as const
