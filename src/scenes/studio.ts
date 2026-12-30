import {
  Color,
  Mesh,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  type WebGLCubeRenderTarget,
  type WebGLRenderer,
} from 'three'

// A soft box in a black studio. `turn` is 0 behind the camera and 90 on the right, `rise`
// is up from the level of the camera. `soft` is the share that fades out at the left, the
// right, the top and the bottom.
export type Panel = {
  color: string
  power: number
  rise: number
  size: readonly [width: number, height: number]
  soft: readonly [left: number, right: number, top: number, bottom: number]
  turn: number
}

const distance = 10
const degree = Math.PI / 180

export const markPanels: readonly Panel[] = [
  // The key: a tall, wide soft box on the left, close to the object.
  { color: '#fff1e0', power: 5.2, rise: 8, size: [10, 24], soft: [0.75, 0.14, 0.3, 0.3], turn: -52 },
  // Wide, soft strips from behind light the edges.
  { color: '#fdf6ee', power: 1.3, rise: 4, size: [9, 22], soft: [0.5, 0.5, 0.3, 0.3], turn: -122 },
  { color: '#cdeee8', power: 4.4, rise: 6, size: [9, 22], soft: [0.5, 0.5, 0.3, 0.3], turn: 122 },
  // A cool one from the side and a warm kicker from below.
  { color: '#b4ddd5', power: 2.1, rise: -2, size: [7, 20], soft: [0.14, 0.7, 0.4, 0.4], turn: 62 },
  { color: '#ffd9b2', power: 2.4, rise: -62, size: [18, 8], soft: [0.4, 0.4, 0.4, 0.4], turn: 8 },
  // The ceiling, and a dim card in front that keeps the middle of the metal from going black.
  { color: '#fff8f0', power: 3, rise: 70, size: [16, 12], soft: [0.4, 0.4, 0.4, 0.4], turn: -30 },
  { color: '#fff4ea', power: 0.22, rise: 0, size: [9, 22], soft: [0.5, 0.5, 0.3, 0.3], turn: 8 },
  // Another one high up behind, which only the flat tops of the collars mirror.
  { color: '#dcebe7', power: 1.3, rise: 24, size: [11, 7], soft: [0.5, 0.5, 0.5, 0.5], turn: 154 },
]

// The globe has one large lamp at its upper left, and strips that only draw its edges.
export const globePanels: readonly Panel[] = [
  { color: '#c9efe7', power: 4.2, rise: 42, size: [13, 12], soft: [0.5, 0.5, 0.5, 0.5], turn: -76 },
  { color: '#c4e8e1', power: 3, rise: 14, size: [3.6, 20], soft: [0.4, 0.4, 0.4, 0.4], turn: 150 },
  { color: '#e6a15a', power: 2.2, rise: -38, size: [15, 4], soft: [0.5, 0.5, 0.5, 0.5], turn: 138 },
]

const vertexShader = `
varying vec2 vAt;
void main() {
  vAt = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const fragmentShader = `
uniform vec3 glow;
uniform vec4 soft;
varying vec2 vAt;
void main() {
  vec4 edge = smoothstep(vec4(0.0), soft, vec4(vAt.x, 1.0 - vAt.x, 1.0 - vAt.y, vAt.y));
  gl_FragColor = vec4(glow * edge.x * edge.y * edge.z * edge.w, 1.0);
}`

function hang({ color, power, rise, size, soft, turn }: Panel, shape: PlaneGeometry) {
  const glow = new Color(color).multiplyScalar(power)
  const material = new ShaderMaterial({
    fragmentShader,
    uniforms: { glow: { value: glow }, soft: { value: soft } },
    vertexShader,
  })
  const box = new Mesh(shape, material)
  const level = Math.cos(rise * degree) * distance
  box.position.set(
    Math.sin(turn * degree) * level,
    Math.sin(rise * degree) * distance,
    Math.cos(turn * degree) * level,
  )
  box.scale.set(size[0], size[1], 1)
  box.lookAt(0, 0, 0)
  return box
}

// Photographs the soft boxes once from the place of the object. The result is what its
// surfaces mirror, already blurred for every degree of polish.
export function lightStudio(
  renderer: WebGLRenderer,
  panels: readonly Panel[],
): WebGLCubeRenderTarget {
  const room = new Scene()
  const shape = new PlaneGeometry(1, 1)
  const generator = new PMREMGenerator(renderer)
  const hung = panels.map((panel) => hang(panel, shape))
  room.add(...hung)
  const light = generator.fromScene(room, 0.03)
  generator.dispose()
  shape.dispose()
  hung.forEach(({ material }) => material.dispose())
  return light
}
