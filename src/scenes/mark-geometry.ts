import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import {
  collar,
  collarsAt,
  corners,
  ringPlaces,
  ringSize,
  tubeRadius,
  type Spot,
} from './mark-layout'
import { roundPath, type Step } from './path'

// Vertices of one mesh. `mark` is what the shader needs to know about each of them.
type Mesh = { index: number[]; mark: number[]; normal: number[]; position: number[] }
type Rim = { normal: Vector3; position: Vector3 }

const fullTurn = Math.PI * 2
// Coarse, because a triangle that is hardly wider than a pixel costs as much as a large one.
const tubeSides = 26
const ringSides = 22
const ringSteps = 76
const collarSides = 96
const arcSteps = { collar: 0.4, tube: 0.13 }
const bendRadius = { gather: 0.42, logo: 0.17 }
// The mark of a ring, where the tubes have the length of the way from it.
export const ringMark = -1

const createMesh = (): Mesh => ({ index: [], mark: [], normal: [], position: [] })
const vector = (spot: Spot) => new Vector3(...spot)

// Joins the rims of a round body, one after another. Every rim closes on its first point.
function addRims(mesh: Mesh, rims: readonly Rim[][], marks: readonly (readonly number[])[]) {
  const first = mesh.position.length / 3
  const sides = rims[0].length
  rims.forEach((rim, row) => {
    for (const { normal, position } of rim) {
      mesh.position.push(position.x, position.y, position.z)
      mesh.normal.push(normal.x, normal.y, normal.z)
      mesh.mark.push(...marks[row])
    }
  })
  for (let row = 0; row < rims.length - 1; row += 1) {
    for (let side = 0; side < sides - 1; side += 1) {
      const a = first + row * sides + side
      mesh.index.push(a, a + 1, a + sides, a + 1, a + sides + 1, a + sides)
    }
  }
}

function finish({ index, mark, normal, position }: Mesh, markSize: number) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
  geometry.setAttribute('mark', new BufferAttribute(new Float32Array(mark), markSize))
  geometry.setIndex(new BufferAttribute(new Uint32Array(index), 1))
  return geometry
}

export function tubePath(end: number): Step[] {
  const points = corners[end].map(vector)
  const radii = corners[end]
    .slice(1, -1)
    .map(([, y]) => (y > 0.1 ? bendRadius.logo : bendRadius.gather))
  return roundPath(points, radii, arcSteps.tube)
}

// A tube runs into its ring without a seam, like a joint that was welded and polished.
// Both surfaces are moved onto the one that belongs to the two bodies together.
type Weld = { axis: Vector3; joint: Vector3; middle: Vector3; stem: Vector3 }

const weld = { blend: 0.07, from: 0.062, reach: 0.22, rims: 14, start: 0.08, steps: 14, wide: 0.24 }

function weldOf(end: number): Weld {
  const { at, axis } = ringPlaces[end]
  const [joint, next] = corners[end].map(vector)
  return { axis: vector(axis), joint, middle: vector(at), stem: next.sub(joint).normalize() }
}

function gapTo({ axis, joint, middle, stem }: Weld, at: Vector3) {
  const from = at.clone().sub(middle)
  const level = from.dot(axis)
  const ring = Math.hypot(from.addScaledVector(axis, -level).length() - ringSize, level) - tubeRadius
  const off = at.clone().sub(joint)
  const tube = off.addScaledVector(stem, -Math.max(off.dot(stem), weld.start)).length() - tubeRadius
  const near = Math.max(weld.blend - Math.abs(ring - tube), 0) / weld.blend
  return Math.min(ring, tube) - near * near * weld.blend * 0.25
}

function settle(body: Weld, at: Vector3, out: Vector3): Rim {
  if (at.distanceToSquared(body.joint) > weld.wide ** 2) return { normal: out.clone(), position: at }
  let moved = 0
  for (let step = 0; step < weld.steps && moved < tubeRadius; step += 1) {
    moved -= gapTo(body, at.clone().addScaledVector(out, moved)) * 0.9
  }
  const position = at.clone().addScaledVector(out, Math.min(moved, tubeRadius))
  const tiny = 0.0008
  const slope = (x: number, y: number, z: number) => {
    const step = new Vector3(x, y, z).multiplyScalar(tiny)
    return gapTo(body, position.clone().add(step)) - gapTo(body, position.clone().sub(step))
  }
  return { normal: new Vector3(slope(1, 0, 0), slope(0, 1, 0), slope(0, 0, 1)).normalize(), position }
}

