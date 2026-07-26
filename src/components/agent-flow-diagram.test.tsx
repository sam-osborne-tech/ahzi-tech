// @vitest-environment jsdom

import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { flowStageKinds, siteContent } from '../content/site-content'
import { AgentFlowDiagram } from './agent-flow-diagram'

const stages = siteContent.flowStages

afterEach(cleanup)

describe('agent flow diagram', () => {
  it('exposes the sequence as a labelled ordered list and hides the drawing', () => {
    render(<AgentFlowDiagram label="Stages every workflow runs" stages={stages} />)

    const sequence = screen.getByRole('list', { name: 'Stages every workflow runs' })
    const steps = within(sequence).getAllByRole('listitem')

    expect(sequence.tagName).toBe('OL')
    expect(steps).toHaveLength(stages.length)
    stages.forEach(({ label }, index) => {
      expect(steps[index]).toHaveTextContent(label)
      expect(steps[index]).toHaveAttribute('data-kind', flowStageKinds[index])
    })
    expect(document.querySelector('.flow-diagram__rail')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
  })

  it('assigns each stage its canonical kind by position', () => {
    const markup = renderToStaticMarkup(
      <AgentFlowDiagram label="Five stages" stages={stages} />,
    )
    const kinds = [...markup.matchAll(/class="flow-diagram__node" data-kind="([a-z]+)"/g)].map(
      (match) => match[1],
    )

    expect(kinds).toEqual([...flowStageKinds])
  })

  it('reuses the last kind when a flow runs longer than the canonical stages', () => {
    const longer = [...stages, { label: 'Extra step' }]
    const markup = renderToStaticMarkup(
      <AgentFlowDiagram label="Longer flow" stages={longer} />,
    )
    const kinds = [...markup.matchAll(/class="flow-diagram__node" data-kind="([a-z]+)"/g)].map(
      (match) => match[1],
    )

    expect(kinds).toHaveLength(longer.length)
    expect(kinds.at(-1)).toBe(flowStageKinds.at(-1))
  })

  it('spaces nodes at the centre of each label column so both layers align', () => {
    const markup = renderToStaticMarkup(
      <AgentFlowDiagram label="Five stages" stages={stages} />,
    )
    const centres = [...markup.matchAll(/class="flow-diagram__node-face" cx="([\d.]+)"/g)].map(
      (match) => Number(match[1]),
    )
    const step = 1000 / stages.length

    expect(centres).toEqual(stages.map((_, index) => (index + 0.5) * step))
  })

  it('renders the detail and the evidence each stage leaves', () => {
    render(<AgentFlowDiagram label="Stages every workflow runs" stages={stages} />)

    for (const { detail, label, proof } of stages) {
      expect(screen.getByText(label)).toBeInTheDocument()
      expect(screen.getByText(detail)).toBeInTheDocument()
      expect(screen.getByText(proof)).toBeInTheDocument()
    }
  })

  it('omits the detail and evidence slots when a stage has only a label', () => {
    const { container } = render(
      <AgentFlowDiagram label="Bare flow" stages={[{ label: 'Trigger' }]} />,
    )

    expect(screen.getByText('Trigger')).toBeInTheDocument()
    expect(container.querySelector('.flow-diagram__detail')).toBeNull()
    expect(container.querySelector('.flow-diagram__proof')).toBeNull()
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
