export const harnessPath = '/business-ai-harness/'
export const harnessPractice = 'harness'
export const salesforcePath = '/salesforce-service/'
export const salesforcePractice = 'salesforce'
export const soapLoginPath = '/salesforce-soap-login-retirement/'

export type LandingLink = {
  label: string
  target: string
}

export type LandingRow = {
  detail: string
  term: string
}

export type LandingPoint = {
  body: string
  links?: readonly LandingLink[]
  rows?: readonly LandingRow[]
  title: string
}

// The examples that run through the harness on the first screen.
export type RunId = 'contract' | 'invoice' | 'lead' | 'refund' | 'repair'

export type LandingPractice = typeof harnessPractice | typeof salesforcePractice

export type LandingPage = {
  cta: string
  id: string
  lede: string
  navLabel: string
  opensWith?: RunId
  path: string
  points: readonly LandingPoint[]
  pointsTitle: string
  practice: LandingPractice
  title: string
}

// A page's title and lede are also the Service name and description in that
// page's index.html, and the home index.html repeats the Salesforce and harness
// ones. Change them together.
export const landingPages: readonly LandingPage[] = [
  {
    cta: 'Book a Salesforce Call',
    id: 'salesforce-service',
    lede:
      'Ahzi writes Apex and integrations for small and mid-sized companies. The work is done by a team of engineers from all over the globe.',
    navLabel: 'Salesforce Development',
    path: salesforcePath,
    points: [
      {
        body:
          'Triggers, batch jobs and queries for what Salesforce configuration cannot do, written with the tests a production deployment requires.',
        title: 'Apex and SOQL',
      },
      {
        body:
          'Customer, order and billing records that agree inside and outside Salesforce, with one system in charge of each field. Connections that still sign in with SOAP login() move to OAuth before Salesforce retires that call in June 2027.',
        links: [{ label: 'Read the SOAP Login Guide', target: soapLoginPath }],
        title: 'Integrations With Your Other Systems',
      },
      {
        body:
          'Your code and configuration are kept in a repository and deployed by script, so every release has a record of what changed.',
        title: 'Deployments With Salesforce DX',
      },
      {
        body:
          'The team has built integrations across Sales, Service, Health, Marketing, Experience and Government Cloud. Past work also includes a marketing-automation email pipeline.',
        title: 'Six Salesforce Clouds',
      },
      {
        body:
          'Salesforce limits how much one transaction can do. Heavier jobs run on AWS, with Lambda, RDS or DynamoDB, and write the results back.',
        title: 'AWS Beside Salesforce',
      },
      {
        body:
          'An agent in Salesforce reads the record and follows the procedure you approved. Where the procedure calls for a person, it stops.',
        title: 'AI Agents With Written Rules',
      },
    ],
    pointsTitle: 'The Work Covers the Platform and What Connects to It',
    practice: salesforcePractice,
    title: 'Salesforce Development by Top-Tier Engineers',
  },
  {
    cta: 'Book a Harness Call',
    id: 'business-ai-harness',
    lede:
      'A harness is the written rules, procedures and automatic checks that make an AI model work the way your company does. The files are plain text, and you own them.',
    navLabel: 'AI Harnesses',
    path: harnessPath,
    points: [
      {
        body:
          'A rule is a few lines that say when a procedure applies. A refund request starts the refund procedure. A chargeback goes to finance.',
        title: 'Rules Say When',
      },
      {
        body:
          'A skill is the procedure in numbered steps. One step might read: a person approves any refund over $150.',
        title: 'Skills Say How',
      },
      {
        body:
          'A hook is a small program, so it runs every time. One loads the order before the first step. Another blocks a refund until its approval is recorded.',
        title: 'Hooks Run on Their Own',
      },
      {
        body:
          'Names, limits, accounts and systems are written once, in one file. When your refund window changes, you edit one line.',
        title: 'The Registry Holds the Facts',
      },
      {
        body:
          'Decisions and their reasons are saved as notes. The harness runs on Claude Code and OpenAI Codex, and both read the same notes.',
        title: 'Shared Memory Keeps Decisions',
      },
      {
        body:
          'The real sessions are read back. When the model went wrong, the rule or step that allowed it is rewritten.',
        title: 'A Review Corrects It',
      },
    ],
    pointsTitle: 'A Harness Has Six Parts',
    practice: harnessPractice,
    title: 'Custom AI Harnesses for Businesses',
  },
  {
    cta: 'Book a Revenue Operations Call',
    id: 'revenue-operations',
    lede:
      'Ahzi builds renewal tracking and forecasting in Salesforce, and makes customer and invoice data agree with your billing system.',
    navLabel: 'Revenue Operations',
    opensWith: 'lead',
    path: '/revenue-operations/',
    points: [
      {
        body:
          'Accounts, prices and invoices sync between the two systems. You decide which system sets each field.',
        title: 'Match CRM and Billing',
      },
      {
        body:
          'When an invoice and an opportunity disagree, both values go on a list for a person to settle. Neither is overwritten.',
        title: 'List What Does Not Match',
      },
      {
        body:
          'A renewal opportunity is created from the contract end date, with the notice deadline, current price and owner filled in.',
        title: 'Open Renewals From the Contract',
      },
      {
        body:
          'Each stage gets a written entry condition. Salesforce will not move a deal into it until the required fields are filled.',
        title: 'Define Each Forecast Stage',
      },
      {
        body:
          'The forecast is saved each week, so you can see which deals moved and by how much.',
        title: 'Keep a History of the Forecast',
      },
      {
        body:
          'Proration, discounts and commission splits are rewritten in Apex. The tests use deals you have already closed.',
        title: 'Move Spreadsheet Formulas Into Salesforce',
      },
    ],
    pointsTitle: 'The Work Starts Where the Numbers Disagree',
    practice: salesforcePractice,
    title: 'Salesforce Development for Revenue Teams',
  },
  {
    cta: 'Book a Process Walkthrough',
    id: 'workflow-rescue',
    lede:
      'Pick the process your team complains about. Ahzi writes it down step by step, exceptions included, so software can follow it.',
    navLabel: 'Spreadsheet Processes',
    path: '/workflow-rescue/',
    points: [
      {
        body:
          'Ahzi takes a recent order, claim or request and follows it from the first email to the last cell anyone edits.',
        title: 'Follow One Real Case',
      },
      {
        body:
          'The person who keeps the sheet knows which rows to skip and who to ask. Those habits become numbered steps.',
        title: 'Write Down What People Know',
      },
      {
        body:
          'When the spreadsheet and the accounting system disagree, the written process names the one that counts.',
        title: 'Decide Which Number to Trust',
      },
      {
        body:
          'The steps say who approves, above what amount, and what happens when that person is away.',
        title: 'Keep Approvals With People',
      },
      {
        body:
          'An AI model runs the written steps beside the spreadsheet, on real cases. You close the spreadsheet when the two agree.',
        title: 'Run Both Until They Agree',
      },
    ],
    pointsTitle: 'The Process Is Written Down Before It Is Automated',
    practice: harnessPractice,
    title: 'Move One Process Out of Spreadsheets and Inboxes',
  },
  {
    cta: 'Book a Contract Data Call',
    id: 'contract-intelligence',
    lede:
      'Ahzi pulls dates, prices and obligations out of your agreements and into a table. One delivery covered more than 5,000 agreements.',
    navLabel: 'Contract Data',
    opensWith: 'contract',
    path: '/contract-intelligence/',
    points: [
      {
        body:
          'The list starts from decisions you have to make: when to give notice, which price applies, who can terminate.',
        title: 'Choose the Terms to Extract',
      },
      {
        body:
          'Each value is stored with the file, the page and the wording it came from, so anyone can check it.',
        title: 'Keep the Source Beside Each Value',
      },
      {
        body:
          'A later amendment can replace a date or a price. The record holds the term in force and names the document that set it.',
        title: 'Read Amendments in Order',
      },
      {
        body:
          'Bad scans, missing pages and clauses that conflict go to your reviewer. The field stays empty until that person decides.',
        title: 'Send Unclear Terms to a Person',
      },
      {
        body:
          'Every field is checked on every agreement. A sample can look clean while a contract outside it has the wrong renewal date.',
        title: 'Check the Full Set',
      },
      {
        body:
          'The finished records go into Salesforce, a database or a spreadsheet, whichever your team already searches.',
        title: 'Load the Records Where You Work',
      },
    ],
    pointsTitle: 'Every Value Can Be Traced to Its Page',
    practice: harnessPractice,
    title: 'Contract Terms Turned Into Records, With Every Field Checked',
  },
  {
    cta: 'Book a Dispatch Walkthrough',
    id: 'field-service-operations',
    lede:
      'Ahzi writes down how your dispatchers assign and change jobs. An AI model then prepares each work order, and a dispatcher approves it.',
    navLabel: 'Field Service',
    opensWith: 'repair',
    path: '/field-service-operations/',
    points: [
      {
        body:
          'The procedure lists what a work order needs before anyone is sent: site, asset, fault, contract terms and access instructions.',
        title: 'Take the Request',
      },
      {
        body:
          'Skill, distance, parts on the van and the promised arrival time each count. You decide which counts first, and it is written down.',
        title: 'Choose the Technician',
      },
      {
        body:
          'The steps say when to hold the visit, when to send someone anyway, and who calls the customer.',
        title: 'Handle a Missing Part',
      },
      {
        body:
          'An urgent job replaces a booked one only under conditions you set. The customer who loses the slot is called before the new job is booked.',
        title: 'Move a Booked Visit',
      },
      {
        body:
          'A work order closes when labor, parts, photos and signature are recorded. If one is missing, the order goes back to the technician.',
        title: 'Close the Work Order',
      },
      {
        body:
          'The procedures read from and write to the field service system you already have. Ahzi builds that connection.',
        title: 'Keep Your Current Software',
      },
    ],
    pointsTitle: 'The Procedures Follow a Job From Request to Close',
    practice: harnessPractice,
    title: 'Written Procedures for Dispatch and Work Orders',
  },
  {
    cta: 'Book a Training Call',
    id: 'agentic-engineering-training',
    lede:
      'Your engineers learn to write rules, skills and hooks for Claude Code and Codex. They practice on your own repository.',
    navLabel: 'Coding Agent Training',
    path: '/agentic-engineering-training/',
    points: [
      {
        body:
          'The team brings a task its agent got wrong, reads the session back and finds the instruction that was missing.',
        title: 'Start From a Real Failure',
      },
      {
        body:
          'A rule states when it applies. Engineers test theirs on one task it should cover and one it should leave alone.',
        title: 'Write a Rule',
      },
      {
        body:
          'A release or a code review becomes numbered steps, each with a check to pass before the next one starts.',
        title: 'Turn a Habit Into a Skill',
      },
      {
        body:
          'The team picks one thing an agent must never do, such as pushing to main, and writes the hook that stops it.',
        title: 'Block One Action With a Hook',
      },
      {
        body:
          'The finished files are reviewed and merged into your repository like any other code. Your engineers maintain them from there.',
        title: 'Keep What the Team Wrote',
      },
      {
        body:
          'Ahzi runs its own work on a harness it wrote: 156 procedures and 21 rules as of December 2026.',
        title: 'Taught From Daily Use',
      },
    ],
    pointsTitle: 'Your Engineers Write Every File',
    practice: harnessPractice,
    title: 'Training for Engineering Teams That Use Coding Agents',
  },
  {
    cta: 'Book an Evaluation Call',
    id: 'agent-evaluation',
    lede:
      'Ahzi reads what your agent did, finds where it went wrong, and rewrites the rule or step that allowed it.',
    navLabel: 'Agent Evaluation',
    path: '/agent-evaluation/',
    points: [
      {
        body:
          'The review covers finished work, including every file the agent opened and every command it ran.',
        title: 'Read the Whole Session',
      },
      {
        body:
          'A bad result can start many steps earlier. The review marks where it began and what the agent had read by then.',
        title: 'Find the First Wrong Step',
      },
      {
        body:
          'A rule was missing, a step was vague, a fact was out of date or a check never ran. Each needs a different fix.',
        title: 'Name the Cause',
      },
      {
        body:
          'The failure becomes an edit to a rule or a step, with the reason written beside it.',
        title: 'Change the Line',
      },
      {
        body:
          'The agent repeats the task that failed, with the new wording in place. The change stays if the result is right.',
        title: 'Run the Same Task Again',
      },
      {
        body:
          'Ahzi runs its own work on a harness it wrote. It has been revised more than 2,100 times in ten months.',
        title: 'Used on Ahzi’s Own Work',
      },
    ],
    pointsTitle: 'Every Failure Ends as a Changed Line',
    practice: harnessPractice,
    title: 'AI Agent Evaluation From Real Sessions',
  },
  {
    cta: 'Book an Integration Check',
    id: 'salesforce-soap-login-retirement',
    lede:
      'Salesforce is switching off login(), the call that many older integrations use to sign in. Some of them can stop on January 31, 2027, and the rest stop with the June 2027 upgrade. Here is how to find yours and what to move each one to.',
    navLabel: 'SOAP Login Guide',
    opensWith: 'invoice',
    path: soapLoginPath,
    points: [
      {
        body:
          'An older integration signs in by sending a username and password to a SOAP call named login(). Salesforce is retiring that call in API versions 31.0 to 64.0. Versions 65.0 and later never had it. Once the call is gone the integration cannot sign in, so everything it does afterwards fails too. The other SOAP calls stay, and they accept a JWT access token from OAuth in the sessionId header.',
        title: 'What Is Ending',
      },
      {
        body:
          'Salesforce closes the call in steps, and each step stops different integrations.',
        rows: [
          {
            detail:
              'Every org. The user an integration signs in as needs the permission Use Any API Auth. Without it the sign-in fails.',
            term: 'December 1, 2026',
          },
          {
            detail: 'Sandboxes. The two January checks start here first.',
            term: 'December 15, 2026',
          },
          {
            detail:
              'Production. An org with no login() call in the last six months loses it. Where the allowed login range is wider than 16,777,216 IPv4 addresses, the call also needs the user’s security token.',
            term: 'January 31, 2027',
          },
          {
            detail: 'Every org. The Summer ’27 upgrade ends the call.',
            term: 'June 2027',
          },
        ],
        title: 'The Dates',
      },
      {
        body:
          'The six-month check happens once. If the only thing that still uses login() is a year-end billing run or a recovery drill, your org can look unused and lose the call before that job runs again. Ask the people who own rare jobs before January 31.',
        title: 'The Job That Runs Once a Year',
      },
      {
        body:
          'Open Login History in Setup, download it and keep the rows with these values.',
        rows: [
          {
            detail: 'Other Apex API, or Partner Product',
            term: 'Login Type',
          },
          {
            detail: 'SOAP API',
            term: 'Login Subtype',
          },
          {
            detail: 'SOAP Enterprise, SOAP Partner or SOAP Tooling',
            term: 'API Type',
          },
          {
            detail: 'N/A. That is expected, because these sign-ins belong to no connected app.',
            term: 'Application',
          },
          {
            detail: 'The account the integration uses. Ask its owner what runs there.',
            term: 'Username',
          },
        ],
        title: 'Find Them in Login History',
      },
      {
        body:
          'Login History shows the account, not the program behind it. The API Total Usage event log can narrow it down. Look for SOAP in API_FAMILY and login in API_RESOURCE, then read CLIENT_NAME, which some programs fill in. Every org can read the last 24 hours. With Event Monitoring, which Salesforce sells separately, it is 30 days or more.',
        title: 'Put a Name on Every Row',
      },
      {
        body:
          'The replacement is an external client app that signs in with OAuth. The right flow depends on who is signing in.',
        rows: [
          {
            detail: 'JWT bearer flow, with a user created for that integration.',
            term: 'Scheduled job, middleware',
          },
          {
            detail: 'Client credentials flow. Salesforce prefers JWT bearer where you can use it.',
            term: 'One service, one org',
          },
          {
            detail: 'Web server flow with PKCE.',
            term: 'A person at a screen',
          },
          {
            detail: 'Nothing to change if you already log in with OAuth.',
            term: 'Data Loader on screen',
          },
          {
            detail:
              'Its command line has no OAuth yet. Salesforce promises it for the next Data Loader release, with new credentials. Until then its user needs Use Any API Auth.',
            term: 'Data Loader on a schedule',
          },
          {
            detail:
              'Ask the vendor which version signs in with OAuth. Salesforce names Informatica, Boomi, DocuSign and Simba as ones to check.',
            term: 'A vendor’s connector',
          },
        ],
        title: 'What to Move Each One To',
      },
      {
        body:
          'The OAuth username-password flow looks like the easy swap, because it takes the same username and password. Salesforce stops supporting it for connected apps on February 20, 2027, months before login() itself ends.',
        title: 'The Shortcut That Ends Sooner',
      },
      {
        body:
          'In a sandbox, go to Release Updates in Setup, open SOAP API login() Retirement and choose Enable Test Run. Every login() call then fails the way it will in June, until you choose Disable Test Run. Do not try it in production first. It stops every integration that has not moved.',
        title: 'Test With the Call Switched Off',
      },
      {
        body:
          'For the January check on wide login ranges there are two stopgaps. Add the user’s security token to the end of the password, or narrow the range. Neither one outlasts June.',
        title: 'If You Need More Time',
      },
      {
        body:
          'Ahzi reads your Login History with you, puts a name on every row and tells you what each fix takes. Then you can do the work yourself or have the team do it.',
        title: 'If You Want It Done for You',
      },
      {
        body:
          'Checked on December 25, 2026. The release notes give December 15 for both January checks and no later date for production, so look at Release Updates in your own org as well.',
        links: [
          {
            label: 'SOAP API Login Retirement',
            target: 'https://help.salesforce.com/s/articleView?id=005132110&type=1',
          },
          {
            label: 'The Security Token Rule',
            target: 'https://help.salesforce.com/s/articleView?id=005462347&type=1',
          },
          {
            label: 'Retirement Dates for Every Product',
            target: 'https://help.salesforce.com/s/articleView?id=000381744&type=1',
          },
          {
            label: 'The End of the Username-Password Flow',
            target:
              'https://help.salesforce.com/s/articleView?id=release-notes.rn_security_oauth_unpw.htm&release=264&type=5',
          },
        ],
        title: 'Salesforce’s Own Pages',
      },
    ],
    pointsTitle: 'The Dates, the Check and the Fix',
    practice: salesforcePractice,
    title: 'Find What Breaks When Salesforce Ends SOAP Login',
  },
]

function normalizePathname(pathname: string) {
  const routePath = pathname
    .split('?')[0]
    .split('#')[0]
    .replace(/\/index\.html$/i, '/')
  const routeKey = routePath.replace(/^\/+|\/+$/g, '')

  return routeKey ? `/${routeKey}/` : '/'
}

export function landingForPath(pathname: string): LandingPage | undefined {
  const normalized = normalizePathname(pathname)
  return landingPages.find(({ path }) => path === normalized)
}
