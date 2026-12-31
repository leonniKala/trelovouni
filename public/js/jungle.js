// The wild side: jungle, volcano, hanging bridges and tunnels that are the mouths of giants.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { part, bake, net, turned, tube, lump, GLOW, METAL, PANE, GLASS, WOOD, SNOW, LEAF, LEAVES, SHADED, DRIFTS, GEMS_, RBOX, WHITE, ICICLE, MADE } from './alpine.js';
import { TRAIL, NIGHT, NIGHT_AT } from './lanterns.js';
import { halo, rough, twin, noise, waterfall, ripples } from './looks.js';
import { hash } from './surfaces.js';
import { friend } from './comedy/nature.js';
import { VOLCANO, TOPS, LEGS, TUNNELS, along, beside, railing, heightOf } from './shared/path.js';

const PI = Math.PI; const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); const own = (k) => ({ vertexColors: true, userData: { kind: k, tint: true } });
const make = (fn) => (...a) => { const g = new THREE.Group(); fn(g, ...a); return bake(g); };
const SOFT = new THREE.SphereGeometry(1, 10, 7); const TUBE = new THREE.CylinderGeometry(1, 1, 1, 9);

// ------------------------------------------------------------ parts of faces, for the giants
const plainNet = (g) => { const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g; };
export const EYE = plainNet(new THREE.SphereGeometry(1, 36, 24));
// An upper lid with a real edge: half a shell. Turn it around x to open and close it.
export const LID = net(36, 9, (i, j) => { const a = (i / 36) * PI * 2; const b = j < 7 ? (j / 6) * PI * 0.5 : PI * 0.5; const [r, dy] = j < 7 ? [1, 0] : j === 7 ? [0.975, -0.05] : j === 8 ? [0.92, -0.05] : [0.86, 0.02]; return [Math.sin(a) * Math.sin(b) * r, Math.cos(b) + dy, Math.cos(a) * Math.sin(b) * r, j > 6 ? 0.72 : 1.04 - (j / 6) * 0.1]; });
export const TOOTH = plainNet((() => { const g = new RoundedBoxGeometry(1, 1, 1, 4, 0.26); return g; })());
const STRIPE = plainNet(new THREE.CylinderGeometry(1, 1, 1, 22));
export function pupilOf(r, iris = null) { const g = new THREE.Group(); const q = new THREE.Group(); if (iris) part(q, EYE, iris, [0, 0, -0.02], [r * 1.3, r * 1.4, r * 0.38], [0, 0, 0], own('wet')); part(q, EYE, '#120c18', [0, 0, 0], [r, r * 1.12, r * 0.42], [0, 0, 0], own('wet')); part(q, EYE, '#ffffff', [-r * 0.36, r * 0.42, r * 0.3], [r * 0.25, r * 0.28, r * 0.12], [0, 0, 0], GLOW); part(q, SOFT, '#ffffff', [r * 0.36, -r * 0.4, r * 0.31], [r * 0.11, r * 0.12, r * 0.07], [0, 0, 0], GLOW); g.add(bake(q)); return g; }

