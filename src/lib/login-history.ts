import { createCsvSplitter, separatorOf } from './csv'

// The sign-ins that Salesforce is switching off, as its Login History names them.
export type EndingSignIn = 'oauth' | 'soap'

export type EndingAccount = {
  addresses: string[]
  apiVersions: string[]
  application: string
  // Why the latest sign-in failed. Empty when it worked.
  failing: string
  failures: number
  last: string
  programs: string[]
  signIn: EndingSignIn
  times: number
  username: string
}

export type LoginReport = {
  accounts: EndingAccount[]
  from: string
  // Files without the subtype column cannot tell the OAuth sign-in apart.
  hasSubtypes: boolean
  rows: number
  // The day of the latest login() call as a number, such as 20261224.
  soapLastDay: number
  to: string
}

export type FileFault = 'columns' | 'empty' | 'packed' | 'unread'

export class FileError extends Error {
  readonly fault: FileFault

  constructor(fault: FileFault) {
    super(fault)
    this.fault = fault
  }
}

type Column =
  | 'apiType'
  | 'apiVersion'
  | 'application'
  | 'browser'
  | 'client'
  | 'forwarded'
  | 'source'
  | 'status'
  | 'subtype'
  | 'time'
  | 'type'
  | 'username'

// Two readings of one time, because 05/06 is a day in May or in June.
type Moment = { dayFirst: number; monthFirst: number }
type Latest = { at: number; status: string }

type Tally = {
  addresses: Map<string, number>
  apiVersions: Set<string>
  application: string
  failures: number
  latest: { dayFirst: Latest; monthFirst: Latest }
  programs: Set<string>
  signIn: EndingSignIn
  times: number
  username: string
}

const headerRows = 10
const secondsInDay = 100_000
const works = 'success'
const empty = new Set(['', 'n/a', 'unknown'])
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const callerTypes = new Set(['otherapexapi', 'otherapi', 'partner', 'partnerproduct'])

// How each column name begins. Salesforce adds a time zone or the word IP to some.
const columnNames: Record<Column, readonly string[]> = {
  apiType: ['apitype'],
  apiVersion: ['apiversion'],
  application: ['application'],
  browser: ['browser'],
  client: ['clientversion'],
  forwarded: ['forwardedfor'],
  source: ['sourceip'],
  status: ['status', 'loginstatus'],
  subtype: ['loginsubtype'],
  time: ['logintime', 'logindate'],
  type: ['logintype'],
  username: ['username', 'userid'],
}

const lettersOf = (text: string) => text.toLowerCase().replace(/[^a-z]/g, '')

function findColumns(cells: readonly string[]) {
  const names = cells.map(lettersOf)
  const found = Object.entries(columnNames).map(([column, spellings]) => {
    const begins = (name: string) => spellings.some((spelling) => name.startsWith(spelling))
    return [column, names.findIndex(begins)]
  })
  const columns = Object.fromEntries(found) as Record<Column, number>
  const tellsSignIn = columns.subtype >= 0 || (columns.type >= 0 && columns.apiType >= 0)
  return columns.username >= 0 && tellsSignIn ? columns : undefined
}

