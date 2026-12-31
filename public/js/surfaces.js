// What things are made of: rock, ice, snow, grass, clay, wood, leaves and crystal. Every surface answers the light in its own way.
import * as THREE from 'three';
import { MATERIAL, built } from './settings.js';
import { VOLCANO } from './shared/path.js';
import { LAMPLIGHT } from './lanterns.js';

// What the sliders do to rock, ice, snow and grass (set in looks.js). A: relief, cracks, rock, ice. B: colour of the ice, its gloss, grass, sparkle. C: tint of the snow
export const TOUCH = { uTa: { value: new THREE.Vector4(1, 1, 1, 1) }, uTb: { value: new THREE.Vector4(0, 1, 1, 1) }, uTc: { value: new THREE.Vector3(1, 1, 1) } };
export const TIME = { value: 0 }; // seconds, for everything that moves by itself
export const fract = (x) => x - Math.floor(x);
export const hash = (x, y = 0, z = 0) => fract(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453);
const mix = (a, b, k) => a + (b - a) * k;
const soft = (t) => t * t * (3 - 2 * t);
// Smooth noise between 0 and 1.
export function noise(x, y = 0, z = 0) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]; const [u, v, w] = [soft(x - i), soft(y - j), soft(z - k)]; const h = (a, b, c) => hash(i + a, j + b, k + c);
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w);
}

// ------------------------------------------------------------ two small pictures that repeat without a seam; everything else is calculated from them
const S = 256; const wrap = (x, y, n) => { const i = Math.floor(x); const j = Math.floor(y); const h = (a, b) => hash((a + n) % n, (b + n) % n, n); const u = soft(x - i); const v = soft(y - j); return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v); };
const sheet = (data) => { const t = new THREE.DataTexture(data, S, S); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
let grain; let cells;
// red: height, green and blue: its slope
export function grainTexture() {
  if (grain) return grain; const data = new Uint8Array(S * S * 4); const hs = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0; for (const [n, a] of [[8, 0.42], [16, 0.27], [32, 0.17], [64, 0.14]]) v += wrap((x / S) * n, (y / S) * n, n) * a; hs[y * S + x] = v; }
  const H = (x, y) => hs[((y + S) % S) * S + ((x + S) % S)]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4; const q = (d) => Math.max(0, Math.min(255, 127.5 + (d * S / 2) * (127.5 / 24))); data[k] = H(x, y) * 255; data[k + 1] = q(H(x + 1, y) - H(x - 1, y)); data[k + 2] = q(H(x, y + 1) - H(x, y - 1)); data[k + 3] = 255; }
  grain = sheet(data); return grain;
}
// Broken into pieces. red: fine grit, green: how far the nearest crack is, alpha: a number of its own for every piece
export function cellTexture() {
  if (cells) return cells; const n = 9; const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x / S) * n; const v = (y / S) * n; const i = Math.floor(u); const j = Math.floor(v); let a = 9; let b = 9; let id = 0;
    for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const ci = (i + p + n) % n; const cj = (j + q + n) % n; const d = Math.hypot(i + p + 0.12 + hash(ci, cj, 3) * 0.76 - u, j + q + 0.12 + hash(ci, cj, 8) * 0.76 - v); if (d < a) { b = a; a = d; id = hash(ci, cj, 21); } else if (d < b) b = d; }
    const k = (y * S + x) * 4; data[k] = wrap((x / S) * 128, (y / S) * 128, 128) * 255; data[k + 1] = Math.min(1, (b - a) * 1.6) * 255; data[k + 2] = 0; data[k + 3] = id * 255;
  }
  cells = sheet(data); return cells;
}

// ------------------------------------------------------------ pieces of shader
// Light goes a little way into clay, snow and skin: the border between light and shade is soft, the edges glow faintly.
const GLOWS = (soak = 'vec3(0.20, 0.13, 0.11)', edge = '0.2') => `{ vec3 V0 = normalize(vViewPosition); float edge0 = pow(1.0 - saturate(dot(normal, V0)), 3.0); outgoingLight += diffuseColor.rgb * edge0 * ${edge};
  #if NUM_DIR_LIGHTS > 0
    float turn0 = dot(normal, directionalLights[0].direction); float soak0 = saturate((turn0 + 0.42) / 1.42) - saturate(turn0); outgoingLight += diffuseColor.rgb * directionalLights[0].color * ${soak} * soak0;
  #endif
  }
  #include <opaque_fragment>`;