// ------------------------------------------------------------ leaves
// Along +z: rises, hangs over, is hollow across, has a rib in the middle and cuts at the edge.
function leaf({ n = 12, width = 0.26, rise = 0.6, droop = 1.1, cut = 0.3, hollow = 0.4, seed = 1, round = 0.75 }) {
  const pos = []; const col = []; const idx = []; const U = [-1, -0.52, 0, 0.52, 1];
  for (let i = 0; i <= n; i++) { const k = i / n; const y = rise * k - droop * k * k; const z = k * (1 - droop * 0.2 * k); const w = width * Math.sin(PI * Math.min(1, 0.07 + k * 0.93) ** round) + 0.004; for (const u of U) { const rim = Math.abs(u) === 1; const notch = rim && i % 2 && i < n ? 1 - cut * (0.8 + hash(i, u, seed) * 0.4) : 1; const back = rim && !(i % 2) ? 0.5 / n : 0; pos.push(u * w * notch, y - w * hollow * u * u * 1.2 + (u ? 0 : 0.012), z + back); const s = (u ? (rim ? 1.12 : 0.92) : 1.28) * (0.62 + k * 0.5); col.push(s * (u ? 1 : 1.12), s, s * 0.9); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; idx.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const FRONDS = [{ width: 0.25, rise: 0.62, droop: 1.14 }, { width: 0.29, rise: 0.5, droop: 0.98 }, { width: 0.22, rise: 0.82, droop: 1.42 }].map((o, seed) => leaf({ n: 18, cut: 0.42, hollow: 0.55, seed, ...o })); const FERN = leaf({ n: 16, width: 0.13, rise: 0.95, droop: 1.1, cut: 0.62, hollow: 0.25 }); const BLADE = leaf({ n: 6, width: 0.16, rise: 0.95, droop: 0.95, cut: 0 }); const HANDS = [0, 1].map((seed) => leaf({ n: 12, width: 0.42, rise: 0.62, droop: 0.78, cut: 0.5, hollow: 0.35, seed: seed + 4 })); const PETAL = leaf({ n: 7, width: 0.46, rise: 0.5, droop: 0.52, cut: 0.08, hollow: -0.12, round: 1.25 }); const GRASS = leaf({ n: 3, width: 0.05, rise: 1.6, droop: 1.05, cut: 0, hollow: 0.2 });

// height, lean, fronds, thickness, size of the crown, greens
const PALMS = [[2.5, 0.34, 12, 0.2, 1, '#3f8f34', '#69a53a'], [3.1, -0.5, 11, 0.17, 0.95, '#357f38', '#5f9f36'], [1.7, 0.2, 10, 0.23, 1.08, '#4b9436', '#86b544'], [2.8, 0.75, 13, 0.19, 1.05, '#2f7a3a', '#559a35']]; export const PALM_LOOKS = PALMS.length;
export const palm = make((g, look = 0) => {
  const [h, lean, n, fat, crown, c1, c2] = PALMS[look % PALMS.length]; const line = [0, 0.3, 0.65, 1].map((k) => V(lean * k * k * 1.2, h * k - 0.15, Math.sin(k * 2 + look) * 0.1)); const rings = Math.round(h * 4.2); part(g, tube(line, (t) => { const q = (t * rings) % 1; return fat * (1.25 - t * 0.5) * (1 + 0.16 * (1 - q) ** 1.6 * Math.min(1, q * 7)) + (t < 0.06 ? 0.08 * (1 - t / 0.06) : 0); }, rings * 5, 11), look % 2 ? '#a0683c' : '#8d5832', [0, 0, 0], [1, 1, 1], [0, 0, 0], WOOD); const [x, y, z] = line[3].toArray();
  for (let i = 0; i < n; i++) { const a = i * 2.4 + look; const up = i > n - 4; const s = crown * (0.88 + hash(i, look) * 0.3); part(g, FRONDS[(i + look) % 3], i % 3 ? c1 : c2, [x, y + 0.04, z], up ? [1.55 * s, 1.75 * s, 1.4 * s] : [1.95 * s, 1.45 * s, 2.05 * s], [up ? -0.3 : -0.08 + (i % 3) * 0.13, a, 0], LEAVES); }
  for (const a of [0.4, 2.3, 4.4]) part(g, lump(a, { n: 12, m: 8, bumps: 0.08, flat: 1 }), '#74452a', [x + Math.sin(a) * 0.17, y - 0.1, z + Math.cos(a) * 0.17], [0.14, 0.15, 0.14], [0, 0, 0], SHADED); part(g, lump(look, { n: 12, m: 8 }), c1, [x, y + 0.02, z], [0.2, 0.18, 0.2], [0, 0, 0], SHADED);
});
export const fern = make((g, look = 0) => { for (let i = 0; i < 12; i++) { const s = 0.8 + hash(i, look) * 0.45; part(g, FERN, ['#3f8a35', '#5e9f38', '#2f7436'][(i + look) % 3], [0, 0, 0], [s * 1.5, s * 1.1, s * 1.05], [-0.1 * (i % 3), i * 2.4 + look, 0], LEAVES); } });
export const monstera = make((g, look = 0) => { for (let i = 0; i < 8; i++) { const a = i * 2.4 + look; const s = 0.95 + (i % 3) * 0.24; part(g, HANDS[i % 2], ['#2a6d38', '#3f8538', '#568f34'][i % 3], [Math.sin(a) * 0.1, 0.02, Math.cos(a) * 0.1], [s, s * 1.3, s], [-0.2 * (i % 3), a, 0], LEAVES); } });
const bloom = (g, c, at, s, rx, ry) => { const f = new THREE.Group(); f.position.set(...at); f.rotation.set(rx, ry, 0); f.scale.setScalar(s); g.add(f); for (let i = 0; i < 5; i++) part(f, PETAL, c, [0, 0, 0], [1.15, 1, 1], [0, i * 1.2566, i % 2 ? 0.06 : -0.06], own('leaf')); part(f, TUBE, '#ffd75e', [0.04, 0.3, 0], [0.04, 0.56, 0.04], [0, 0, -0.1]); for (let i = 0; i < 5; i++) part(f, SOFT, '#ffc22e', [0.07 + Math.sin(i * 1.26) * 0.07, 0.56 + (i % 2) * 0.05, Math.cos(i * 1.26) * 0.07], [0.05, 0.05, 0.05]); part(f, SOFT, '#a81f2a', [0, 0.04, 0], [0.2, 0.09, 0.2]); };
export const flower = make((g, c = '#ee3b32') => { for (let i = 0; i < 8; i++) part(g, i % 2 ? HANDS[0] : BLADE, i % 2 ? '#2f7a3a' : '#4a9434', [0, 0, 0], i % 2 ? [0.72, 0.8, 0.78] : [1.15, 0.8, 0.9], [0.1, i * 0.785, 0], LEAVES); bloom(g, c, [0.05, 0.62, 0.25], 0.66, 0.95, 0.1); bloom(g, new THREE.Color(c).lerp(new THREE.Color('#ff9a4a'), 0.25).getStyle(), [-0.42, 0.42, 0.05], 0.44, 0.8, -0.8); });
export const tuft = make((g, look = 0) => { for (let i = 0; i < 7; i++) { const a = i * 2.4 + look; const s = 0.26 + hash(i, look) * 0.24; part(g, GRASS, ['#5c9a38', '#86b948', '#3f7f38'][i % 3], [Math.sin(a) * 0.05, -0.02, Math.cos(a) * 0.05], [s * 2.2, s, s * 0.9], [0, a, 0], LEAVES); } });
// A soft cushion of moss
export const moss = make((g, look = 0) => { for (const [i, [x, z, r]] of [[0, 0, 0.5], [0.42, 0.12, 0.34], [-0.34, 0.24, 0.3], [0.08, -0.36, 0.3]].entries()) if (i < 4 - (look % 2)) part(g, lump(look * 4 + i, { n: 12, m: 6, bumps: 0.34, flat: 0.62 }), ['#5f9236', '#6fa53c', '#4b8234', '#83b246'][(i + look) % 4], [x, 0.02, z], [r, r, r], [0, i, 0], SHADED); });
// A hanging vine: a thin stem, leaves in pairs, now and then a flower
export const vine = make((g, len = 1.5, seed = 0, bud = false) => { const pts = Array.from({ length: 6 }, (_, i) => V(Math.sin(i * 1.3 + seed) * 0.07, (-i / 5) * len, Math.cos(i * 1.7 + seed) * 0.05)); part(g, tube(pts, 0.028, 14, 6), '#3f7a30', [0, 0, 0], [1, 1, 1], [0, 0, 0], SHADED); const n = Math.max(3, Math.round(len * 4.5)); for (let i = 0; i < n; i++) { const k = (i + 0.6) / n; const s = 0.2 + hash(i, seed) * 0.12; part(g, BLADE, i % 2 ? '#57983a' : '#7ab544', [Math.sin(k * 6.5 + seed) * 0.07, -k * len, 0], [s * 1.7, s * 0.6, s], [0.5, i * 2.1 + seed, 0], LEAVES); } if (bud) bloom(g, '#ee3b32', [0, -len * 0.35, 0.08], 0.26, 1.1, 0); });
const lily = make((g, look = 0) => { const n = 30; const gap = 0.32; const disc = net(n, 5, (i, j, k) => { const a = gap + k * (PI * 2 - gap * 2) + look; const r = [0, 0.45, 0.8, 0.97, 1, 0.94][j] * (1 + Math.sin(a * 5 + look) * 0.03); const lift = [0.03, 0.015, 0.025, 0.085, 0.09, -0.02][j] * (1 + 0.35 * Math.sin(a * 3 + look)); return [Math.sin(a) * r, lift, Math.cos(a) * r, (j === 5 ? 0.6 : 0.85 + j * 0.07) * (1 + 0.1 * Math.cos(a * 11))]; }); part(g, disc, ['#62a83c', '#7dbb46', '#529a3e'][look % 3], [0, 0, 0], [1, 1, 1], [0, 0, 0], own('leaf')); });
const lotus = make((g) => { for (const [n, s, h, t, c] of [[9, 0.8, 0.9, 0.05, '#f0609f'], [8, 0.66, 1.3, -0.28, '#ff8fbd'], [6, 0.46, 1.6, -0.55, '#ffc7de']]) for (let i = 0; i < n; i++) part(g, PETAL, c, [0, 0.04, 0], [s * 0.72, s * h, s], [t, (i / n) * PI * 2 + n, 0], own('leaf')); part(g, SOFT, '#ffc93a', [0, 0.2, 0], [0.15, 0.13, 0.15]); for (let i = 0; i < 7; i++) part(g, SOFT, '#ffb020', [Math.sin(i * 0.9) * 0.13, 0.29, Math.cos(i * 0.9) * 0.13], [0.03, 0.06, 0.03]); });
// Lantern: iron frame, glass, a flame that can be seen
const lantern = make((g) => { const d = '#3f2a20'; part(g, turned([[0.001, 0.5, 1.1], [0.08, 0.46, 1.1], [0.11, 0.4, 1], [0.25, 0.3, 0.95], [0.27, 0.26, 0.8], [0.2, 0.24, 0.6]], 16), d, [0, 0, 0], [1, 1, 1], [0, 0, 0], SHADED); part(g, new THREE.TorusGeometry(0.07, 0.018, 8, 16), '#6b4a34', [0, 0.56, 0], [1, 1, 1]); part(g, turned([[0.2, -0.17, 1], [0.24, -0.2, 1], [0.24, -0.27, 0.9], [0.12, -0.32, 0.8], [0.001, -0.33, 0.7]], 16), d, [0, 0, 0], [1, 1, 1], [0, 0, 0], SHADED); part(g, new THREE.CylinderGeometry(0.175, 0.175, 0.42, 16, 1, true), '#ffb347', [0, 0.03, 0], [1, 1, 1], [0, 0, 0], GLASS); part(g, 'cyl', '#ffa32e', [0, 0.02, 0], [0.14, 0.4, 0.14], [0, 0, 0], GLOW); part(g, SOFT, '#fff3c0', [0, 0.0, 0], [0.155, 0.13, 0.155], [0, 0, 0], GLOW); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; part(g, TUBE, d, [Math.sin(a) * 0.19, 0.03, Math.cos(a) * 0.19], [0.011, 0.46, 0.011]); } part(g, new THREE.TorusGeometry(0.19, 0.01, 6, 18), d, [0, 0.03, 0], [1, 1, 1], [PI / 2, 0, 0]); });
export const bamboo = make((g) => { for (const [x, z, h, t] of [[0, 0, 5, 0.05], [0.3, 0.12, 4, -0.1], [-0.26, 0.16, 3, 0.14], [0.1, -0.26, 4, 0.12]]) for (let i = 0; i < h; i++) { part(g, TUBE, i % 2 ? '#8fcf4a' : '#a7de62', [x - t * i * 0.45, 0.24 + i * 0.47, z], [0.085, 0.45, 0.085], [0, 0, t]); if (i > 1) part(g, SOFT, '#4faf43', [x - t * i * 0.45 + 0.2, 0.4 + i * 0.47, z], [0.24, 0.035, 0.08], [0, i * 1.9, 0.5]); } });
export const idol = make((g) => { // a stone head that has seen everything
  const s = '#8f8a80'; const l = '#aaa497'; const d = '#5f5b54'; const k0 = '#1d140f'; const box = (c, p, q, ...r) => part(g, STONE, c, p, q, ...(r.length ? r : [[0, 0, 0]]), own('solid')); box(d, [0, 0.12, 0], [1.6, 0.3, 1.35]); box(s, [0, 1.05, 0], [1.24, 1.85, 0.95]); box(l, [0, 2.02, 0.05], [1.5, 0.42, 1.15]); box(l, [0, 1.52, 0.48], [1.12, 0.22, 0.24], [0.1, 0, 0]); box(l, [0, 1.12, 0.55], [0.3, 0.62, 0.36]); box(d, [0, 2.3, 0], [1.1, 0.24, 0.85]);
  for (const k of [-1, 1]) { box(k0, [k * 0.33, 1.27, 0.45], [0.36, 0.26, 0.1]); part(g, RBOX, '#ffc23a', [k * 0.33, 1.27, 0.49], [0.24, 0.15, 0.06], [0, 0, 0], GLOW); box(s, [k * 0.7, 1.1, 0], [0.24, 0.9, 0.5]); }
  box(k0, [0, 0.55, 0.45], [0.92, 0.42, 0.1]); for (let i = 0; i < 4; i++) { box('#e9e3cf', [-0.3 + i * 0.2, 0.68, 0.49], [0.17, 0.16, 0.08]); if (i % 3) box('#e9e3cf', [-0.3 + i * 0.2, 0.42, 0.49], [0.17, 0.13, 0.08]); } for (const [x, y, z, w] of [[0, 2.44, 0, 0.75], [-0.55, 2.2, 0.35, 0.4], [0.5, 2.22, 0.3, 0.45], [-0.62, 1.95, 0.56, 0.2], [0.3, 2.05, 0.62, 0.24]]) part(g, lump(w * 9, { n: 16, m: 8, bumps: 0.3 }), '#6a9c38', [x, y, z], [w, w * 0.5, w * 0.9], [0, 0, 0], SHADED);
});
const STONE = plainNet(new RoundedBoxGeometry(1, 1, 1, 3, 0.16));

// ------------------------------------------------------------ animals
const limb = (parent, pos, fn) => { const p = new THREE.Group(); p.position.set(...pos); const q = new THREE.Group(); fn(q); p.add(bake(q)); parent.add(p); return p; };
export function croc() {
  const g = new THREE.Group(); const c = '#4c9a45'; const b = new THREE.Group(); part(b, 'ball', c, [0, 0, -0.5], [0.5, 0.32, 1]); part(b, 'ball', c, [0, 0, -1.7], [0.26, 0.18, 0.8]); part(b, 'ball', c, [0, 0.05, 0.4], [0.42, 0.28, 0.5]);
  for (let i = 0; i < 7; i++) part(b, 'cone', '#2f6f35', [0, 0.3 - Math.abs(i - 2) * 0.03, 0.2 - i * 0.32], [0.09, 0.2, 0.09]); for (const s of [-1, 1]) { part(b, 'ball', '#ffffff', [s * 0.2, 0.36, 0.45], [0.14, 0.16, 0.14]); part(b, 'ball', '#17111f', [s * 0.2, 0.38, 0.57], [0.06, 0.1, 0.04]); } g.add(bake(b));
  const jaw = (up) => limb(g, [0, up ? 0.1 : -0.02, 0.62], (q) => { part(q, 'ball', up ? c : '#8fce72', [0, up ? 0.05 : -0.04, 0.5], [0.33, 0.12, 0.62]); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) part(q, 'cone', '#ffffff', [s * 0.22, up ? -0.06 : 0.07, 0.15 + i * 0.18], [0.045, 0.13, 0.045], [up ? PI : 0, 0, 0]); if (up) for (const s of [-1, 1]) part(q, 'ball', '#2f6f35', [s * 0.1, 0.16, 0.95], [0.07, 0.05, 0.07]); });
  const top = jaw(true); const low = jaw(false); g.userData.bite = (k) => { top.rotation.x = -k * 0.75; low.rotation.x = k * 0.25; }; return g;
}
export function monkey() {
  const g = new THREE.Group(); const f = '#8a5530'; const s = '#f0c08f'; const b = new THREE.Group(); part(b, 'ball', f, [0, 0, 0], [0.34, 0.42, 0.3]); part(b, 'ball', s, [0, -0.04, 0.16], [0.22, 0.3, 0.18]); part(b, 'ball', f, [0, 0.62, 0.02], [0.36, 0.34, 0.33]); part(b, 'ball', s, [0, 0.54, 0.24], [0.25, 0.2, 0.16]); part(b, 'ball', '#7a1f33', [0, 0.47, 0.38], [0.13, 0.05, 0.04]);
  for (const k of [-1, 1]) { part(b, 'ball', f, [k * 0.38, 0.64, 0], [0.14, 0.15, 0.07]); part(b, 'ball', s, [k * 0.38, 0.64, 0.05], [0.09, 0.1, 0.04]); part(b, 'ball', '#ffffff', [k * 0.12, 0.7, 0.3], [0.1, 0.12, 0.07]); part(b, 'ball', '#17111f', [k * 0.1, 0.7, 0.36], [0.045, 0.06, 0.03]); part(b, 'cyl', f, [k * 0.2, -0.5, 0.06], [0.09, 0.45, 0.09], [0.3, 0, k * 0.3]); part(b, 'ball', s, [k * 0.28, -0.72, 0.14], [0.12, 0.08, 0.17]); part(b, 'cyl', f, [k * 0.14, 0.75, -0.03], [0.075, 1, 0.075], [0, 0, k * 0.12]); part(b, 'ball', s, [k * 0.07, 1.25, -0.03], [0.1, 0.11, 0.1]); }
  part(b, new THREE.TorusGeometry(0.35, 0.05, 8, 16, 4), f, [0, -0.35, -0.55], [1, 1, 1], [0, PI / 2, 0]); g.add(bake(b)); return g;
}
export function parrot(c = '#e5333f') {
  const g = new THREE.Group(); const b = new THREE.Group(); part(b, 'ball', c, [0, 0, 0], [0.24, 0.24, 0.45]); part(b, 'ball', c, [0, 0.2, 0.42], [0.21, 0.21, 0.21]); part(b, 'cone', '#ffd23f', [0, 0.16, 0.66], [0.1, 0.22, 0.1], [2, 0, 0]); part(b, 'ball', '#3f8fe8', [0, 0, -0.75], [0.11, 0.04, 0.5]); for (const s of [-1, 1]) { part(b, 'ball', '#ffffff', [s * 0.13, 0.27, 0.54], [0.08, 0.08, 0.07]); part(b, 'ball', '#17111f', [s * 0.15, 0.27, 0.6], [0.04, 0.04, 0.03]); } g.add(bake(b));
  const w = [-1, 1].map((s) => { const p = limb(g, [s * 0.15, 0.08, 0], (q) => { part(q, 'ball', c, [s * 0.35, 0, 0], [0.38, 0.05, 0.24]); part(q, 'ball', '#ffd23f', [s * 0.6, 0, -0.08], [0.25, 0.04, 0.2]); part(q, 'ball', '#3f8fe8', [s * 0.82, 0, -0.12], [0.22, 0.035, 0.15]); }); p.userData.s = s; return p; });
  g.userData.flap = (k) => w.forEach((p) => { p.rotation.z = p.userData.s * k; }); return g;
}

// ------------------------------------------------------------ bridges
// A twisted rope through the points
function rope(points, r) { const c = new THREE.CatmullRomCurve3(points); const n = Math.round(c.getLength() * 9); const F = c.computeFrenetFrames(n, false); const v = V(); return net(9, n, (i, j) => { const a = (i / 9) * PI * 2; const k = r * (1 + 0.2 * Math.sin(a * 3 + j * 0.75)); c.getPointAt(j / n, v); v.addScaledVector(F.normals[j], Math.cos(a) * k).addScaledVector(F.binormals[j], Math.sin(a) * k); return [v.x, v.y, v.z, 0.86 + 0.22 * Math.sin(a * 3 + j * 0.75)]; }, true); }
function planks(world, leg, [from, to], n, geometry, kind, colours, y) { const g = new THREE.Group(); part(g, geometry, '#ffffff', [0, 0, 0], [1, 1, 1], [0, 0, 0], kind); const [{ geometry: geo, material }] = bake(g).children; const o = new THREE.InstancedMesh(geo, material, n); const d = new THREE.Object3D(); d.rotation.order = 'YXZ'; for (let i = 0; i < n; i++) { const p = leg.at(from + (i + 0.5) * ((to - from) / n)); d.position.set(p.x, p.y + y + (hash(i, 4) - 0.5) * 0.02, p.z); d.rotation.set(Math.sin(i * 5.1) * 0.015, p.rot + Math.sin(i * 7.7) * 0.04, (hash(i, 9) - 0.5) * 0.03); d.scale.set(1, 1, 1 + Math.sin(i * 3.3) * 0.05); d.updateMatrix(); o.setMatrixAt(i, d.matrix); o.setColorAt(i, new THREE.Color(colours[i % colours.length]).multiplyScalar(0.9 + hash(i, 2) * 0.22)); } o.castShadow = o.receiveShadow = true; world.scene.add(o); }
const rails = (side, w, h, sag, per = 6) => Array.from({ length: side.posts * per + 1 }, (_, i) => V(...beside(side.at(i / (side.posts * per)), w, h - Math.abs(Math.sin((i / per) * PI)) * sag)));
// The floor starts a little inside of the edge, under the moss and the snow.
const floor = (leg) => { const s = [-1.5, 1.5].map((w) => railing(leg, w)); return [Math.min(...s.map((q) => q.from)) - 0.35, Math.max(...s.map((q) => q.to)) + 0.35]; };
// Wood: thick rounded planks, twisted ropes with knots, posts with golden bands, lanterns
function bridge(world, leg) {
  const { scene } = world; const ends = floor(leg); const [from, to] = ends; const long = to - from; const n = Math.floor(long / 0.4); planks(world, leg, ends, n, new RoundedBoxGeometry(0.365, 0.16, 3.05, 3, 0.055), WOOD, ['#a8683a', '#bd7c46', '#c98c50', '#9a5c34'], -0.09);
  const g = new THREE.Group(); const lights = []; const R = '#d8aa66'; const hoop = new THREE.TorusGeometry(1, 0.3, 8, 18);
  for (const w of [-1.5, 1.5]) {
    const side = railing(leg, w); const { posts } = side; part(g, rope(rails(side, w, 1.08, 0.3), 0.07), R, [0, 0, 0], [1, 1, 1], [0, 0, 0], SHADED); part(g, rope(rails(side, w * 1.02, 0.05, 0.05, 3), 0.075), R, [0, 0, 0], [1, 1, 1], [0, 0, 0], SHADED);
    for (let i = 0; i <= posts; i++) { const p = side.at(i / posts); const end = i === 0 || i === posts; const k = end ? 0.22 : 0.085;
      part(g, tube([beside(p, w, end ? -0.7 : -0.18), beside(p, w, end ? 0.6 : 0.5), beside(p, w, end ? 1.8 : 1.16)], (t) => k * (1.08 - t * 0.14), 8, 12), end ? '#7d4c2a' : '#8d5932', [0, 0, 0], [1, 1, 1], [0, 0, 0], WOOD);
      for (let j = 0; j < 3; j++) part(g, hoop, R, beside(p, w, 1.0 + (end ? 0 : 0.04) + j * 0.065), [k * 1.12, k * 1.12, 0.1], [PI / 2 + (j - 1) * 0.12, 0, 0]); part(g, lump(i, { n: 10, m: 7, bumps: 0.2, flat: 1 }), R, beside(p, w * (1 + (k + 0.05) / 1.5), 1.06), [0.095, 0.1, 0.095], [0, 0, 0], SHADED);
      if (end) { for (const y of [0.35, 1.55]) part(g, 'cyl', '#ffc040', beside(p, w, y), [0.245, 0.11, 0.245], [0, 0, 0], METAL); part(g, 'cyl', '#e8a92f', beside(p, w, 1.8), [0.27, 0.12, 0.27], [0, 0, 0], METAL); const top = beside(p, w, 1.96); part(g, 'ball', '#ffc447', top, [0.28, 0.2, 0.28], [0, 0, 0], PANE); halo(world, V(...top), '#ffb85c', 1.8, 0.8); } else if (i % 2) lights.push(V(...beside(p, w * 1.07, 0.42)));
    }
    for (let i = 1; i < posts * 2; i += 2) { const q = side.at(i / (posts * 2)); part(g, tube([beside(q, w, 0.02), beside(q, w * 1.01, 0.4), beside(q, w, 0.8)], 0.028, 5, 6), R, [0, 0, 0], [1, 1, 1], [0, 0, 0], SHADED); part(g, SOFT, R, beside(q, w, 0.79), [0.07, 0.07, 0.07]); }
  }
  lights.forEach((q, i) => { const l = lantern(); l.position.copy(q); l.scale.setScalar(1.15); scene.add(l); halo(world, q, '#ffa63a', 4.4, 0, true); halo(world, q, '#ffd27a', 1.7, 0, true); const f = friend(world, 'lamp', l, 7); world.tickers.push((dt, now) => { l.rotation.z = Math.sin(now * 1.5 + q.x) * 0.07 + Math.sin(now * 13 + q.x) * 0.5 * f.kick; }); }); // the lamps swing a little
  for (let i = 0; i < n; i += 4) { const p = leg.at(from + (i + 0.5) * (long / n)); for (const [w, c] of [[0, '#8f5629']]) part(g, 'cyl', c, beside(p, w, -0.27), [0.13, 3.5, 0.13], [PI / 2, 0, p.rot + PI / 2 - PI / 2], WOOD); for (const w of [-1.76, 1.76]) part(g, 'cyl', '#d8a468', beside(p, w, -0.27), [0.105, 0.03, 0.105], [PI / 2, 0, p.rot], WOOD); } scene.add(bake(g));
  for (let i = 2; i < n; i += 5) { const v = vine(0.5 + hash(i) * 0.8, i, i % 3 === 0); v.position.set(...beside(leg.at(from + i * (long / n)), i % 2 ? 1.5 : -1.5, -0.1)); scene.add(v); }
}
// Lanterns along the path of the jungle: on the side of the rock they hang from bent branches, on the outer side small ones stand in the moss.
// Their places and their light are in lanterns.js.
function trail(world) {
  const { scene } = world; const g = new THREE.Group(); const first = lantern();
  TRAIL.forEach(({ i, tall }, n) => {
    const p = along(i); const l = first.clone();
    if (tall) {
      part(g, tube([beside(p, -1.4, -0.3), beside(p, -1.43, 0.7), beside(p, -1.4, 1.5), beside(p, -1.22, 2.02), beside(p, -0.92, 2.08), beside(p, -0.8, 1.92)], (t) => 0.085 * (1.15 - t * 0.6), 18, 9), '#7d4c2a', [0, 0, 0], [1, 1, 1], [0, 0, 0], WOOD);
      for (const y of [0.55, 0.63, 0.71]) part(g, new THREE.TorusGeometry(1, 0.3, 8, 16), '#d8aa66', beside(p, -1.43, y), [0.1, 0.1, 0.09], [PI / 2, 0, 0]); part(g, lump(n, { bumps: 0.3, flat: 0.8 }), '#8d6a58', beside(p, -1.42, 0), [0.24, 0.17, 0.24], [0, n, 0], SHADED);
      const at = V(...beside(p, -0.8, 1.32)); l.position.copy(at); l.scale.setScalar(1.05); const f = friend(world, 'lamp', l, 7); world.tickers.push((dt, now) => { l.rotation.z = Math.sin(now * 1.3 + n * 2) * 0.06 + Math.sin(now * 12 + n) * 0.5 * f.kick; });
      halo(world, at, '#ffa63a', 4.4, 0, true); halo(world, at, '#ffd27a', 1.7, 0, true);
    } else {
      const at = V(...beside(p, 1.42, 0.36)); l.position.copy(at); l.scale.setScalar(0.72); part(g, lump(n, { bumps: 0.3, flat: 0.8 }), '#8d6a58', beside(p, 1.42, 0.04), [0.26, 0.13, 0.26], [0, n, 0], SHADED); halo(world, at, '#ffa63a', 2.4, 0, true); halo(world, at, '#ffd27a', 1.1, 0, true);
    }
    scene.add(l);
  });
  scene.add(bake(g));
}
// Three street lamps for the last climb in the night: candy canes with a big lantern on the hook and snow on top.
function night(world) {
  const g = new THREE.Group(); const [w, y] = NIGHT_AT;
  NIGHT.forEach((i, n) => {
    const p = along(i); const cane = new THREE.CatmullRomCurve3([[-1.34, -0.25], [-1.34, 0.7], [-1.33, 1.75], [-1.2, 2.3], [-0.92, 2.5], [w, 2.36]].map(([a, b]) => V(...beside(p, a, b)))); const N = 15;
    for (let k = 0; k < N; k++) part(g, tube([0, 0.5, 1].map((q) => cane.getPointAt((k + q) / N)), 0.1, 4, 12), k % 2 ? '#fff4ee' : '#e23b4a', [0, 0, 0], [1, 1, 1], [0, 0, 0], SHADED);
    part(g, 'ball', '#ffc447', cane.getPointAt(1).toArray(), [0.14, 0.14, 0.14], [0, 0, 0], METAL); part(g, lump(n + 3, { n: 16, m: 9 }), WHITE, beside(p, -0.98, 2.6), [0.3, 0.13, 0.2], [0, p.rot, 0], DRIFTS); part(g, lump(n + 7, { n: 16, m: 9 }), WHITE, beside(p, -1.34, 0.06), [0.42, 0.24, 0.42], [0, n, 0], DRIFTS);
    const at = V(...beside(p, w, y)); const l = lantern(); l.position.copy(at); l.scale.setScalar(1.35); world.scene.add(l); halo(world, at, '#ffa63a', 5.4, 0, true); halo(world, at, '#ffd27a', 2.1, 0, true); const f = friend(world, 'lamp', l, 7); world.tickers.push((dt, now) => { l.rotation.z = Math.sin(now * 1.4 + n * 2) * 0.06 + Math.sin(now * 12 + n) * 0.5 * f.kick; });
  });
  world.scene.add(bake(g));
}
// Ice: big clear blocks, thick snow on the rails, icicles of every length, small warm bulbs
function iceBridge(world, leg) {
  const { scene } = world; const ends = floor(leg); const [from, to] = ends; const long = to - from; const n = Math.floor(long / 0.72); planks(world, leg, ends, n, new RoundedBoxGeometry(0.69, 0.3, 3.05, 3, 0.09), own('gem'), ['#9fe2fb', '#c2efff', '#86d3f5'], -0.17);
  const g = new THREE.Group(); const POST = plainNet(new RoundedBoxGeometry(1, 1, 1, 3, 0.2)); const ICE_ = own('gem');
  for (const w of [-1.5, 1.5]) {
    const side = railing(leg, w); const { posts } = side; const low = w > 0 ? 0.52 : 0; // the rail on the side of the camera is lower: it must not cross the numbers
    const line = rails(side, w, 0.98 - low, 0.17 - low * 0.2); part(g, tube(line, 0.095, posts * 8, 9), '#63b9ea', [0, 0, 0], [1, 1, 1], [0, 0, 0], ICE_); line.forEach((q, i) => { if (i < line.length - 1) part(g, lump(i + w, { n: 12, m: 7, bumps: 0.16, flat: 0.8 }), WHITE, [q.x, q.y + 0.1, q.z], [0.23 + hash(i, 3) * 0.08, 0.13 + hash(i, 1) * 0.06, 0.19], [0, leg.at(0).rot, 0], DRIFTS); });
    part(g, tube(rails(side, w, 0.42 - low * 0.7, 0.06, 3), 0.06, posts * 6, 8), '#7cc8f0', [0, 0, 0], [1, 1, 1], [0, 0, 0], ICE_);
    for (let i = 0; i <= posts; i++) { const p = side.at(i / posts); const end = i === 0 || i === posts; const k = end ? 0.42 : 0.2; part(g, POST, '#58b0e6', beside(p, w, end ? 0.55 : 0.4 - low / 2), [k, end ? 2.5 : 1.35 - low, k], [0, p.rot, 0], ICE_); if (end) { part(g, lump(i, { n: 16, m: 9 }), WHITE, beside(p, w, 1.8), [0.34, 0.2, 0.34], [0, 0, 0], DRIFTS); const top = beside(p, w, 2.02); part(g, 'ball', '#ffe39a', top, [0.23, 0.23, 0.23], [0, 0, 0], GLOW); halo(world, V(...top), '#ffd58a', 2.2, 0.9); } else part(g, lump(i, { n: 14, m: 8 }), WHITE, beside(p, w, 1.1 - low), [0.2, 0.15, 0.2], [0, 0, 0], DRIFTS); }
    for (let i = 0; i < posts * 3; i++) { const p = side.at((i + 0.5) / (posts * 3)); const b = beside(p, w * 1.07, -0.3 - Math.sin((i % 3) * 1.05) * 0.06); part(g, 'ball', ['#ffe08a', '#ffd58a', '#fff0c0'][i % 3], b, [0.075, 0.085, 0.075], [0, 0, 0], GLOW); if (i % 2) halo(world, V(...b), '#ffd58a', 0.9); }
  }
  for (let i = 0; i < long * 5; i++) { const w = (i % 3 === 0 ? hash(i, 5) * 2 - 1 : i % 2 ? 1 : -1) * 1.44; const h = 0.18 + hash(i, 2) ** 2 * 1.15; part(g, ICICLE, i % 2 ? '#c5f0ff' : '#9adcf8', beside(leg.at(from + (i + 0.5) / 5), w, -0.3), [0.045 + h * 0.05, h, 0.045 + h * 0.05], [0, 0, 0], GEMS_); } scene.add(bake(g));
}
// A small stream comes out beside the wooden bridge and falls into the lagoon. Nobody walks there.
function fall(world) {
  const start = LEGS[2].at(0); const a0 = start.a + 0.16; const m = VOLCANO; const at = (r, a, y) => V(m.x + Math.sin(a) * r, y, m.z + Math.cos(a) * r); const rows = []; const wide = 1.15; let last = null;
  for (let r = start.r + 1.35; r < 14.5; r += 0.08) { const h = Math.max(-0.5, heightOf(m, r, a0)); const slope = heightOf(m, r - 0.08, a0) - heightOf(m, r + 0.08, a0); const out = 0.24 + Math.min(0.5, Math.max(0, slope) * 0.35); const w = (wide * (0.72 + Math.min(1, rows.length / 14) * 0.4)) / (r + out); const y = h + 0.12 - (h < -0.3 ? 0.15 : 0); if (last !== null && y > last) continue; last = y; rows.push([at(r + out, a0 - w, y), at(r + out, a0 + w, y)]); if (h <= -0.4) break; }
  const [l, r] = rows.at(-1); const foot = l.clone().lerp(r, 0.5).setY(-0.36); const side = r.clone().sub(l).setY(0).normalize(); const out = V(Math.sin(a0), 0, Math.cos(a0)); waterfall(world, rows, { at: foot, side, out }); const g = new THREE.Group();
  for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1; const k = Math.floor(i / 2) / 5; const row = rows[Math.min(rows.length - 1, Math.floor((0.25 + k * 0.75) * rows.length))]; const p = (s > 0 ? row[1] : row[0]).clone().addScaledVector(side, s * 0.22); part(g, lump(i, { bumps: 0.3, flat: 0.85 }), ['#8d6a58', '#7c5b4c', '#9c7a66'][i % 3], [p.x, p.y - 0.1, p.z], [0.36 + k * 0.4, 0.32 + k * 0.4, 0.36 + k * 0.35], [0, i, 0], SHADED); } world.scene.add(bake(g)); return foot;
}

