// Creatures and things of the mountain, made from soft shapes. All of them look towards +z.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { part as rawPart, banana } from './critters.js';
import { clay, snowy, wooden, leafy, crystalline, hash, noise } from './surfaces.js';
import { bulb, GEMS } from './looks.js';
import { built } from './settings.js';

const PI = Math.PI;
// Rounder shapes only where the size makes it visible: there are hundreds of these on screen.
const LESS = built().mesh; const less = (n, least) => Math.max(least, Math.round(n * LESS));
const BALL = new THREE.SphereGeometry(1, less(20, 12), less(14, 8)); const DOT = new THREE.SphereGeometry(1, 9, 6); const CONE = new THREE.ConeGeometry(1, 1, 14); const CYL = new THREE.CylinderGeometry(1, 1, 1, 16);
export const part = (g, geo, c, p, s, ...rest) => rawPart(g, geo === 'ball' ? (Math.max(...s) < 0.13 ? DOT : BALL) : geo === 'cone' ? CONE : geo === 'cyl' ? CYL : geo, c, p, s, ...rest);

// ------------------------------------------------------------ materials. The last argument of part() says what a thing is made of.
export const GLOW = { emissive: '#ffffff', emissiveIntensity: 1 }; // a bulb
export const GLOSS = { roughness: 0.1 }; export const GEM = { emissive: '#ffffff', emissiveIntensity: 0.5 }; export const METAL = { roughness: 0.3, metalness: 0.85 }; // wet, crystal and golden parts
const kind = (k, more = {}) => ({ ...more, userData: { kind: k } }); const own = (k) => ({ vertexColors: true, userData: { kind: k, tint: true } }); // own: the shape brings its own light and shade
export const WOOD = kind('wood'); export const SNOW = kind('snow'); export const LEAF = kind('leaf'); export const PANE = kind('pane'); export const LEAVES = own('leaf'); export const SHADED = own('solid'); export const DRIFTS = own('snow'); export const GEMS_ = own('gem'); export const GLASS = kind('glass');
export const WHITE = '#f7faff';
const solid = clay(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 })); export const SOLID = solid;
const indexed = (g) => (g.index ? g : mergeVertices(g)); export const RBOX = indexed(new RoundedBoxGeometry(1, 1, 1, 1, 0.12)); // a box without sharp edges
const KINDS = {
  solid, glow: bulb(new THREE.MeshBasicMaterial({ vertexColors: true }), 1.05, 2), wet: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 }), metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75 }),
  gem: crystalline(GEMS), wood: wooden(), snow: snowy(), leaf: leafy(), pane: bulb(new THREE.MeshBasicMaterial({ vertexColors: true }), 0.8, 1.35), glass: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.08, transparent: true, opacity: 0.3, clearcoat: 1 }),
};
for (const k in KINDS) KINDS[k].userData.kind = k; export const MADE = KINDS;
const kindOf = (m) => m.userData.kind || (m.emissiveIntensity === 1 && m.emissive?.r > 0 ? 'glow' : m.emissiveIntensity === 0.5 && m.emissive?.r > 0 ? 'gem' : m.metalness > 0.5 ? 'metal' : m.roughness < 0.15 ? 'wet' : 'solid');

