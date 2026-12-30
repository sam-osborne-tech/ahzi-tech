import { useId, type CSSProperties } from 'react'
import { blend, ringRadius, rings, strokeWidth, traces } from '../lib/logo'

// The mark of the logo without the name, from the top ring to the foot of the traces.
const box = '492 364 208 236'
const marks = traces.map((points) => `M${points.flat().join(' ')}`)

// The logo grows out of the button when the visitor is the one who approves.
export function LogoBloom() {
  const ink = useId()
  const { foot: [x, y], from, to } = blend

  return (
    <svg aria-hidden="true" className="film-bloom" fill="none" viewBox={box}>
      <radialGradient cx={x} cy={y} gradientUnits="userSpaceOnUse" id={ink} r={to}>
        <stop className="film-bloom__foot" offset={from / to} />
        <stop className="film-bloom__end" offset={1} />
      </radialGradient>
      <g stroke={`url(#${ink})`} strokeLinecap="round" strokeWidth={strokeWidth}>
        {marks.map((mark, index) => (
          <path d={mark} key={mark} pathLength={1} style={{ '--i': index } as CSSProperties} />
        ))}
      </g>
      {rings.map(([cx, cy], index) => (
        <circle
          cx={cx}
          cy={cy}
          key={cx}
          r={ringRadius}
          strokeWidth={strokeWidth}
          style={{ '--i': index } as CSSProperties}
        />
      ))}
    </svg>
  )
}