const datePattern = /^(\d{1,4})[-/.](\d{1,2})[-/.](\d{1,4})/
const clockPattern = /(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(?:([ap])\.?m)?/i

function secondsOf(text: string) {
  const clock = clockPattern.exec(text)
  if (!clock) return 0

  const [, hour, minute, second = '0', half = ''] = clock
  const hours = half ? (Number(hour) % 12) + (half.toLowerCase() === 'p' ? 12 : 0) : Number(hour)
  return hours * 3600 + Number(minute) * 60 + Number(second)
}

function readMoment(text: string): Moment | undefined {
  const date = datePattern.exec(text)
  if (!date) return undefined

  const [one, two, three] = date.slice(1).map(Number)
  const seconds = secondsOf(text.slice(date[0].length))
  const momentOf = (year: number, month: number, day: number) =>
    (year * 10_000 + month * 100 + day) * secondsInDay + seconds
  if (one > 31) {
    const at = momentOf(one, two, three)
    return { dayFirst: at, monthFirst: at }
  }

  const year = three < 100 ? three + 2000 : three
  return { dayFirst: momentOf(year, two, one), monthFirst: momentOf(year, one, two) }
}

const dayOf = (moment: number) => Math.floor(moment / secondsInDay)

export function dateText(day: number) {
  const month = months[(Math.floor(day / 100) % 100) - 1]
  return month ? `${month} ${day % 100}, ${Math.floor(day / 10_000)}` : ''
}

function signInOf(subtype: string, type: string, apiType: string): EndingSignIn | undefined {
  const name = lettersOf(subtype)
  if (name.startsWith('soapapi')) return 'soap'
  if (name.startsWith('oauthusernamepassword')) return 'oauth'

  const isSoap = lettersOf(apiType).startsWith('soap') && callerTypes.has(lettersOf(type))
  return !name && isSoap ? 'soap' : undefined
}

function createTally(username: string, signIn: EndingSignIn, application: string): Tally {
  const never = { at: 0, status: '' }
  return {
    addresses: new Map(),
    apiVersions: new Set(),
    application,
    failures: 0,
    latest: { dayFirst: never, monthFirst: never },
    programs: new Set(),
    signIn,
    times: 0,
    username,
  }
}

const isFilled = (text: string) => !empty.has(text.toLowerCase())

// Collects what a file says, one row at a time, and keeps only the sign-ins that end.
function createCollector() {
  const tallies = new Map<string, Tally>()
  const bounds = { dayFirst: [Infinity, 0], monthFirst: [Infinity, 0] }
  let columns: Record<Column, number> | undefined
  let isDayFirst = false
  let rows = 0
  let seen = 0

  const count = (cells: readonly string[], place: Record<Column, number>) => {
    const read = (column: Column) => cells[place[column]]?.trim() ?? ''
    const moment = readMoment(read('time'))
    rows += 1
    if (moment) {
      // Only one of the two readings gives a real month on every row.
      if (Math.floor(dayOf(moment.monthFirst) / 100) % 100 > 12) isDayFirst = true
      for (const order of ['dayFirst', 'monthFirst'] as const) {
        bounds[order][0] = Math.min(bounds[order][0], moment[order])
        bounds[order][1] = Math.max(bounds[order][1], moment[order])
      }
    }

    const signIn = signInOf(read('subtype'), read('type'), read('apiType'))
    if (!signIn) return

    // A cell can hold line ends, which would break the list it goes into.
    const readLine = (column: Column) => read(column).replace(/\s+/g, ' ')
    const username = readLine('username')
    const application = isFilled(readLine('application')) ? readLine('application') : ''
    const key = [signIn, username.toLowerCase(), application].join('\n')
    const tally = tallies.get(key) ?? createTally(username, signIn, application)
    tallies.set(key, tally)

    const status = readLine('status')
    const failure = lettersOf(status) === works || status === '0' ? '' : status
    tally.times += 1
    if (failure) tally.failures += 1
    for (const order of ['dayFirst', 'monthFirst'] as const) {
      const at = moment?.[order] ?? 0
      if (at >= tally.latest[order].at) {
        tally.latest = { ...tally.latest, [order]: { at, status: failure } }
      }
    }

    const address = isFilled(read('forwarded')) ? read('forwarded') : read('source')
    if (isFilled(address)) tally.addresses.set(address, (tally.addresses.get(address) ?? 0) + 1)
    if (isFilled(read('apiVersion'))) tally.apiVersions.add(read('apiVersion'))
    for (const program of [readLine('client'), readLine('browser')]) {
      if (isFilled(program)) tally.programs.add(program)
    }
  }

  const accountOf = (tally: Tally): EndingAccount => {
    const { at, status } = tally.latest[isDayFirst ? 'dayFirst' : 'monthFirst']
    const byUse = [...tally.addresses].sort(([, one], [, other]) => other - one)
    return {
      addresses: byUse.map(([address]) => address),
      apiVersions: [...tally.apiVersions].sort((one, other) => Number(one) - Number(other)),
      application: tally.application,
      failing: at ? status : '',
      failures: tally.failures,
      last: dateText(dayOf(at)),
      programs: [...tally.programs],
      signIn: tally.signIn,
      times: tally.times,
      username: tally.username,
    }
  }

  return {
    add(cells: string[]) {
      if (columns) {
        count(cells, columns)
        return
      }
      seen += 1
      columns = findColumns(cells)
      if (!columns && seen >= headerRows) throw new FileError('columns')
    },
    report(): LoginReport {
      if (!columns) throw new FileError(seen ? 'columns' : 'empty')

      const order = isDayFirst ? 'dayFirst' : 'monthFirst'
      const all = [...tallies.values()]
      const soapMoments = all
        .filter(({ signIn }) => signIn === 'soap')
        .map(({ latest }) => latest[order].at)
      // The OAuth sign-in ends first. After that the busiest accounts lead.
      const sorted = all.sort(
        (one, other) =>
          one.signIn.localeCompare(other.signIn) ||
          other.times - one.times ||
          one.username.localeCompare(other.username),
      )
      return {
        accounts: sorted.map(accountOf),
        from: bounds[order][1] ? dateText(dayOf(bounds[order][0])) : '',
        hasSubtypes: columns.subtype >= 0,
        rows,
        soapLastDay: dayOf(Math.max(0, ...soapMoments)),
        to: dateText(dayOf(bounds[order][1])),
      }
    },
  }
}

const startsWith = (bytes: Uint8Array, signature: readonly number[]) =>
  signature.every((byte, at) => bytes[at] === byte)

const longestStretch = 40

// Gives the browser a turn, so the page keeps moving while a large file is read. A timer
// would do that too, but browsers slow timers down in a tab that is not in front.
function rest() {
  return new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => {
      port1.close()
      resolve()
    }
    port2.postMessage(undefined)
  })
}

