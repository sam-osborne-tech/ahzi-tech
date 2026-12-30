import { Vector3 } from 'three'

// A line that runs straight between corners and goes round each of them on an arc.
// `run` is the way from the start of the line to this point of it.
export type Step = { ahead: Vector3; at: Vector3; run: number }

function arcAround(
  from: Vector3,
  corner: Vector3,
  to: Vector3,
  radius: number,
  arcStep: number,
): Omit<Step, 'run'>[] {
  const into = corner.clone().sub(from)
  const out = to.clone().sub(corner)
  const room = Math.min(into.length(), out.length()) / 2
  into.normalize()
  out.normalize()
  const bend = into.angleTo(out)
  if (bend < 1e-4) return []

  const reach = Math.min(radius * Math.tan(bend / 2), room)
  const size = reach / Math.tan(bend / 2)
  const side = out.clone().addScaledVector(into, -out.dot(into)).normalize()
  const start = corner.clone().addScaledVector(into, -reach)
  const count = Math.max(Math.ceil(bend / arcStep), 2)
  return Array.from({ length: count + 1 }, (_, index) => {
    const angle = (bend * index) / count
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    return {
      ahead: into.clone().multiplyScalar(c).addScaledVector(side, s),
      at: start.clone().addScaledVector(into, s * size).addScaledVector(side, (1 - c) * size),
    }
  })
}

// `arcStep` is the angle between two points of an arc.
export function roundPath(corners: readonly Vector3[], radii: readonly number[], arcStep: number): Step[] {
  const last = corners.length - 1
  const first = corners[1].clone().sub(corners[0]).normalize()
  const final = corners[last].clone().sub(corners[last - 1]).normalize()
  const bends = corners
    .slice(1, last)
    .flatMap((corner, index) => arcAround(corners[index], corner, corners[index + 2], radii[index], arcStep))
  const points = [{ ahead: first, at: corners[0] }, ...bends, { ahead: final, at: corners[last] }]
  let run = 0
  return points.map((point, index) => {
    if (index > 0) run += point.at.distanceTo(points[index - 1].at)
    return { ...point, run }
  })
}
