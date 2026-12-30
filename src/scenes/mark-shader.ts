import { film, studioLight } from './optics'
import { bundlePlace, collar, collarsAt, ringSize, tint, tubeRadius } from './mark-layout'

const number = (value: number) => value.toFixed(5)
const list = (values: readonly number[]) => values.map(number).join(', ')

export const vertexShader = `
attribute vec2 mark;
varying vec3 vAt;
varying vec3 vNormal;
varying vec2 vMark;
void main() {
  vAt = position;
  vNormal = normal;
  vMark = mark;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

// The blend of the logo: apricot at the feet, teal at the rings.
export const inkColor = `
uniform vec3 apricot;
uniform vec3 teal;

vec3 inkAt(vec3 at) {
  vec2 foot = vec2(${list(tint.foot)});
  float reach = length(vec2(at.x - foot.x, max(at.y - foot.y, 0.0)));
  float share = clamp((reach - ${number(tint.from)}) / ${number(tint.to - tint.from)}, 0.0, 1.0);
  vec3 ink = mix(apricot, teal, share);
  return ink * ink;
}`

// Everything is worked out in the sculpture's own space, where nothing but the room and
// the eye moves.
const shared = `
#define ENDS 5
#define COLLARS 3
const float tube = ${number(tubeRadius)};
const float ringSize = ${number(ringSize)};
const float collarHeights[COLLARS] = float[](${list(collarsAt)});
const float collarHalf = ${number(collar.height / 2)};
const float collarWidth = ${number(collar.radius)};

uniform vec3 eye;
uniform vec4 rods[RODS * 2];
uniform vec4 loops[ENDS * 2];
uniform vec2 signals[ENDS];
uniform float glows[ENDS];
uniform float stations[COLLARS];
uniform float warmth;

varying vec3 vAt;
varying vec3 vNormal;
varying vec2 vMark;
${studioLight}
${film}

${inkColor}

// The strong, pure form of a colour.
vec3 deepOf(vec3 ink) {
  return ink * ink / max(max(ink.r, ink.g), ink.b);
}

// The light shines out of the metal, deepest where the wall faces the viewer. Only its
// middle is so bright that it loses the colour of the tube.
vec3 emberOf(vec3 ink, float power) {
  return deepOf(ink) * power * 1.5 + mix(ink, vec3(1.0, 0.84, 0.62), 0.5) * power * power * 1.3;
}

vec3 shineAt(float run, vec3 ink, vec2 signal) {
  float off = run - signal.x;
  float power = exp(-off * off * 38.0) + exp(-off * off * 6.0) * 0.22;
  return emberOf(ink, power * signal.y);
}

// A whole ring is a large lamp, so it keeps its colour.
vec3 ringShine(float run, vec3 ink, float glow) {
  float power = glow * smoothstep(0.42, 0.08, run);
  return deepOf(ink) * power * 1.1 + ink * power * power * 0.12;
}

vec3 warmAt(vec3 at, vec3 ink) {
  return emberOf(ink, warmth * smoothstep(0.7, -0.6, at.y) * 0.42);
}

// What stands in the way of a mirrored ray. x is the share of a wide cone around the ray
// that is covered, for the metal, and y that of a narrow one, for its polished skin.
struct Near {
  vec2 cover;
  vec4 body;
  vec4 skin;
};

// How wide the two cones are. One pixel can hold so much of a bent surface that they widen.
vec2 cones = vec2(0.26, 0.08);

// Pixels on the outline can lie beyond the surface, where the normal already points away
// from the eye and would mirror the lamp on the wrong side.
vec3 normalFor(vec3 look) {
  vec3 normal = normalize(vNormal);
  return normalize(normal - look * max(dot(look, normal), 0.0));
}

// What a mirrored tube shows of the room. Its own bright edges would be thinner than a
// pixel, so there its surface is taken to face the ray a little more than it does.
vec3 mirroredTube(vec3 hit, vec3 ray, vec3 normal, vec3 ink) {
  return ink * studio(hit, reflect(ray, normalize(normal - ray * 0.6)), 0.34) * 0.8;
}

void meet(inout Near near, vec2 cover, vec3 color, float away) {
  vec2 weight = cover / (0.02 + away * away);
  near.cover += cover * (1.0 - near.cover);
  near.body += vec4(color, 1.0) * weight.x;
  near.skin += vec4(color, 1.0) * weight.y;
}

vec2 coverOf(float gap, float away, float size) {
  vec2 blur = cones * away + 0.002;
  vec2 cover = smoothstep(blur, -blur, vec2(gap));
  return cover * min(vec2(1.0), size / blur);
}