const gzipSignature = [0x1f, 0x8b]
const zipSignature = [0x50, 0x4b]

function textOf(file: Blob, isGzip: boolean, onRead: (share: number) => void) {
  let read = 0
  const counter = new TransformStream<BufferSource, BufferSource>({
    transform(chunk, controller) {
      read += chunk.byteLength
      onRead(read / file.size)
      controller.enqueue(chunk)
    },
  })
  const counted = (file.stream() as ReadableStream<BufferSource>).pipeThrough(counter)
  const plain = isGzip ? counted.pipeThrough(new DecompressionStream('gzip')) : counted
  return (plain as ReadableStream<BufferSource>).pipeThrough(new TextDecoderStream())
}

// Reads the CSV or GZIP file that Salesforce gives an admin. It is read in pieces, so
// a file with millions of sign-ins does not have to fit in memory.
export async function readLoginHistory(file: Blob, onRead: (share: number) => void) {
  if (!file.size) throw new FileError('empty')

  const start = new Uint8Array(await file.slice(0, 2).arrayBuffer())
  if (startsWith(start, zipSignature)) throw new FileError('packed')

  const collector = createCollector()
  const reader = textOf(file, startsWith(start, gzipSignature), onRead).getReader()
  let splitter: ReturnType<typeof createCsvSplitter> | undefined
  let opening = ''
  let restedAt = performance.now()
  const begin = () => {
    splitter = createCsvSplitter(separatorOf(opening.split('\n', 1)[0]), collector.add)
    splitter.push(opening)
  }

  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (performance.now() - restedAt > longestStretch) {
        await rest()
        restedAt = performance.now()
      }
      if (splitter) {
        splitter.push(value)
        continue
      }
      opening += value
      if (opening.includes('\n')) begin()
    }
  } catch (error) {
    await reader.cancel().catch(() => undefined)
    throw error instanceof FileError ? error : new FileError('unread')
  }

  if (!splitter) begin()
  splitter?.end()
  return collector.report()
}