// ------------------------------------------------------------ tunnels: the path goes in at one cheek and out at the other
const LOOKS = {
  candy: { out: ['#c67637', '#f7faff'], in: '#7a3f22', posts: ['#e5333f', '#ffffff'], lamp: '#ffe066', lid: '#a85f33', nose: '#ff6fa5', teeth: '#ffffff' },
  idol: { out: ['#756358', '#5b8a34'], in: '#2c2a2e', posts: ['#77746a', '#8d8a80'], lamp: '#ff8a2a', lid: '#5b463a', nose: null, teeth: '#e9e3cf' },
};
function tunnel(world, t) {
  const c = LOOKS[t.look]; const at = (d, w, h) => V(...beside(along(t.from, d), w, h)); const long = t.to - t.from; const group = new THREE.Group();
  const N = 72; const M = 34; const cream = t.look === 'candy' ? 0.2 : 0.13; const a0 = 0.86; const a1 = PI + 0.12; const pos = []; const col = []; const idx = []; const [base, top, dark] = [c.out[0], c.out[1], c.in].map((q) => new THREE.Color(q)); const tint = new THREE.Color();
  const grid = (point, flip) => { const s = pos.length / 3; const w = M + 1; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const [p, k] = point(i, j); pos.push(p.x, p.y, p.z); col.push(k.r, k.g, k.b); } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = s + i * w + j; idx.push(...(flip ? [a, a + 1, a + w, a + 1, a + w + 1, a + w] : [a, a + w, a + 1, a + 1, a + w, a + w + 1])); } };
  const icing = (i, j) => THREE.MathUtils.smoothstep(Math.sin(a0 + (j / M) * (a1 - a0)) - (0.93 - Math.abs(Math.sin(i * 0.27 + noise(i * 0.1) * 3)) * 0.17 - noise(i * 0.2, 5) * 0.08), -0.02, 0.035); // hangs down in drops
  const outer = (i, j) => { const an = a0 + (j / M) * (a1 - a0); const lay = icing(i, j); const end = Math.min(i, N - i) / N; const r = 1 + (noise(i * 0.12, j * 0.2, 4) - 0.5) * 0.1 + (1 - lay) * (noise(i * 0.3, j * 0.35, 8) - 0.5) * 0.07 + lay * cream * 0.32 - 0.05 * Math.max(0, 1 - end * 14); return at((i / N) * long, Math.cos(an) * 2.4 * r, Math.sin(an) * 4.35 * r); };
  const inner = (i, j) => { const an = a0 + (j / M) * (a1 - a0); return at((i / N) * long, Math.cos(an) * 1.8, Math.sin(an) * 3.75); };
  const paint = (i, j) => tint.copy(base).multiplyScalar(0.86 + noise(i * 0.4, j * 0.5) * 0.28).lerp(top, icing(i, j)).clone();
  grid((i, j) => [outer(i, j), paint(i, j)], false); grid((i, j) => [inner(i, j), dark], true);
  const strip = (list, k) => { const s = pos.length / 3; list.forEach(([a, b]) => { for (const p of [a, b]) { pos.push(p.x, p.y, p.z); col.push(k.r, k.g, k.b); } }); for (let i = 0; i < list.length - 1; i++) { const a = s + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } };
  strip(Array.from({ length: N + 1 }, (_, i) => [outer(i, 0), inner(i, 0)]), base); for (const i of [0, N]) strip(Array.from({ length: M + 1 }, (_, j) => [outer(i, j), inner(i, j)]), base);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const shell = new THREE.Mesh(geo, rough(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), t.look === 'candy' ? { size: 0.2, bump: 0.1, stain: 0.22, tall: 1, fuzz: 0.35 } : { size: 0.35, bump: 0.3, stain: 0.75, tall: 0.8, fuzz: 0.5 })); shell.castShadow = shell.receiveShadow = true; group.add(shell);
  const g = new THREE.Group(); const lip = (d) => at(d, 1.38, 3.05);
  if (t.look === 'candy') for (const d of [0.08, long - 0.08]) for (let k = 0; k < 7; k++) part(g, STRIPE, c.posts[k % 2], at(d, 1.5 - k * 0.02, 0.25 + k * 0.47), [0.25, 0.49, 0.25], [0, 0, 0], own('wet')); if (t.look === 'candy') for (const d of [0.08, long - 0.08]) part(g, lump(2, { n: 16, m: 9, bumps: 0.12 }), WHITE, at(d, 1.38, 3.5), [0.38, 0.32, 0.38], [0, 0, 0], DRIFTS);
  for (let i = 0; i < 9; i++) { const d = 0.32 + (i / 8) * (long - 0.64); const p = lip(d); const h = [0.5, 0.36, 0.62, 0.3, 0.44, 0.58, 0.34, 0.5, 0.4][i]; if (i !== 3) part(g, TOOTH, c.teeth, [p.x, p.y - h * 0.4, p.z], [0.46, h, 0.3], [0, along(t.from, d).rot, 0]); }
  for (let d = 0.5; d < long; d++) { part(g, 'ball', c.lamp, at(d, -0.7, 3.05).toArray(), [0.2, 0.26, 0.2], [0, 0, 0], GLOW); halo(world, at(d, -0.7, 3.05), c.lamp, 2.4, 0.7); }
  const mid = along(t.from, long / 2); const nose = at(long / 2, 2.15, 3.55); if (c.nose) part(g, EYE, c.nose, nose.toArray(), [0.58, 0.48, 0.5], [0, 0, 0], own('wet'));
  if (t.look === 'candy') for (let i = 0; i < 12; i++) part(g, EYE, ['#f0384c', '#ffc531', '#5fd05a', '#ff7fb4'][i % 4], outer(5 + ((i * 23) % 62), 13 + ((i * 7) % 12)).toArray(), [0.3, 0.27, 0.3], [0, 0, 0], own('wet')); else for (let i = 0; i < 9; i++) { const p = outer(3 + i * 8, 1); const v = vine(0.4 + (i % 3) * 0.22, i); v.position.set(p.x, p.y + 0.05, p.z); group.add(v); } if (t.look !== 'candy') for (let i = 0; i < 26; i++) { const o = moss(i % 3); o.position.copy(outer(3 + ((i * 29) % 66), 8 + ((i * 11) % 22))); o.scale.setScalar(0.4 + (i % 4) * 0.12); g.add(o); }
  group.add(bake(g));
  const eyes = [-0.62, 0.62].map((o) => { const e = new THREE.Group(); e.position.copy(at(long / 2 + o, 1.6, 4)); e.rotation.y = along(t.from, long / 2 + o).rot; const q = new THREE.Group(); part(q, EYE, '#fffaf4', [0, 0, 0], [0.62, 0.66, 0.45], [0, 0, 0], own('wet')); part(q, LID, c.lid, [0, 0, 0], [0.7, 0.74, 0.54], [-0.18, 0, -Math.sign(o) * 0.24], SHADED); e.add(bake(q)); const pupil = pupilOf(0.26, t.look === 'candy' ? null : '#1f6b3c'); pupil.position.set(0, -0.08, 0.38); e.add(pupil); group.add(e); return { e, pupil }; });
  world.scene.add(group);
  // While something jumps about inside, the rock turns to glass.
  const mats = new Set(); group.traverse((o) => { if (o.isMesh) { o.material = [o.material].flat().map(twin); if (o.material.length === 1) [o.material] = o.material; [o.material].flat().forEach((m) => mats.add(m)); } });
  let see = 1; let glass = false;
  world.tickers.push((dt, now) => {
    const s = world.surprise; const pawn = world.pawns.get(world.cam.focus); const show = world.stage !== null && world.stage !== undefined && world.stage >= t.from - 0.4 && world.stage <= t.to + 0.4; const want = world.warming || show || (s && s.i >= t.from && s.i <= t.to) ? (show ? 0.1 : 0.22) : 1; const fun = world.react && (world.react.at.isVector3 ? world.react.at : world.react.at.position).distanceTo(eyes[0].e.position) < 12 ? world.react : null; see += (want - see) * Math.min(1, dt * 7); const now2 = see < 0.98;
    if (now2 !== glass) { glass = now2; group.traverse((o) => { if (o.isMesh) { o.userData.cast ??= o.castShadow; o.castShadow = o.userData.cast && !glass; } }); mats.forEach((m) => { m.transparent = glass; m.depthWrite = !glass; m.needsUpdate = true; if (!glass) m.opacity = 1; }); } if (glass) mats.forEach((m) => { m.opacity = see; });
    let dx = Math.sin(now * 0.6); if (pawn) { const q = pawn.root.position; dx = THREE.MathUtils.clamp(((q.x - mid.x) * Math.cos(mid.rot) - (q.z - mid.z) * Math.sin(mid.rot)) / 5, -1, 1); }
    for (const { e, pupil } of eyes) { const n = pupil === eyes[0].pupil ? 1 : -1; pupil.position.x += ((fun?.kind === 'big' && fun.t < 0.9 ? n * 0.2 : dx * 0.27) - pupil.position.x) * Math.min(1, dt * 6); e.scale.y = world.giggle > 0 || (fun && fun.kind !== 'watch' && fun.t > 0.9) ? 0.55 + Math.sin(now * 22) * 0.12 : (now + t.from) % 4.3 < 0.13 ? 0.1 : 1; }
  });
}

