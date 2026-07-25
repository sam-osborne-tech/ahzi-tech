import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { readinessQuestions } from '../lib/workflow-readiness'
import { WorkflowDiagnostic } from './workflow-diagnostic'

describe('WorkflowDiagnostic', () => {
  it('renders the five readiness dimensions as accessible radio groups', () => {
    const markup = renderToStaticMarkup(<WorkflowDiagnostic />)

    expect(markup.match(/<fieldset/g)).toHaveLength(readinessQuestions.length)
    expect(markup.match(/type="radio"/g)).toHaveLength(
      readinessQuestions.length * 3,
    )
    expect(markup).toContain('Complete all five questions.')
    expect(markup).toContain('does not send, store, or track your answers')
  })
})