const carry = (s, more = '', also = '') => { Object.assign(s.uniforms, { uGrain: { value: grainTexture() }, uCells: { value: cellTexture() }, uTime: TIME, uLamplight: LAMPLIGHT, ...TOUCH }); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; varying vec3 vUp; uniform float uTime;\n${more}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvAt = position; vUp = normal;\n${also}`); };
const dent = (h, amount) => `#include <normal_fragment_maps>
      { vec3 g = normalMatrix * (${h}); g -= normal * dot(g, normal); normal = normalize(normal - ${amount} * g); }`;
// Painted from three sides, so nothing is stretched. skin: x is the height, yzw the slope in the space of the object. t: how much walls are drawn out.
const TRI = `uniform vec4 uTa; uniform vec4 uTb; uniform vec3 uTc; varying vec3 vAt; varying vec3 vUp; uniform sampler2D uGrain; uniform sampler2D uCells; uniform mat3 normalMatrix;
      vec3 sides() { vec3 b = pow(abs(normalize(vUp)), vec3(3.0)); return b / (b.x + b.y + b.z); }
      vec4 skin(vec3 p, float t) { vec3 b = sides(); vec3 A = texture2D(uGrain, p.xz).rgb; vec3 B = texture2D(uGrain, vec2(p.x, p.y * t)).rgb; vec3 D = texture2D(uGrain, vec2(p.z, p.y * t)).rgb;
        vec3 a = (A - 0.5) * 48.0; vec3 e = (B - 0.5) * 48.0; vec3 d = (D - 0.5) * 48.0; return vec4(A.r * b.y + B.r * b.z + D.r * b.x, vec3(a.g, 0.0, a.b) * b.y + vec3(e.g, e.b * t, 0.0) * b.z + vec3(0.0, d.b * t, d.g) * b.x); }
      vec4 pieces(vec3 p, float t) { vec3 b = sides(); vec4 c = texture2D(uCells, vec2(p.x, p.y * t)); if (b.x > b.z) c = texture2D(uCells, vec2(p.z, p.y * t)); if (b.y > max(b.x, b.z)) c = texture2D(uCells, p.xz); return c; }`;
const f = (x) => x.toFixed(4);

// ------------------------------------------------------------ clay: a fine grain on the skin that disappears with the distance
export function clay(m, bump = 0.0026) {
  const { fine } = built();
  m.onBeforeCompile = (s) => {
    carry(s);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${TRI}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec4 fine = skin(vAt * 3.2, 1.0) * vec4(1.0, vec3(3.2)); float close = 1.0 - smoothstep(16.0, 34.0, length(vViewPosition)); diffuseColor.rgb *= 1.0 + ${fine ? '(skin(vAt * 0.12, 1.0).x - 0.5) * 0.2 + ' : ''}(fine.x - 0.5) * 0.1 * close;`)
      .replace('#include <normal_fragment_maps>', dent('fine.yzw', `${f(bump)} * close`)).replace('#include <opaque_fragment>', GLOWS());
  };
  m.customProgramCacheKey = () => 'clay' + bump; return m;
}
// Rough skin for the shells of tunnels: moss, icing. The object must not be moved or turned.
export function rough(m, { size = 0.16, bump = 0.5, stain = 0.35, tall = 0.35, fuzz = 0.3 } = {}) {
  m.onBeforeCompile = (s) => {
    carry(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${TRI}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec4 hh = mix(skin(vAt * ${f(size)}, ${f(tall)}) * vec4(1.0, vec3(${f(size)})), skin(vAt * ${f(size * 4.3)}, 1.0) * vec4(1.0, vec3(${f(size * 4.3)})), ${f(fuzz)}); diffuseColor.rgb *= 1.0 + (hh.x - 0.5) * ${f(stain * 2)};`)
      .replace('#include <normal_fragment_maps>', dent('hh.yzw', f(bump))).replace('#include <opaque_fragment>', GLOWS());
  };
  m.customProgramCacheKey = () => `rough${size}/${bump}/${stain}/${tall}/${fuzz}`; return m;
}
// Material.clone() forgets what was added to the shader.
export const twin = (m) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return c; };

// ------------------------------------------------------------ the ground of the mountains
// Needs aKind for every corner: x ice, y snow, z grass, w moss in the grooves; what is left is rock. The colour of the corner is the main tone.
const SPARKLE = `float twinkle(vec3 p, vec3 eye) { vec3 q = floor(p * 11.0); float h = fract(sin(dot(q, vec3(12.99, 78.23, 37.72))) * 43758.55); if (h < 0.93) return 0.0; vec3 r = fract(p * 11.0) - 0.5; float a = fract(h * 917.0) * 6.283; float side = dot(eye, vec3(cos(a), 0.6, sin(a))) * 3.0 + h * 40.0; return smoothstep(0.24, 0.0, length(r)) * smoothstep(0.86, 1.0, sin(side * 6.283) * 0.5 + 0.5); }`;
// Walls are broken stone: every slab has a flat face of its own, a ridge down the middle and a dark crack around it. Calculated for every point
// of the screen, so the edges stay sharp however near the camera comes. x is the way around the mountain, n: slabs in one round.
const SLABS = `vec2 toss(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
      vec4 slabs(vec2 p, float n, out vec2 id) { vec2 i = floor(p); vec2 q = fract(p); float best = 9.0; vec2 mr = vec2(0.0); vec2 mg = vec2(0.0);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 c = i + g; c.x = mod(c.x, n); vec2 r = g + 0.12 + 0.76 * toss(c) - q; float d = dot(r, r); if (d < best) { best = d; mr = r; mg = g; } }
        float edge = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = mg + vec2(float(x), float(y)); if (x == 0 && y == 0) continue; vec2 c = i + g; c.x = mod(c.x, n); vec2 r = g + 0.12 + 0.76 * toss(c) - q; edge = min(edge, dot(0.5 * (mr + r), normalize(r - mr))); }
        vec2 c = i + mg; c.x = mod(c.x, n); id = toss(c + 17.0); return vec4(mr, edge, toss(c + 41.0).x); }`;
// coat: the clear layer over ice, a second round of light for every point; only for the mountain that has ice.
// fixed: snow and grass have one colour of their own and the colour of the corner is only the wall. Otherwise the corner gives the colour of everything.
export function land({ side = THREE.FrontSide, fixed = false, coat = false } = {}) {
  const { fine } = built(); const { rock, ice, snow } = MATERIAL; const wet = fine && coat; const m = wet ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: rock.rough, side, clearcoat: ice.clearcoat, clearcoatRoughness: ice.clearcoatRoughness }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rock.rough, side });
  m.onBeforeCompile = (s) => {
    carry(s, 'attribute vec4 aKind; varying vec4 vKind;', 'vKind = aKind;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vKind; ${TRI} ${SPARKLE} ${SLABS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 up = normalize(vUp); vec3 eye = normalize(vAt - cameraPosition); float dist = length(vViewPosition); float close = 1.0 - smoothstep(16.0, 46.0, dist); float aa = 0.012 + dist * 0.0011;
      vec4 mid = skin(vAt * 0.17, 0.42); vec4 fin = ${fine ? 'skin(vAt * 0.9, 1.0)' : 'vec4(0.5, 0.0, 0.0, 0.0)'};
      float rag = (mid.x - 0.5) * 0.75 + (fin.x - 0.5) * 0.12; float ice = smoothstep(0.46, 0.54, vKind.x + rag * 0.5); float snow = smoothstep(0.45, 0.52, vKind.y + rag); float grass = smoothstep(0.42, 0.54, vKind.z + rag + (fin.x - 0.5) * 0.4); float under = smoothstep(0.24, 0.47, max(vKind.y, vKind.z) + rag) * (1.0 - max(snow, grass)); float bare = (1.0 - ice) * (1.0 - snow) * (1.0 - grass); float hard = ice * (1.0 - snow) * (1.0 - grass);
      vec3 stone = vColor.rgb; vec3 cold = vColor.rgb; vec3 tilt = vec3(0.0); float gloss = 0.5; float grit = 0.0;
      ${fixed ? `if (bare + hard > 0.01) {
        vec2 off = vAt.xz - vec2(${f(VOLCANO.x)}, ${f(VOLCANO.z)}); if (dot(off, off) > 324.0) off = vAt.xz; float around = atan(off.x, off.y); vec3 along = vec3(cos(around), 0.0, -sin(around)); float turn = around / 6.2831853 + 0.5; bool cool = ice > 0.5;
        float n1 = cool ? 27.0 : 40.0; vec2 p1 = vec2(turn * n1 + vAt.y * (cool ? 0.13 : 0.05) + (mid.x - 0.5) * 0.35, vAt.y * (cool ? 0.085 : 0.15)); vec2 id; vec4 a = slabs(p1, n1, id);
        float ridge = dot(a.xy, normalize(vec2(1.0, (id.x - 0.5) * 1.3))); float half0 = smoothstep(-aa, aa, ridge) * 2.0 - 1.0; tilt = along * ((id.x - 0.5) * (cool ? 0.95 : 0.7) + half0 * (cool ? 0.30 : 0.26)) + vec3(0.0, (id.y - 0.5) * (cool ? 0.75 : 0.45), 0.0);
        float gap = 1.0 - smoothstep(0.018, 0.018 + aa * 1.6, a.z); float lip = smoothstep(0.02, 0.05, a.z) * (1.0 - smoothstep(0.05, 0.10 + aa, a.z)); float deep = 1.0 - smoothstep(0.0, 0.26, a.z);
        // small chips inside the slabs; in ice they lie under the surface and move when the camera moves
        ${fine ? `float n2 = cool ? 61.0 : 103.0; vec3 in0 = cool ? vAt + eye * 0.55 : vAt; vec2 off2 = off + in0.xz - vAt.xz; vec2 id2; vec4 b = slabs(vec2((atan(off2.x, off2.y) / 6.2831853 + 0.5) * n2 - in0.y * 0.22, in0.y * (cool ? 0.20 : 0.47) + id.x * 7.0), n2, id2); float gap2 = 1.0 - smoothstep(0.012, 0.012 + aa * 3.0, b.z); float seen2 = 1.0 - smoothstep(26.0, 70.0, dist);` : 'vec2 id2 = vec2(0.5); vec4 b = vec4(0.5); float gap2 = 0.0; float seen2 = 0.0;'}
        gap = min(gap * uTa.y, 1.4); deep = min(deep * uTa.y, 2.0); gap2 = min(gap2 * uTa.y, 2.0); lip = min(lip * uTa.y, 1.6);
        if (cool) { cold *= 0.80 + 0.42 * a.w + ridge * 0.30 + (id2.x - 0.5) * 0.20 * seen2; cold = mix(cold, vec3(0.016, 0.155, 0.440), deep * 0.34); cold = mix(cold, vec3(0.42, 0.83, 0.98), clamp(lip * 0.50 + gap2 * 0.16 * seen2, 0.0, 1.0)); cold *= 1.0 - gap * 0.22; tilt += along * (id2.x - 0.5) * 0.16 * seen2; gloss = id.y; }
        else { stone *= 0.84 + 0.34 * a.w + (id2.x - 0.5) * 0.20 * seen2; stone *= 1.0 - 0.34 * deep; stone *= 1.0 + lip * 0.20; stone *= 1.0 - 0.62 * gap - 0.30 * gap2 * seen2; tilt += (along * (id2.x - 0.5) * 0.42 + vec3(0.0, (id2.y - 0.5) * 0.34, 0.0)) * seen2; float damp = smoothstep(0.50, 0.60, vKind.w * (0.45 + deep * 0.75 + (mid.x - 0.5) * 0.9) + (fin.x - 0.5) * 0.25); stone = mix(stone, mix(vec3(0.045, 0.105, 0.030), vec3(0.150, 0.265, 0.050), fin.x), damp * 0.9); }
        grit = fin.x - 0.5; stone *= 1.0 + grit * 0.22; stone *= 1.0 - under * 0.45; cold *= 1.0 - under * 0.30; stone *= uTa.z; cold *= uTa.w; cold = mix(cold, uTb.x > 0.0 ? cold * vec3(0.30, 0.66, 1.12) : vec3(0.72, 0.90, 1.0) * (0.35 + 0.65 * dot(cold, vec3(0.3, 0.5, 0.4))), abs(uTb.x) * (uTb.x > 0.0 ? 1.0 : 0.8)); tilt *= uTa.x;
      }` : ''}
      // snow and grass
      vec3 fluff = ${fixed ? 'vec3(0.930, 0.955, 1.0)' : 'vColor.rgb'} * (0.985 + (mid.x - 0.5) * 0.05 + (fin.x - 0.5) * 0.03) * uTc;
      float blade = skin(vAt * ${fine ? '1.9' : '1.1'}, 1.0).x; vec3 lawn = ${fixed ? 'mix(vec3(0.060, 0.231, 0.043), vec3(0.168, 0.418, 0.054), smoothstep(0.3, 0.7, mid.x))' : 'vColor.rgb'} * mix(0.5, 1.5, clamp(0.5 + (blade - 0.5) * 1.5 + (mid.x - 0.5) * 0.8, 0.0, 1.0)); lawn *= 0.86 * uTb.z * mix(0.5, 1.0, smoothstep(-0.35, 0.55, up.y));
      diffuseColor.rgb = mix(stone, cold, ice); diffuseColor.rgb = mix(diffuseColor.rgb, lawn, grass); diffuseColor.rgb = mix(diffuseColor.rgb, fluff, snow);
      vec4 hh = mid * vec4(0.0, vec3(0.17)) * (0.05 * snow + 0.2 * grass) + fin * vec4(0.0, vec3(0.9)) * (0.035 * bare + 0.008 * snow + 0.05 * grass) * close; hh.yzw -= tilt * (bare + hard);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor + grit * 0.2, ${f(snow.rough)}, max(snow, grass)); roughnessFactor = mix(roughnessFactor, clamp(mix(${f(ice.rough[0])}, ${f(ice.rough[1])}, gloss) * uTb.y, 0.05, 1.0), hard);`)
      .replace('#include <normal_fragment_maps>', dent('hh.yzw', '1.0')).replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>${wet ? '\nmaterial.clearcoat *= hard;' : ''}`)
      .replace('#include <opaque_fragment>', `{ float nv = saturate(dot(normal, normalize(vViewPosition))); outgoingLight += vec3(0.42, 0.78, 0.98) * pow(1.0 - nv, 2.6) * ${f(ice.edge)} * hard * (0.35 + 0.65 * dot(outgoingLight, vec3(0.33))); ${fine ? `outgoingLight += vec3(1.0, 0.98, 0.94) * twinkle(vAt, eye) * snow * ${f(snow.sparkle)} * uTb.w * (1.0 - smoothstep(12.0, 30.0, dist)) * 1.3;` : ''} }\n` + GLOWS('mix(vec3(0.07, 0.045, 0.035) + grass * 0.08, vec3(0.08, 0.10, 0.16), max(ice, snow))', '0.10'));
  };
  m.customProgramCacheKey = () => 'land' + fine + wet + fixed; return m;
}

// ------------------------------------------------------------ snow on things: soft, fine grain, a few crystals that catch the light
export function snowy(m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: MATERIAL.snow.rough })) {
  const { fine } = built(); m.onBeforeCompile = (s) => { carry(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${TRI} ${SPARKLE}`)
    .replace('#include <color_fragment>', '#include <color_fragment>\nvec4 lump = skin(vAt * 0.55, 1.0); vec4 fine = skin(vAt * 2.3, 1.0); float close = 1.0 - smoothstep(14.0, 38.0, length(vViewPosition)); diffuseColor.rgb *= uTc; diffuseColor.rgb *= 0.99 + (lump.x - 0.5) * 0.05 + (fine.x - 0.5) * 0.03 * close;')
    .replace('#include <normal_fragment_maps>', dent('lump.yzw * 0.012 + fine.yzw * 0.006 * close', '1.0')).replace('#include <opaque_fragment>', `${fine ? 'outgoingLight += vec3(1.0, 0.98, 0.94) * twinkle(vAt * 1.4, normalize(vViewPosition)) * uTb.w * close * 0.9;\n' : ''}` + GLOWS('vec3(0.11, 0.13, 0.20)', '0.14')); };
  m.customProgramCacheKey = () => 'snowy' + fine; return m;
}
// ------------------------------------------------------------ wood: long fibres along every beam. aGrain: x along the beam, y across it
export function wooden(m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: MATERIAL.wood.rough })) {
  m.onBeforeCompile = (s) => { carry(s, 'attribute vec2 aGrain; varying vec2 vGrain;', 'vGrain = aGrain;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vGrain; ${TRI}`)
    .replace('#include <color_fragment>', `#include <color_fragment>\nfloat bend = texture2D(uGrain, vGrain * vec2(0.09, 0.12)).r; float g1 = texture2D(uGrain, vec2(vGrain.x * 0.05, vGrain.y * 0.85 + bend * 0.5)).r; float g2 = texture2D(uGrain, vec2(vGrain.x * 0.11, vGrain.y * 2.6)).r; float close = 1.0 - smoothstep(18.0, 45.0, length(vViewPosition));
      float ringy = 0.5 + 0.5 * sin((g1 * 7.0 + vGrain.y * 2.0 + bend * 4.0) * 6.283); diffuseColor.rgb *= 1.0 + ((ringy - 0.5) * 0.3 + (g2 - 0.5) * 0.7) * mix(0.35, 1.0, close); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 0.98, 0.8), smoothstep(0.5, 0.7, bend)); vec4 fine = skin(vAt * 0.9, 1.0);`)
    .replace('#include <normal_fragment_maps>', dent('fine.yzw', '0.012 * close')).replace('#include <opaque_fragment>', GLOWS('vec3(0.16, 0.09, 0.06)', '0.12')); };
  m.customProgramCacheKey = () => 'wooden'; return m;
}
// ------------------------------------------------------------ leaves: thin, so light shines through them; they move in the wind, every plant in its own time
export function leafy(m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide })) {
  m.onBeforeCompile = (s) => { carry(s, '', `{ float phase = 0.0;
      #ifdef USE_INSTANCING
        phase = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;
      #endif
      float far0 = min(1.6, length(position.xz)); transformed.y += sin(uTime * 1.25 + phase + position.x * 1.3) * 0.045 * far0 * far0; transformed.x += sin(uTime * 0.8 + phase + position.z) * 0.03 * far0; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${TRI}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.92 + (skin(vAt * 0.9, 1.0).x - 0.5) * 0.35; if (!gl_FrontFacing) diffuseColor.rgb *= vec3(0.72, 0.78, 0.62);')
      .replace('#include <opaque_fragment>', `{
      #if NUM_DIR_LIGHTS > 0
        float thru = saturate(-dot(normal, directionalLights[0].direction)); outgoingLight += diffuseColor.rgb * vec3(1.05, 1.15, 0.45) * directionalLights[0].color * thru * 0.2;
      #endif
      }\n` + GLOWS('vec3(0.08, 0.12, 0.03)', '0.14')); };
  m.customProgramCacheKey = () => 'leafy'; return m;
}
// ------------------------------------------------------------ crystal: deep in the middle, bright at the edges and at the tip, light inside
export function crystalline(glow) {
  const { gem } = MATERIAL; const glass = built().gems === 'glass'; const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: gem.rough, metalness: 0, ior: gem.ior, clearcoat: 0.6, clearcoatRoughness: 0.1 });
  m.onBeforeCompile = (s) => { carry(s); s.uniforms.uGlow = glow; s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uGlow; ${TRI}`)
    .replace('#include <color_fragment>', `#include <color_fragment>\nfloat nv0 = abs(dot(normalize(vNormal), normalize(vViewPosition))); vec4 crack = pieces(vAt * vec3(0.5, 0.2, 0.5) + normalize(vViewPosition) * 0.12, 1.0); float haze0 = skin(vAt * 0.5 + 0.2, 0.5).x; diffuseColor.rgb = mix(diffuseColor.rgb * 0.72, diffuseColor.rgb, nv0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.98, 1.0), ${glass ? '(1.0 - smoothstep(0.0, 0.06, crack.g)) * 0.35 + ' : ''}smoothstep(0.52, 0.72, haze0) * 0.22);`)
    .replace('#include <opaque_fragment>', 'float rimm = pow(1.0 - saturate(abs(dot(normal, normalize(vViewPosition)))), 2.2); outgoingLight = outgoingLight * 0.82 + diffuseColor.rgb * (uGlow * (0.45 + 0.4 * nv0) + rimm * (0.55 + uGlow * 0.5)) + vec3(0.62, 0.9, 1.0) * rimm * 0.26;\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'crystalline' + glass; return m;
}
