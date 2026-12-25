import { useRef } from 'react'
import { stepsPerDocument } from '../content/harness-steps'
import { siteContent } from '../content/site-content'
import { useStepMarks } from './use-step-marks'

const { documentLabel, marksLabel, unit } = siteContent.ownHarness
const total = stepsPerDocument.reduce((sum, count) => sum + count, 0)

function formatCount(count: number) {
  return count.toLocaleString('en-US')
}

function DocumentReadout({ document }: { document: number }) {
  if (document < 0) return <p className="marks__readout">{marksLabel}</p>

  return (
    <p className="marks__readout">
      {documentLabel} {document + 1} of {stepsPerDocument.length}:{' '}
      {formatCount(stepsPerDocument[document])} {unit}
    </p>
  )
}

export function StepMarks() {
  const ref = useRef<HTMLCanvasElement>(null)
  const document = useStepMarks(ref, stepsPerDocument)

  return (
    <div className="marks">
      <p className="marks__count">
        <span className="display marks__figure">{formatCount(total)}</span> {unit}
      </p>
      <canvas aria-hidden="true" className="marks__board" ref={ref} />
      <DocumentReadout document={document} />
    </div>
  )
}
