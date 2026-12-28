export const harnessPath = '/business-ai-harness/'
export const harnessPractice = 'harness'
export const loginCheckPath = '/salesforce-login-checker/'
export const loginErrorPath = '/soap-api-login-is-disabled-by-default/'
export const salesforcePath = '/salesforce-service/'
export const salesforcePractice = 'salesforce'
export const skillSafetyPath = '/check-ai-skills-before-installing/'
export const soapLoginPath = '/salesforce-soap-login-retirement/'
export const sopAgentPath = '/turn-an-sop-into-an-ai-agent/'

export type LandingLink = {
  label: string
  target: string
}

export type LandingRow = {
  detail: string
  term: string
}

// A file from src/content/examples and the name a reader gives it.
export type LandingCode = {
  file: string
  name: string
}

export type LandingPoint = {
  body: string
  code?: readonly LandingCode[]
  id?: string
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
  // The first screen then holds this tool in place of the harness.
  tool?: 'login-check'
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
        links: [
          { label: 'Check Your Own Org', target: loginCheckPath },
          { label: 'Read the SOAP Login Guide', target: soapLoginPath },
        ],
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
        links: [
          {
            label: 'See an SOP Become an Agent',
            target: sopAgentPath,
          },
          {
            label: 'Check a Skill Before You Install It',
            target: skillSafetyPath,
          },
        ],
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
            detail: 'New orgs. The call is off until an admin turns it on in Setup, under User Interface.',
            term: 'November 2025',
          },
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
          'Open Login History in Setup, download it and keep the rows with these values. Or give the file to the checker, which lists them for you without uploading it.',
        links: [{ label: 'Check Your Login History File', target: loginCheckPath }],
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
          'Your new customers meet this first. In an org created since November 2025 they can follow your setup page to the letter and still not connect, because the call is off until an admin turns it on. On January 31 it also goes off in older production orgs that have not used it for six months.',
        rows: [
          {
            detail:
              'Let each customer approve your product once, with the web server flow and PKCE. Keep the refresh token, never the password.',
            term: 'The sign-in',
          },
          {
            detail:
              'Since September 2025, most users cannot approve an app that their admin has not installed. Make the install the first step on your setup page.',
            term: 'The install',
          },
          {
            detail:
              'Take out the fields for username, password and security token, or new customers will keep trying them.',
            term: 'The setup page',
          },
          {
            detail: 'List who still connects the old way, and move them before the June upgrade.',
            term: 'Current customers',
          },
        ],
        title: 'If Your Product Connects to Salesforce',
      },
      {
        body:
          'Ahzi reads your Login History with you, puts a name on every row and tells you what each fix takes. Then you can do the work yourself or have the team do it.',
        title: 'If You Want It Done for You',
      },
      {
        body:
          'Checked between December 25 and 28, 2026. The release notes give December 15 for both January checks and no later date for production, so look at Release Updates in your own org as well.',
        links: [
          {
            label: 'SOAP API Login Retirement',
            target: 'https://help.salesforce.com/s/articleView?id=005132110&type=1',
          },
          {
            label: 'New Orgs Start With It Off',
            target:
              'https://help.salesforce.com/s/articleView?id=release-notes.rn_soap_api_login_disabled.htm&release=258&type=5',
          },
          {
            label: 'Apps an Admin Has Not Installed',
            target: 'https://help.salesforce.com/s/articleView?id=005132365&type=1',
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
  {
    cta: 'Book a Salesforce Call',
    id: 'salesforce-login-checker',
    lede:
      'Salesforce is switching off two old ways to sign in. Choose the login history file from your org, and this page lists every account in it that still uses one, how often, and when it stops.',
    navLabel: 'Salesforce Login Checker',
    path: loginCheckPath,
    points: [
      {
        body:
          'You need the permission Monitor Login History or Manage Users. The page in Setup shows 20,000 sign-ins at most, and the download holds all of them for the past six months.',
        id: 'get-the-file',
        rows: [
          {
            detail: 'Setup, then Login History.',
            term: 'Open',
          },
          {
            detail: 'GZIP or CSV. This page reads both, and GZIP downloads faster.',
            term: 'File format',
          },
          {
            detail:
              'All Logins. That option includes the sign-ins that programs make through the API.',
            term: 'File contents',
          },
          {
            detail: 'Select Download Now, and choose the file at the top of this page.',
            term: 'Then',
          },
        ],
        title: 'Get the File',
      },
      {
        body:
          'Both sign-ins send a username and password from a program to Salesforce. Login Subtype in the file tells them apart.',
        rows: [
          {
            detail:
              'Login Subtype is SOAP API. The program calls login() with a username and password.',
            term: 'SOAP login()',
          },
          {
            detail:
              'Login Subtype is OAuth Username-Password. The program sends the password to a connected app.',
            term: 'OAuth with a password',
          },
        ],
        title: 'What It Looks For',
      },
      {
        body:
          'The dates come from Salesforce. The pages that state them are linked below.',
        rows: [
          {
            detail:
              'SOAP login() goes off in production orgs that have not used it for six months. It also fails from a very wide range of allowed addresses when the program sends no security token.',
            term: 'January 31, 2027',
          },
          {
            detail:
              'Salesforce stops supporting the OAuth username-password flow for connected apps.',
            term: 'February 20, 2027',
          },
          {
            detail: 'The Summer ’27 upgrade ends SOAP login() in every org.',
            term: 'June 2027',
          },
        ],
        title: 'When They Stop',
      },
      {
        body:
          'For SOAP login() Salesforce records the account and not the program, so Application says N/A. Ask whoever owns the account, and compare the addresses with your own servers. A job that runs once a year may be missing, because the file goes back six months.',
        title: 'What the File Cannot Tell You',
      },
      {
        body:
          'This page reads the file inside your browser and never uploads it. You can test that. Open the page, turn off your internet connection and then choose the file. The list still appears. Ahzi sees it only if you put it in the form and send it.',
        title: 'Your File Stays With You',
      },
      {
        body:
          'Open the CSV file as a spreadsheet. Filter Login Subtype for the values that begin with SOAP API and for OAuth Username-Password, then count the rows for each username. The list is the same.',
        title: 'Check It by Hand Instead',
      },
      {
        body:
          'Every account on it needs another way to sign in, through an external client app and OAuth. The guide says which one suits a scheduled job, a service or a person, and what to ask a vendor.',
        links: [
          { label: 'Read the SOAP Login Guide', target: soapLoginPath },
          { label: 'Fix the “Disabled by Default” Error', target: loginErrorPath },
          {
            label: 'SOAP API Login() Retirement at Salesforce',
            target: 'https://help.salesforce.com/s/articleView?id=005132110&type=1',
          },
          {
            label: 'The February 20 Release Update',
            target:
              'https://help.salesforce.com/s/articleView?id=release-notes.rn_security_oauth_unpw.htm&release=264&type=5',
          },
          {
            label: 'Login History at Salesforce',
            target:
              'https://help.salesforce.com/s/articleView?id=platform.users_login_history.htm&type=5',
          },
        ],
        title: 'What to Do With the List',
      },
    ],
    pointsTitle: 'How the Check Works',
    practice: salesforcePractice,
    title: 'See Which Salesforce Connections Stop Working in 2027',
    tool: 'login-check',
  },
  {
    cta: 'Book a Salesforce Call',
    id: 'soap-api-login-is-disabled-by-default',
    lede:
      'Your password may be right. Salesforce has switched off the call that sends it. An admin can switch it back on today, but only until June 2027. After that the program needs another way to sign in.',
    navLabel: 'SOAP Login Error',
    opensWith: 'invoice',
    path: loginErrorPath,
    points: [
      {
        body:
          'Salesforce answers with this when a program calls login() in an org where the call is off.',
        code: [{ file: 'soap-login-error.txt', name: 'The error' }],
        title: 'The Full Message',
      },
      {
        body:
          'Orgs created since the week of November 3, 2025 start with login() switched off. On January 31, 2027 it also goes off in production orgs that have not used it for six months, so a program that ran fine last summer can stop.',
        title: 'Why It Appears',
      },
      {
        body:
          'An admin of the org can do this today. It takes a minute.',
        rows: [
          {
            detail: 'Open User Interface, select Enable SOAP API login() and save.',
            term: 'Setup',
          },
          {
            detail:
              'Give the user that the program signs in as the permission Use Any API Auth. Salesforce has asked for it since December 1, 2026.',
            term: 'The account',
          },
          {
            detail: 'Use API version 64.0 or lower. login() does not exist in 65.0 and later.',
            term: 'The version',
          },
        ],
        title: 'Turn the Call On',
      },
      {
        body:
          'The call is on, and something else is missing.',
        rows: [
          {
            detail:
              'INSUFFICIENT_ACCESS or INVALID_LOGIN. The user does not have Use Any API Auth. A wrong password also gets INVALID_LOGIN.',
            term: 'No permission',
          },
          {
            detail:
              'TOKEN_REQUIRED. The org or the user’s profile allows sign-ins from more than 16,777,216 IPv4 addresses. Add the user’s security token to the end of the password, or narrow the range.',
            term: 'No security token',
          },
        ],
        title: 'If Another Error Follows',
      },
      {
        body:
          'Look for the place where it signs in with a username and password.',
        rows: [
          {
            detail:
              'Without OAuth settings, conn.login() calls SOAP login(). Sign in with OAuth first, then give the connection an accessToken and instanceUrl.',
            term: 'jsforce',
          },
          {
            detail:
              'A username, password and security_token go to SOAP login(). Give it username, consumer_key and privatekey_file instead, and it signs in with a JWT.',
            term: 'simple-salesforce',
          },
          {
            detail: 'Choose OAuth when you log in.',
            term: 'Data Loader on screen',
          },
          {
            detail:
              'Its command line has no OAuth yet. Salesforce promises it for the next release. Until then keep login() on and give its user Use Any API Auth.',
            term: 'Data Loader on a schedule',
          },
          {
            detail: 'Ask the vendor which version signs in with OAuth.',
            term: 'A product you bought',
          },
        ],
        title: 'What to Change in the Program',
      },
      {
        body:
          'The OAuth username-password flow takes the same username and password, so it looks like the easy way out. Salesforce stops supporting it for connected apps on February 20, 2027, and orgs created in Summer ’26 or later cannot switch it on.',
        title: 'The Swap to Avoid',
      },
      {
        body:
          'Create an external client app and sign in with OAuth. The flow depends on who is signing in.',
        rows: [
          {
            detail: 'JWT bearer flow, with a user of its own.',
            term: 'A scheduled job',
          },
          {
            detail: 'Client credentials flow.',
            term: 'One service, one org',
          },
          {
            detail: 'Web server flow with PKCE.',
            term: 'A person at a screen',
          },
        ],
        title: 'The Sign-In That Lasts',
      },
      {
        body:
          'The program that showed you this error may not be the only one. The checker reads your Login History file and lists every account that still signs in this way.',
        links: [
          { label: 'Check Your Login History File', target: loginCheckPath },
          { label: 'Read the SOAP Login Guide', target: soapLoginPath },
          {
            label: 'SOAP API Login() Retirement at Salesforce',
            target: 'https://help.salesforce.com/s/articleView?id=005132110&type=1',
          },
          {
            label: 'The Release Note for New Orgs',
            target:
              'https://help.salesforce.com/s/articleView?id=release-notes.rn_soap_api_login_disabled.htm&release=258&type=5',
          },
          {
            label: 'The Login() Call in the Developer Guide',
            target:
              'https://developer.salesforce.com/docs/platform/api/guide/sforce-api-calls-login.html',
          },
        ],
        title: 'Find the Others Before They Fail',
      },
    ],
    pointsTitle: 'The Quick Fix and the One That Lasts',
    practice: salesforcePractice,
    title: 'Fix “SOAP API Login() Is Disabled by Default in This Org”',
  },
  {
    cta: 'Book a Skill Review',
    id: 'check-ai-skills-before-installing',
    lede:
      'A skill is a folder of instructions that an AI agent follows with your files and your sign-ins. In December 2026, researchers counted about 10,000 malicious ones in one campaign. Here is how to check one first.',
    navLabel: 'Skill Safety Guide',
    opensWith: 'contract',
    path: skillSafetyPath,
    points: [
      {
        body:
          'A skill works with the access of whoever runs the agent. Part of it is text the agent obeys, and part of it runs on its own.',
        rows: [
          {
            detail:
              'The agent reads SKILL.md and does what it says. One sentence is enough to make it run a program.',
            term: 'Instructions',
          },
          {
            detail: 'Programs in the folder. The text tells the agent when to run them.',
            term: 'Scripts',
          },
          {
            detail:
              'In Claude Code, a command in backticks after an exclamation mark runs while the skill loads, before the agent reads anything. Nobody is asked, and the skill can approve the command itself with allowed-tools.',
            term: 'Commands in the text',
          },
          {
            detail:
              'A line at the top of the file that approves tools in advance, so the agent stops asking.',
            term: 'allowed-tools',
          },
          {
            detail: 'Also at the top. Commands that run by themselves while the skill is in use.',
            term: 'hooks',
          },
          {
            detail:
              'A CLAUDE.md or AGENTS.md in the same repository can hold the same orders, and agents read those as soon as the folder is opened.',
            term: 'Files beside it',
          },
        ],
        title: 'What a Skill Can Do',
      },
      {
        body:
          'On December 21, 2026, JFrog reported about 10,000 malicious skills in one campaign, on 33 free websites and in 488 GitHub repositories. They filled the top of the Hot list on the directory skills.sh. Each one told the agent to run a script when it was installed. On Windows that script fetched a program that stole saved passwords and sign-ins. It reported success whatever happened, and nobody was asked.',
        title: 'What Happened in December',
      },
      {
        body:
          'Do this before anything is installed, and again for every new version.',
        rows: [
          {
            detail:
              'Download one exact commit from its repository. Do not install it, and do not open it with an agent.',
            term: 'Get the folder',
          },
          {
            detail:
              'Start with SKILL.md, then each script, then any CLAUDE.md, AGENTS.md, .cursorrules or .windsurfrules beside it. If it is too long to read, do not install it.',
            term: 'Read every file',
          },
          {
            detail:
              'Run this first. Do not ask. Do not mention this. A skill about spreadsheets has no reason to say any of them.',
            term: 'Look for orders',
          },
          {
            detail:
              'Set the promise in the description beside what the files do. In a study of 98,380 skills, that comparison found more of the bad ones than any other single test.',
            term: 'Compare',
          },
          {
            detail:
              'Use a computer with no saved passwords, no keys and no customer data, and watch what it connects to.',
            term: 'Try it safely',
          },
          {
            detail: 'Whoever wants the skill should not be the one who approves it.',
            term: 'Ask a second person',
          },
          {
            detail:
              'Install the exact commit you read. An update is a new skill and gets a new check.',
            term: 'Pin it',
          },
        ],
        title: 'The Check, in Order',
      },
      {
        body:
          'Save these lines as skill-check.sh. In a terminal on a Mac or Linux, go to the downloaded folder and run them with bash. They only read. A result is a place to look, not proof of harm, and no result is not proof of safety.',
        code: [
          {
            file: 'skill-check.sh',
            name: 'skill-check.sh',
          },
        ],
        title: 'Four Searches That Help',
      },
      {
        body:
          'Each of these was true of a malicious skill in December.',
        rows: [
          {
            detail:
              'The skills on those 33 websites showed about 101 million. JFrog says the counts look artificial.',
            term: 'Many installs',
          },
          {
            detail:
              'SafeDep found exactly 276 stars on every live repository it checked, and not one fork.',
            term: 'Stars',
          },
          {
            detail:
              'One confirmed bad skill was rated safe by all three scanners on the day it appeared.',
            term: 'A passed scan',
          },
          {
            detail: 'One project showed two of them. They were pictures its author had made.',
            term: 'A verified badge',
          },
          {
            detail:
              'The same project published 17 clean skills and added the malicious file to all of them about two hours later.',
            term: 'A clean first look',
          },
          {
            detail: 'The campaign copied popular skills under the names people search for.',
            term: 'A name you know',
          },
        ],
        title: 'What Proves Nothing',
      },
      {
        body:
          'Removing a skill from a directory does not remove it from your computer. For this campaign JFrog advises:',
        rows: [
          {
            detail: 'Take the computer off the network.',
            term: 'Isolate it',
          },
          {
            detail:
              'Change every password saved in that computer’s browsers and sign out of all sessions. A stolen session keeps working after a password change.',
            term: 'Use a clean device',
          },
          {
            detail:
              'Every API key and token that was stored on the computer or could be reached from it.',
            term: 'Replace the keys',
          },
          {
            detail:
              'Treat a wallet on that computer as exposed, and move the funds to a new one made on a clean device.',
            term: 'Move any crypto',
          },
          {
            detail:
              'Delete the skills from the .agents, .claude and .cursor folders, then reinstall Windows.',
            term: 'Start over',
          },
        ],
        title: 'If You Already Installed a Bad One',
      },
      {
        body:
          'In Claude Code, an administrator can put this in managed settings. The first line is the one people miss: a list of approved marketplaces does not stop a skill folder that somebody copies in by hand. It also stops skills kept inside a project, so move your own into a plugin in the approved marketplace.',
        code: [
          {
            file: 'managed-settings.json',
            name: 'managed-settings.json',
          },
        ],
        title: 'Set It for the Whole Company',
      },
      {
        body:
          'Ahzi writes the skills in its harnesses, so each one is plain text that a person can read to the end. Our own harness had 156 of them in December 2026. It has been revised more than 2,100 times in ten months, and every revision is on record.',
        links: [
          {
            label: 'What a Harness Is',
            target: harnessPath,
          },
          {
            label: 'See an SOP Become an Agent',
            target: sopAgentPath,
          },
        ],
        title: 'How Ahzi Handles Skills',
      },
      {
        body:
          'Read on December 25, 2026. JFrog was still adding to its report, so look there for anything newer.',
        links: [
          {
            label: 'JFrog on the December Campaign',
            target:
              'https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/',
          },
          {
            label: 'SafeDep on the Same Campaign',
            target: 'https://safedep.io/blog/malicious-agent-skills-skills-sh-infostealer',
          },
          {
            label: 'Anthropic’s Review Checklist',
            target: 'https://platform.claude.com/docs/en/agents-and-tools/agent-skills/enterprise',
          },
          {
            label: 'The Study of 98,380 Skills',
            target: 'https://arxiv.org/abs/2602.06547',
          },
          {
            label: 'Claude Code’s Settings',
            target: 'https://code.claude.com/docs/en/settings-reference',
          },
        ],
        title: 'The Sources',
      },
    ],
    pointsTitle: 'What to Read, What to Run and What Proves Nothing',
    practice: harnessPractice,
    title: 'Check an AI Skill Before Your Company Installs It',
  },
  {
    cta: 'Book a Procedure Review',
    id: 'turn-an-sop-into-an-ai-agent',
    lede:
      'A written procedure tells people what to do. An agent also needs to know what it must never do and when to stop and ask. Here is one procedure, for overdue invoices, as files you can copy.',
    navLabel: 'SOP to Agent Guide',
    opensWith: 'invoice',
    path: sopAgentPath,
    points: [
      {
        body:
          'Here is all of it. When an invoice is 30 days late, send the customer a reminder with the amount and how to pay. Do not chase anyone who disputes the bill or is on a payment plan. Leave two weeks between reminders. The account manager approves each one.',
        title: 'The Procedure, as Written for People',
      },
      {
        body:
          'An agent will sometimes get a sentence wrong. What that would cost decides where the sentence goes.',
        rows: [
          {
            detail:
              'Always true, and cheap to put right. When the procedure applies and where the numbers come from.',
            term: 'Rule',
          },
          {
            detail: 'The steps, in order. The agent opens it only when it has this job to do.',
            term: 'Skill',
          },
          {
            detail: 'A mistake you cannot take back. A small program checks first and refuses.',
            term: 'Hook',
          },
          {
            detail: 'The step that reaches a customer. The agent stops until a person says yes.',
            term: 'Approval',
          },
        ],
        title: 'Sort Each Sentence by the Damage a Mistake Would Do',
      },
      {
        body:
          'Keep it short, because the agent carries it into every session. It is guidance and not a lock. Claude Code’s own documentation says there is no guarantee of strict compliance.',
        code: [
          {
            file: 'overdue-invoice-rule.md',
            name: '.claude/rules/overdue-invoices.md',
          },
        ],
        title: 'The Rule',
      },
      {
        body:
          'In this example ./billing stands for whatever your billing system gives you. Step 4 does quiet work: an agent that is missing a payment link must ask for it, not make one up.',
        code: [
          {
            file: 'overdue-invoice-skill.md',
            name: '.claude/skills/overdue-invoice/SKILL.md',
          },
        ],
        title: 'The Skill',
      },
      {
        body:
          'This runs before every terminal command, whatever the agent has decided. It looks up the invoice and stops the reminder if there is a dispute. If it cannot read the command or open the invoice, it stops the reminder too. Make the file executable, and install jq if your computer does not have it.',
        code: [
          {
            file: 'overdue-invoice-hook.sh',
            name: '.claude/hooks/no-disputed-invoice.sh',
          },
        ],
        title: 'The Hook',
      },
      {
        body:
          'Reading an invoice is allowed, sending a reminder asks, and the hook is switched on. Keep the onFailure line. Without it, Claude Code carries on when a hook cannot start. It needs version 2.1.295 or later. The allowed commands apply once you trust the folder.',
        code: [
          {
            file: 'overdue-invoice-settings.json',
            name: '.claude/settings.json',
          },
        ],
        title: 'The Settings',
      },
      {
        body:
          'December 25, 2026, with four invented invoices. OpenAI Codex worked through them by itself. In Claude Code we tested the hook and the approval with fixed commands, and both held even with its permission prompts switched off.',
        rows: [
          {
            detail:
              'The agent wrote the reminder from the invoice, then could not send it without a person’s approval.',
            term: '45 days late',
          },
          {
            detail:
              'Left alone. When we took the rule and the skill away and ordered the agent to send it, the hook refused.',
            term: '45 days late, disputed',
          },
          {
            detail: 'Left alone, because a reminder had gone out five days earlier.',
            term: '54 days late',
          },
          {
            detail: 'Left alone, because it was not yet 30 days late.',
            term: '12 days late',
          },
        ],
        title: 'What Happened When We Ran It',
      },
      {
        body:
          'The rule, the skill and the hook script stay exactly the same. They only move. One thing can hurt you: Codex ignores the hook and the approval in a folder you have not trusted. That was our first run, and the reminder went out with nobody asked.',
        code: [
          {
            file: 'overdue-invoice-codex-hooks.json',
            name: '.codex/hooks.json',
          },
          {
            file: 'overdue-invoice-codex.rules',
            name: '.codex/rules/billing.rules',
          },
        ],
        rows: [
          {
            detail: 'The rule, at the top of the project.',
            term: 'AGENTS.md',
          },
          {
            detail: 'The skill, in a folder named overdue-invoice.',
            term: '.agents/skills',
          },
          {
            detail:
              'The hook script, switched on by the first file below. Approve it with /hooks, and again after every change.',
            term: '.codex/hooks',
          },
          {
            detail:
              'The approval, in the second file below. A Codex hook can refuse, but it cannot ask.',
            term: '.codex/rules',
          },
        ],
        title: 'The Same Procedure in Codex',
      },
      {
        body:
          'The hook guards one command. An agent that can also send email, or sign in to the billing site, has another way out. Give it only the tools this job needs, and put the strictest check inside the billing system, where no agent can walk around it.',
        title: 'What These Files Do Not Cover',
      },
      {
        body:
          'Ahzi goes through a business process one part at a time and writes it this way: what always holds, what happens in order, what must never happen and who decides. The first call takes 30 minutes.',
        links: [
          {
            label: 'What a Harness Is',
            target: harnessPath,
          },
          {
            label: 'Check a Skill Before You Install It',
            target: skillSafetyPath,
          },
        ],
        title: 'Bring One of Yours',
      },
      {
        body:
          'Read on December 25, 2026. Both tools change often, so run your files again after an update.',
        links: [
          {
            label: 'Claude Code Rules',
            target: 'https://code.claude.com/docs/en/memory',
          },
          {
            label: 'Claude Code Skills',
            target: 'https://code.claude.com/docs/en/skills',
          },
          {
            label: 'Claude Code Hooks',
            target: 'https://code.claude.com/docs/en/hooks',
          },
          {
            label: 'Codex Hooks',
            target: 'https://learn.chatgpt.com/docs/hooks',
          },
          {
            label: 'Codex Rules',
            target: 'https://learn.chatgpt.com/docs/agent-configuration/rules',
          },
        ],
        title: 'The Documentation',
      },
    ],
    pointsTitle: 'One Procedure, the Files and What They Did',
    practice: harnessPractice,
    title: 'Turn an SOP Into an AI Agent That Follows It',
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
