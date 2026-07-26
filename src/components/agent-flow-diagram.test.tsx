// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { flowStageKinds, siteContent } from '../content/site-content'
import { toFlowStages } from '../lib/flow-stages'
import { AgentFlowDiagram } from './agent-flow-diagram'

const workflow = siteContent.useCases.items[0]

afterEach(cleanup)

describe('agent flow diagram', () => {
  it('pairs each stage with its canonical kind by position', () => {
    expect(toFlowStages(workflow.flow)).toEqual(
      workflow.flow.map((label, index) => ({
        kind: flowStageKinds[index],
        label,
      })),
    )
  })

  it('reuses the last kind when a flow runs longer than the canonical stages', () => {
    const labels = [...flowStageKinds, 'Extra step'].map((_, index) => `Step ${index}`)
    const kinds = toFlowStages(labels).map(({ kind }) => kind)

    expect(kinds).toHaveLength(labels.length)
    expect(kinds.at(-1)).toBe(flowStageKinds.at(-1))
  })

  it('exposes the sequence as a labelled ordered list and hides the drawing', () => {
    render(
      <AgentFlowDiagram
        label="Service triage sequence"
        stages={toFlowStages(workflow.flow)}
      />,
    )

    const sequence = screen.getByRole('list', { name: 'Service triage sequence' })
    const steps = within(sequence).getAllByRole('listitem')

    expect(sequence.tagName).toBe('OL')
    expect(steps).toHaveLength(workflow.flow.length)
    workflow.flow.forEach((label, index) => {
      expect(steps[index]).toHaveTextContent(label)
      expect(steps[index]).toHaveAttribute('data-kind', flowStageKinds[index])
    })
    expect(document.querySelector('.flow-diagram__rail')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
  })

  it('spaces nodes at the centre of each label column so both layers align', () => {
    const markup = renderToStaticMarkup(
      <AgentFlowDiagram label="Five stages" stages={toFlowStages(workflow.flow)} />,
    )
    const centres = [...markup.matchAll(/class="flow-diagram__node-face" cx="([\d.]+)"/g)].map(
      (match) => Number(match[1]),
    )
    const step = 1000 / workflow.flow.length

    expect(centres).toEqual(
      workflow.flow.map((_, index) => (index + 0.5) * step),
    )
  })

  it('renders the optional detail and evidence for a feature diagram', () => {
    render(
      <AgentFlowDiagram
        label="Stages of an agent run"
        stages={siteContent.howItWorks.stages}
        variant="feature"
      />,
    )

    for (const { detail, label, proof } of siteContent.howItWorks.stages) {
      expect(screen.getByText(label)).toBeInTheDocument()
      expect(screen.getByText(detail)).toBeInTheDocument()
      expect(screen.getByText(proof)).toBeInTheDocument()
    }
    expect(document.querySelector('.flow-diagram')).toHaveAttribute(
      'data-variant',
      'feature',
    )
  })

  it('renders nothing without stages', () => {
    const { container } = render(<AgentFlowDiagram label="Empty" stages={[]} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('animates the rail continuously and stands the motion down for reduced motion', () => {
    const styles = readFileSync('src/index.css', 'utf8')
    const pulse = styles.match(/\.flow-diagram__pulse\s*\{([^}]+)\}/)?.[1]
    const reducedMotion = styles.slice(
      styles.indexOf('@media (prefers-reduced-motion: reduce)'),
    )

    expect(pulse).toContain('animation: flow-pulse var(--flow-pulse-duration) linear infinite')
    expect(styles).toContain('@keyframes flow-pulse')
    expect(styles).toContain('@keyframes flow-node-halo')
    expect(reducedMotion).toContain('.flow-diagram__pulse')
    expect(reducedMotion).toContain('.flow-diagram__node-halo')
  })
})
