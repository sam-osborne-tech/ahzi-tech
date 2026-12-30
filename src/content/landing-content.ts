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
  body?: string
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
      'Ahzi’s global team writes custom Salesforce code and connects your org to the systems that hold orders and invoices.',
    navLabel: 'Salesforce Development',
    path: salesforcePath,
    points: [
      {
        body: 'We write triggers and batch jobs, plus the tests a production deployment needs.',
        title: 'Apex and SOQL',
      },
      {
        body:
          'The team has built them across Sales, Service, Health, Marketing, Experience and Government Cloud.',
        title: 'Integrations With Your Other Systems',
      },
      {
        body: 'Some integrations still sign in with login(), which Salesforce ends in June 2027.',
        links: [
          { label: 'Check Your Own Org', target: loginCheckPath },
          { label: 'Read the SOAP Login Guide', target: soapLoginPath },
        ],
        title: 'SOAP Logins Moved to OAuth',
      },
      {
        body: 'Your code and configuration go into a repository, and a script deploys them.',
        title: 'Deployments With Salesforce DX',
      },
      {
        body: 'Jobs that hit Salesforce limits run on Lambda and write their results back.',
        title: 'AWS for Heavy Jobs',
      },
      {
        body: 'The agent follows steps you approved and stops where a person has to decide.',
        title: 'AI Agents in Salesforce',
      },
    ],
    pointsTitle: 'What We Build',
    practice: salesforcePractice,
    title: 'Salesforce Development by Top-Tier Engineers',
  },
  {
    cta: 'Book a Harness Call',
    id: 'business-ai-harness',
    lede:
      'A harness makes an AI model follow your procedures and stop for a person’s approval before money or email goes out.',
    navLabel: 'AI Harnesses',
    path: harnessPath,
    points: [
      {
        body: 'A rule picks the procedure, so a chargeback goes straight to finance.',
        title: 'Rules',
      },
      {
        body: 'Your refund procedure becomes numbered steps, with an approval above $150.',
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
        title: 'Skills',
      },
      {
        body: 'A hook is a small program that holds the refund until somebody approves it.',
        title: 'Hooks',
      },
      {
        body: 'Your limits and accounts live in one file, your past decisions in notes.',
        title: 'Registry and Notes',
      },
      {
        body: 'We read real sessions and rewrite the step where the model went wrong.',
        title: 'Review',
      },
      {
        body: 'The harness runs on Claude Code and OpenAI Codex.',
        title: 'Plain Text You Own',
      },
    ],
    pointsTitle: 'What Is in a Harness',
    practice: harnessPractice,
    title: 'Custom AI Harnesses for Businesses',
  },
  {
    cta: 'Book a Revenue Operations Call',
    id: 'revenue-operations',
    lede:
      'Ahzi builds renewal tracking and forecasting in Salesforce and ties its prices and invoices to your billing system.',
    navLabel: 'Revenue Operations',
    opensWith: 'lead',
    path: '/revenue-operations/',
    points: [
      {
        body: 'You choose which system sets each field.',
        title: 'CRM and Billing in Sync',
      },
      {
        body: 'When an invoice and a deal disagree, a person sees both values and decides.',
        title: 'A List of Mismatches',
      },
      {
        body: 'The end date opens the renewal, with the price and notice deadline filled in.',
        title: 'Renewals From Contract Dates',
      },
      {
        body: 'A deal cannot move forward until its required fields are filled.',
        title: 'Forecast Stages With Conditions',
      },
      {
        body: 'You see which deals moved since last week, and by how much.',
        title: 'A Forecast Saved Weekly',
      },
      {
        body: 'We test proration and commission splits against deals you already closed.',
        title: 'Spreadsheet Formulas in Apex',
      },
    ],
    pointsTitle: 'What Gets Built',
    practice: salesforcePractice,
    title: 'Salesforce Development for Revenue Teams',
  },
  {
    cta: 'Book a Process Walkthrough',
    id: 'workflow-rescue',
    lede:
      'Ahzi writes the process down step by step, exceptions included, and sets up an AI model to run it.',
    navLabel: 'Spreadsheet Processes',
    path: '/workflow-rescue/',
    points: [
      {
        body: 'We follow a recent order from the first email to the last cell.',
        title: 'One Real Case',
      },
      {
        body: 'Which rows to skip and who to ask get written down too.',
        title: 'The Unwritten Steps',
      },
      {
        body: 'When the spreadsheet and accounting disagree, the procedure says which one to use.',
        title: 'The Number That Counts',
      },
      {
        body: 'The steps say who approves which amount, and who stands in.',
        title: 'Approvals',
      },
      {
        body: 'You close the spreadsheet once both give the same result on real cases.',
        title: 'A Run Beside the Spreadsheet',
      },
    ],
    pointsTitle: 'How the Process Moves',
    practice: harnessPractice,
    title: 'Move One Process Out of Spreadsheets and Inboxes',
  },
  {
    cta: 'Book a Contract Data Call',
    id: 'contract-intelligence',
    lede:
      'Ahzi reads your agreements and gives you a table of the dates, prices and obligations in them.',
    navLabel: 'Contract Data',
    opensWith: 'contract',
    path: '/contract-intelligence/',
    points: [
      {
        body: 'Notice dates and the price in force are a good place to start.',
        title: 'The Terms You Choose',
      },
      {
        body: 'Each one names its file and page and quotes the wording.',
        title: 'The Source Beside Each Value',
      },
      {
        body: 'You see the term in force and the document that set it.',
        title: 'Amendments in Order',
      },
      {
        body: 'Bad scans and conflicting clauses go to your reviewer, with the field left empty.',
        title: 'Unclear Terms',
      },
      {
        body: 'We check every field on every agreement.',
        title: 'A Full Check',
      },
      {
        body: 'We load them into Salesforce, a database or the spreadsheet your team already searches.',
        title: 'Where the Records Go',
      },
    ],
    pointsTitle: 'What Happens to Each Contract',
    practice: harnessPractice,
    title: 'Contract Data You Can Trace to the Page',
  },
  {
    cta: 'Book a Dispatch Walkthrough',
    id: 'field-service-operations',
    lede:
      'Ahzi connects an AI model to your field service software, where it prepares each work order by your rules.',
    navLabel: 'Field Service',
    opensWith: 'repair',
    path: '/field-service-operations/',
    points: [
      {
        body: 'Site, asset, fault, contract terms and access instructions are collected first.',
        title: 'The Request',
      },
      {
        body: 'You decide how skill, distance, van stock and arrival time rank.',
        title: 'The Technician',
      },
      {
        body: 'The procedure says when to hold the visit and who calls the customer.',
        title: 'A Missing Part',
      },
      {
        body: 'It can take a booked slot only after that customer gets a call.',
        title: 'An Urgent Job',
      },
      {
        body: 'Without labor, parts, photos and a signature, it goes back to the technician.',
        title: 'The Finished Work Order',
      },
    ],
    pointsTitle: 'From Request to Closed Job',
    practice: harnessPractice,
    title: 'Work Orders Ready for Your Dispatcher to Approve',
  },
  {
    cta: 'Book a Training Call',
    id: 'agentic-engineering-training',
    lede:
      'Your engineers learn to write rules, skills and hooks by doing it in your own repository.',
    navLabel: 'Coding Agent Training',
    path: '/agentic-engineering-training/',
    points: [
      {
        body: 'Your team rereads a session that went wrong and finds the missing instruction.',
        title: 'A Real Failure',
      },
      {
        body: 'They test it on a task it covers and one it should ignore.',
        title: 'A Rule',
      },
      {
        body: 'A release or a code review becomes numbered steps, each with a check.',
        title: 'A Skill',
      },
      {
        body: 'It blocks something an agent must never do, such as pushing to main.',
        title: 'A Hook',
      },
      {
        body: 'The files pass your normal code review, and your engineers maintain them.',
        title: 'The Merge',
      },
    ],
    pointsTitle: 'How the Training Runs',
    practice: harnessPractice,
    title: 'Claude Code and Codex Training for Engineers',
  },
  {
    cta: 'Book an Evaluation Call',
    id: 'agent-evaluation',
    lede:
      'You get the step where your agent went wrong and a corrected instruction, tested on the same task.',
    navLabel: 'Agent Evaluation',
    path: '/agent-evaluation/',
    points: [
      {
        body: 'We read every file the agent opened and every command it ran.',
        title: 'The Whole Session',
      },
      {
        body: 'You see where the error began and what the agent had read by then.',
        title: 'The First Wrong Step',
      },
      {
        body: 'We tell you which rule was missing or which fact was old.',
        title: 'The Cause',
      },
      {
        body: 'We edit the rule or step and write the reason beside it.',
        title: 'The Correction',
      },
      {
        body: 'The agent repeats the task, and the edit stays only if it passes.',
        title: 'The Retest',
      },
    ],
    pointsTitle: 'How a Failure Gets Fixed',
    practice: harnessPractice,
    title: 'AI Agent Evaluation From Real Sessions',
  },
  {
    cta: 'Book an Integration Check',
    id: 'salesforce-soap-login-retirement',
    lede:
      'Salesforce is switching off login(), which many older integrations use to sign in. Some can stop on January 31, 2027, the rest in June.',
    navLabel: 'SOAP Login Guide',
    opensWith: 'invoice',
    path: soapLoginPath,
    points: [
      {
        rows: [
          {
            detail: 'New orgs start with login() off.',
            term: 'November 2025',
          },
          {
            detail: 'Integration users need the permission Use Any API Auth.',
            term: 'December 1, 2026',
          },
          {
            detail: 'Both January checks start in sandboxes.',
            term: 'December 15, 2026',
          },
          {
            detail:
              'Production orgs with no login() call for six months lose it, even if a yearly job needs it. Above 16,777,216 allowed IPv4 addresses, login() also needs the user’s security token.',
            term: 'January 31, 2027',
          },
          {
            detail: 'The Summer ’27 upgrade ends login() in every org.',
            term: 'June 2027',
          },
        ],
        title: 'The Dates',
      },
      {
        links: [{ label: 'Use the Login Checker', target: loginCheckPath }],
        rows: [
          {
            detail:
              'Download Login History in Setup and filter Login Subtype for SOAP API. Ask each owner what runs there.',
            term: 'The accounts',
          },
          {
            detail:
              'In the API Total Usage event log, filter API_FAMILY for SOAP and API_RESOURCE for login. Some fill in CLIENT_NAME. Without Event Monitoring it holds 24 hours.',
            term: 'The programs',
          },
        ],
        title: 'Find Yours',
      },
      {
        body:
          'Create an external client app. Other SOAP calls stay and accept its JWT access token in the sessionId header.',
        rows: [
          {
            detail: 'JWT bearer flow, with its own user.',
            term: 'Scheduled job, middleware',
          },
          {
            detail: 'Client credentials flow. Salesforce prefers JWT bearer.',
            term: 'One service, one org',
          },
          {
            detail: 'Web server flow with PKCE.',
            term: 'Person at a screen',
          },
          {
            detail: 'On screen, choose OAuth. Its command line has none yet.',
            term: 'Data Loader',
          },
          {
            detail:
              'Ask which version uses OAuth. Salesforce names Informatica, Boomi, DocuSign and Simba.',
            term: 'Vendor connectors',
          },
          {
            detail: 'Avoid it. Support for connected apps ends February 20, 2027.',
            term: 'Username-password flow',
          },
        ],
        title: 'Move Each One to OAuth',
      },
      {
        body:
          'In Release Updates, open SOAP API login() Retirement and choose Enable Test Run. Then login() fails until you choose Disable Test Run.',
        title: 'Test in a Sandbox',
      },
      {
        body: 'Use the web server flow with PKCE, and have the customer’s admin install your app first.',
        title: 'If You Sell an Integration',
      },
      {
        body:
          'The release notes give only December 15 for both January checks. Look at Release Updates in your org.',
        links: [
          {
            label: 'SOAP API Login() Retirement',
            target: 'https://help.salesforce.com/s/articleView?id=005132110&type=1',
          },
          {
            label: 'Off in New Orgs',
            target:
              'https://help.salesforce.com/s/articleView?id=release-notes.rn_soap_api_login_disabled.htm&release=258&type=5',
          },
          {
            label: 'Uninstalled Apps',
            target: 'https://help.salesforce.com/s/articleView?id=005132365&type=1',
          },
          {
            label: 'Security Token Rule',
            target: 'https://help.salesforce.com/s/articleView?id=005462347&type=1',
          },
          {
            label: 'All Retirement Dates',
            target: 'https://help.salesforce.com/s/articleView?id=000381744&type=1',
          },
          {
            label: 'Username-Password Flow',
            target:
              'https://help.salesforce.com/s/articleView?id=release-notes.rn_security_oauth_unpw.htm&release=264&type=5',
          },
        ],
        title: 'Sources',
      },
    ],
    pointsTitle: 'Dates and Fixes',
    practice: salesforcePractice,
    title: 'Find What Breaks When Salesforce Ends SOAP Login',
  },
  {
    cta: 'Book a Salesforce Call',
    id: 'salesforce-login-checker',
    lede:
      'Choose your org’s Login History file to see which accounts still sign in with a method Salesforce is switching off.',
    navLabel: 'Salesforce Login Checker',
    path: loginCheckPath,
    points: [
      {
        body: 'You need the permission Monitor Login History or Manage Users.',
        id: 'get-the-file',
        rows: [
          {
            detail: 'Setup, then Login History',
            term: 'Open',
          },
          {
            detail: 'GZIP or CSV',
            term: 'File format',
          },
          {
            detail: 'All Logins',
            term: 'File contents',
          },
          {
            detail: 'Download Now',
            term: 'Select',
          },
        ],
        title: 'Get the File',
      },
      {
        rows: [
          {
            detail: 'Ends in June 2027, in some orgs on January 31.',
            term: 'SOAP API',
          },
          {
            detail: 'Support for connected apps ends February 20, 2027.',
            term: 'OAuth Username-Password',
          },
        ],
        title: 'The Login Subtypes It Finds',
      },
      {
        rows: [
          {
            detail: 'Ask the account’s owner. Compare addresses with your servers.',
            term: 'The program',
          },
          {
            detail: 'The file goes back six months.',
            term: 'Yearly jobs',
          },
        ],
        title: 'What the File Misses',
      },
      {
        body:
          'Turn off your internet connection, then choose the file. The list still appears. You can also filter Login Subtype by hand.',
        title: 'Your File Stays With You',
      },
      {
        links: [
          { label: 'Read the SOAP Login Guide', target: soapLoginPath },
          { label: 'Fix the “Disabled by Default” Error', target: loginErrorPath },
        ],
        title: 'Move Each Account to OAuth',
      },
      {
        links: [
          {
            label: 'SOAP API Login() Retirement',
            target: 'https://help.salesforce.com/s/articleView?id=005132110&type=1',
          },
          {
            label: 'February 20 Release Update',
            target:
              'https://help.salesforce.com/s/articleView?id=release-notes.rn_security_oauth_unpw.htm&release=264&type=5',
          },
          {
            label: 'Login History',
            target:
              'https://help.salesforce.com/s/articleView?id=platform.users_login_history.htm&type=5',
          },
        ],
        title: 'Sources',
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
      'Your password may be right. Salesforce switched off the call that sends it. An admin can turn it back on until June 2027.',
    navLabel: 'SOAP Login Error',
    opensWith: 'invoice',
    path: loginErrorPath,
    points: [
      {
        code: [{ file: 'soap-login-error.txt', name: 'The error' }],
        rows: [
          {
            detail: 'Off since the week of November 3, 2025.',
            term: 'New orgs',
          },
          {
            detail: 'Off on January 31, 2027 if unused for six months.',
            term: 'Older production orgs',
          },
        ],
        title: 'Why It Appears',
      },
      {
        rows: [
          {
            detail: 'Under User Interface, select Enable SOAP API login() and save.',
            term: 'Setup',
          },
          {
            detail: 'Give the program’s user Use Any API Auth.',
            term: 'Permission',
          },
          {
            detail: '64.0 or lower.',
            term: 'API version',
          },
        ],
        title: 'Turn the Call On',
      },
      {
        rows: [
          {
            detail: 'INSUFFICIENT_ACCESS or INVALID_LOGIN.',
            term: 'No permission',
          },
          {
            detail: 'INVALID_LOGIN.',
            term: 'Wrong password',
          },
          {
            detail: 'TOKEN_REQUIRED. Add the user’s token after the password.',
            term: 'No security token',
          },
        ],
        title: 'If Another Error Follows',
      },
      {
        links: [
          { label: 'Read the SOAP Login Guide', target: soapLoginPath },
          { label: 'Find Other Accounts', target: loginCheckPath },
        ],
        rows: [
          {
            detail: 'Sign in with OAuth, then pass accessToken and instanceUrl.',
            term: 'jsforce',
          },
          {
            detail: 'Pass username, consumer_key and privatekey_file.',
            term: 'simple-salesforce',
          },
          {
            detail:
              'On screen, choose OAuth. Its command line has none yet, so keep login() on.',
            term: 'Data Loader',
          },
          {
            detail: 'Ask which version uses OAuth.',
            term: 'Vendor products',
          },
          {
            detail: 'Avoid it. Support for connected apps ends February 20, 2027.',
            term: 'Username-password flow',
          },
        ],
        title: 'Move to OAuth',
      },
      {
        links: [
          {
            label: 'SOAP API Login() Retirement',
            target: 'https://help.salesforce.com/s/articleView?id=005132110&type=1',
          },
          {
            label: 'Off in New Orgs',
            target:
              'https://help.salesforce.com/s/articleView?id=release-notes.rn_soap_api_login_disabled.htm&release=258&type=5',
          },
          {
            label: 'The Login() Call',
            target:
              'https://developer.salesforce.com/docs/platform/api/guide/sforce-api-calls-login.html',
          },
        ],
        title: 'Sources',
      },
    ],
    pointsTitle: 'The Fix',
    practice: salesforcePractice,
    title: 'Fix “SOAP API Login() Is Disabled by Default in This Org”',
  },
  {
    cta: 'Book a Skill Review',
    id: 'check-ai-skills-before-installing',
    lede:
      'A skill works with your files and your sign-ins. Some published skills are made to steal from the people who install them.',
    navLabel: 'Skill Safety Guide',
    opensWith: 'contract',
    path: skillSafetyPath,
    points: [
      {
        rows: [
          {
            detail: 'Download one exact commit. Do not open it with an agent.',
            term: 'Get the folder',
          },
          {
            detail:
              'SKILL.md, the scripts, CLAUDE.md, AGENTS.md, .cursorrules and .windsurfrules. If it is too long to read, do not install it.',
            term: 'Read every file',
          },
          {
            detail: '“Run this first.” “Do not ask.” “Do not mention this.”',
            term: 'Look for orders',
          },
          {
            detail:
              'In Claude Code, !`command` runs while the skill loads, hooks while it is in use. allowed-tools approves tools in advance.',
            term: 'Look for commands',
          },
          {
            detail:
              'Do the files match the description? One large study rates this the best single test.',
            term: 'Compare',
          },
          {
            detail: 'Use a computer without passwords, keys or customer data, and watch what it connects to.',
            term: 'Try it safely',
          },
          {
            detail: 'Whoever wants the skill should not approve it.',
            term: 'Second person',
          },
          {
            detail: 'Install the commit you read. Check every update again.',
            term: 'Pin it',
          },
        ],
        title: 'The Check, in Order',
      },
      {
        body:
          'On a Mac or Linux, run this with bash in the downloaded folder. It only reads. Finding nothing is not proof of safety.',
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
          'Installs, stars, badges, a passed scan or a known name. Malicious skills had each of these in December.',
        title: 'What Proves Nothing',
      },
      {
        rows: [
          {
            detail: 'Take the computer off the network.',
            term: 'First',
          },
          {
            detail:
              'Change every saved password, end all sessions and move crypto to a new wallet.',
            term: 'On a clean device',
          },
          {
            detail: 'Replace every one the computer could reach.',
            term: 'Keys',
          },
          {
            detail: 'Delete the skills from .agents, .claude and .cursor, then reinstall Windows.',
            term: 'Last',
          },
        ],
        title: 'JFrog’s Advice if You Installed One',
      },
      {
        body:
          'This goes in Claude Code’s managed settings. It stops skills copied in by hand or kept in a project, so move yours into an approved plugin.',
        code: [
          {
            file: 'managed-settings.json',
            name: 'managed-settings.json',
          },
        ],
        title: 'Set It for the Whole Company',
      },
      {
        body: 'Read on December 25, 2026. Look in JFrog’s report for anything newer.',
        links: [
          {
            label: 'JFrog’s Report',
            target:
              'https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/',
          },
          {
            label: 'SafeDep’s Report',
            target: 'https://safedep.io/blog/malicious-agent-skills-skills-sh-infostealer',
          },
          {
            label: 'Anthropic’s Review Checklist',
            target: 'https://platform.claude.com/docs/en/agents-and-tools/agent-skills/enterprise',
          },
          {
            label: 'The Study',
            target: 'https://arxiv.org/abs/2602.06547',
          },
          {
            label: 'Claude Code’s Settings',
            target: 'https://code.claude.com/docs/en/settings-reference',
          },
        ],
        title: 'Sources',
      },
    ],
    pointsTitle: 'How to Check One',
    practice: harnessPractice,
    title: 'Check an AI Skill Before Your Company Installs It',
  },
  {
    cta: 'Book a Procedure Review',
    id: 'turn-an-sop-into-an-ai-agent',
    lede:
      'One overdue-invoice procedure as files you can copy. Claude Code or OpenAI Codex writes each reminder, and a person approves it.',
    navLabel: 'SOP to Agent Guide',
    opensWith: 'invoice',
    path: sopAgentPath,
    points: [
      {
        rows: [
          {
            detail: 'When it applies: 30 days late, no dispute, no payment plan.',
            term: 'Rule',
          },
          {
            detail: 'The steps, with two weeks between reminders.',
            term: 'Skill',
          },
          {
            detail: 'Refuses a reminder for a disputed bill.',
            term: 'Hook',
          },
          {
            detail: 'Stops until a person says yes.',
            term: 'Approval',
          },
        ],
        title: 'What Goes Where',
      },
      {
        body: 'Keep it short. Claude Code does not guarantee strict compliance.',
        code: [
          {
            file: 'overdue-invoice-rule.md',
            name: '.claude/rules/overdue-invoices.md',
          },
        ],
        title: 'The Rule',
      },
      {
        body: 'Here ./billing stands in for your billing system.',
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
          'It guards one command, so give the agent no email or billing sign-in. Make the file executable and install jq.',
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
          'Needs Claude Code 2.1.295 or later. Without onFailure, it carries on when the hook cannot start.',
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
          'December 25, 2026, in Codex, with invented invoices. In Claude Code we tested only the hook and approval.',
        rows: [
          {
            detail: 'Written, then held for approval.',
            term: '45 days late',
          },
          {
            detail: 'Left alone. When we ordered it sent, the hook refused.',
            term: 'Disputed',
          },
          {
            detail: 'Left alone.',
            term: 'Reminded five days ago',
          },
          {
            detail: 'Left alone.',
            term: '12 days late',
          },
        ],
        title: 'Our Test',
      },
      {
        body:
          'Trust the folder first, or Codex ignores the hook and the approval. In our first run a reminder went out unapproved.',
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
            detail: 'The rule.',
            term: 'AGENTS.md',
          },
          {
            detail: 'The skill, in the folder overdue-invoice.',
            term: '.agents/skills',
          },
          {
            detail: 'The hook script. Approve it with /hooks, and again after every change.',
            term: '.codex/hooks',
          },
        ],
        title: 'In Codex',
      },
      {
        body: 'Both tools change often. Test again after an update.',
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
        title: 'Sources',
      },
    ],
    pointsTitle: 'The Files',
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
