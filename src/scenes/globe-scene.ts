import {
  Color,
  Matrix3,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector3,
  Vector4,
  type WebGLRenderer,
} from 'three'
import { createGlobeMap } from './globe-map'
import { createGlobeShader, vertexShader } from './globe-shader'
import { createSpring, share } from './spring'
import { openStage, type Act, type Light, type Play } from './stage'
import { globePanels } from './studio'

// Longitude and latitude of places where people of a team could live, from east to west.
const places: readonly (readonly [longitude: number, latitude: number])[] = [
  [175, -37],
  [151, -34],
  [140, 36],
  [121, 15],
  [107, -6],
  [78, 13],
  [37, -1],
  [30, 50],
  [18, -34],
  [3, 7],
  [-9, 39],
  [-47, -23],
  [-74, 5],
  [-87, 42],
  [-99, 19],
  [-123, 49],
]

const degree = Math.PI / 180
const distance = 7
const exposure = 1.15
const picture = { bottom: -1.15, top: 1.15, width: 2.3 }
const first = -20 * degree
const tilt = 17 * degree
const turnSeconds = 130
// Nobody lives in the middle of the Pacific, so the globe passes it faster.
const pacific = { haste: 1.3, longitude: -165 * degree }
const lean = { across: 7 * degree, pull: 1.8, up: 4 * degree }
const breath = { depth: 0.42, seconds: 9 }
const fillFrom = new Vector3(0.62, 0.3, 0.72).normalize()
const sunFrom = new Vector3(-0.78, 0.56, 0.24).normalize()

function wayTo(longitude: number, latitude: number) {
  const level = Math.cos(latitude * degree)
  return new Vector3(
    Math.sin(longitude * degree) * level,
    Math.sin(latitude * degree),
    Math.cos(longitude * degree) * level,
  )
}

const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(Math.max((value - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

function createGlobe({ depth, map: light }: Light, renderer: WebGLRenderer): Act {
  const map = createGlobeMap(renderer)
  const ways = places.map(([longitude, latitude]) => wayTo(longitude, latitude))
  const uniforms = {
    air: { value: new Color('#a4dad1') },
    deep: { value: new Color('#1d4a45') },
    ember: { value: new Color('#e6a15a') },
    eye: { value: new Vector3(0, 0, distance) },
    fill: { value: new Vector3() },
    lamps: { value: ways.map(({ x, y, z }) => new Vector4(x, y, z, 0)) },
    light: { value: light },
    lightDepth: { value: depth },
    map: { value: map.texture },
    pixel: { value: 0.002 },
    room: { value: new Matrix3() },
    spin: { value: new Matrix3() },
    stone: { value: new Color('#78b8ae').lerp(new Color('#a9aaa2'), 0.5) },
    sun: { value: new Vector3() },
    toneMappingExposure: { value: exposure },
  }
  const material = new ShaderMaterial({
    fragmentShader: createGlobeShader(places.length),
    premultipliedAlpha: true,
    transparent: true,
    uniforms,
    vertexShader,
  })
  const sheet = new Mesh(new PlaneGeometry(2.4, 2.4), material)
  const scene = new Scene().add(sheet)
  const camera = new PerspectiveCamera()
  camera.position.z = distance

  const across = createSpring(lean.pull)
  const up = createSpring(lean.pull)
  const pose = new Matrix4()
  const turned = new Matrix4()
  let pace = 0
  let phase = first
  let time = 0

  const turn = (seconds: number, pointer: { x: number; y: number }) => {
    pace += (1 - pace) * share(0.8, seconds)
    const open = Math.max(Math.cos(phase - pacific.longitude), 0) ** 2
    phase -= (pace * seconds * (1 + open * pacific.haste) * Math.PI * 2) / turnSeconds
    const nod = tilt + up.step(pointer.y * lean.up, seconds)
    pose.makeRotationX(nod).multiply(turned.makeRotationY(-phase + across.step(pointer.x * lean.across, seconds)))
    uniforms.room.value.setFromMatrix4(pose)
    uniforms.spin.value.copy(uniforms.room.value).transpose()
    uniforms.fill.value.copy(fillFrom).applyMatrix3(uniforms.spin.value)
    uniforms.sun.value.copy(sunFrom).applyMatrix3(uniforms.spin.value)
  }

  // Each light comes up where it is night and breathes a little later than the one before.
  const breathe = (seconds: number) => {
    time += pace * seconds
    uniforms.lamps.value.forEach((lamp, index) => {
      const night = smoothstep(0.1, -0.14, ways[index].dot(uniforms.sun.value))
      const wave = 0.5 + 0.5 * Math.cos((time / breath.seconds - index / 5) * Math.PI * 2)
      lamp.w = night * (1 - breath.depth * wave)
    })
  }

  return {
    camera,
    dispose() {
      map.dispose()
      material.dispose()
      sheet.geometry.dispose()
    },
    fit(size) {
      uniforms.pixel.value = size
    },
    hold: 0.5,
    picture,
    play(seconds, pointer) {
      turn(seconds, pointer)
      breathe(seconds)
    },
    scene,
    send() {},
  }
}

export const globePlay: Play = { createAct: createGlobe, panels: globePanels }

export const openScene = (host: HTMLElement, context: WebGL2RenderingContext, onLost: () => void) =>
  openStage(host, context, globePlay, onLost)
