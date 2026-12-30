import { AdditiveBlending, BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, type IUniform } from 'three'
import { inkColor } from './mark-shader'

// The light that a lamp throws into the lens around it. It is laid over everything, the way
// bright spots spread on a photograph.
const size = 0.62

const vertexShader = `
attribute float end;
uniform vec4 halos[5];
varying vec3 vColor;
varying vec2 vOff;
${inkColor}

void main() {
  vec4 halo = halos[int(end + 0.5)];
  vec4 at = modelViewMatrix * vec4(halo.xyz, 1.0);
  at.xy += position.xy * ${size.toFixed(2)};
  vOff = position.xy;
  vColor = inkAt(halo.xyz) * halo.w;
  gl_Position = halo.w > 0.003 ? projectionMatrix * at : vec4(2.0, 2.0, 2.0, 1.0);
}`

const fragmentShader = `
varying vec3 vColor;
varying vec2 vOff;
void main() {
  float off = length(vOff);
  float glow = (exp(-off * off * 7.0) * 0.2 + exp(-off * off * 60.0) * 0.26) * smoothstep(1.0, 0.6, off);
  gl_FragColor = vec4(vColor * glow, 0.0);
}`

export function createHalos(uniforms: Record<string, IUniform>) {
  const corners = [-1, -1, 1, -1, 1, 1, -1, 1]
  const position: number[] = []
  const end: number[] = []
  const index: number[] = []
  for (let k = 0; k < 5; k += 1) {
    for (let corner = 0; corner < 8; corner += 2) {
      position.push(corners[corner], corners[corner + 1], 0)
      end.push(k)
    }
    index.push(...[0, 1, 2, 0, 2, 3].map((corner) => corner + k * 4))
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  geometry.setAttribute('end', new BufferAttribute(new Float32Array(end), 1))
  geometry.setIndex(index)
  const material = new ShaderMaterial({
    blending: AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    fragmentShader,
    premultipliedAlpha: true,
    transparent: true,
    uniforms,
    vertexShader,
  })
  const halos = new Mesh(geometry, material)
  halos.frustumCulled = false
  return halos
}