void meetRod(inout Near near, vec3 at, vec3 ray, vec4 a, vec4 b) {
  vec3 axis = b.xyz - a.xyz;
  vec3 from = at - a.xyz;
  float size = dot(axis, axis);
  float slant = dot(axis, ray);
  float start = dot(axis, from);
  float along = dot(ray, from);
  float share = clamp((start - slant * along) / max(size - slant * slant, 1e-4), 0.0, 1.0);
  float away = max(slant * share - along, 0.0);
  share = clamp((start + slant * away) / size, 0.0, 1.0);
  vec3 off = from + ray * away - axis * share;
  float gap = length(off);
  vec2 cover = coverOf(gap - tube, away, tube);
  if (cover.x < 0.004) return;

  float inside = sqrt(max(tube * tube - gap * gap, 0.0) / max(1.0 - slant * slant / size, 0.05));
  vec3 hit = at + ray * max(away - inside, 0.0);
  float hitShare = clamp(dot(hit - a.xyz, axis) / size, 0.0, 1.0);
  vec3 normal = normalize(hit - a.xyz - axis * hitShare + 1e-5);
  vec3 ink = inkAt(hit);
  int end = int(b.w);
  vec3 color = mirroredTube(hit, ray, normal, ink);
  color += shineAt(a.w + hitShare * sqrt(size), ink, signals[end]) + warmAt(hit, ink);
  meet(near, cover, color, away);
}

void meetPlates(inout Near near, vec3 at, vec3 ray) {
  for (int k = 0; k < COLLARS; k += 1) {
    float level = collarHeights[k] - sign(ray.y) * collarHalf;
    float away = (level - at.y) / ray.y;
    if (away < 0.0) continue;
    vec3 hit = at + ray * away;
    vec2 cover = coverOf(length(hit.xz) - collarWidth, away, 0.2);
    if (cover.x < 0.004) continue;
    vec3 back = vec3(ray.x, -ray.y, ray.z);
    meet(near, cover, vec3(0.24, 0.25, 0.26) * studio(hit, back, 0.4) * 0.7, away);
  }
}

float loopGap(vec3 at, vec4 middle, vec3 axis) {
  vec3 from = at - middle.xyz;
  float level = dot(from, axis);
  return length(vec2(length(from - axis * level) - ringSize, level)) - tube;
}

// A ring sees its own far side, and so does the end of its tube.
void meetLoop(inout Near near, vec3 at, vec3 ray, int end) {
  vec4 middle = loops[end * 2];
  vec3 axis = loops[end * 2 + 1].xyz;
  float away = 0.03;
  float best = 1.0;
  float found = 0.0;
  for (int k = 0; k < 12; k += 1) {
    float gap = loopGap(at + ray * away, middle, axis);
    float open = gap / away;
    if (open < best) {
      best = open;
      found = away;
    }
    away += max(gap, 0.008);
    if (gap < -0.004 || away > 0.6) break;
  }
  vec2 cover = smoothstep(cones, -cones * 0.4, vec2(best));
  if (cover.x < 0.004) return;
  vec3 hit = at + ray * found;
  vec3 from = hit - middle.xyz;
  vec3 flat_ = from - axis * dot(from, axis);
  vec3 normal = normalize(from - normalize(flat_) * ringSize);
  vec3 ink = inkAt(hit);
  vec3 color = mirroredTube(hit, ray, normal, ink);
  meet(near, cover, color + ringShine(0.0, ink, glows[end]), found);
}

Near lookAround(vec3 at, vec3 ray, float self) {
  Near near = Near(vec2(0.0), vec4(0.0), vec4(0.0));
  for (int k = 0; k < RODS; k += 1) {
    if (rods[k * 2 + 1].w == self) continue;
    meetRod(near, at, ray, rods[k * 2], rods[k * 2 + 1]);
  }
  return near;
}