// Joins all parts of a group into one mesh for every material.
export function bake(group) {
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(); const lists = {}; const size = new THREE.Vector3();
  group.traverse((o) => {
    if (!o.isMesh) return; const m = o.material; const k = kindOf(m); const g = o.geometry.clone(); g.deleteAttribute('uv'); const at = inv.clone().multiply(o.matrixWorld); const n = g.attributes.position.count; if (!g.index) g.setIndex([...Array(n).keys()]);
    if (k === 'wood' && !g.attributes.aGrain) { // the fibres run along the longest side
      g.computeBoundingBox(); const e = at.elements; const s = [0, 4, 8].map((i) => Math.hypot(e[i], e[i + 1], e[i + 2])); g.boundingBox.getSize(size); const l = size.toArray().map((v, i) => v * s[i]); const a = l.indexOf(Math.max(...l)); const [b, c] = [0, 1, 2].filter((i) => i !== a); const p = g.attributes.position.array; const off = hash(e[12], e[13], e[14]) * 9; const w = new Float32Array(n * 2); for (let i = 0; i < n; i++) { w[i * 2] = p[i * 3 + a] * s[a] + off; w[i * 2 + 1] = p[i * 3 + b] * s[b] + p[i * 3 + c] * s[c] * 0.6 + off; } g.setAttribute('aGrain', new THREE.BufferAttribute(w, 2));
    }
    g.applyMatrix4(at); const c = new Float32Array(n * 3); const { r, g: gr, b } = m.color; const has = m.vertexColors && g.attributes.color; // something joined before keeps its colours
    if (has) { c.set(has.array); if (m.userData.tint) for (let i = 0; i < n; i++) { c[i * 3] *= r; c[i * 3 + 1] *= gr; c[i * 3 + 2] *= b; } } else for (let i = 0; i < n; i++) c.set([r, gr, b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); (lists[k] ??= []).push(g);
  });
  const out = new THREE.Group(); for (const k of Object.keys(KINDS)) if (lists[k]) { const m = new THREE.Mesh(mergeGeometries(lists[k]), KINDS[k]); m.castShadow = m.receiveShadow = !['glow', 'pane', 'glass'].includes(k); out.add(m); }
  return out;
}
const make = (fn) => (...a) => { const g = new THREE.Group(); fn(g, ...a); return bake(g); };
const eyes = (g, y, z, gap, r) => { for (const s of [-1, 1]) { part(g, 'ball', '#ffffff', [s * gap, y, z], [r, r, r]); part(g, 'ball', '#1d1626', [s * gap * 0.85, y, z + r * 0.75], [r * 0.5, r * 0.5, r * 0.5]); } };

// ------------------------------------------------------------ tools for soft shapes
// A net of points: at(i, j) gives [x, y, z, shade] for i around (0..n, closed) and j along (0..m).
export function net(n, m, at, flip = false) {
  const pos = []; const col = []; const idx = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [x, y, z, s = 1] = at(i % n, j, i / n); pos.push(x, y, z); const [r, g, b] = Array.isArray(s) ? s : [s, s, s]; col.push(r, g, b); if (i < n && j < m) { const k = j * (n + 1) + i; idx.push(...(flip ? [k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1] : [k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const q = g.attributes.normal; for (let j = 0; j <= m; j++) { const a = j * (n + 1); const b = a + n; const v = new THREE.Vector3(q.getX(a) + q.getX(b), q.getY(a) + q.getY(b), q.getZ(a) + q.getZ(b)).normalize(); q.setXYZ(a, v.x, v.y, v.z); q.setXYZ(b, v.x, v.y, v.z); } return g; // no seam
}
// Turned on a wheel: profile of [radius, height, shade] from the top down.
export const turned = (profile, n = 22) => net(n, profile.length - 1, (i, j) => { const a = (i / n) * PI * 2; const [r, y, s] = profile[j]; return [Math.sin(a) * r, y, Math.cos(a) * r, s]; });
// A tube along points; r(t) may change its thickness.
export function tube(points, r, n = 24, m = 8) { m = less(m, 5); const c = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p)))); const F = c.computeFrenetFrames(n, false); const v = new THREE.Vector3(); return net(m, n, (i, j) => { const a = (i / m) * PI * 2; const k = typeof r === 'function' ? r(j / n) : r; c.getPointAt(j / n, v); v.addScaledVector(F.normals[j], Math.cos(a) * k).addScaledVector(F.binormals[j], Math.sin(a) * k); return [v.x, v.y, v.z]; }, true); }
// A stone or a lump of snow: a ball with soft dents.
export function lump(seed, { n = 20, m = 12, bumps = 0.3, flat = 0.75, wide = 1 } = {}) { n = less(n, 8); m = less(m, 5); return net(n, m, (i, j) => { const a = (i / n) * PI * 2; const b = (j / m) * PI; const x = Math.sin(b) * Math.sin(a); const y = Math.cos(b); const z = Math.sin(b) * Math.cos(a); const r = 1 + (noise(x * 1.5 + seed * 7 + 9, y * 1.5 + 9, z * 1.5 + 9) - 0.5) * bumps * 2; return [x * r * wide, y * r * flat, z * r, 0.78 + 0.3 * Math.max(0, y * 0.6 + 0.5)]; }); }

export const yeti = make((g) => {
  const f = '#dfeaff'; const s = '#7fa3dd';
  part(g, 'ball', f, [0, 1, 0], [0.78, 0.9, 0.62]); part(g, 'ball', '#ffffff', [0, 0.95, 0.25], [0.52, 0.62, 0.45]);
  part(g, 'ball', f, [0, 1.9, 0.08], [0.55, 0.5, 0.48]); part(g, 'ball', s, [0, 1.85, 0.35], [0.38, 0.33, 0.25]);
  eyes(g, 1.98, 0.56, 0.15, 0.11); part(g, 'ball', '#3b2b52', [0, 1.7, 0.57], [0.2, 0.09, 0.06]);
  for (const k of [-1, 1]) {
    part(g, 'box', '#ffffff', [k * 0.1, 1.74, 0.62], [0.06, 0.1, 0.04]); part(g, 'cone', '#f2d9a0', [k * 0.42, 2.32, 0], [0.1, 0.36, 0.1], [0, 0, -k * 0.5]);
    part(g, 'ball', f, [k * 0.82, 1.35, 0.2], [0.24, 0.6, 0.26], [-0.7, 0, k * 0.6]); part(g, 'ball', s, [k * 1.02, 1.2, 0.62], [0.2, 0.18, 0.2]);
    part(g, 'ball', s, [k * 0.38, 0.14, 0.15], [0.32, 0.17, 0.44]);
  }
});
export const penguin = make((g) => {
  part(g, 'ball', '#27304d', [0, 0.55, 0], [0.38, 0.54, 0.36]); part(g, 'ball', '#ffffff', [0, 0.5, 0.13], [0.28, 0.42, 0.28]); part(g, 'ball', '#27304d', [0, 1.12, 0.02], [0.28, 0.27, 0.27]);
  part(g, 'cone', '#ff9d2e', [0, 1.08, 0.34], [0.08, 0.24, 0.07], [PI / 2, 0, 0]); eyes(g, 1.2, 0.22, 0.11, 0.07);
  for (const k of [-1, 1]) { part(g, 'ball', '#27304d', [k * 0.4, 0.62, 0], [0.07, 0.32, 0.16], [0, 0, k * 0.4]); part(g, 'ball', '#ff9d2e', [k * 0.16, 0.05, 0.14], [0.14, 0.05, 0.2]); }
  part(g, 'cyl', '#f2545b', [0, 0.9, 0.02], [0.29, 0.1, 0.29]);
});

// ------------------------------------------------------------ fir trees: branches in soft floors, dark inside, thick snow on top
const roundish = (v, k) => Math.sign(v) * Math.abs(v) ** k;
function firFloor(r, h, lobes, turn, n) {
  const lob = (a) => roundish(Math.cos(a * lobes + turn) * 0.75 + Math.cos(a * (lobes - 2) + turn * 2) * 0.35, 0.8); const at = (a, t) => { const l = lob(a); const k = r * t * (1 + l * 0.13 * t * t); return [Math.sin(a) * k, h * (1 - t) ** 1.12 - l * 0.16 * h * t ** 3 - 0.05 * h * t * t, Math.cos(a) * k]; };
  const T = [0, 0.3, 0.55, 0.78, 0.93, 1]; const green = net(n, T.length + 1, (i, j) => { const a = (i / n) * PI * 2; if (j < T.length) return [...at(a, T[j]), 0.5 + T[j] ** 2 * 0.72 + lob(a) * 0.1 * T[j]]; const [x, y, z] = at(a, j === T.length ? 0.9 : 0.15); return [x, y - h * (j === T.length ? 0.2 : 0.42), z, 0.34]; });
  const U = [0, 0.35, 0.68, 0.88, 0.98, 1, 0.9]; const white = net(n, U.length - 1, (i, j) => { const a = (i / n) * PI * 2; const e = 0.8 + lob(a) * 0.1 + Math.sin(a * 3 + turn) * 0.04; const t = U[j] * e; const [x, y, z] = at(a, t); const fat = r * [0.1, 0.105, 0.1, 0.075, 0.03, -0.02, -0.06][j]; const out = j > 3 ? 1.03 : 1; return [x * out, y + fat, z * out, j > 4 ? 0.8 : 0.93 + j * 0.018]; });
  return [green, white];
}
const FIRS = [[4, 1, 1, 6], [5, 0.86, 1.14, 5], [4, 1.14, 0.92, 7], [3, 0.95, 0.82, 6], [5, 1.02, 1.28, 6]]; // floors, width, height, branches
export const fir = make((g, lights = false, look = 0, fine = false) => {
  const [floors, wide, tall, lobe] = FIRS[look % FIRS.length]; const n = fine === 'far' ? 12 : less(fine ? 38 : 21, 16); const lobes = fine === 'far' ? 4 : fine ? lobe : Math.min(5, lobe); part(g, tube([[0, -0.1, 0], [0.02, 0.5, 0.01], [0, 1.1, 0]], (t) => 0.17 - t * 0.05 + (t < 0.08 ? 0.05 : 0), 6, 9), '#7a4a2a', [0, 0, 0], [1, 1, 1], [0, 0, 0], WOOD); part(g, lump(look + 2, { n: 14, m: 7, flat: 0.34, bumps: 0.25 }), WHITE, [0.04, 0.02, 0.03], [0.62 * wide, 0.36, 0.58 * wide], [0, 0, 0], DRIFTS); const top = 2.62 * tall;
  for (let i = 0; i < floors; i++) { const k = i / (floors - 1 || 1); const r = (1 - k * 0.62) * 0.98 * wide * (1 + (hash(look, i) - 0.5) * 0.1); const y = 0.42 + (top - 1.35) * k; const h = (top - y) * (i === floors - 1 ? 1 : 0.6); const [a, b] = firFloor(r, h, lobes - (i > 2 ? 1 : 0), look * 2 + i * 1.7, fine === 'far' ? n - i : n - i * 2); const lean = [(hash(look, i, 3) - 0.5) * 0.07, 0, (hash(look, i, 4) - 0.5) * 0.07]; part(g, a, ['#1d6a49', '#227552', '#1a6350'][(i + look) % 3], [0, y, 0], [1, 1, 1], lean, SHADED); part(g, b, WHITE, [0, y, 0], [1, 1, 1], lean, DRIFTS); }
  if (!lights) return; const C4 = ['#ffcf5a', '#ff6b5e', '#ffdf8a', '#6fd3ff']; const B = fine === 'far' ? 13 : 26; for (let i = 0; i < B; i++) { const k = i / B; const a = i * (B > 13 ? 1.02 : 2.1) + look; const r = (0.98 - k * 0.76) * wide; part(g, 'ball', C4[(i * 7) % 4], [Math.sin(a) * r, 0.44 + k * (top - 1.05), Math.cos(a) * r], [0.055, 0.06, 0.055], [0, 0, 0], GLOW); }
  part(g, STAR, '#ffd45e', [0, top + 0.16, 0], [0.27, 0.27, 0.27], [0, 0, 0], GLOW);
});
export const FIR_LOOKS = FIRS.length;
// A star with round points
const STAR = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const a = (i * PI) / 5; const r = i % 2 ? 0.48 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }); g.translate(0, 0, -0.08); g.clearGroups(); return mergeVertices(g); })(); export { STAR };

