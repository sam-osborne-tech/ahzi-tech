import {
  CanvasTexture,
  HalfFloatType,
  LinearMipmapLinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  WebGLCubeRenderTarget,
  type WebGLRenderer,
} from 'three'
import { land, water } from '../lib/land'

// The relief of the globe. The outlines are drawn flat once, then softened on the sphere
// itself into six square maps: r is the height, g the coast, b land in a wide circle.
type Point = readonly [longitude: number, latitude: number]

const mapSize = { height: 1024, width: 2048 }
const faceSize = 640
const smoothSteps = 6

// Where the great ranges run, as longitude and latitude.
const ranges = [
  '-152,63 -136,60 -123,53 -114,46 -107,39 -105,31 -101,20 -92,15',
  '-73,8 -78,0 -76,-10 -68,-18 -68,-26 -70,-34 -72,-43 -73,-51',
  '-84,34 -78,39 -70,45',
  '6,45 12,47 20,49 25,46',
  '-1,43 -6,42',
  '30,38 42,40 47,36 53,30',
  '68,34 76,35 84,30 92,29 99,29 102,25',
  '72,41 82,43 90,47 100,51 112,54',
  '78,37 90,36 101,38',
  '60,67 59,59 58,52',
  '7,60 14,66 21,69',
  '-8,31 0,34 8,36',
  '39,14 38,7 36,0 33,-9 34,-17 30,-28 26,-32',
  '118,58 130,62 140,65 152,63 164,64',
  '145,-17 150,-26 148,-36',
  '137,-4 144,-6',
]

const parse = (line: string) => line.split(' ').map((point) => point.split(',').map(Number) as unknown as Point)

// Outlines that end at the edge of the map go on a little, so its two edges close.
const reach = ([x, y]: Point): Point => [Math.abs(x) < 180 ? x : x * 1.02, y > -90 ? y : -95]

const between = (a: number, b: number, c: number, d: number, t: number) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)

function smooth(points: readonly Point[]): Point[] {
  const at = (index: number) => points[(index + points.length) % points.length]
  return points.flatMap((b, index) => {
    const [a, c, d] = [at(index - 1), at(index + 1), at(index + 2)]
    return Array.from({ length: smoothSteps }, (_, step): Point => {
      const t = step / smoothSteps
      return [between(a[0], b[0], c[0], d[0], t), between(a[1], b[1], c[1], d[1], t)]
    })
  })
}

function trace(pen: CanvasRenderingContext2D, points: readonly Point[], shift: number) {
  pen.beginPath()
  for (const [x, y] of points) {
    pen.lineTo(((x + shift + 180) / 360) * mapSize.width, ((90 - y) / 180) * mapSize.height)
  }
}

// Land goes into the red part of the picture and the ranges into the green one.
function drawMap() {
  const canvas = document.createElement('canvas')
  Object.assign(canvas, mapSize)
  const pen = canvas.getContext('2d')
  if (!pen) throw new Error('No canvas to draw the map on')

  const fill = (lines: readonly string[], color: string) => {
    pen.fillStyle = color
    for (const line of lines) {
      const points = smooth(parse(line).map(reach))
      for (const shift of [-360, 0, 360]) {
        trace(pen, points, shift)
        pen.fill()
      }
    }
  }
  pen.fillStyle = '#000'
  pen.fillRect(0, 0, mapSize.width, mapSize.height)
  fill(land, '#f00')
  fill(water, '#000')
  pen.globalCompositeOperation = 'lighter'
  pen.lineCap = 'round'
  pen.lineJoin = 'round'
  pen.strokeStyle = 'rgb(0 51 0)'
  for (const line of ranges) {
    for (const width of [10, 22, 36, 52, 72]) {
      pen.lineWidth = width
      trace(pen, parse(line), 0)
      pen.stroke()
    }
  }
  return canvas
}

const vertexShader = `
void main() {
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}`

