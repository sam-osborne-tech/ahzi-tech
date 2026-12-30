// Examples of work that a harness handles, one for each end of the logo. Every person,
// company and number in them is invented.
export type RunId = 'contract' | 'invoice' | 'lead' | 'refund' | 'repair'

// The ends of the logo, counted as in its drawing.
export type End = 0 | 1 | 2 | 3 | 4

export type Fact = {
  name: string
  value: string
}

export type Person = {
  name: string
  role: string
}

export type Channel = 'Billing' | 'Email' | 'Phone Call' | 'Shared Inbox' | 'Web Form'

// The marked words are the ones a rule goes by.
export type Words = readonly (string | { marked: string })[]

export type Visit = {
  from: number
  to: number
  what: string
}

export type Day = {
  booked: readonly Visit[]
  free: Visit
  technician: string
}

export type Evidence =
  | {
      facts: readonly string[]
      item: string
      kind: 'order'
      paid: string
    }
  | {
      after: string
      before: string
      clause: Words
      kind: 'page'
      page: string
      terms: readonly (Fact & { page: string })[]
      title: string
    }
  | {
      account: string
      kind: 'match'
      owner: string
      person: Person
      since: string
    }
  | {
      date: string
      days: readonly Day[]
      kind: 'calendar'
    }
  | {
      body: string
      from: Person
      hello: string
      kind: 'letter'
      subject: string
      to: string
    }

export type Run = {
  approval: { button: string; by: Person; question: string }
  // The same work in the few words of the card on the first screen.
  card: { done: string; lines: readonly [string, string, string]; request: string }
  checks: readonly [string, string]
  evidence: Evidence
  id: RunId
  record: { facts: readonly Fact[]; title: string }
  request: { channel: Channel; from: string; time: string; words: Words }
  spoken: string
  // What the prepared work is called before and after the approval.
  state: readonly [before: string, after: string]
  steps: readonly [rules: string, skills: string, hooks: string]
  tab: string
}

export const stations = ['Rules', 'Skills', 'Hooks'] as const