// ------------------------------------------------------------ icicles: a clear drop of ice that hangs down from 0
const ICICLE = turned([[0.001, 0.03, 0.9], [0.9, 0.02, 0.85], [1, -0.06, 0.9], [0.74, -0.25, 1], [0.6, -0.45, 1.05], [0.36, -0.7, 1.15], [0.2, -0.88, 1.2], [0.001, -1, 1.25]], 8); export { ICICLE };
export const icicles = make((g, n = 5, seed = 0) => { for (let i = 0; i < n; i++) { const h = 0.25 + hash(i, seed) * 0.65; part(g, ICICLE, i % 2 ? '#c5f0ff' : '#a5e2ff', [(i - (n - 1) / 2) * 0.17 + (hash(i, seed, 2) - 0.5) * 0.08, 0, (hash(i, seed, 5) - 0.5) * 0.1], [0.05 + h * 0.05, h, 0.05 + h * 0.05], [0, 0, 0], GEMS_); } });

// ------------------------------------------------------------ log cabins, every one a little different
// A blanket of snow on one side of a roof: thick, wavy, hanging over the edges. Local x runs down the slope.
function roofSnow(long, wide, fat, seed) { const n = 34; const m = 5; return net(n, m, (i, j) => { const a = (i / n) * PI * 2; const c = roundish(Math.cos(a), 0.34); const s = roundish(Math.sin(a), 0.34); const w = 1 + (noise(Math.cos(a) * 2.2 + seed * 5 + 9, Math.sin(a) * 2.2 + 9) - 0.5) * 0.14 + Math.max(0, c) * Math.sin(s * 9 + seed * 3) * 0.035; const [k, h] = [[0, 1], [0.5, 1], [0.86, 0.94], [0.985, 0.62], [1, 0.2], [0.93, -0.14]][j]; const x = c * k * w * long * 0.5; const z = s * k * w * wide * 0.5; return [x, h * fat * (0.88 + noise(x * 1.7 + seed + 9, z * 1.7 + 9) * 0.3), z, j > 3 ? 0.82 : 0.97]; }, true); }
const HOMES = [ // wall, trim, width, height, chimney side, wreath, bulbs, porch
  ['#a5623a', '#5c3420', 1, 1, 1, 1, 1, 0], ['#8c4a30', '#4e2a1c', 0.92, 1.16, -1, 0, 1, 1], ['#b4774a', '#6a4227', 1.16, 0.94, 1, 1, 0, 0], ['#96573a', '#f0e6d8', 1, 1.06, -1, 1, 1, 0], ['#7f4a35', '#8f2f28', 1.08, 1, 1, 0, 1, 1],
];
export const chimneyOf = (look) => { const [, , w, h, side] = HOMES[look % HOMES.length]; return [0.72 * side * w, 3.02 * h, -0.42]; };
export const cottage = make((g, look = 0, near = true) => {
  const fine = near && LESS > 0.6;  const [wall, trim, W, H, side, wreath, bulbs, porch] = HOMES[look % HOMES.length]; const tone = (k) => new THREE.Color(wall).multiplyScalar(k).getStyle(); const box = (c, p, s, r = [0, 0, 0], x = WOOD) => part(g, fine ? RBOX : BOX_, c, p, s, r, x); const hw = 1.2 * W; const hh = 1.62 * H; const LOG = fine ? CYL : CONE_; const RBOX_ = fine ? RBOX : BOX_; const rows = 5;
  box(tone(0.7), [0, hh / 2, 0], [hw * 2 - 0.1, hh, 1.72]); for (let i = 0; i < rows; i++) { const y = 0.17 + (i * (hh - 0.1)) / rows; const r = hh / rows / 1.86; for (const z of [0.88, -0.88]) part(g, LOG, tone(0.9 + ((i * 3 + look) % 4) * 0.06), [0, y, z], [r, hw * 2 + 0.34, r], [0, 0, PI / 2], WOOD); for (const x of [-hw, hw]) part(g, LOG, tone(0.84 + ((i * 5) % 4) * 0.06), [x, y + r * 0.6, 0], [r, 2.1, r], [PI / 2, 0, 0], WOOD); }
  const slope = Math.atan2(1.06 * H, hw + 0.05); const gable = new THREE.Shape(); gable.moveTo(-hw, 0); gable.lineTo(hw, 0); gable.lineTo(0, 1.02 * H); const tri = indexed(new THREE.ExtrudeGeometry(gable, { depth: 1.76, bevelEnabled: false })); tri.clearGroups(); tri.translate(0, hh - 0.05, -0.88); part(g, tri, tone(0.92), [0, 0, 0], [1, 1, 1], [0, 0, 0], WOOD);
  const L = Math.hypot(hw + 0.42, 1.06 * H * ((hw + 0.42) / hw)); for (const k of [-1, 1]) { const mid = [k * (hw + 0.42) / 2, hh + 1.06 * H - (L / 2) * Math.sin(slope) + 0.04, 0]; box(trim, mid, [L, 0.11, 2.36], [0, 0, -k * slope]); part(g, roofSnow(L + 0.12, 2.62, fine ? 0.34 : 0.3, look + k), WHITE, [mid[0], mid[1] + 0.05, 0], [1, 1, 1], [0, k < 0 ? PI : 0, -slope].map((v, i) => (i === 2 ? -slope : v)), DRIFTS); }
  part(g, lump(look, { n: 14, m: 8, bumps: 0.2 }), WHITE, [0, hh + 1.06 * H + 0.27, 0], [0.34, 0.24, 1.3], [0, 0, 0], DRIFTS);
  // Windows: a frame that stands out, four panes, a sill with snow
  const window_ = (x, y, z, r, s = 1) => { const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = r; f.scale.setScalar(s); g.add(f); part(f, RBOX_, '#ffb048', [0, 0, -0.01], [0.62, 0.6, 0.06], [0, 0, 0], PANE); for (const k of [-1, 1]) { part(f, RBOX_, trim, [k * 0.35, 0, 0.04], [0.1, 0.8, 0.13], [0, 0, 0], WOOD); part(f, RBOX_, trim, [0, k * 0.35, 0.04], [0.8, 0.1, 0.13], [0, 0, 0], WOOD); } part(f, RBOX_, trim, [0, 0, 0.035], [0.055, 0.64, 0.07], [0, 0, 0], WOOD); part(f, RBOX_, trim, [0, 0.02, 0.035], [0.64, 0.055, 0.07], [0, 0, 0], WOOD); part(f, RBOX_, trim, [0, -0.43, 0.1], [0.92, 0.08, 0.24], [0, 0, 0], WOOD); part(f, 'ball', WHITE, [0, -0.36, 0.12], [0.43, 0.075, 0.13], [0, 0, 0], SNOW); if (fine) part(f, 'ball', WHITE, [0, 0.42, 0.08], [0.4, 0.06, 0.1], [0, 0, 0], SNOW); };
  const doorX = -0.55 * W * (look % 2 ? -1 : 1); window_(-doorX * 0.95, 0.92 * H, 1.03, 0); window_(hw + 0.15, 0.92 * H, -0.05, PI / 2); window_(-hw - 0.15, 0.92 * H, -0.05, -PI / 2); if (fine && H > 0.98) window_(0, hh + 0.34, 0.9, 0, 0.52);
  // Door with a handle and a small light window
  box(trim, [doorX, 0.62, 1.03], [0.74, 1.3, 0.12]); box(new THREE.Color(trim).lerp(new THREE.Color(wall), 0.45).getStyle(), [doorX, 0.6, 1.08], [0.56, 1.14, 0.1]); if (fine) for (const x of [-0.14, 0.14]) box(trim, [doorX + x, 0.42, 1.135], [0.2, 0.52, 0.03]); part(g, RBOX_, '#ffb048', [doorX, 0.94, 1.13], [0.3, 0.26, 0.03], [0, 0, 0], PANE); box(trim, [doorX, 0.94, 1.15], [0.035, 0.28, 0.03]); part(g, 'ball', '#ffc840', [doorX + 0.2, 0.6, 1.17], [0.05, 0.05, 0.05], [0, 0, 0], METAL); part(g, 'ball', WHITE, [doorX, 1.32, 1.1], [0.42, 0.08, 0.14], [0, 0, 0], SNOW); box('#8a5a3a', [doorX, 0.05, 1.3], [0.86, 0.12, 0.42]); part(g, 'ball', WHITE, [doorX, 0.09, 1.42], [0.36, 0.05, 0.14], [0, 0, 0], SNOW);
  if (wreath) { const y = fine ? hh + (H > 0.98 ? -0.16 : 0.3) : hh; for (let i = 0; i < 11; i++) { const a = (i / 11) * PI * 2; part(g, 'ball', i % 2 ? '#2a7a48' : '#1d6240', [Math.sin(a) * 0.17, y + Math.cos(a) * 0.17, 1.13], [0.075, 0.075, 0.06]); if (i % 3 === 0) part(g, 'ball', '#e5333f', [Math.sin(a) * 0.17, y + Math.cos(a) * 0.17, 1.2], [0.03, 0.03, 0.03]); } for (const k of [-1, 1]) part(g, 'ball', '#e5333f', [k * 0.07, y - 0.18, 1.19], [0.08, 0.05, 0.035], [0, 0, k * 0.5]); }
  if (porch) { for (const x of [-0.42, 0.42]) part(g, 'cyl', trim, [doorX + x, 0.7, 1.72], [0.06, 1.4, 0.06], [0, 0, 0], WOOD); box(trim, [doorX, 1.48, 1.48], [1.16, 0.09, 0.86], [0.28, 0, 0]); part(g, lump(look + 5, { n: 16, m: 8, bumps: 0.15 }), WHITE, [doorX, 1.56, 1.48], [0.66, 0.17, 0.52], [0.28, 0, 0], DRIFTS); }
  // Chimney made of bricks
  const cx = 0.72 * side * W; const cy = hh + 0.62; const ch = 1.2; box('#8a4a3c', [cx, cy, -0.42], [0.42, ch, 0.42], [0, 0, 0], undefined); if (fine) for (let j = 0; j < 6; j++) for (let i = 0; i < 2; i++) for (const [ax, az, r] of [[0, 0.21, 0], [0, -0.21, 0], [0.21, 0, PI / 2], [-0.21, 0, PI / 2]]) { const o = (i - 0.5) * 0.22 + (j % 2 ? 0.05 : -0.05); part(g, RBOX, ['#b05a44', '#c06c50', '#a04e3e'][(i + j * 2) % 3], [cx + (r ? ax : o), cy - 0.02 + j * 0.1, -0.42 + (r ? o : az)], [0.2, 0.085, 0.05], [0, r, 0]); } box('#8a4a3c', [cx, cy + ch / 2, -0.42], [0.54, 0.1, 0.54], [0, 0, 0], undefined); part(g, lump(look + 9, { n: 12, m: 7, bumps: 0.15 }), WHITE, [cx, cy + ch / 2 + 0.08, -0.42], [0.31, 0.15, 0.31], [0, 0, 0], DRIFTS);
  // Icicles and bulbs under the eaves
  const eaveY = hh + 1.06 * H - L * Math.sin(slope) + 0.02; for (const k of [-1, 1]) for (let i = 0; i < (fine ? 7 : 3); i++) { const z = -1.05 + i * (fine ? 0.35 : 0.9) + hash(i, look, k + 2) * 0.12; const h = 0.12 + hash(i, look + 3, k + 3) * 0.26; part(g, ICICLE, '#c5f0ff', [k * (hw + 0.4), eaveY, z], [0.035, h, 0.035], [0, 0, 0], GEMS_); }
  if (bulbs) for (const k of [-1, 1]) for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; part(g, 'ball', ['#ffcf5a', '#ff6b5e', '#7fdcff', '#ffe08a', '#8fe07a'][(i + look + (k > 0 ? 2 : 0)) % 5], [k * (hw + 0.42) * t, hh + 1.06 * H * (1 - t * (hw + 0.42) / hw) - 0.06, 1.23], [0.05, 0.06, 0.05], [0, 0, 0], GLOW); }
  for (const [x, z, s] of [[-hw - 0.1, 0.9, 0.5], [hw + 0.1, 0.5, 0.6], [0.1, 1.12, 0.5], [-hw * 0.2, -1, 0.9]]) if (Math.abs(x - doorX) > 0.5 || z < 0) part(g, lump(x + look, { n: 12, m: 6, bumps: 0.2, flat: 0.4 }), WHITE, [x, 0, z], [s, 0.42, s * 0.7], [0, 0, 0], DRIFTS);
});
export const HOME_LOOKS = HOMES.length; const CONE_ = new THREE.CylinderGeometry(1, 1, 1, 9); const BOX_ = new THREE.BoxGeometry(1, 1, 1);
// A piece of fence with snow, 2 long, along x
export const fence = make((g) => { for (const x of [-0.95, -0.3, 0.35, 0.95]) { part(g, 'cyl', '#7a4d30', [x, 0.34, 0], [0.075, 0.9, 0.075], [0, 0, x * 0.05], WOOD); part(g, 'ball', WHITE, [x, 0.82, 0], [0.12, 0.09, 0.12], [0, 0, 0], SNOW); } for (const y of [0.3, 0.58]) part(g, RBOX, '#8f5f3c', [0, y, 0.07], [2.1, 0.1, 0.05], [0, 0, y * 0.05 - 0.02], WOOD); part(g, 'ball', WHITE, [0, 0.645, 0.07], [0.9, 0.035, 0.05], [0, 0, 0.01], SNOW); });

