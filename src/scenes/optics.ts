// Parts of shaders that every scene uses: the light of the studio, and the film the
// picture is taken on.

// `studio` looks up what a surface of a given roughness mirrors in a direction. The soft
// boxes hang at a finite distance, so a long highlight changes along its length.
export const studioLight = `
uniform samplerCube light;
uniform float lightDepth;
uniform mat3 room;
const float wall = 7.0;

vec3 studio(vec3 at, vec3 ray, float roughness) {
  float b = dot(ray, at);
  float reach = sqrt(max(b * b - dot(at, at) + wall * wall, 0.0)) - b;
  vec3 far = room * (at + ray * reach);
  return textureLod(light, far, lightDepth * roughness * (2.0 - roughness)).rgb;
}`

// AgX, with the contrast and the colour of a print. A little noise hides the steps that
// eight bits leave in dark gradients.
export const film = `
#include <tonemapping_pars_fragment>

vec3 develop(vec3 color) {
  color = 0.18 * pow(max(color, 0.0) / 0.18, vec3(1.14));
  float grey = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = max(mix(vec3(grey), color, 1.08), 0.0);
  color = sRGBTransferOETF(vec4(AgXToneMapping(color), 1.0)).rgb;
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  return color + (grain - 0.5) / 255.0;
}`
