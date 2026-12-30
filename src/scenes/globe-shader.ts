import { film, studioLight } from './optics'

export const vertexShader = `
varying vec3 vAt;
void main() {
  vAt = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

// The globe is one flat sheet. For every point of it the shader follows the view down to
// the relief. All of it happens in the space of the globe, which turns under the light.
export const createGlobeShader = (places: number) => `
#define PLACES ${places}
#define STEPS 24
uniform samplerCube map;
uniform mat3 spin;
uniform vec3 eye;
uniform vec3 sun;
uniform vec3 fill;
uniform vec3 stone;
uniform vec3 deep;
uniform vec3 air;
uniform vec3 ember;
uniform vec4 lamps[PLACES];
uniform float pixel;
varying vec3 vAt;
${studioLight}
${film}

const float high = 0.021;
const float shell = 1.0 + high;

struct Hit {
  vec3 at;
  float gap;
};

float heightAt(vec3 way, float depth) {
  return textureLod(map, way, depth).r * high;
}

float gapAt(vec3 at) {
  float size = length(at);
  return size - 1.0 - heightAt(at / size, 0.0);
}

// A ray that passes a hill without touching it. The nearer the hill, the more of the pixel
// it covers, so the closest place has to be right.
Hit pass(vec3 from, vec3 ray, float away, float gap, float stride) {
  for (int k = 0; k < 4; k += 1) {
    stride *= 0.5;
    vec2 beside = vec2(gapAt(from + ray * (away - stride)), gapAt(from + ray * (away + stride)));
    float least = min(beside.x, beside.y);
    if (least >= gap) continue;
    away += beside.x < beside.y ? -stride : stride;
    gap = least;
  }
  return Hit(from + ray * away, max(gap, 0.0));
}

// Goes down through the thin layer in which the land lies, until the view meets it.
Hit follow(vec3 from, vec3 ray, float middle, float miss) {
  float start = middle - sqrt(max(shell * shell - miss * miss, 0.0));
  float end = miss < 1.0 ? middle - sqrt(1.0 - miss * miss) : middle * 2.0 - start;
  float stride = (end - start) / float(STEPS);
  float away = start;
  float above = high;
  vec2 best = vec2(middle, miss - 1.0);
  for (int k = 0; k <= STEPS; k += 1) {
    float gap = gapAt(from + ray * away);
    if (gap <= 0.0) {
      float back = stride * gap / min(gap - above, -1e-5);
      return Hit(from + ray * (away - back), 0.0);
    }
    if (gap < best.y) best = vec2(away, gap);
    above = gap;
    away += stride;
  }
  if (miss < 1.0) return Hit(from + ray * end, 0.0);
  return pass(from, ray, best.x, best.y, stride);
}

// A large, soft lamp: the light fades out far beyond the line where a small one would.
float lampOn(float facing) {
  float lit = max(facing + 0.24, 0.0) / 1.24;
  return lit * lit * (1.3 - 0.3 * lit);
}

// The further off a hill, the softer the shadow it throws, so far ones are read blurred.
float shadeOn(vec3 way, float level) {
  float up = max(dot(way, sun), 0.1);
  vec3 along = sun - way * dot(way, sun);
  float dark = 0.0;
  for (int k = 0; k < 6; k += 1) {
    float off = 0.004 * pow(1.62, float(k));
    float over = heightAt(normalize(way + along * off), float(k) * 0.72) - level - off * up * 0.9;
    dark = max(dark, over / (0.003 + off * 0.2));
  }
  return 1.0 - smoothstep(0.0, 1.0, dark) * 0.85;
}

vec3 lampsAt(vec3 way) {
  vec3 sum = vec3(0.0);
  for (int k = 0; k < PLACES; k += 1) {
    vec4 lamp = lamps[k];
    if (lamp.w < 0.004) continue;
    vec3 off = way - lamp.xyz;
    float away = dot(off, off);
    if (away > 0.09) continue;
    vec3 side = normalize(vec3(lamp.z, 0.0, -lamp.x));
    vec2 at = vec2(dot(off, side), dot(off, cross(lamp.xyz, side)));
    float town = 0.0;
    for (int j = 0; j < 6; j += 1) {
      float turn = float(j) * 2.4 + float(k) * 1.7;
      vec2 street = vec2(cos(turn), sin(turn)) * 0.0085 * sqrt(float(j));
      vec2 gap = at - street;
      town += exp(-dot(gap, gap) * 52000.0) * (1.0 - float(j) * 0.11);
    }
    sum += lamp.w * (ember * (town * 5.0 + exp(-away * 2600.0) * 1.1) + vec3(1.0, 0.8, 0.56) * town * 2.2);
  }
  return sum;
}