export const snowball = make((g, seed = 1) => { part(g, lump(seed, { n: 26, m: 15, bumps: 0.12, flat: 0.92 }), WHITE, [0, 0, 0], [0.32, 0.32, 0.32], [0, 0, 0], DRIFTS); });
export const magic = make((g) => { part(g, 'ball', '#ffe066', [0, 0, 0], [0.24, 0.24, 0.24], [0, 0, 0], GLOW); for (let i = 0; i < 6; i++) part(g, 'cone', '#ff9ff0', [Math.cos(i * 1.05) * 0.32, Math.sin(i * 1.05) * 0.32, 0], [0.07, 0.3, 0.07], [0, 0, i * 1.05 - PI / 2], GLOW); });
export const santaHat = (color) => {
  const g = new THREE.Group();
  part(g, 'cone', color, [0, 0.42, 0], [0.56, 0.85, 0.56], [-0.12, 0, 0.16]); part(g, 'cyl', '#ffffff', [0, 0.03, 0], [0.63, 0.19, 0.63]); part(g, 'ball', '#ffffff', [-0.1, 0.88, -0.05], [0.17, 0.17, 0.17]);
  return bake(g);
};
const coil = (turns, r, t) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: turns * 10 + 1 }, (_, i) => new THREE.Vector3(Math.cos(i * PI / 5) * r, i / (turns * 10), Math.sin(i * PI / 5) * r))), turns * 16, t, 6);
const THIN = coil(7, 0.13, 0.04);
export const wire = make((g) => { part(g, THIN, '#b9c2cf', [0, 0, 0], [1, 1, 1], [PI / 2, 0, 0]); }); // from 0 to 1 along +z
export const cloud = make((g) => { for (const [x, y, z, r] of [[0, 0, 0, 1], [-1, -0.1, 0.1, 0.75], [1, -0.05, 0, 0.8], [-0.4, 0.5, -0.1, 0.75], [0.5, 0.45, 0.1, 0.7]]) part(g, 'ball', '#ffffff', [x, y, z], [r, r * 0.75, r * 0.8]); eyes(g, 0.1, 0.92, 0.28, 0.17); part(g, 'ball', '#7a1f33', [0, -0.25, 0.85], [0.13, 0.15, 0.06]); });

