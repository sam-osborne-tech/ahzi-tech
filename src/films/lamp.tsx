import { useId } from 'react'

// The colours of the drawing are the tokens, so its gradients are set by class.
function LampInks({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient cx="0.38" cy="0.32" id={`${id}globe`} r="0.78">
        <stop className="film-lamp__light" offset="0.1" />
        <stop className="film-lamp__warm" offset="0.58" />
        <stop className="film-lamp__amber" offset="1" />
      </radialGradient>
      <radialGradient id={`${id}glow`}>
        <stop className="film-lamp__amber" offset="0.3" stopOpacity="0.55" />
        <stop className="film-lamp__amber" offset="1" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}inside`} x2="1" y2="0.4">
        <stop className="film-lamp__floor" offset="0.2" />
        <stop className="film-lamp__table" offset="1" />
      </linearGradient>
      <linearGradient id={`${id}metal`}>
        <stop className="film-lamp__shade" offset="0" />
        <stop className="film-lamp__shine" offset="0.32" />
        <stop className="film-lamp__steel" offset="0.55" />
        <stop className="film-lamp__shade" offset="1" />
      </linearGradient>
      <linearGradient id={`${id}table`} x2="0" y2="1">
        <stop className="film-lamp__table" offset="0" />
        <stop className="film-lamp__floor" offset="1" />
      </linearGradient>
    </defs>
  )
}

// A piece is missing at the edge of the globe, and the cracks run on from its corners.
function Crack({ inside }: { inside: string }) {
  return (
    <>
      <path d="m166 47-9 21 14 11-7 17 19-3 9 9 12-16-11-30Z" fill={inside} />
      <path
        className="film-lamp__edge"
        d="m166 47-9 21 14 11-7 17 19-3 9 9-1 5-10-9-22 4 8-20-15-12 10-22Z"
      />
      <path
        className="film-lamp__crack"
        d="m157 68-20-4-13 9-16-6 16 9 13-8 18 3Zm-26 4-9 17-12 5 14-3 9-18Zm33 24-15 13 3 17-13 13 4 16-1-15 12-13-3-17 14-12Zm-13 14-17-1-9 10 10-8 16 1Zm42-8 2 14-7 11 10-10-3-15Z"
      />
    </>
  )
}

// A lamp with an opal globe that arrived cracked.
export function CrackedLamp() {
  const id = useId()
  const ink = (name: string) => `url(#${id}${name})`

  return (
    <svg className="film-lamp" preserveAspectRatio="xMidYMid slice" viewBox="0 0 260 300">
      <LampInks id={id} />
      <rect className="film-lamp__wall" height="300" width="260" />
      <circle cx="130" cy="112" fill={ink('glow')} r="150" />
      <rect fill={ink('table')} height="66" width="260" y="234" />
      <ellipse className="film-lamp__pool" cx="130" cy="258" rx="96" ry="15" />
      <ellipse className="film-lamp__shadow" cx="138" cy="262" rx="62" ry="9" />
      <path d="M84 246c0-7 20-12 46-12s46 5 46 12v7c0 7-20 12-46 12s-46-5-46-12Z" fill={ink('metal')} />
      <ellipse className="film-lamp__top" cx="130" cy="246" rx="46" ry="11" />
      <path d="M124 178h12v66a6 3 0 0 1-12 0Z" fill={ink('metal')} />
      <circle cx="130" cy="108" fill={ink('globe')} r="70" />
      <Crack inside={ink('inside')} />
      <path d="M112 168h36l-4 16a4 4 0 0 1-4 3h-20a4 4 0 0 1-4-3Z" fill={ink('metal')} />
      <path className="film-lamp__shard" d="m196 270 19-14 12 9-21 9Z" />
      <path className="film-lamp__shard" d="m56 272 12-6 4 7-9 3Z" />
    </svg>
  )
}
