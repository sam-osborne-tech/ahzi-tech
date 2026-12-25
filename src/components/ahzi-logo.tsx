import { useId } from 'react'
import { blend, ringRadius, rings, strokeWidth, traces, viewBox } from '../lib/logo'

// The company logo: the mark, and the name below it.
const marks = traces.map((points) => `M${points.flat().join(' ')}`).join('')
const letters = [
  'M470.6 710.5 504 630.2A8.9 8.9 0 0 1 520.5 630.2L553.7 709.6A8.1 8.1 0 0 1 538.8 716L531.5 699.3H492.2L484.6 716.5A7.6 7.6 0 0 1 470.6 710.5ZM511.7 653.2 499.1 683H524.7Z',
  'M563.6 628.1A8.3 8.3 0 0 1 580.3 628.1V656.6C584.8 652.6 591.5 646.1 601.1 646.1C615.7 646.1 625.7 652 625.7 678.5V711.8A8.4 8.4 0 0 1 608.8 711.8V690.1C608.8 676.7 610.2 661.8 596.8 661.8C593 661.8 580.3 662.1 580.3 680.5V711.9A8.3 8.3 0 0 1 563.6 711.9Z',
  'M646.4 648.9H687.8A8.2 8.2 0 0 1 694.3 662.2L661.7 704.8H689.2A7.6 7.6 0 0 1 689.2 720H645.8A8.2 8.2 0 0 1 639.3 706.8L671.8 664.2H646.4A7.6 7.6 0 0 1 646.4 648.9Z',
  'M706.5 656.1A8.5 8.5 0 0 1 723.6 656.1V711.7A8.5 8.5 0 0 1 706.5 711.7ZM712.3 623H717.8A6.1 6.1 0 0 1 723.9 629.1V633.4A6.1 6.1 0 0 1 717.8 639.5H712.3A6.1 6.1 0 0 1 706.1 633.4V629.1A6.1 6.1 0 0 1 712.3 623Z',
].join('')

// The ink of the traces: apricot at the foot, and teal by the time it reaches the rings.
function TraceInk({ id }: { id: string }) {
  const { foot: [x, y], from, to } = blend

  return (
    <radialGradient cx={x} cy={y} gradientUnits="userSpaceOnUse" id={id} r={to}>
      <stop className="logo__foot" offset={from / to} />
      <stop className="logo__end" offset={1} />
    </radialGradient>
  )
}

function Mark({ ink }: { ink: string }) {
  return (
    <g strokeWidth={strokeWidth}>
      <path
        className="logo__traces"
        d={marks}
        pathLength={1}
        stroke={`url(#${ink})`}
        strokeLinecap="round"
      />
      {rings.map(([x, y]) => (
        <circle className="logo__ring" cx={x} cy={y} key={x} pathLength={1} r={ringRadius} />
      ))}
    </g>
  )
}

export function AhziLogo() {
  const ink = useId()

  return (
    <svg aria-label="Ahzi" className="logo" fill="none" role="img" viewBox={viewBox}>
      <TraceInk id={ink} />
      <Mark ink={ink} />
      <path className="logo__letters" d={letters} />
      <path className="logo__signal" d={marks} pathLength={1} strokeWidth={strokeWidth} />
    </svg>
  )
}