vec3 glowOn(vec3 way) {
  float sum = 0.0;
  for (int k = 0; k < PLACES; k += 1) {
    vec3 off = way - lamps[k].xyz;
    float away = dot(off, off);
    sum += lamps[k].w * (exp(-away * 420.0) * 1.2 + exp(-away * 60.0) * 0.14);
  }
  return ember * sum;
}

vec3 surface(vec3 at, vec3 ray) {
  float size = length(at);
  vec3 way = at / size;
  vec4 here = textureLod(map, way, 0.0);
  float level = size - 1.0;
  float isLand = smoothstep(0.24, 0.36, here.g);

  vec3 east = normalize(cross(vec3(0.0, 1.0, 0.0), way) + vec3(1e-5, 0.0, 0.0));
  vec3 north = cross(way, east);
  const float step_ = 0.0042;
  vec2 slope = vec2(
    heightAt(way + east * step_, 0.0) - heightAt(way - east * step_, 0.0),
    heightAt(way + north * step_, 0.0) - heightAt(way - north * step_, 0.0)
  ) / (2.0 * step_);
  vec3 normal = normalize(way - east * slope.x - north * slope.y);

  float facingSun = dot(way, sun);
  float light_ = lampOn(dot(normal, sun)) * smoothstep(-0.26, 0.22, facingSun);
  float shade = shadeOn(way, level);
  float open = clamp(1.0 - (here.b - here.r) * 0.7, 0.0, 1.0);
  vec3 glow = glowOn(way);
  vec3 dim = (studio(at, normal, 1.0) * 0.1 + air * (0.012 + 0.05 * max(dot(normal, fill), 0.0))) * open;
  vec3 lit = vec3(1.0, 0.975, 0.94) * light_ * shade * 2.3;

  vec3 ground = stone * (0.78 + 0.34 * here.a) * (0.86 + 0.28 * smoothstep(0.4, 0.95, here.r));
  vec3 color = ground * (lit * open + dim) + glow * dot(ground, vec3(0.33)) * (0.55 + 0.45 * open);
  float edge = pow(1.0 - clamp(-dot(ray, way), 0.0, 1.0), 5.0);
  color += studio(at, reflect(ray, normal), 0.62) * (0.012 + 0.05 * edge) * open;

  float shallow = smoothstep(0.02, 0.75, here.b);
  float under = 1.0 - smoothstep(0.02, 0.3, here.g) * 0.8;
  vec3 mirrored = reflect(ray, way);
  vec3 sea = deep * (0.3 + shallow * 1.1) * (lampOn(facingSun) * shade * 1.6 + dim) * under;
  sea += glow * 0.07 * under;
  // Only open water is smooth enough to mirror the lamps behind the globe.
  edge *= 1.0 - smoothstep(0.2, 0.5, here.b);
  sea += studio(at, mirrored, 0.42) * (0.07 + 0.35 * edge) * under * mix(1.0, shade, 0.6);
  sea += studio(at, mirrored, 0.12) * (0.02 + 0.5 * edge) * under;

  return mix(sea, color, isLand) + lampsAt(way) * (0.35 + 0.65 * isLand);
}

void main() {
  vec3 from = spin * eye;
  vec3 ray = spin * normalize(vAt - eye);
  float middle = -dot(from, ray);
  float miss = sqrt(max(dot(from, from) - middle * middle, 0.0));
  vec3 limb = normalize(from + ray * middle);
  float day = smoothstep(-0.45, 0.75, dot(limb, sun));

  vec4 color = vec4(0.0);
  if (miss < shell + pixel) {
    Hit hit = follow(from, ray, middle, miss);
    float cover = clamp(1.0 - hit.gap / pixel, 0.0, 1.0);
    if (cover > 0.0) {
      vec3 seen = surface(hit.at, ray);
      float grazing = 1.0 - sqrt(max(1.0 - miss * miss, 0.0));
      seen += air * (pow(grazing, 6.0) * 1.5 + pow(grazing, 2.4) * 0.12) * (0.04 + day);
      color = vec4(develop(seen), 1.0) * cover;
    }
  }
  float off = max(miss - 1.0, 0.0);
  float edge = smoothstep(0.145, 0.05, off);
  vec3 halo = air * (exp(-off * 88.0) * 0.62 + exp(-off * 24.0) * 0.13) * (0.03 + day) * edge;
  halo *= 1.0 - color.a;
  gl_FragColor = color + vec4(halo, max(halo.r, max(halo.g, halo.b)));
}`
