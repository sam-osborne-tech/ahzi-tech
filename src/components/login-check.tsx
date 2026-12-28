import { useId, type ChangeEvent } from 'react'
import type { LandingPage } from '../content/landing-content'
import { loginCheckContent } from '../content/login-check-content'
import { ArrowGlyph } from './arrow-glyph'
import { HeroSection } from './hero-section'
import { LoginReportSection } from './login-report'
import { useHydrated } from './use-hydrated'
import { useLoginCheck, type LoginCheck as Check } from './use-login-check'

const { another, choose, drop, example, faults, formats, how, privacy, title } = loginCheckContent
const fileTypes = '.csv,.gz,.gzip,text/csv,application/gzip'

type PickerProps = {
  check: Check
  isOver: boolean
  onExample: () => void
  onFile: (file: File) => void
}

function ChooseButton({ check, onFile }: Pick<PickerProps, 'check' | 'onFile'>) {
  const id = useId()
  const isReady = useHydrated()
  // The same file can be chosen twice in a row, so the field is emptied every time.
  const take = ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0]
    if (file) onFile(file)
    target.value = ''
  }

  return (
    <div className="login-check__choose">
      <input accept={fileTypes} className="sr-only" disabled={!isReady} id={id} onChange={take} type="file" />
      <label className="button button--solid" htmlFor={id}>
        {check.state === 'waiting' ? choose : another}
      </label>
    </div>
  )
}

function CheckStatus({ check }: { check: Check }) {
  if (check.state === 'failed') {
    return <p className="login-check__fault" role="alert">{faults[check.fault]}</p>
  }

  return (
    <p className="login-check__note" data-state={check.state} role="status">
      {check.state === 'reading' ? `Reading the file. ${check.percent}% done.` : null}
      {check.state === 'read' ? `Finished reading ${check.name}.` : null}
      {check.state === 'waiting' ? drop : null}
    </p>
  )
}

function FilePicker({ check, isOver, onExample, onFile }: PickerProps) {
  return (
    <div className="login-check" data-clears data-over={isOver || undefined}>
      <div className="login-check__box">
        <h2 className="login-check__title">{title}</h2>
        <p className="login-check__note">{formats}</p>
        <ChooseButton check={check} onFile={onFile} />
        <CheckStatus check={check} />
        <p className="login-check__privacy">{privacy}</p>
      </div>
      <div className="login-check__more">
        <button className="arrow-link" onClick={onExample} type="button">
          {example.label}
          <ArrowGlyph />
        </button>
        <a className="arrow-link" href={how.target}>
          {how.label}
          <ArrowGlyph />
        </a>
      </div>
    </div>
  )
}

// The first screen of the checker page holds the tool itself, and what it found is
// listed directly below.
export function LoginCheck({ landing }: { landing: LandingPage }) {
  const { check, isOver, readExample, readFile } = useLoginCheck()

  return (
    <>
      <HeroSection landing={landing}>
        <FilePicker check={check} isOver={isOver} onExample={readExample} onFile={readFile} />
      </HeroSection>
      {check.state === 'read' ? (
        <LoginReportSection isExample={check.isExample} report={check.report} />
      ) : null}
    </>
  )
}
