import { useEffect, useRef } from 'react'
import { startShow, type Show } from './show'

export type Signal = { at: number; end: 0 | 1 | 2 | 3 | 4 }
export type SceneKind = 'globe' | 'mark'
type PictureKind = SceneKind | 'cloud' | 'rings'

const sizes: Record<PictureKind, readonly [width: number, height: number]> = {
  cloud: [1600, 860],
  globe: [1600, 1600],
  mark: [1067, 1600],
  rings: [1600, 1333],
}

const join = (...names: (string | undefined)[]) => names.filter(Boolean).join(' ')

export function Still({ className, kind }: { className?: string; kind: PictureKind }) {
  const [width, height] = sizes[kind]
  return (
    <img
      alt=""
      className={join('still', `still-${kind}`, className)}
      decoding="async"
      height={height}
      src={`/scenes/${kind}.webp`}
      width={width}
    />
  )
}

// A still picture that comes alive where script, WebGL and the visitor allow it.
export function Scene({ className, kind, signal }: { className?: string; kind: SceneKind; signal?: Signal }) {
  const host = useRef<HTMLDivElement>(null)
  const show = useRef<Show>(null)
  const at = signal?.at
  const end = signal?.end

  useEffect(() => {
    if (!host.current) return
    const started = startShow(host.current, kind)
    show.current = started

    return () => {
      show.current = null
      started.end()
    }
  }, [kind])

  useEffect(() => {
    show.current?.send(at === undefined || end === undefined ? undefined : { at, end })
  }, [at, end, kind])

  return (
    <div aria-hidden="true" className={join('scene', `scene-${kind}`, className)} ref={host}>
      <Still className="scene-picture" kind={kind} />
    </div>
  )
}
