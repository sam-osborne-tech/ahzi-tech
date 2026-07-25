import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { siteContent } from '../content/site-content'
import { AgentLab } from './agent-lab'
import {
  agentLabReducer,
  buildAgentLabRun,
  initialAgentLabState,
  nextScenarioTabIndex,
  traceTransition,
} from './agent-lab-model'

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

  it('removes trace animation when reduced motion is requested', () => {
    expect(traceTransition(true)).toEqual({ duration: 0 })
    expect(traceTransition(false).duration).toBeGreaterThan(0)
  })
})
