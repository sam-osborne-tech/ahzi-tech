// @vitest-environment jsdom

import { readFileSync } from 'node:fs'
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { siteContent } from '../content/site-content'
import { AgentLab } from './agent-lab'
import {
  agentLabReducer,
  buildAgentLabRun,
  initialAgentLabState,
  nextScenarioTabIndex,
} from './agent-lab-model'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('AgentLab', () => {
  it('renders direct Agent Lab copy with accessible controls', () => {
    const markup = renderToStaticMarkup(<AgentLab />)

    expect(markup).toContain('Choose an agent. Set the approval policy. Run the trace.')
    expect(markup).not.toMatch(/synthetic|no live model|production execution/i)
    expect(markup).toContain('role="tablist"')
    expect(markup.match(/role="tab"/g)).toHaveLength(siteContent.agentLab.scenarios.length)
    expect(markup).toContain('aria-selected="true"')
    expect(markup).toContain('type="radio"')
    expect(markup).toContain('aria-current="step"')
  })

  it('opens on a route-specific scenario when provided', () => {
    const markup = renderToStaticMarkup(
      <AgentLab initialScenarioId="contract-extraction" />,
    )

    expect(markup).toMatch(
      /<button[^>]*aria-selected="true"[^>]*id="agent-lab-tab-contract-extraction"/,
    )
    expect(markup).toContain(
      'aria-labelledby="agent-lab-tab-contract-extraction"',
    )
  })

  it('holds a review-every-action run at its human approval gate', () => {
    const scenario = siteContent.agentLab.scenarios[0]
    const approvalIndex = buildAgentLabRun(scenario, 'review-every-action', null)
      .findIndex(({ kind }) => kind === 'approval')
    const waiting = {
      ...initialAgentLabState,
      scenarioId: scenario.id,
      stepIndex: approvalIndex,
    }

    expect(agentLabReducer(waiting, { type: 'next' })).toEqual(waiting)

    const approved = agentLabReducer(waiting, { type: 'decide', decision: 'approved' })
    const approvedRun = buildAgentLabRun(scenario, approved.policy, approved.decision)

    expect(approvedRun[approvalIndex].label).toBe('Human approval recorded')
    expect(approvedRun.some(({ kind }) => kind === 'write')).toBe(true)
  })

  it('changes the run path for bounded autonomy and exception routing', () => {
    const lowRiskScenario = siteContent.agentLab.scenarios.find(({ risk }) => risk === 'low')
    expect(lowRiskScenario).toBeDefined()

    const boundedRun = buildAgentLabRun(lowRiskScenario!, 'bounded-autonomy', null)
    expect(boundedRun.some(({ kind }) => kind === 'approval')).toBe(false)
    expect(boundedRun).toContainEqual(expect.objectContaining({
      kind: 'policy',
      label: 'Policy check passed',
    }))

    const exceptionRun = buildAgentLabRun(
      siteContent.agentLab.scenarios[0],
      'review-every-action',
      'exception',
    )
    expect(exceptionRun).toContainEqual(expect.objectContaining({
      kind: 'write',
      label: 'Exception routed',
    }))
    expect(exceptionRun.at(-1)?.evidence).toContain('No system write')
  })

  it('supports keyboard tab movement without trapping focus', () => {
    expect(nextScenarioTabIndex(0, 'ArrowRight', 4)).toBe(1)
    expect(nextScenarioTabIndex(0, 'ArrowLeft', 4)).toBe(3)
    expect(nextScenarioTabIndex(1, 'Home', 4)).toBe(0)
    expect(nextScenarioTabIndex(1, 'End', 4)).toBe(3)
    expect(nextScenarioTabIndex(1, 'Tab', 4)).toBe(1)
  })

  it('moves focus to the approval decision when the gate appears', async () => {
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      queueMicrotask(() => callback(0))
      return 1
    })
    vi.stubGlobal('cancelAnimationFrame', () => undefined)
    const user = userEvent.setup()
    const scenario = siteContent.agentLab.scenarios[0]
    const approvalIndex = buildAgentLabRun(
      scenario,
      'review-every-action',
      null,
    ).findIndex(({ kind }) => kind === 'approval')

    render(<AgentLab />)
    for (let step = 0; step < approvalIndex; step += 1) {
      await user.click(screen.getByRole('button', { name: 'Continue run' }))
    }

    const approveAction = await screen.findByRole('button', {
      name: 'Approve action',
    })
    await waitFor(() => expect(approveAction).toHaveFocus())

    await user.keyboard('{Enter}')
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Continue run' }),
      ).toHaveFocus(),
    )
  })

  it('uses the shared state transition and disables it for reduced motion', () => {
    const markup = renderToStaticMarkup(<AgentLab />)
    const styles = readFileSync('src/index.css', 'utf8')
    const reducedMotion = styles.slice(
      styles.indexOf('@media (prefers-reduced-motion: reduce)'),
    )

    expect(markup).toContain('status-enter')
    expect(reducedMotion).toContain('.status-enter')
    expect(reducedMotion).toContain('animation: none')
  })
})
