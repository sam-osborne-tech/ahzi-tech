// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readinessQuestions } from '../lib/workflow-readiness'
import { WorkflowDiagnostic } from './workflow-diagnostic'

afterEach(cleanup)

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

  it('returns the completed result and clears it on reset', async () => {
    const onResult = vi.fn()
    const user = userEvent.setup()

    render(<WorkflowDiagnostic onResult={onResult} />)

    for (const question of readinessQuestions) {
      await user.click(screen.getByRole('radio', { name: question.options[2].label }))
    }

    await waitFor(() => {
      expect(onResult).toHaveBeenLastCalledWith(
        expect.objectContaining({
          band: 'review-ready',
          focus: [],
          score: 10,
        }),
      )
    })

    await user.click(screen.getByRole('button', { name: 'Reset' }))

    await waitFor(() => expect(onResult).toHaveBeenLastCalledWith(null))
  })
})