// ------------------------------------------------------------ the mountain itself
export const burrow = make((g) => { part(g, 'ball', '#120c1c', [0, 0, 0], [0.95, 0.95, 0.3]); for (let i = 0; i < 12; i++) { const a = i * 0.5236; const r = 0.25 + hash(i, 4) * 0.13; const lilac = i % 5 === 1 || i === 8; part(g, lump(i, { n: 14, m: 9, bumps: 0.14, flat: 0.95 }), lilac ? '#a79be0' : WHITE, [Math.sin(a) * 1.02, Math.cos(a) * 1.02, 0.08], [r, r, r], [0, i, 0], DRIFTS); } });
// Glossy round cap, raised white dots, pale stem with a ring, gills underneath
const CAP = turned([[0.001, 1, 1.08], [0.3, 0.95, 1.06], [0.6, 0.79, 1], [0.84, 0.5, 0.95], [0.98, 0.17, 0.86], [1, 0.02, 0.78], [0.94, -0.08, 0.6]], 26); const GILLS = turned([[0.95, 0, 0.9], [0.55, 0.06, 0.7], [0.2, 0.02, 0.5]], 26); const STEM = turned([[0.2, 1, 0.7], [0.62, 0.92, 0.75], [0.6, 0.6, 0.95], [0.72, 0.25, 1], [0.98, 0.03, 0.92], [0.9, -0.08, 0.8]], 14);
export const mushroom = make((g, c = '#e5333f', look = 0) => {
  const one = (x, z, s, c1, tilt) => { const q = new THREE.Group(); q.position.set(x, 0, z); q.scale.setScalar(s); q.rotation.set(tilt, look, tilt * 0.6); g.add(q); part(q, STEM, '#fff1dc', [0, 0, 0], [0.24, 0.74, 0.24], [0, 0, 0], SHADED); part(q, CAP, c1, [0, 0.68, 0], [0.66, 0.5, 0.66], [0, 0, 0], own('wet')); part(q, GILLS, '#f2dcc0', [0, 0.65, 0], [0.62, 0.5, 0.62], [0, 0, 0], SHADED); for (const [a, k, r] of [[0, 0, 0.15], [0.4, 0.5, 0.11], [1.6, 0.56, 0.13], [2.9, 0.48, 0.1], [4.1, 0.58, 0.13], [5.3, 0.5, 0.11], [1, 0.84, 0.085], [2.3, 0.86, 0.09], [3.5, 0.84, 0.08], [4.8, 0.86, 0.09]]) { const h = Math.sqrt(1 - k * k); const v = new THREE.Vector3(Math.sin(a) * k * 0.66, 0.68 + h * 0.5, Math.cos(a) * k * 0.66); const o = part(q, 'ball', '#fffaf2', v.toArray(), [r, 0.045, r]); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(v.x / 0.4356, (h * 0.5) / 0.25, v.z / 0.4356).normalize()); } };
  one(0, 0, 1, c, 0.05); if (look % 3 !== 2) one(0.62, 0.24, 0.5, c, -0.14); if (look % 3 === 1) one(-0.5, 0.36, 0.38, c, 0.16);
});
export const cane = make((g) => { for (let i = 0; i < 9; i++) part(g, 'cyl', i % 2 ? '#ffffff' : '#e5333f', [0, 0.12 + i * 0.24, 0], [0.15, 0.25, 0.15]); for (let i = 0; i < 7; i++) { const a = i * 0.5; part(g, 'ball', i % 2 ? '#e5333f' : '#ffffff', [0.4 - Math.cos(a) * 0.4, 2.2 + Math.sin(a) * 0.4, 0], [0.15, 0.15, 0.15]); } });
// Round stones in a group
export const boulder = make((g, c = '#8a7066', look = 0) => { for (const [i, [x, y, z, r]] of [[[0, 0.3, 0, 0.64], [0.66, 0.18, 0.16, 0.42], [-0.52, 0.15, 0.34, 0.36]], [[0, 0.36, 0, 0.72], [-0.7, 0.16, 0.1, 0.38]], [[0, 0.24, 0, 0.6], [0.5, 0.2, 0.36, 0.44], [-0.3, 0.14, 0.52, 0.3], [0.9, 0.1, 0, 0.28]]][look % 3].entries()) part(g, lump(look * 5 + i, { n: 16, m: 9, bumps: 0.24, flat: 0.8 }), new THREE.Color(c).multiplyScalar(1.05 - i * 0.07).getStyle(), [x, y, z], [r * 1.12, r, r], [0, i * 2 + look, 0.1 * i], SHADED); });
export const lollipop = make((g, c = '#ff6fa5') => { part(g, 'cyl', '#ffffff', [0, 0.7, 0], [0.06, 1.4, 0.06]); part(g, 'cyl', c, [0, 1.85, 0], [0.62, 0.2, 0.62], [PI / 2, 0, 0]); part(g, 'cyl', '#ffffff', [0, 1.85, 0], [0.45, 0.22, 0.45], [PI / 2, 0, 0]); part(g, 'cyl', c, [0, 1.85, 0], [0.29, 0.24, 0.29], [PI / 2, 0, 0]); part(g, 'cyl', '#ffffff', [0, 1.85, 0], [0.13, 0.26, 0.13], [PI / 2, 0, 0]); });
export const gumdrop = make((g, c) => { part(g, 'ball', c, [0, 0.3, 0], [0.52, 0.6, 0.52]); for (let i = 0; i < 8; i++) part(g, 'ball', '#ffffff', [Math.sin(i * 2.4) * 0.4, 0.35 + (i % 4) * 0.12, Math.cos(i * 2.4) * 0.4], [0.05, 0.05, 0.05]); });
// ------------------------------------------------------------ crystals: six faces with narrow cut edges, deep at the foot, bright at the tip
const SHARDS = [0, 1, 2].map((v) => { const n = 12; const R = Array.from({ length: 6 }, (_, i) => 0.86 + hash(i, v, 5) * 0.28); const ring = (r, y, s) => Array.from({ length: n }, (_, i) => { const a = (Math.floor(i / 2) * PI) / 3 + (i % 2 ? 0.44 : -0.44) + 0.5; const k = r * (R[Math.floor(i / 2)] + (i % 2 ? R[(Math.floor(i / 2) + 1) % 6] : R[(Math.floor(i / 2) + 5) % 6])) / 2; return [Math.sin(a) * k, y, Math.cos(a) * k, s]; }); const tip = [(hash(v, 3) - 0.5) * 0.3, 0.5, (hash(v, 4) - 0.5) * 0.3]; const rows = [ring(0.7, -0.5, 0.42), ring(0.95, -0.12, 0.72), ring(1, 0.1 + v * 0.05, 1.05), ring(0.2, 0.44, 1.5).map(([x, y, z, s]) => [x + tip[0], y, z + tip[2], s]), ring(0.02, 0.5, 1.65).map(([x, y, z, s]) => [x + tip[0], y, z + tip[2], s])]; const pos = []; const col = []; const add = (...q) => q.forEach(([x, y, z, s]) => { pos.push(x, y, z); col.push(s * 0.92, s, s); }); for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [rows[j][i], rows[j][(i + 1) % n], rows[j + 1][i], rows[j + 1][(i + 1) % n]]; add(a, b, c); add(b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return indexed(g); });
const GROUPS = [ // [x, z, height, thickness, lean]
  [[0, 0, 2.3, 0.31, 0.05], [0.42, 0.12, 1.4, 0.23, -0.4], [-0.4, 0.08, 1.65, 0.24, 0.36], [0.1, 0.42, 0.95, 0.19, 0.1], [-0.18, 0.38, 0.6, 0.13, 0.42]], [[0, 0, 1.7, 0.36, -0.14], [0.5, 0, 2.1, 0.25, -0.34], [-0.4, 0.2, 0.9, 0.2, 0.55]], [[0, 0, 2.8, 0.27, 0.12], [0.3, 0.2, 1.1, 0.2, -0.3]],
  [[0, 0, 1.1, 0.27, 0.2], [0.4, 0.1, 0.8, 0.2, -0.45], [-0.36, 0.2, 0.7, 0.17, 0.5], [0.12, 0.4, 0.5, 0.13, -0.1], [-0.6, -0.1, 0.45, 0.12, 0.7]], [[0, 0, 1.9, 0.42, 0], [0.55, 0.2, 1.5, 0.27, -0.5], [-0.55, 0.1, 1.3, 0.27, 0.46], [0.25, 0.5, 0.8, 0.18, -0.2], [-0.25, 0.5, 1, 0.16, 0.25], [0, -0.4, 1.4, 0.24, 0.1]],
];
export const crystal = make((g, c = '#7fe0ff', look = 0) => { const lite = new THREE.Color(c).lerp(new THREE.Color('#d8f6ff'), 0.3).getStyle(); GROUPS[look % GROUPS.length].forEach(([x, z, h, r, t], i) => part(g, SHARDS[(i + look) % 3], i % 2 ? lite : c, [x - t * h * 0.35, h / 2 - 0.16, z], [r, h, r], [z * 0.6, i * 1.3 + look, t], GEMS_)); }); export const CRYSTAL_LOOKS = GROUPS.length;
export const igloo = make((g) => { part(g, 'ball', '#eafaff', [0, 0, 0], [1, 0.95, 1]); part(g, 'cyl', '#c9effb', [0, 0.25, 0.85], [0.45, 0.6, 0.45], [PI / 2, 0, 0]); part(g, 'ball', '#150e22', [0, 0.25, 1.13], [0.32, 0.34, 0.05]); for (const y of [0.35, 0.65]) part(g, new THREE.TorusGeometry(Math.sqrt(1 - (y / 0.95) ** 2) + 0.005, 0.025, 5, 24), '#9fd8ec', [0, y, 0], [1, 1, 1], [PI / 2, 0, 0]); });
export const star = make((g) => { part(g, 'cyl', '#5a3f99', [0, 0.6, 0], [0.06, 1.2, 0.06]); for (let i = 0; i < 5; i++) part(g, 'cone', '#ffe066', [Math.sin(i * 1.257) * 0.28, 1.5 + Math.cos(i * 1.257) * 0.28, 0], [0.17, 0.42, 0.12], [0, 0, -i * 1.257], GLOW); part(g, 'ball', '#ffe066', [0, 1.5, 0], [0.24, 0.24, 0.13], [0, 0, 0], GLOW); });
// An arch over the path: posts at z = 1.5 and z = -1.5.
export const arch = make((g, a, b) => { const N = 26; const line = Array.from({ length: 31 }, (_, i) => { const t = i / 30; return t < 0.28 ? [0, t / 0.28 * 1.75, 1.5] : t > 0.72 ? [0, (1 - t) / 0.28 * 1.75, -1.5] : [0, 1.75 + Math.sin((t - 0.28) / 0.44 * PI) * 1.4, Math.cos((t - 0.28) / 0.44 * PI) * 1.5]; }); const c = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p))); for (let i = 0; i < N; i++) part(g, tube([0, 0.5, 1].map((k) => c.getPointAt((i + k) / N)), 0.15, 3, 12), i % 2 ? b : a, [0, 0, 0], [1, 1, 1], [0, 0, 0], own('wet')); for (const z of [-1.5, 1.5]) part(g, lump(z, { n: 14, m: 7, flat: 0.5 }), WHITE, [0, 0, z], [0.42, 0.3, 0.42], [0, 0, 0], DRIFTS); for (let i = 0; i < 7; i++) { const t = 0.36 + i * 0.047; const p = c.getPointAt(t); part(g, 'ball', WHITE, [p.x, p.y + 0.12, p.z], [0.15, 0.08, 0.2], [0, 0, 0], SNOW); } });