// ------------------------------------------------------------ everything together
export function buildWild(world) {
  const { scene, tickers } = world; bridge(world, LEGS[1]); trail(world); night(world); iceBridge(world, LEGS[3]); TUNNELS.forEach((t) => tunnel(world, t));
  // The crater went to sleep long ago: now it is a flower pot
  const y0 = TOPS.volcano - 1; const c = V(VOLCANO.x, 0, VOLCANO.z); const g = new THREE.Group(); const waves = []; g.position.copy(c); part(g, new THREE.CylinderGeometry(1.35, 2.6, 2.7, 18, 1, true), '#5a3a2e', [0, y0 + 1.35, 0], [1, 1, 1]); part(g, new THREE.CylinderGeometry(1.36, 1, 0.9, 18, 1, true), '#2c2025', [0, y0 + 2.25, 0], [1, 1, 1], [0, 0, 0], { side: THREE.DoubleSide }); scene.add(g);
  for (let i = 0; i < 13; i++) { const a = i * 0.4833; part(g, lump(i, { bumps: 0.32, flat: 0.85 }), i % 2 ? '#6a5048' : '#4b3a38', [Math.sin(a) * 1.4, y0 + 2.7, Math.cos(a) * 1.4], [0.46, 0.38 + (i % 3) * 0.1, 0.42], [0, i * 2, 0]); }
  part(g, 'cyl', '#4f7f30', [0, y0 + 2.4, 0], [1.3, 0.3, 1.3]); for (const [make, x, z, k] of [[flower, 0.1, 0.35, 1.3], [monstera, -0.65, -0.2, 0.9], [fern, 0.7, -0.3, 0.95], [fern, -0.35, 0.75, 0.7]]) { const o = make(); o.position.set(x, y0 + 2.5, z); o.scale.setScalar(k); g.add(o); }
  // Who lives and grows in the lagoon
  const s = Math.atan2(VOLCANO.x, VOLCANO.z); const across = V(Math.cos(s), 0, -Math.sin(s)); const heart = V(Math.sin(s) * 19.8, 0.05, Math.cos(s) * 19.8); const spots = [];
  for (let i = 0; i < 400 && spots.length < 46; i++) { const a = i * 2.399; const r = 15 + ((i * 37) % 100) / 11; const p = V(VOLCANO.x + Math.sin(a) * r, -0.36, VOLCANO.z + Math.cos(a) * r); if (Math.hypot(p.x, p.z) < 21 || r < 16 || spots.some((q) => q.distanceTo(p) < 1.7)) continue; spots.push(p); }
  const blooms = lotus(); spots.forEach((p, i) => { if (i % 2) waves.push([p.x, p.z, 1.7, 0.45]); }); const many = (model, list, size) => model.children.forEach((c0) => { const m = new THREE.InstancedMesh(c0.geometry, c0.material, list.length); const d = new THREE.Object3D(); list.forEach((p, i) => { d.position.copy(p); d.rotation.y = i * 2.1; d.scale.setScalar(size * (0.75 + (i % 4) * 0.2)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }); [0, 1, 2].forEach((k) => many(lily(k), spots.filter((_, i) => i % 3 === k), 0.72 + k * 0.16)); many(blooms, spots.filter((_, i) => i % 3 === 0).map((p) => p.clone().add(V(0.3, 0.08, 0.2))), 0.75);
  const first = waves.length; for (let i = 0; i < 3; i++) waves.push([heart.x, heart.z, 3.1, 1]); const foot = fall(world); waves.push([foot.x, foot.z, 3.4, 1], [foot.x, foot.z, 2.3, 0.8]); const stir = ripples(world, -0.35, waves);
  [[-5.5, 0], [0.4, 2.1], [6.5, 4.4]].forEach(([o, ph], i) => { const m = croc(); m.scale.setScalar(1.35); scene.add(m); const f = friend(world, 'croc', m, 18); tickers.push((dt, now) => { const k = now * 0.35 + ph; m.position.copy(heart).addScaledVector(across, o + Math.sin(k) * 1.6); m.position.y = -0.38 + Math.sin(now * 1.7 + i) * 0.05; stir(first + i, m.position.x, m.position.z); m.rotation.y = Math.atan2(across.x, across.z) * 1 + (Math.cos(k) > 0 ? 0 : PI); const b = (now + ph) % 3.4; m.userData.bite(f.kick > 0 ? 0.5 + Math.sin(now * 19) * 0.5 : b < 1.2 ? 0.75 + Math.sin(b * 3) * 0.25 : b < 1.5 ? Math.abs(Math.cos(b * 25)) * 0.4 : 0.06); }); });
  // A monkey on a vine under the high bridge, parrots around the crater
  const h = along(47, 0.6); const swing = new THREE.Group(); swing.position.set(h.x, h.y - 0.1, h.z); swing.rotation.order = 'YXZ'; swing.rotation.y = h.rot; const rope = vine(3.5, 3); swing.add(rope); const m = monkey(); m.position.y = -4.3; m.scale.setScalar(1.35); swing.add(m); scene.add(swing); const f = friend(world, 'monkey', swing.position.clone(), 20); tickers.push((dt, now) => { swing.rotation.z = Math.sin(now * 1.7) * 0.65; m.rotation.y = Math.sin(now * 0.85) * 0.5 * (1 - f.kick); m.rotation.x = Math.sin(now * 17) * 0.28 * f.kick; m.scale.set(1.35 * (1 + Math.sin(now * 23) * 0.07 * f.kick), 1.35 * (1 - Math.sin(now * 23) * 0.07 * f.kick), 1.35); });
  ['#e5333f', '#2f8fe8', '#ffb52e'].forEach((col, i) => { const b = parrot(col); b.scale.setScalar(1.2); scene.add(b); const f = friend(world, 'parrot', b, 26); let ahead = 0; tickers.push((dt, now) => { ahead += dt * f.kick * 1.5; const a = now * 0.33 + i * 0.5 + ahead; const r = 7.5 + i * 0.6; b.position.set(c.x + Math.sin(a) * r, TOPS.volcano + 2.2 + i * 0.5 + Math.sin(now + i) * 0.5 + f.kick * 1.6, c.z + Math.cos(a) * r); b.rotation.set(0, a + PI / 2, 0.2); b.userData.flap(Math.sin(now * (f.kick > 0 ? 27 : 11) + i) * (0.7 + f.kick * 0.3)); }); });
}