function weldSteps(path: readonly Step[]): Step[] {
  const [{ ahead, at }] = path
  const steps = Array.from({ length: weld.rims + 1 }, (_, index) => {
    const run = weld.from + (weld.reach - weld.from) * (index / weld.rims) ** 1.4
    return { ahead, at: at.clone().addScaledVector(ahead, run), run }
  })
  return [...steps, ...path.slice(1)]
}

function addTube(mesh: Mesh, end: number) {
  const body = weldOf(end)
  const path = weldSteps(tubePath(end))
  const side = new Vector3(0, 0, 1)
  const up = new Vector3()
  const rims = path.map(({ ahead, at, run }) => {
    side.addScaledVector(ahead, -side.dot(ahead)).normalize()
    up.crossVectors(ahead, side)
    return Array.from({ length: tubeSides + 1 }, (_, index) => {
      const angle = (index / tubeSides) * fullTurn
      const out = side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle))
      const position = at.clone().addScaledVector(out, tubeRadius)
      return run < weld.reach ? settle(body, position, out) : { normal: out, position }
    })
  })
  addRims(mesh, rims, path.map(({ run }) => [run, end]))
}

function addRing(mesh: Mesh, end: number) {
  const body = weldOf(end)
  const face = body.axis
  const across = new Vector3(0, 1, 0).cross(face).normalize()
  const up = new Vector3().crossVectors(face, across)
  const rims = Array.from({ length: ringSteps + 1 }, (_, step) => {
    const turn = (step / ringSteps) * fullTurn
    const out = across.clone().multiplyScalar(Math.cos(turn)).addScaledVector(up, Math.sin(turn))
    const middle = body.middle.clone().addScaledVector(out, ringSize)
    return Array.from({ length: ringSides + 1 }, (_, index) => {
      const angle = (index / ringSides) * -fullTurn
      const normal = out.clone().multiplyScalar(Math.cos(angle)).addScaledVector(face, Math.sin(angle))
      return settle(body, middle.clone().addScaledVector(normal, tubeRadius), normal)
    })
  })
  addRims(mesh, rims, rims.map(() => [ringMark, end]))
}

export function createTubes() {
  const mesh = createMesh()
  corners.forEach((_, end) => addTube(mesh, end))
  corners.forEach((_, end) => addRing(mesh, end))
  return finish(mesh, 2)
}

// The outline of a collar from the middle of its top round to the middle of its base,
// as distance from the axis and height. The enamel lies in the groove between `band`.
const { height, radius } = collar
const half = height / 2
const chamfer = 0.03
const groove = { depth: 0.014, half: 0.042 }
const steelOutline = (way: 1 | -1): Spot[] => [
  [0.05, way * half, 0],
  [radius - chamfer, way * half, 0],
  [radius, way * (half - chamfer), 0],
  [radius, way * groove.half, 0],
  [radius - groove.depth * 1.6, way * groove.half, 0],
]
const steelBends = [0.012, 0.012, 0.006]
const enamelSteps = 8

// `kind` is 0 for steel and 1 for enamel.
function addOutline(mesh: Mesh, outline: readonly Step[], at: number, kind: number, way: number) {
  const rims = outline.map(({ ahead, at: spot }) =>
    Array.from({ length: collarSides + 1 }, (_, index) => {
      const angle = (index / collarSides) * fullTurn
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      const out = -ahead.y * way
      return {
        normal: new Vector3(out * c, ahead.x * way, out * s),
        position: new Vector3(spot.x * c, spot.y + at, spot.x * s),
      }
    }),
  )
  addRims(mesh, way > 0 ? rims : rims.reverse(), rims.map(() => [kind, at]))
}

function enamelOutline(): Step[] {
  const width = radius - groove.depth
  return Array.from({ length: enamelSteps + 1 }, (_, index) => {
    const share = 1 - (index / enamelSteps) * 2
    const slope = share * 0.32
    return {
      ahead: new Vector3(slope, -1, 0).normalize(),
      at: new Vector3(width - 0.012 * share ** 4, share * groove.half, 0),
      run: index,
    }
  })
}

export function createCollars() {
  const mesh = createMesh()
  for (const at of collarsAt) {
    for (const way of [1, -1] as const) {
      addOutline(mesh, roundPath(steelOutline(way).map(vector), steelBends, arcSteps.collar), at, 0, way)
    }
    addOutline(mesh, enamelOutline(), at, 1, 1)
  }
  return finish(mesh, 2)
}