// ------------------------------------------------------------ cable car: rounded cabin, glass, metal arm, lit inside, penguins on their way up
export const cabin = make((g) => {
  const red = '#d2362c'; const dark = '#8c2018'; const shell = turned([[0.001, -0.62, 0.7], [0.7, -0.62, 0.75], [0.86, -0.52, 0.9], [0.9, -0.3, 1], [0.9, -0.14, 1]], 28); const box = (c, p, s, r = [0, 0, 0], x) => part(g, RBOX, c, p, s, r, x);
  part(g, shell, red, [0, 0, 0], [1, 1, 0.78], [0, 0, 0], own('wet')); part(g, turned([[0.9, 0.62, 1], [0.93, 0.56, 1], [0.93, 0.44, 0.85], [0.88, 0.42, 0.7]], 28), red, [0, 0, 0], [1, 1, 0.78], [0, 0, 0], own('wet')); part(g, turned([[0.001, 0.06, 1], [0.88, 0.02, 1], [0.9, -0.04, 0.9], [0.86, -0.08, 0.7]], 28), dark, [0, 0.62, 0], [1.02, 1, 0.8], [0, 0, 0], SHADED); part(g, 'cyl', dark, [0, -0.13, 0], [0.92, 0.07, 0.72]); part(g, 'cyl', '#ffc840', [0, -0.52, 0], [0.88, 0.05, 0.69], [0, 0, 0], METAL);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + 0.39; part(g, RBOX, dark, [Math.sin(a) * 0.88, 0.16, Math.cos(a) * 0.68], [0.1, 0.66, 0.1], [0, a, 0]); } part(g, new THREE.CylinderGeometry(0.86, 0.86, 0.58, 28, 1, true), '#ffd9a0', [0, 0.16, 0], [1, 1, 0.77], [0, 0, 0], GLASS); part(g, 'cyl', '#ffcf7a', [0, 0.5, 0], [0.5, 0.05, 0.4], [0, 0, 0], PANE); part(g, 'cyl', '#c98a5a', [0, -0.1, 0], [0.84, 0.04, 0.64], [0, 0, 0], WOOD);
  for (const s of [-1, 1]) { box(dark, [0.02, -0.33, s * 0.7], [0.56, 0.4, 0.04]); box(red, [0.02, -0.33, s * 0.715], [0.46, 0.3, 0.04]); part(g, 'ball', '#ffc840', [0.2, -0.3, s * 0.75], [0.045, 0.045, 0.045], [0, 0, 0], METAL); for (const [x, k] of [[-0.3, 1], [0.32, 0.9]]) { part(g, 'ball', '#27304d', [x, 0.06, s * 0.42], [0.17 * k, 0.24 * k, 0.14]); part(g, 'ball', '#ffffff', [x, 0.03, s * 0.5], [0.11 * k, 0.17 * k, 0.09]); part(g, 'ball', '#17111f', [x - 0.05, 0.17, s * 0.55], [0.022, 0.03, 0.02]); part(g, 'ball', '#17111f', [x + 0.05, 0.17, s * 0.55], [0.022, 0.03, 0.02]); part(g, 'cone', '#ff9d2e', [x, 0.11, s * 0.6], [0.035, 0.1, 0.035], [s * PI / 2, 0, 0]); } }
  part(g, lump(3, { n: 24, m: 10, bumps: 0.14, flat: 0.9 }), WHITE, [0, 0.66, 0], [0.94, 0.2, 0.74], [0, 0, 0], DRIFTS); for (let i = 0; i < 9; i++) { const a = i * 0.698; part(g, ICICLE, '#c5f0ff', [Math.sin(a) * 0.9, 0.62, Math.cos(a) * 0.7], [0.03, 0.1 + hash(i, 2) * 0.16, 0.03], [0, 0, 0], GEMS_); }
  part(g, tube([[0, 0.75, 0], [0, 1.05, 0.02], [0, 1.3, 0.14], [0, 1.42, 0.02]], 0.055, 10, 8), '#5b5468', [0, 0, 0], [1, 1, 1], [0, 0, 0], METAL); for (const x of [-0.17, 0.17]) { part(g, 'cyl', '#6b6478', [x, 1.44, 0], [0.13, 0.08, 0.13], [PI / 2, 0, 0], METAL); part(g, 'cyl', '#ffc840', [x, 1.44, 0], [0.05, 0.12, 0.05], [PI / 2, 0, 0], METAL); } part(g, RBOX, '#5b5468', [0, 1.36, 0], [0.46, 0.07, 0.07], [0, 0, 0], METAL);
});
export const balloon = make((g) => { for (let i = 0; i < 10; i++) { const a = i * 0.6283; part(g, 'ball', i % 2 ? '#ffd23f' : '#ff5b8a', [Math.sin(a) * 0.75, 0, Math.cos(a) * 0.75], [1.45, 2.2, 1.45]); } part(g, 'box', '#8a5a34', [0, -3.3, 0], [0.9, 0.7, 0.9]); for (const x of [-1, 1]) for (const z of [-1, 1]) part(g, 'cyl', '#2b1d3a', [x * 0.4, -2.5, z * 0.4], [0.025, 1.2, 0.025]); part(g, 'ball', '#ffffff', [0, -2.75, 0], [0.34, 0.36, 0.34]); part(g, 'ball', '#3b3340', [0, -2.72, 0.24], [0.2, 0.22, 0.16]); });

