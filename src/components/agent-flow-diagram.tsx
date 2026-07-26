import type { CSSProperties } from 'react'
import { flowStageKinds, type FlowStageKind } from '../content/site-content'
import { cn } from '../lib/utils'

// The diagram is drawn in a fixed user-space box and scaled to the container.
// Node centres sit at (index + 0.5) / count of the width, which is exactly the
// centre of each column in the labels grid below, so the rail and the labels
// stay aligned at every width without measuring anything.
const railWidth = 1000
const railHeight = 72
const railCentre = railHeight / 2
const nodeRadius = 17
const glyphBox = 24

// One short stroke glyph per stage kind. Inline paths keep the diagram a single
// self-contained SVG instead of pulling an icon set into the drawing.
const stageGlyphs: Record<FlowStageKind, string> = {
  checkpoint: 'M5 12.5 10 17.5 19.5 7',
  context: 'M4.5 8h15M4.5 12h15M4.5 16h9',
  outcome: 'M6.5 3.5v17M6.5 4.5h11l-2.2 4 2.2 4h-11',
  trigger: 'M12 3.5v5M12 15.5v5M3.5 12h5M15.5 12h5M12 12h.01',
  work: 'M4.5 12h3.5l2.5-5 3 10 2.5-5h3.5',
}

type FlowDiagramStage = {
  detail?: string
  label: string
  proof?: string
}

type AgentFlowDiagramProps = {
  className?: string
  label: string
  stages: readonly FlowDiagramStage[]
  variant?: 'compact' | 'feature'
}

export function AgentFlowDiagram({
  className,
  label,
  stages,
  variant = 'compact',
}: AgentFlowDiagramProps) {
  if (stages.length === 0) return null

  const step = railWidth / stages.length
  const nodes = stages.map((stage, index) => ({
    ...stage,
    centre: (index + 0.5) * step,
    kind: flowStageKinds[Math.min(index, flowStageKinds.length - 1)],
  }))
  const firstCentre = nodes[0].centre
  const lastCentre = nodes[nodes.length - 1].centre
  const trackLength = lastCentre - firstCentre
  const pulseLength = Math.max(trackLength / 7, 1)

  return (
    <div
      className={cn('flow-diagram', className)}
      data-variant={variant}
      style={
        {
          '--flow-stage-count': stages.length,
          '--flow-track-length': trackLength,
          '--flow-pulse-length': pulseLength,
        } as CSSProperties
      }
    >
      <svg
        aria-hidden="true"
        className="flow-diagram__rail"
        viewBox={`0 0 ${railWidth} ${railHeight}`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <line
          className="flow-diagram__track"
          x1={firstCentre}
          x2={lastCentre}
          y1={railCentre}
          y2={railCentre}
        />
        <line
          className="flow-diagram__pulse"
          x1={firstCentre}
          x2={lastCentre}
          y1={railCentre}
          y2={railCentre}
        />
        {nodes.map(({ centre, kind }, index) => (
          <g
            className="flow-diagram__node"
            data-kind={kind}
            key={kind + index}
            style={{ '--flow-stage-index': index } as CSSProperties}
          >
            <circle
              className="flow-diagram__node-halo"
              cx={centre}
              cy={railCentre}
              r={nodeRadius}
            />
            <circle
              className="flow-diagram__node-face"
              cx={centre}
              cy={railCentre}
              r={nodeRadius}
            />
            <path
              className="flow-diagram__node-glyph"
              d={stageGlyphs[kind]}
              transform={`translate(${centre - glyphBox / 2} ${railCentre - glyphBox / 2})`}
            />
          </g>
        ))}
      </svg>
      <ol aria-label={label} className="flow-diagram__stages">
        {nodes.map(({ detail, kind, label: stageLabel, proof }, index) => (
          <li
            className="flow-diagram__stage"
            data-kind={kind}
            key={stageLabel}
            style={{ '--flow-stage-index': index } as CSSProperties}
          >
            <span aria-hidden="true" className="flow-diagram__step">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className="flow-diagram__label">{stageLabel}</span>
            {detail ? <span className="flow-diagram__detail">{detail}</span> : null}
            {proof ? <span className="flow-diagram__proof">{proof}</span> : null}
          </li>
        ))}
      </ol>
    </div>
  )
}