export const runs: readonly Run[] = [
  {
    approval: {
      button: 'Approve Refund',
      by: { name: 'Priya Raman', role: 'Service Lead' },
      question: 'Refund $186.00 to Nora?',
    },
    card: {
      done: 'Case Closed in Salesforce',
      lines: ['The refund procedure applies', 'Order found, refund drafted', 'Held until Priya approves'],
      request: 'My lamp arrived cracked. I would like my money back.',
    },
    checks: ['Within 30 days of delivery', 'First refund on this order'],
    evidence: {
      facts: ['Order 20418', 'Delivered December 18', 'Card Ending 4417'],
      item: 'Opal Table Lamp',
      kind: 'order',
      paid: '$186.00',
    },
    id: 'refund',
    record: {
      facts: [
        { name: 'Case', value: '10482' },
        { name: 'Customer', value: 'Nora Whitlock' },
        { name: 'Refund', value: '$186.00' },
      ],
      title: 'Case Closed in Salesforce',
    },
    request: {
      channel: 'Email',
      from: 'Nora Whitlock',
      time: '9:12 AM',
      words: [
        'The lamp from order 20418 arrived with a ',
        { marked: 'cracked globe' },
        '. I would like my ',
        { marked: 'money back' },
        '.',
      ],
    },
    spoken:
      'An example. Nora Whitlock asks for a refund by email. The harness checks the order, drafts the refund and holds it until Priya Raman approves. Then the case is closed in Salesforce.',
    state: ['Refund Drafted', 'Refund Sent'],
    steps: [
      'Money back starts the refund procedure.',
      'The order is looked up and a full refund is drafted.',
      'Any refund over $150 is held until a person approves it.',
    ],
    tab: 'Refund',
  },
  {
    approval: {
      button: 'Approve Terms',
      by: { name: 'Elena Kovacs', role: 'Contracts Manager' },
      question: 'File These Three Terms?',
    },
    card: {
      done: 'Terms Filed in Salesforce',
      lines: ['Every contract is read twice', 'Dates, notice and price found', 'Held until Elena approves'],
      request: 'Here is the signed contract. Please file the terms.',
    },
    checks: ['Both readings agree', 'Every value has its page'],
    evidence: {
      after: '7.3 Changes. Only in a written order signed by both.',
      before: '7.1 Term. Twelve months from September 1, 2026.',
      clause: [
        '7.2 Renewal. Renews on ',
        { marked: 'September 1, 2027' },
        ' for twelve months, unless either party gives ',
        { marked: 'sixty days' },
        ' of notice.',
      ],
      kind: 'page',
      page: 'Page 6 of 14',
      terms: [
        { name: 'Renews', page: 'Page 6', value: 'Sept 1, 2027' },
        { name: 'Notice', page: 'Page 6', value: '60 Days' },
        { name: 'Monthly', page: 'Page 3', value: '$4,200' },
      ],
      title: 'Services Agreement',
    },
    id: 'contract',
    record: {
      facts: [
        { name: 'Account', value: 'Corriden Dental' },
        { name: 'Renews', value: 'Sept 1, 2027' },
        { name: 'Notice By', value: 'July 3, 2027' },
      ],
      title: 'Terms Filed in Salesforce',
    },
    request: {
      channel: 'Shared Inbox',
      from: 'Owen Castell',
      time: '11:40 AM',
      words: [
        'The ',
        { marked: 'signed contract' },
        ' from Corriden Dental is attached. Please file the terms.',
      ],
    },
    spoken:
      'An example. Owen Castell sends in a signed contract. The harness reads it twice, finds the renewal date, the notice and the price, and holds them until Elena Kovacs approves. Then the terms are filed in Salesforce.',
    state: ['Read Twice', 'Terms Filed'],
    steps: [
      'A signed contract is always read twice.',
      'The date, the notice and the price are pulled out.',
      'No value is saved without the page it came from.',
    ],
    tab: 'Contract',
  },
  {
    approval: {
      button: 'Accept Lead',
      by: { name: 'June Okafor', role: 'Account Manager' },
      question: 'Take the Macon Clinic?',
    },
    card: {
      done: 'Lead Assigned in Salesforce',
      lines: ['Customers go to their own rep', 'Account found, June owns it', 'A duplicate is blocked'],
      request: 'We are opening a second clinic. Can you set it up?',
    },
    checks: ['Tomas is already a contact', 'No duplicate was created'],
    evidence: {
      account: 'Ardlow Eye Care',
      kind: 'match',
      owner: 'June Okafor',
      person: { name: 'Tomas Herrera', role: 'Practice Manager' },
      since: 'Customer Since 2021',
    },
    id: 'lead',
    record: {
      facts: [
        { name: 'Opportunity', value: 'Clinic in Macon' },
        { name: 'Owner', value: 'June Okafor' },
        { name: 'Next Step', value: 'Call January 5' },
      ],
      title: 'Lead Assigned in Salesforce',
    },
    request: {
      channel: 'Web Form',
      from: 'Tomas Herrera',
      time: '2:05 PM',
      words: [
        'We are opening a ',
        { marked: 'second clinic' },
        ' in Macon. Can we have the same setup as ',
        { marked: 'last time' },
        '?',
      ],
    },
    spoken:
      'An example. Tomas Herrera asks for a second setup in a web form. The harness finds his account, blocks a duplicate and offers the lead to June Okafor, who looks after it. She accepts, and it is assigned in Salesforce.',
    state: ['Account Found', 'Lead Assigned'],
    steps: [
      'A customer goes to their own account manager.',
      'The account is found. June Okafor looks after it.',
      'A second record for the same person is blocked.',
    ],
    tab: 'New Lead',
  },
  {
    approval: {
      button: 'Book Visit',
      by: { name: 'Leo Marchetti', role: 'Dispatcher' },
      question: 'Send Andre at 1:00 PM?',
    },
    card: {
      done: 'Visit Booked in Salesforce',
      lines: ['No heat in winter goes first', 'Warranty good, two visits free', 'Held until Leo picks one'],
      request: 'My furnace stopped last night. Can someone come today?',
    },
    checks: ['Under warranty until June', 'Blower replaced in October'],
    evidence: {
      date: 'Monday, December 28',
      days: [
        {
          booked: [
            { from: 9, to: 12.5, what: 'Boiler Service' },
            { from: 15.5, to: 17.5, what: 'Filters' },
          ],
          free: { from: 13, to: 15, what: '1:00 PM' },
          technician: 'Andre',
        },
        {
          booked: [
            { from: 9, to: 10.5, what: 'Vent' },
            { from: 11, to: 15, what: 'Heat Pump Install' },
          ],
          free: { from: 15.5, to: 17.5, what: '3:30 PM' },
          technician: 'Sofia',
        },
      ],
      kind: 'calendar',
    },
    id: 'repair',
    record: {
      facts: [
        { name: 'Work Order', value: '8315' },
        { name: 'Visit', value: 'Today, 1:00 PM' },
        { name: 'Technician', value: 'Andre Wills' },
      ],
      title: 'Visit Booked in Salesforce',
    },
    request: {
      channel: 'Phone Call',
      from: 'Ruth Ansell',
      time: '8:05 AM',
      words: [
        'My furnace stopped last night and there is ',
        { marked: 'no heat' },
        ' in the house. Can someone come today?',
      ],
    },
    spoken:
      'An example. Ruth Ansell calls because her furnace stopped. The harness moves her to the front, checks the warranty, finds two free visits and holds them until Leo Marchetti picks one. Then the visit is booked in Salesforce.',
    state: ['Two Free Visits', 'Visit Booked'],
    steps: [
      'No heat in winter goes to the front of the line.',
      'Under warranty, and two visits are free today.',
      'The service history loads before anyone is booked.',
    ],
    tab: 'Repair Call',
  },
  {
    approval: {
      button: 'Send Reminder',
      by: { name: 'Nadia Brandt', role: 'Accounts Receivable' },
      question: 'Send This to Carla?',
    },
    card: {
      done: 'Reminder Logged in Salesforce',
      lines: ['Thirty days late, reminder due', 'No dispute, email drafted', 'Held until Nadia approves'],
      request: 'Invoice 5561 is 30 days late. $2,360.00 is open.',
    },
    checks: ['No open dispute', 'No payment on the way'],
    evidence: {
      body:
        'Invoice 5561 for $2,360.00 was due on November 28. When can we expect it? If something is wrong with it, reply here and we will sort it out.',
      from: { name: 'Nadia Brandt', role: 'Accounts Receivable' },
      hello: 'Hi Carla,',
      kind: 'letter',
      subject: 'Invoice 5561',
      to: 'Carla Halvern',
    },
    id: 'invoice',
    record: {
      facts: [
        { name: 'Account', value: 'Halvern Roofing' },
        { name: 'Open', value: '$2,360.00' },
        { name: 'Follow-Up', value: 'January 4' },
      ],
      title: 'Reminder Logged in Salesforce',
    },
    request: {
      channel: 'Billing',
      from: 'Billing System',
      time: '7:00 AM',
      words: [
        'Invoice 5561 for Halvern Roofing is ',
        { marked: '30 days late' },
        '. The open amount is $2,360.00.',
      ],
    },
    spoken:
      'An example. The billing system reports an invoice that is 30 days late. The harness checks for a dispute, drafts a polite email and holds it until Nadia Brandt approves. Then the reminder is logged in Salesforce.',
    state: ['Email Drafted', 'Email Sent'],
    steps: [
      'Thirty days late means that a reminder is due.',
      'The account is checked and an email is drafted.',
      'An invoice with an open dispute is never chased.',
    ],
    tab: 'Late Invoice',
  },
]

export function endOf(id: RunId | undefined): End {
  return Math.max(runs.findIndex((run) => run.id === id), 0) as End
}

export function firstName({ name }: Person) {
  return name.split(' ')[0]
}

export function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
}
