import { signInEnds, signInNames } from '../content/login-check-content'
import { dateText, type EndingAccount, type LoginReport } from './login-history'

const shownAddresses = 3
const longestDraft = 1_400
// The one-time check on January 31, 2027 looks back six months.
const lookBackFrom = 20260731
const checkOver = Date.UTC(2027, 1, 1)

const numbers = new Intl.NumberFormat('en-US')

export const countText = (count: number, one: string, many: string) =>
  `${numbers.format(count)} ${count === 1 ? one : many}`

export function addressText({ addresses }: EndingAccount) {
  const more = addresses.length - shownAddresses
  const shown = addresses.slice(0, shownAddresses).join(', ')
  return more > 0 ? `${shown} and ${numbers.format(more)} more` : shown
}

export function signInText({ apiVersions, application, signIn }: EndingAccount) {
  const version = apiVersions.length
    ? `API version ${apiVersions.join(', ')}`
    : ''
  return [signInNames[signIn], application, version].filter(Boolean).join(', ')
}

export function usageText({ failures, last, times }: EndingAccount) {
  const used = countText(times, 'time', 'times')
  const failed = failures ? `, ${numbers.format(failures)} failed` : ''
  return `${used}${failed}${last ? `, last on ${last}` : ''}`
}

export function rowsOf(account: EndingAccount) {
  return [
    { detail: signInText(account), term: 'Signs in with' },
    { detail: usageText(account), term: 'Used' },
    { detail: addressText(account), term: 'Comes from' },
    { detail: account.programs.join(', '), term: 'Program' },
    { detail: account.failing, isUrgent: true, term: 'Failing now' },
    { detail: signInEnds[account.signIn], term: 'Stops' },
  ].filter(({ detail }) => detail)
}

export function rangeText({ from, rows, to }: LoginReport) {
  const signIns = countText(rows, 'sign-in', 'sign-ins')
  if (!from) return signIns
  return from === to ? `${signIns} on ${to}` : `${signIns} from ${from} to ${to}`
}

export const isCheckAhead = () => Date.now() < checkOver

// What the one-time check will make of this org.
export function yearlyCheckText({ soapLastDay }: LoginReport) {
  if (!soapLastDay || !isCheckAhead()) return ''

  const last = `The last login() call in this file was on ${dateText(soapLastDay)}.`
  return soapLastDay >= lookBackFrom
    ? `${last} That is recent enough for the one-time check on January 31, which switches the call off in orgs that have not used it for six months.`
    : `${last} If nothing calls it again before January 31, the one-time check switches it off for the whole org.`
}

const tableColumns: readonly [string, (account: EndingAccount) => number | string][] = [
  ['Username', ({ username }) => username],
  ['Signs in with', ({ signIn }) => signInNames[signIn]],
  ['Application', ({ application }) => application],
  ['API version', ({ apiVersions }) => apiVersions.join(', ')],
  ['Times', ({ times }) => times],
  ['Failed', ({ failures }) => failures],
  ['Last used', ({ last }) => last],
  ['Comes from', ({ addresses }) => addresses.join(', ')],
  ['Program', ({ programs }) => programs.join(', ')],
  ['Failing now', ({ failing }) => failing],
  ['Stops', ({ signIn }) => signInEnds[signIn]],
]

// Pastes into a spreadsheet as one row for each account.
export function tableText({ accounts }: LoginReport) {
  const rows = accounts.map((account) => tableColumns.map(([, read]) => read(account)))
  return [tableColumns.map(([name]) => name), ...rows].map((row) => row.join('\t')).join('\n')
}

// Fits the contact form, so a long list ends with how many more there are.
export function draftText({ accounts }: LoginReport) {
  const count = countText(accounts.length, 'connection that stops', 'connections that stop')
  const lines = [`Our Salesforce login history shows ${count} working in 2027:`]
  let length = lines[0].length

  for (const [index, account] of accounts.entries()) {
    const line = `- ${account.username}: ${signInText(account)}, ${usageText(account)}`
    length += line.length + 1
    if (length > longestDraft) {
      lines.push(`And ${numbers.format(accounts.length - index)} more.`)
      break
    }
    lines.push(line)
  }
  return lines.join('\n')
}
