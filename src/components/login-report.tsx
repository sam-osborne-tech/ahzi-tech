import { useEffect, useRef, useState } from 'react'
import { soapLoginPath } from '../content/landing-content'
import { offerLeadDraft } from '../lib/lead-draft'
import type { EndingAccount, LoginReport } from '../lib/login-history'
import {
  countText,
  draftText,
  isCheckAhead,
  rangeText,
  rowsOf,
  tableText,
  yearlyCheckText,
} from '../lib/login-list'
import { ArrowGlyph } from './arrow-glyph'
import { Button } from './ui/button'

type ReportProps = {
  isExample: boolean
  report: LoginReport
}

const formTarget = '#contact'
const copyLabels = { copied: 'Copied', failed: 'The Browser Blocked It', ready: 'Copy the List' }

function CopyButton({ report }: Pick<ReportProps, 'report'>) {
  const [label, setLabel] = useState(copyLabels.ready)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(tableText(report))
      setLabel(copyLabels.copied)
    } catch {
      setLabel(copyLabels.failed)
    }
  }

  return (
    <button className="button button--outline" onClick={() => void copy()} type="button">
      <span aria-live="polite">{label}</span>
    </button>
  )
}

function FoundLead({ isExample, report }: ReportProps) {
  return (
    <>
      <p>{`Found in ${rangeText(report)}. ${yearlyCheckText(report)}`}</p>
      {isExample ? (
        <p>This is an example file. Choose your own above to see your org.</p>
      ) : (
        <p>
          Ahzi can move {report.accounts.length === 1 ? 'it' : 'them'} to a sign-in that lasts. Put
          the list in the form below, read it over and send it.
        </p>
      )}
      <div className="login-report__actions">
        {isExample ? null : (
          <Button href={formTarget} onClick={() => offerLeadDraft(draftText(report))}>
            Put It in the Form
          </Button>
        )}
        <CopyButton report={report} />
      </div>
    </>
  )
}

function NothingFoundLead({ report }: Pick<ReportProps, 'report'>) {
  return (
    <>
      <p>
        None of the {rangeText(report)} uses login() or the OAuth username-password flow.
      </p>
      <p>
        The file goes back six months, so a job that runs once a year can be missing from it.
        {isCheckAhead()
          ? ' If that job uses login(), the one-time check on January 31 can switch the call off before the job runs again.'
          : null}
      </p>
      <a className="arrow-link" href={soapLoginPath}>
        Read the SOAP Login Guide
        <ArrowGlyph />
      </a>
    </>
  )
}

function Account({ account }: { account: EndingAccount }) {
  return (
    <li>
      <h3>{account.username}</h3>
      <dl className="focus__rows">
        {rowsOf(account).map(({ detail, isUrgent, term }) => (
          <div className={isUrgent ? 'login-report__urgent' : undefined} key={term}>
            <dt>{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
    </li>
  )
}

function headingOf({ accounts }: LoginReport) {
  if (!accounts.length) return 'Nothing in This File Stops Working in 2027'
  return `${countText(accounts.length, 'Connection Stops', 'Connections Stop')} Working in 2027`
}

export function LoginReportSection({ isExample, report }: ReportProps) {
  const headingRef = useRef<HTMLHeadingElement>(null)

  // The answer appears below the button that asked for it, so the page goes there.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.closest('section')?.scrollIntoView()
  }, [report])

  return (
    <section className="focus login-report" id="report">
      <div className="focus__lead">
        <h2 className="display" ref={headingRef} tabIndex={-1}>
          {headingOf(report)}
        </h2>
        {report.accounts.length ? (
          <FoundLead isExample={isExample} report={report} />
        ) : (
          <NothingFoundLead report={report} />
        )}
        {report.hasSubtypes ? null : (
          <p>
            This file has no Login Subtype column, so the OAuth username-password sign-ins in it cannot
            be told apart.
          </p>
        )}
      </div>
      <ul className="focus__points">
        {report.accounts.map((account) => (
          <Account
            account={account}
            key={`${account.signIn} ${account.username} ${account.application}`}
          />
        ))}
      </ul>
    </section>
  )
}