const fragmentShader = `
uniform sampler2D map;
uniform int face;

vec3 wayTo(vec2 p) {
  if (face == 0) return vec3(1.0, -p.y, -p.x);
  if (face == 1) return vec3(-1.0, -p.y, p.x);
  if (face == 2) return vec3(p.x, 1.0, p.y);
  if (face == 3) return vec3(p.x, -1.0, -p.y);
  if (face == 4) return vec3(p.x, -p.y, 1.0);
  return vec3(-p.x, -p.y, -1.0);
}

vec2 drawn(vec3 way, float depth) {
  way = normalize(way);
  vec2 at = vec2(atan(way.x, way.z) * 0.15915494 + 0.5, asin(clamp(way.y, -1.0, 1.0)) * 0.31830989 + 0.5);
  return textureLod(map, at, depth).rg;
}

vec3 dice(vec3 cell) {
  cell = fract(cell * vec3(0.1031, 0.1030, 0.0973));
  cell += dot(cell, cell.yxz + 33.33);
  return fract((cell.xxy + cell.yxx) * cell.zyx) * 2.0 - 1.0;
}

float corner(vec3 cell, vec3 f, vec3 off) {
  return dot(dice(cell + off), f - off);
}

float noise(vec3 at) {
  vec3 cell = floor(at);
  vec3 f = at - cell;
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 e = vec2(0.0, 1.0);
  vec4 left = vec4(corner(cell, f, e.xxx), corner(cell, f, e.xyx), corner(cell, f, e.xxy), corner(cell, f, e.xyy));
  vec4 right = vec4(corner(cell, f, e.yxx), corner(cell, f, e.yyx), corner(cell, f, e.yxy), corner(cell, f, e.yyy));
  vec4 row = mix(left, right, u.x);
  vec2 pair = mix(row.xz, row.yw, u.y);
  return mix(pair.x, pair.y, u.z) * 0.75 + 0.5;
}

const mat3 askew = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6);

float hills(vec3 at) {
  return noise(at) * 0.52 + noise(askew * at * 2.03 + 7.0) * 0.3 + noise(at * 4.1 + 3.0) * 0.18;
}

float ridges(vec3 at) {
  float sum = 0.0;
  float size = 0.55;
  float before = 1.0;
  for (int k = 0; k < 3; k += 1) {
    float ridge = 1.0 - min(abs(noise(at) * 2.0 - 1.0) * 1.5, 1.0);
    ridge *= ridge * before;
    sum += ridge * size;
    before = clamp(ridge * 1.6, 0.0, 1.0);
    size *= 0.5;
    at = askew * at * 2.1 + 5.0;
  }
  return sum;
}

void main() {
  vec3 way = normalize(wayTo(gl_FragCoord.xy / ${faceSize.toFixed(1)} * 2.0 - 1.0));
  vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), way) + vec3(1e-6, 0.0, 0.0));
  vec3 north = cross(way, east);
  vec3 at = way * 21.0;
  vec3 loose = way + (vec3(noise(at), noise(at + 31.0), noise(at + 57.0)) - 0.5) * 0.026;

  vec2 near = vec2(0.0);
  float sum = 0.0;
  for (int i = -3; i <= 3; i += 1) {
    for (int j = -3; j <= 3; j += 1) {
      vec2 off = vec2(i, j) * 0.0036;
      float weight = exp(-dot(off, off) / 0.000085);
      near += drawn(loose + east * off.x + north * off.y, 0.0) * weight;
      sum += weight;
    }
  }
  near /= sum;

  float wide = 0.0;
  for (int k = 0; k < 32; k += 1) {
    float turn = float(k) * 2.39996;
    float off = sqrt((float(k) + 0.5) / 32.0) * 0.085;
    wide += drawn(way + (east * cos(turn) + north * sin(turn)) * off, 3.0).r / 32.0;
  }

  // Small islands lie lower, or they would stand out from the edge of the globe like teeth.
  float body = smoothstep(0.3, 0.8, near.r) * mix(0.35, 1.0, smoothstep(0.05, 0.4, wide));
  float range = smoothstep(0.08, 0.95, near.g);
  float relief = 0.5 + 0.12 * hills(way * 8.0) + range * (0.06 + 0.62 * ridges(way * 13.0));
  gl_FragColor = vec4(body * relief, near.r, wide, range);
}`

export function createGlobeMap(renderer: WebGLRenderer) {
  const drawing = new CanvasTexture(drawMap())
  drawing.wrapS = RepeatWrapping
  const target = new WebGLCubeRenderTarget(faceSize, {
    depthBuffer: false,
    minFilter: LinearMipmapLinearFilter,
    type: HalfFloatType,
  })
  const face = { value: 0 }
  const material = new ShaderMaterial({ fragmentShader, uniforms: { face, map: { value: drawing } }, vertexShader })
  const sheet = new Mesh(new PlaneGeometry(1, 1), material)
  sheet.frustumCulled = false
  const eye = new OrthographicCamera()
  for (face.value = 0; face.value < 6; face.value += 1) {
    target.texture.generateMipmaps = face.value === 5
    renderer.setRenderTarget(target, face.value)
    renderer.render(sheet, eye)
  }
  renderer.setRenderTarget(null)
  drawing.dispose()
  material.dispose()
  sheet.geometry.dispose()
  return target
}