// ------------------------------------------------------------ the clock at the top: red wood, golden rings, a dial that can be read
export function clockTower() {
  const g = new THREE.Group(); const b = new THREE.Group(); const red = '#a83a2c'; const dark = '#6e241c'; const gold = '#ffc040'; const box = (c, p, s, r = [0, 0, 0], x = WOOD, to = b) => part(to, RBOX, c, p, s, r, x);
  box(red, [0, 1.72, 0], [1.5, 3.4, 1.5]); box('#8a5a34', [0, 0.1, 0], [2.02, 0.24, 2.02]); box('#a06c40', [0, 0.27, 0], [1.82, 0.16, 1.82]); for (const x of [-1, 1]) for (const z of [-1, 1]) { part(b, 'cyl', dark, [x * 0.76, 1.75, z * 0.76], [0.16, 3.3, 0.16], [0, 0, 0], WOOD); for (const y of [0.42, 1.62, 3.26]) part(b, 'cyl', gold, [x * 0.76, y, z * 0.76], [0.185, 0.07, 0.185], [0, 0, 0], METAL); }
  box(gold, [0, 3.42, 0], [1.96, 0.14, 1.96], [0, 0, 0], METAL); box(dark, [0, 3.53, 0], [2.14, 0.12, 2.14]);
  // Four sloping sides, thick snow that has slipped a little, so the blue shingles show below it
  const n = 32; const square = (a) => { const c = Math.cos(a); const s = Math.sin(a); return 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.82; }; const roof = (r0, r1, y0, y1, fat, wave) => net(n, 6, (i, j) => { const a = (i / n) * PI * 2; const t = Math.min(1, j / 5); const e = 1 + wave * (Math.sin(a * 5 + 1) * 0.5 + Math.sin(a * 9) * 0.35); const r = (r0 + (r1 - r0) * t * e) * square(a) * (j === 6 ? 0.9 : 1); return [Math.sin(a) * r, y0 + (y1 - y0) * t ** 0.86 * (wave ? e : 1) + fat * (j === 6 ? -0.8 : j === 5 ? 0.1 : 1), Math.cos(a) * r, wave ? (j > 4 ? 0.82 : 0.97) : 0.8 + t * 0.35]; });
  part(b, roof(0.05, 1.16, 5.12, 3.6, 0, 0), '#2f56a8', [0, 0, 0], [1, 1, 1], [0, 0, 0], SHADED); part(b, roof(0.04, 0.88, 5.16, 3.95, 0.13, 0.13), WHITE, [0, 0, 0], [1, 1, 1], [0, 0, 0], DRIFTS); for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2; const r = 1.15 * square(a); part(b, ICICLE, '#c5f0ff', [Math.sin(a) * r, 3.58, Math.cos(a) * r], [0.035, 0.1 + hash(i, 6) * 0.2, 0.035], [0, 0, 0], GEMS_); } part(b, 'cyl', gold, [0, 5.24, 0], [0.09, 0.16, 0.09], [0, 0, 0], METAL); part(b, 'ball', gold, [0, 5.44, 0], [0.21, 0.21, 0.21], [0, 0, 0], METAL); part(b, 'ball', '#ffe9a8', [0, 5.44, 0], [0.15, 0.15, 0.235], [0, 0, 0], GLOW);
  // Door with two wings and a round window over it
  part(b, 'cyl', dark, [0, 1.28, 0.78], [0.43, 0.12, 0.43], [PI / 2, 0, 0], WOOD); box(dark, [0, 0.8, 0.78], [0.86, 1.02, 0.12]); part(b, 'cyl', '#ffc56a', [0, 1.28, 0.83], [0.33, 0.06, 0.33], [PI / 2, 0, 0], PANE); for (const x of [-0.16, 0.16]) { box('#8c4630', [x, 0.79, 0.84], [0.31, 0.92, 0.07]); part(b, RBOX, '#ffc56a', [x, 0.98, 0.88], [0.17, 0.3, 0.02], [0, 0, 0], PANE); part(b, 'ball', gold, [x * 0.35, 0.72, 0.9], [0.035, 0.035, 0.035], [0, 0, 0], METAL); } for (const a of [-0.8, 0, 0.8]) box(dark, [Math.sin(a) * 0.17, 1.28 + Math.cos(a) * 0.17, 0.87], [0.03, 0.34, 0.03], [0, 0, -a]);
  for (const r of [0, PI / 2, PI, -PI / 2]) {
    const f = new THREE.Group(); f.rotation.y = r; b.add(f); part(f, new THREE.TorusGeometry(0.64, 0.085, 12, 40), gold, [0, 2.5, 0.8], [1, 1, 1], [0, 0, 0], METAL); part(f, 'cyl', dark, [0, 2.5, 0.75], [0.68, 0.1, 0.68], [PI / 2, 0, 0]); part(f, new THREE.CylinderGeometry(0.6, 0.6, 0.06, 36), '#f7dfae', [0, 2.5, 0.8], [1, 1, 1], [PI / 2, 0, 0], PANE);
    for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; const big = i % 3 === 0; box('#2b1638', [Math.sin(a) * 0.48, 2.5 + Math.cos(a) * 0.48, 0.835], [big ? 0.06 : 0.035, big ? 0.15 : 0.09, 0.02], [0, 0, -a], undefined, f); } if (r) for (const x of [-0.32, 0.32]) for (const y of [0.72, 1.4]) { part(f, RBOX, '#ffc56a', [x, y, 0.755], [0.3, 0.46, 0.04], [0, 0, 0], PANE); for (const k of [-1, 1]) { box(dark, [x + k * 0.17, y, 0.78], [0.05, 0.54, 0.07], [0, 0, 0], WOOD, f); box(dark, [x, y + k * 0.25, 0.78], [0.38, 0.05, 0.07], [0, 0, 0], WOOD, f); } box(dark, [x, y, 0.785], [0.03, 0.46, 0.04], [0, 0, 0], WOOD, f); part(f, 'ball', WHITE, [x, y - 0.23, 0.83], [0.2, 0.045, 0.07], [0, 0, 0], SNOW); } }
  g.add(bake(b)); const H = new THREE.Group(); for (const r of [0, PI / 2, PI, -PI / 2]) { const f = new THREE.Group(); f.rotation.y = r; H.add(f); for (const [l, w, c, a] of [[0.44, 0.055, '#2b1638', -PI / 3], [0.3, 0.08, '#2b1638', PI / 3]]) part(f, RBOX, c, [(-Math.sin(a) * l) / 2, 2.5 + (Math.cos(a) * l) / 2, 0.86], [w, l, 0.03], [0, 0, a]); part(f, 'ball', gold, [0, 2.5, 0.87], [0.065, 0.065, 0.04], [0, 0, 0], METAL); } g.add(bake(H)); return g; // ten past ten
}
export { banana };