vec3 found(vec4 sum) {
  return sum.rgb / max(sum.a, 1e-4);
}
`

export const tubeShader = `
${shared}
void main() {
  vec3 look = normalize(vAt - eye);
  vec3 normal = normalFor(look);
  float facing = -dot(look, normal);
  facing = clamp(facing + fwidth(facing) * 0.5, 0.0, 1.0);
  vec3 ray = reflect(look, normal);
  vec3 ink = inkAt(vAt);
  int end = int(vMark.y + 0.5);
  bool isRing = vMark.x < -0.5;
  float turnRate = length(fwidth(normal));
  cones = sqrt(cones * cones + turnRate * turnRate * 0.8);

  vec3 from = vAt + normal * 0.003;
  Near near = lookAround(from, ray, isRing ? -1.0 : vMark.y);
  meetPlates(near, from, ray);
  if (isRing || vMark.x < 0.5) meetLoop(near, from, ray, end);

  float bodyRough = sqrt(0.2 * 0.2 + turnRate * turnRate * 0.3);
  float skinRough = sqrt(0.1 * 0.1 + turnRate * turnRate * 0.3);
  vec3 body = mix(studio(from, normalize(mix(ray, normal, 0.004)), bodyRough), found(near.body), near.cover.x);
  vec3 skin = mix(studio(from, ray, skinRough), found(near.skin), near.cover.y);
  float edge = pow(1.0 - facing, 5.0);
  float gloss = 0.05 + 0.95 * edge;
  vec3 color = body * (ink + (1.0 - ink) * edge * 0.7) * (1.0 - gloss) + skin * gloss;

  float core = 0.12 + 0.88 * facing * facing;
  color += ringShine(isRing ? 0.0 : vMark.x, ink, glows[end]) * core;
  if (!isRing) color += shineAt(vMark.x, ink, signals[end]) * core;
  color += warmAt(vAt, ink) * core;
  gl_FragColor = vec4(develop(color), 1.0);
}`

export const collarShader = `
${shared}
const vec2 holes[ENDS] = vec2[](${[0, 1, 2, 3, 4].map((end) => `vec2(${list(bundlePlace(end))})`).join(', ')});

float lines(float at) {
  float k = floor(at);
  float blend = smoothstep(0.0, 1.0, at - k);
  vec2 value = fract(sin(vec2(k, k + 1.0) * 91.17) * 4375.5);
  return mix(value.x, value.y, blend) - 0.5;
}

vec3 steel(vec3 at, vec3 look, vec3 normal) {
  vec3 around = normalize(vec3(at.z, 0.0, -at.x));
  vec3 across = cross(normal, around);
  bool top = abs(normal.y) > 0.98;
  float track = top ? length(at.xz) : at.y;
  float fine = clamp(1.6 - fwidth(track * 260.0), 0.0, 1.0);
  normal = normalize(normal + across * lines(track * 260.0) * 0.05 * fine);

  float gap = 1.0;
  if (top) {
    for (int k = 0; k < ENDS; k += 1) {
      vec2 off = at.xz - holes[k];
      float away = length(off) - tube;
      gap = min(gap, smoothstep(0.004, 0.012, away));
      float lip = smoothstep(0.012, 0.016, away) * smoothstep(0.032, 0.028, away);
      normal = normalize(normal - vec3(off.x, 0.0, off.y) / length(off) * lip * 0.7);
    }
  }

  Near near = lookAround(at + normal * 0.003, reflect(look, normal), -1.0);
  vec3 sum = vec3(0.0);
  float weight = 0.0;
  for (int k = -3; k <= 3; k += 1) {
    float lean = float(k) * 0.085;
    float share = exp(-float(k * k) * 0.22);
    vec3 facet = normalize(normal + across * lean);
    sum += studio(at, reflect(look, facet), 0.2) * share;
    weight += share;
  }
  vec3 mirrored = mix(sum / weight, found(near.body), near.cover.x);
  float edge = pow(1.0 - clamp(-dot(look, normal), 0.0, 1.0), 5.0);
  return mirrored * (vec3(0.26, 0.268, 0.272) + 0.6 * edge) * gap;
}

vec3 enamel(vec3 at, vec3 look, vec3 normal, float middle) {
  float level = at.y - middle;
  float shade = smoothstep(0.044, 0.008, level) * smoothstep(0.044, 0.034, -level) * 0.75 + 0.25;
  float edge = pow(1.0 - clamp(-dot(look, normal), 0.0, 1.0), 5.0);
  float gloss = 0.07 + 0.93 * edge;
  vec3 ink = apricot * apricot;
  ink *= mix(vec3(1.0), ink / 0.79, 0.35);
  vec3 color = ink * studio(at, normal, 0.9) * 0.85 * (1.0 - gloss) * shade;
  color += studio(at, reflect(look, normal), 0.05) * gloss * (0.4 + 0.6 * shade);
  float lit = 0.0;
  for (int k = 0; k < COLLARS; k += 1) {
    if (abs(collarHeights[k] - middle) < 0.01) lit = stations[k];
  }
  return color + emberOf(ink, lit * 0.8 + warmth * 0.45);
}

void main() {
  vec3 look = normalize(vAt - eye);
  vec3 normal = normalFor(look);
  vec3 color = vMark.x > 0.5 ? enamel(vAt, look, normal, vMark.y) : steel(vAt, look, normal);
  gl_FragColor = vec4(develop(color), 1.0);
}`
