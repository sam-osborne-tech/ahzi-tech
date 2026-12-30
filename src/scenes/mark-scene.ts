import {
  Color,
  Group,
  Matrix3,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from 'three'
import { createCollars, createTubes, tubePath } from './mark-geometry'
import { createHalos } from './mark-halo'
import { createJourney } from './mark-journey'
import { bottom, collarsAt, picture, ringPlaces, stationAt, tubeRadius } from './mark-layout'
import { collarShader, tubeShader, vertexShader } from './mark-shader'
import type { Step } from './path'
import { createSpring, share } from './spring'
import { openStage, type Act, type Light, type Play } from './stage'
import { markPanels } from './studio'

export { stationAt }

const ends = [0, 1, 2, 3, 4]
const degree = Math.PI / 180
const eye = { distance: 8.5, height: 1.9 }
const exposure = 1.2
const swing = { angle: 14 * degree, seconds: 18, start: 0.7 }
const lean = { across: 5 * degree, pull: 2.2, up: 2.5 * degree }

// The straight parts of the tubes, as the shader needs them to find what a tube mirrors.
function straightParts(path: readonly Step[], end: number) {
  const parts: Vector4[] = []
  path.slice(1).forEach((step, index) => {
    const from = path[index]
    if (step.at.distanceTo(from.at) < 0.12) return
    const start = index === 0 ? tubeRadius * 2 : 0
    const a = from.at.clone().addScaledVector(from.ahead, start)
    parts.push(new Vector4(...a.toArray(), from.run + start), new Vector4(...step.at.toArray(), end))
  })
  return parts
}

// Where the light is in its tube, as the way from the ring, for a place on the scale of `at`.
function runAt(path: readonly Step[], at: number) {
  const total = path[path.length - 1].run
  const first = total - (collarsAt[0] - bottom)
  const last = total - (picture.bottom - bottom)
  const [station] = stationAt
  return at < station ? (first * at) / station : first + ((last - first) * (at - station)) / (1 - station)
}

function placeAt(path: readonly Step[], run: number) {
  const next = Math.max(path.findIndex((step) => step.run > run), 1)
  const [a, b] = [path[next - 1], path[next]]
  return a.at.clone().lerp(b.at, (run - a.run) / (b.run - a.run))
}

// The shader mixes colours by the root of their light, which keeps the blend clean.
function root(color: string) {
  const { b, g, r } = new Color(color)
  return new Color(Math.sqrt(r), Math.sqrt(g), Math.sqrt(b))
}

function createUniforms({ depth, map }: Light, rods: readonly Vector4[]) {
  return {
    apricot: { value: root('#e6a15a') },
    eye: { value: new Vector3() },
    glows: { value: ends.map(() => 0) },
    halos: { value: ends.map(() => new Vector4()) },
    light: { value: map },
    lightDepth: { value: depth },
    loops: {
      value: ringPlaces.flatMap(({ at, axis }) => [new Vector4(...at, 0), new Vector4(...axis, 0)]),
    },
    rods: { value: rods },
    room: { value: new Matrix3() },
    signals: { value: ends.map(() => new Vector2()) },
    stations: { value: collarsAt.map(() => 0) },
    teal: { value: root('#78b8ae') },
    toneMappingExposure: { value: exposure },
    warmth: { value: 0 },
  }
}

function createMark(light: Light): Act {
  const paths = ends.map(tubePath)
  const rods = paths.flatMap(straightParts)
  const uniforms = createUniforms(light, rods)
  const paint = (fragmentShader: string) =>
    new ShaderMaterial({ defines: { RODS: rods.length / 2 }, fragmentShader, uniforms, vertexShader })
  const bodies = [
    new Mesh(createTubes(), paint(tubeShader)),
    new Mesh(createCollars(), paint(collarShader)),
    createHalos(uniforms),
  ]
  const group = new Group().add(...bodies)
  const scene = new Scene().add(group)
  const camera = new PerspectiveCamera()
  camera.position.set(0, eye.height, eye.distance)

  const journey = createJourney()
  const across = createSpring(lean.pull)
  const up = createSpring(lean.pull)
  const back = new Matrix4()
  let pace = 0
  let phase = 0

  const turn = (seconds: number, pointer: { x: number; y: number }) => {
    pace += (1 - pace) * share(swing.start, seconds)
    phase += (pace * seconds * Math.PI * 2) / swing.seconds
    const yaw = Math.sin(phase) * swing.angle + across.step(pointer.x * lean.across, seconds)
    group.rotation.set(up.step(pointer.y * lean.up, seconds), yaw, 0)
    group.updateMatrixWorld()
    uniforms.room.value.setFromMatrix4(group.matrixWorld)
    uniforms.eye.value.copy(camera.position).applyMatrix4(back.copy(group.matrixWorld).invert())
  }

  const shine = (seconds: number) => {
    uniforms.warmth.value = journey.step(seconds)
    uniforms.stations.value = journey.stations()
    journey.lamps.forEach(({ power, way }, end) => {
      const run = runAt(paths[end], way.at)
      const inside = Math.min(run / 0.2, 1)
      uniforms.signals.value[end].set(run, power * inside)
      uniforms.glows.value[end] = power * Math.exp(-((run / 0.24) ** 2))
      const spot = run < 0.02 ? new Vector3(...ringPlaces[end].at) : placeAt(paths[end], run)
      uniforms.halos.value[end].set(spot.x, spot.y, spot.z, power)
    })
  }

  return {
    camera,
    dispose: () =>
      bodies.forEach(({ geometry, material }) => {
        geometry.dispose()
        material.dispose()
      }),
    hold: 0,
    picture,
    play(seconds, pointer) {
      turn(seconds, pointer)
      shine(seconds)
    },
    scene,
    send: journey.send,
  }
}

export const markPlay: Play = { createAct: createMark, panels: markPanels }

export const openScene = (host: HTMLElement, context: WebGL2RenderingContext, onLost: () => void) =>
  openStage(host, context, markPlay, onLost)
