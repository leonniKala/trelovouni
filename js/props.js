// Traps and weapons after the pictures photos/stoxos/13-15. Everything looks towards +z and stands on y = 0, except what is held in the middle.
// First the tools: soft boxes, tapering tubes, lumpy balls, fur, icing. Then the models. What moves is in userData.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { part, solidShape, TORUS, TUBE, RBOX } from './cast/kit.js';
import { bake, SOLID, GLOW, GLOSS, METAL, penguin } from './alpine.js';

const PI = Math.PI; const TAU = PI * 2; const S = Math.sin; const C = Math.cos; const one = [1, 1, 1]; const GOLD = '#ffc840';
const V = (x, y, z) => new THREE.Vector3(x, y, z); const mix = (a, b, k) => a + (b - a) * k; const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const baked = (fn) => { const g = new THREE.Group(); fn(g); return bake(g); };
export const pivot = (parent, pos, fn) => { const p = new THREE.Group(); p.position.set(...pos); if (fn) p.add(baked(fn)); parent.add(p); return p; };
const model = (fn) => { let kept = null; return () => { kept ||= baked(fn); return kept.clone(); }; }; // built once, then only copied
const lumps = (x, y, z) => (S(x * 1.7 + y * 2.3 + 0.5) + S(y * 1.9 - z * 2.1 + 1.7) + S(z * 1.6 + x * 2.6 + 3.1)) / 3; // -1..1, soft
const wet = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1 }); // bake() makes it glossy
// colour: one colour, or a function (x, y, z) => [colour, other colour, 0..1]
function paint(geo, colour) {
  const p = geo.attributes.position; const c = new Float32Array(p.count * 3); const a = new THREE.Color(); const b = new THREE.Color();
  for (let i = 0; i < p.count; i++) { if (typeof colour === 'function') { const [u, v, k] = colour(p.getX(i), p.getY(i), p.getZ(i)); a.set(u).lerp(b.set(v), clamp(k, 0, 1)); } else a.set(colour); c.set([a.r, a.g, a.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}
export function add(g, geo, colour, pos = [0, 0, 0], rot = [0, 0, 0], size = one, glossy = false) { const m = new THREE.Mesh(paint(geo.clone(), colour), glossy ? wet : SOLID); m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...size); g.add(m); return m; }

// A box with round edges of the same radius everywhere. mid: extra rows, for the grain of wood.
export function softBox(w, h, d, r = 0.05, mid = 1) {
  const n = 4 + mid; const g = new THREE.BoxGeometry(1, 1, 1, n, n, n); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g); const p = m.attributes.position; const half = [w / 2, h / 2, d / 2];
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i), p.getY(i), p.getZ(i)].map((u, k) => { const j = Math.round((u + 0.5) * n); const H = half[k]; return j === 0 ? -H : j === n ? H : j === 1 ? -H + r * 0.35 : j === n - 1 ? H - r * 0.35 : mix(-H + r, H - r, (j - 2) / (n - 4)); });
    const c = q.map((u, k) => clamp(u, -half[k] + r, half[k] - r)); const e = V(...q.map((u, k) => u - c[k])); if (e.length() > 1e-6) e.setLength(r); p.setXYZ(i, c[0] + e.x, c[1] + e.y, c[2] + e.z);
  }
  m.computeVertexNormals(); return m;
}
// Grain along one axis ('x', 'y', 'z').
const grain = (axis, a = '#c07a3e', b = '#8f5427') => (x, y, z) => { const [l, u, v] = axis === 'x' ? [x, y, z] : axis === 'y' ? [y, x, z] : [z, x, y]; return [a, b, 0.42 + 0.5 * S(u * 47 + S(l * 5) * 1.4 + 1) * S(v * 41 + S(l * 4 + 2) * 1.3)]; };
const beam = (g, pos, [w, h, d], axis, rot, a, b) => add(g, softBox(w, h, d, 0.03, 9), grain(axis, a, b), pos, rot);

// cut: the first end stays flat. A tube along points; its radius goes through radii. flat: squeezes it, ridges: rings around it.
const framesOf = (curve, n) => { const get = curve.getTangentAt; curve.getTangentAt = function (u, o) { return get.call(this, (1 - C(PI * u)) / 2, o); }; const F = curve.computeFrenetFrames(n, false); curve.getTangentAt = get; return F; };
export function sweep(points, radii, { n = 22, m = 12, flat = 1, ridges = 0, deep = 0.08, cut = false } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p))); const F = framesOf(curve, n); const pos = []; const idx = [];
  const rad = (t) => { const f = t * (radii.length - 1); const i = Math.min(radii.length - 2, Math.floor(f)); const k = f - i; return mix(radii[i], radii[i + 1], k * k * (3 - 2 * k)) * (1 + (ridges ? S(t * TAU * ridges) * deep : 0)); };
  const long = curve.getLength(); const at = (i) => (1 - C(PI * i / n)) / 2; const end = (d, r) => (d >= r ? 1 : Math.sqrt(1 - (1 - d / r) ** 2)); // round ends, more rings there
  for (let i = 0; i <= n; i++) { const t = at(i); const c = curve.getPointAt(t); const r = Math.max(0.002, rad(t) * (cut ? 1 : end(t * long, radii[0])) * end((1 - t) * long, radii.at(-1))); for (let j = 0; j < m; j++) { const a = (j / m) * TAU; const v = c.clone().addScaledVector(F.normals[i], C(a) * r).addScaledVector(F.binormals[i], S(a) * r * flat); pos.push(v.x, v.y, v.z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j; const b = i * m + ((j + 1) % m); idx.push(a, b, a + m, b, b + m, a + m); }
  for (const [i, s] of [[0, -1], [n, 1]]) { const c = curve.getPointAt(i / n); const k = pos.length / 3; pos.push(c.x, c.y, c.z); for (let j = 0; j < m; j++) { const a = i * m + j; const b = i * m + ((j + 1) % m); s < 0 ? idx.push(k, b, a) : idx.push(k, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// A ball with soft lumps.
export function blob([a, b, c], amp = 0.04, f = 4, seg = 30) {
  const s = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)); s.deleteAttribute('uv'); s.deleteAttribute('normal'); const g = mergeVertices(s); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const k = 1 + lumps(x * f, y * f, z * f) * amp; p.setXYZ(i, x * k * a, y * k * b, z * k * c); } g.computeVertexNormals(); return g;
}
// Short hair all over a ball. The light falls on it as on the ball, so it looks soft.
export function fur(g, pos, [a, b, c], count, len, dark, light, { above = -2, lean = 0.5, thick = 0.02 } = {}) {
  const P = []; const N = []; const K = []; const I = []; const d = new THREE.Color(dark); const l = new THREE.Color(light);
  for (let i = 0; i < count; i++) {
    const y = 1 - (i + 0.5) / count * 2; if (y < above) continue; const r = Math.sqrt(1 - y * y); const t = i * 2.39996; const n = V(C(t) * r, y, S(t) * r); const o = V(n.x * a, n.y * b, n.z * c); const out = V(n.x / a, n.y / b, n.z / c).normalize();
    const u = V(0, 1, 0).cross(out).normalize(); if (u.lengthSq() < 0.5) u.set(1, 0, 0); const w = out.clone().cross(u); const wild = S(i * 12.9) * 0.5; const tip = o.clone().addScaledVector(out, len * (0.8 + 0.4 * Math.abs(S(i * 7.7)))).addScaledVector(w, -len * lean).addScaledVector(u, wild * len); const k = P.length / 3;
    for (let j = 0; j < 3; j++) { const q = o.clone().addScaledVector(out, -len * 0.2).addScaledVector(u, C(j * TAU / 3) * thick).addScaledVector(w, S(j * TAU / 3) * thick); P.push(q.x, q.y, q.z); K.push(d.r, d.g, d.b); N.push(out.x, out.y, out.z); } P.push(tip.x, tip.y, tip.z); K.push(l.r, l.g, l.b); N.push(out.x, out.y, out.z); I.push(k, k + 1, k + 3, k + 1, k + 2, k + 3, k + 2, k, k + 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); geo.setIndex(I); const m = new THREE.Mesh(geo, SOLID); m.position.set(...pos); g.add(m); return m;
}
// Icing on a round cake: flat on top, running down the side. len(angle): how far.
function icing(R, y, len, T = 0.03) {
  const N = 96; const pos = []; const idx = []; const rows = 9;
  for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) { const a = (i / N) * TAU; const L = len(a); const [r, h] = [[0, T], [R * 0.6, T], [R * 0.95, T], [R + T * 0.7, T * 0.5], [R + T, -T * 0.4], [R + T, -L * 0.55], [R + T * 1.25, -L * 0.85], [R + T * 0.7, -L], [R - 0.01, -L + T * 0.4]][j]; pos.push(S(a) * r, y + h, C(a) * r); }
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i; const b = j * N + ((i + 1) % N); idx.push(a, a + N, b, b, a + N, b + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const drops = (list, base) => (a) => base + list.reduce((s, [at, l, w]) => { const d = Math.atan2(S(a - at), C(a - at)) / w; return s + (Math.abs(d) < 1 ? l * (1 - d ** 4) : 0); }, 0);
// A shape turned round the y axis. Its faces look outwards, or inwards for the inside of a tube.
const turned = (profile, seg = 32, inside = false) => {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg); let v = 0; for (let i = 0; i < profile.length - 1; i++) { const [a, y0] = profile[i]; const [b, y1] = profile[i + 1]; v += (y1 - y0) * (a * a + a * b + b * b) / 3; } // the volume tells which way the faces look
  if (Math.abs(v) < 1e-9 ? false : (v < 0) !== inside) { const { array } = g.index; for (let i = 0; i < array.length; i += 3) { const k = array[i]; array[i] = array[i + 1]; array[i + 1] = k; } const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); } return g;
};
const STAR = (r, depth = 0.05, inner = 0.5) => solidShape((s) => { for (let i = 0; i < 10; i++) { const q = i % 2 ? r * inner : r; s[i ? 'lineTo' : 'moveTo'](S(i * PI / 5) * q, C(i * PI / 5) * q); } s.closePath(); }, depth, depth * 0.7);
// Shiny round eyes with a brown ring and a spot of light. look: where they look, from -1 to 1.
const EYE = new THREE.SphereGeometry(1, 22, 15);
export function eyes(g, [x, y, z], r, { look = [0, 0], turn = 0.25 } = {}) {
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * x, y, z); e.rotation.y = s * turn; g.add(e); const [a, b] = [look[0] * r * 0.25 - s * r * 0.12, look[1] * r * 0.25]; part(e, EYE, '#ffffff', [0, 0, 0], [r, r * 1.08, r * 0.7], [0, 0, 0], GLOSS); part(e, EYE, '#5a2c18', [a, b, r * 0.5], [r * 0.56, r * 0.6, r * 0.3], [0, 0, 0], GLOSS); part(e, EYE, '#0c070d', [a, b, r * 0.6], [r * 0.42, r * 0.46, r * 0.26], [0, 0, 0], GLOSS); part(e, 'ball', '#ffffff', [a + r * 0.16, b + r * 0.2, r * 0.81], [r * 0.14, r * 0.14, r * 0.08], [0, 0, 0], GLOW); }
}
const brow = (g, [x, y, z], w, tilt, c = '#3b2420') => { for (const s of [-1, 1]) add(g, softBox(w, w * 0.3, w * 0.32, w * 0.12, 1), c, [s * x, y, z], [0, s * 0.3, s * tilt]); };
// A sleeping cap that falls to one side, with a golden rim.
function cap(g, pos, size, rot) {
  const h = new THREE.Group(); h.position.set(...pos); h.scale.setScalar(size); h.rotation.set(...rot); g.add(h);
  add(h, sweep([[0, 0, 0], [0.02, 0.3, 0], [0.14, 0.62, 0], [0.42, 0.8, 0]], [0.42, 0.36, 0.22, 0.09], { n: 18, m: 24, cut: true }), (x, y) => ['#1f6fe0', '#2f86f5', y]); part(h, TORUS(0.42, 0.055), GOLD, [0, 0, 0], one, [PI / 2, 0, 0], METAL); add(h, blob([0.17, 0.17, 0.17], 0.05, 6, 16), '#fff3ec', [0.52, 0.84, 0]);
}

// ------------------------------------------------------------ animals
// Its head and the bell move by themselves: userData.head, userData.bell.
export function goat() { const g = new THREE.Group(); g.add(bodyOfGoat()); const h = (g.userData.head = pivot(g, [0, 1.35, 0.42])); const m = headOfGoat(); m.position.set(0, -1.35, -0.42); h.add(m); const b = (g.userData.bell = pivot(g, [0, 1.09, 0.72])); const c = bellOfGoat(); c.position.set(0, -1.09, -0.72); b.add(c); return g; }
const GOATC = (x, y, z) => ['#fbf3ea', '#e3d3c8', 0.4 + lumps(x * 13, y * 15, z * 13) * 0.6];
const bodyOfGoat = model((g) => {
  const c = (x, y, z) => ['#fbf3ea', '#e3d3c8', 0.4 + lumps(x * 13, y * 15, z * 13) * 0.6]; const wool = (r, p, a = 0.07) => add(g, blob(r, a, 7, 26), c, p);
  wool([0.46, 0.43, 0.62], [0, 0.84, -0.16]); wool([0.4, 0.42, 0.36], [0, 0.95, 0.24]); add(g, blob([0.17, 0.27, 0.17], 0.22, 6, 18), c, [0, 1.24, -0.82], [-0.5, 0, 0]);
  for (const s of [-1, 1]) for (const z of [-0.5, 0.26]) { add(g, sweep([[s * 0.25, 0.78, z], [s * 0.27, 0.4, z + 0.02], [s * 0.27, 0.15, z + 0.02]], [0.2, 0.17, 0.155], { n: 10 }), c); for (let i = 0; i < 9; i++) { const a = i * 0.698; part(g, 'cone', '#fbf3ea', [s * 0.27 + S(a) * 0.13, 0.17, z + 0.02 + C(a) * 0.13], [0.065, 0.16, 0.05], [PI - C(a) * 0.35, 0, S(a) * 0.35]); } for (const k of [-1, 1]) part(g, 'ball', '#43302e', [s * 0.27 + k * 0.065, 0.085, z + 0.06], [0.09, 0.09, 0.15], [0, -k * 0.12, 0], GLOSS); }
  add(g, sweep([[0, 1, 0.24], [0, 1.25, 0.36], [0, 1.5, 0.46]], [0.33, 0.28, 0.27], { n: 10, m: 16 }), c);
  const n = new THREE.Group(); n.position.set(0, 1.27, 0.38); n.rotation.x = PI / 2 - 0.3; g.add(n); part(n, new THREE.CylinderGeometry(0.37, 0.37, 0.12, 28), '#d2232f', [0, 0, 0], one, [PI / 2, 0, 0]); for (const z of [-0.07, 0.07]) part(n, TORUS(0.37, 0.025), GOLD, [0, 0, z], one, [0, 0, 0], METAL);
});
const bellOfGoat = model((g) => {
  add(g, turned([[0, 0.17], [0.05, 0.16], [0.09, 0.1], [0.1, 0], [0.15, -0.08], [0.13, -0.09], [0, -0.05]], 20), GOLD, [0, 0.93, 0.74], [-0.25, 0, 0]); part(g, turned([[0, 0.17], [0.05, 0.165], [0.092, 0.1], [0.105, 0], [0.155, -0.08], [0.13, -0.1], [0, -0.05]], 20), GOLD, [0, 0.93, 0.74], [1.02, 1.02, 1.02], [-0.25, 0, 0], METAL); part(g, 'ball', GOLD, [0, 0.83, 0.77], [0.045, 0.045, 0.045], [0, 0, 0], METAL);
});
const headOfGoat = model((g) => {
  const c = GOATC; add(g, blob([0.44, 0.42, 0.42], 0.03, 7, 26), c, [0, 1.72, 0.54]); add(g, blob([0.29, 0.21, 0.24], 0.02, 4, 24), c, [0, 1.53, 0.85]); part(g, 'ball', '#4a2c26', [0, 1.64, 1.05], [0.13, 0.085, 0.08], [0, 0, 0], GLOSS);
  part(g, TUBE([[-0.2, 1.52, 1.0], [-0.1, 1.46, 1.075], [0, 1.52, 1.095], [0.12, 1.45, 1.075], [0.24, 1.55, 0.98]], 0.016, 20), '#4a2c26', [0, 0, 0], one); add(g, sweep([[0.1, 1.46, 1.04], [0.11, 1.4, 1.12], [0.12, 1.31, 1.12]], [0.05, 0.065, 0.045], { n: 8, flat: 0.5 }), '#f0606f', [0, 0, 0], [0, 0, 0], one, true);
  for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.065; add(g, sweep([[x, 1.42, 0.88], [x * 1.2, 1.22, 0.96], [x * 0.7, 1.02 + Math.abs(i - 3) * 0.05, 0.97]], [0.09, 0.08, 0.015], { n: 9, m: 8 }), c); }
  eyes(g, [0.2, 1.82, 0.85], 0.165, { look: [0.2, -0.2] }); brow(g, [0.21, 2.03, 0.9], 0.26, 0.42);
  for (const s of [-1, 1]) {
    add(g, sweep([[s * 0.17, 2.04, 0.5], [s * 0.24, 2.34, 0.42], [s * 0.42, 2.5, 0.16], [s * 0.6, 2.38, -0.1]], [0.135, 0.125, 0.09, 0.03], { n: 40, m: 14, ridges: 8, deep: 0.09 }), (x, y) => ['#c98a4e', '#8f5a30', 0.5 + S(y * 40) * 0.3]);
    add(g, blob([0.33, 0.17, 0.08], 0.02, 4, 20), c, [s * 0.62, 1.72, 0.46], [0, -s * 0.25, -s * 0.5]); add(g, blob([0.24, 0.105, 0.05], 0, 1, 16), '#f58a92', [s * 0.625, 1.71, 0.515], [0, -s * 0.25, -s * 0.5]);
  }
});

// The wings flap, so only the body is joined. Thinks everybody is a chicken, hence the bib and the glasses.
export function eagle() {
  const g = new THREE.Group(); const brown = (x, y, z) => ['#8f4f28', '#6e3a1c', 0.5 + lumps(x * 9, y * 14, z * 9) * 0.6]; g.add(bodyOfEagle());
  g.userData.wings = [-1, 1].map((s) => { const p = pivot(g, [s * 0.36, 1.18, -0.05], (w) => { add(w, blob([0.62, 0.1, 0.3], 0.03, 5, 26), brown, [s * 0.52, 0, 0]); for (let i = 0; i < 5; i++) add(w, sweep([[s * 0.35, 0.05 - i * 0.004, 0.17 - i * 0.09], [s * (0.75 + i * 0.03), 0.06, 0.13 - i * 0.085], [s * (1.08 + (i < 3 ? i * 0.07 : (4 - i) * 0.07)), 0, 0.06 - i * 0.07]], [0.05, 0.075, 0.02], { n: 10, m: 8 }), i % 2 ? '#8f4f28' : '#7c4421'); }); p.userData.s = s; return p; });
  g.userData.flap = (a) => g.userData.wings.forEach((w) => { w.rotation.z = w.userData.s * a; }); g.userData.flap(-1.15); // folded
  return g;
}
const bodyOfEagle = model((b) => {
  const brown = (x, y, z) => ['#8f4f28', '#743e1e', 0.5 + lumps(x * 9, y * 14, z * 9) * 0.6]; const white = '#fbf4ea'; const Y = '#ffb01f';
  add(b, blob([0.5, 0.62, 0.48], 0.02, 5, 32), brown, [0, 0.88, 0]); part(b, 'ball', '#6e3a1c', [0, 0.55, -0.5], [0.3, 0.1, 0.4], [-0.4, 0, 0]);
  add(b, blob([0.43, 0.42, 0.41], 0.03, 7, 28), white, [0, 1.6, 0.06]); for (let i = 0; i < 9; i++) { const a = i * 0.785; const r = i === 8 ? 0 : 0.17; part(b, 'cone', white, [S(a) * r, 1.99 + (i === 8 ? 0.05 : -0.01), C(a) * r], [0.055, 0.24, 0.055], [C(a) * r * 2.4, 0, -S(a) * r * 2.4]); } for (let i = 0; i < 18; i++) { const a = i * 0.349; part(b, 'cone', white, [S(a) * 0.37, 1.32, C(a) * 0.34 + 0.04], [0.08, 0.2, 0.06], [PI - C(a) * 0.45, 0, S(a) * 0.45]); }
  eyes(b, [0.19, 1.7, 0.39], 0.15, { look: [0, -0.1], turn: 0.12 }); for (const k of [-1, 1]) part(b, TORUS(0.185, 0.042), '#1c1822', [k * 0.205, 1.7, 0.49], one, [0, k * 0.12, 0], GLOSS); part(b, 'ball', '#1c1822', [0, 1.74, 0.53], [0.06, 0.03, 0.03], [0, 0, 0], GLOSS); brow(b, [0.23, 1.94, 0.47], 0.27, 0.32, '#7a3f1e');
  add(b, sweep([[0, 1.55, 0.42], [0, 1.57, 0.62], [0, 1.47, 0.76], [0, 1.3, 0.76]], [0.13, 0.13, 0.1, 0.015], { n: 18, m: 14, flat: 0.85 }), Y, [0, 0, 0], [0, 0, 0], one, true); part(b, 'ball', '#e8890f', [0, 1.42, 0.55], [0.08, 0.06, 0.12]);
  add(b, blob([0.37, 0.35, 0.14], 0.01, 4, 24), '#fffaf2', [0, 1.02, 0.39], [0.16, 0, 0]); for (const [x, y] of [[-0.17, 1.16], [0.17, 1.16], [0, 1.03], [-0.17, 0.9], [0.17, 0.9]]) add(b, softBox(0.12, 0.12, 0.06, 0.015, 1), '#e0202c', [x, y, 0.55 - (x ? 0.035 : -0.012) - Math.abs(y - 1.03) * 0.12], [0.16 - (y - 1.03) * 1.2, x * 1.1, 0]);
  for (const k of [-1, 1]) { part(b, 'cyl', Y, [k * 0.2, 0.24, 0.05], [0.075, 0.4, 0.075]); for (const x of [-1, 0, 1]) { add(b, sweep([[k * 0.2 + x * 0.03, 0.12, 0.06], [k * 0.2 + x * 0.1, 0.1, 0.2], [k * 0.2 + x * 0.13, 0.05, 0.33]], [0.07, 0.07, 0.05], { n: 8, m: 10 }), Y); part(b, 'cone', '#f5d08a', [k * 0.2 + x * 0.14, 0.04, 0.4], [0.03, 0.1, 0.03], [PI / 2, 0, 0]); } part(b, 'ball', Y, [k * 0.2, 0.07, -0.06], [0.06, 0.06, 0.12]); }
});

const FUR = (x, y, z) => ['#a1602f', '#834a21', 0.4 + lumps(x * 8, y * 9, z * 8) * 0.5]; const PALE = '#eebf84';
const muzzle = (g, [x, y, z], k = 1) => { const m = new THREE.Group(); m.position.set(x, y, z); m.scale.setScalar(k); g.add(m); add(m, blob([0.27, 0.21, 0.2], 0.01, 4, 24), PALE); part(m, 'ball', '#15101a', [0, 0.11, 0.17], [0.11, 0.08, 0.07], [0, 0, 0], GLOSS); return m; };
// Asleep on its paws. userData: head, cap, eye(k) opens one eye, only one.
export function bear() {
  const g = new THREE.Group(); g.add(bodyOfSleeper()); const u = g.userData; const h = (u.head = pivot(g, [-0.34, 0.7, 0.48])); h.rotation.set(0.12, -0.15, -0.16); h.add(headOfSleeper()); u.cap = nightcap(); u.cap.position.set(-0.12, 0.38, -0.03); u.cap.scale.setScalar(0.7); u.cap.rotation.set(-0.15, 0.4, 0.3); h.add(u.cap);
  const e = pivot(h, [0.21, 0.09, 0.44]); const w = baked((q) => { part(q, EYE, '#ffffff', [0, 0, 0], [0.13, 0.13, 0.08], [0, 0, 0], GLOSS); part(q, EYE, '#0c070d', [-0.03, 0, 0.055], [0.06, 0.065, 0.04], [0, 0, 0], GLOSS); }); e.add(w); u.eye = (k) => { e.visible = k > 0.02; e.scale.set(1, Math.max(0.05, k), 1); }; u.eye(0); return g;
}
const nightcap = model((g) => cap(g, [0, 0, 0], 1, [0, 0, 0]));
const bodyOfSleeper = model((g) => {
  add(g, blob([0.86, 0.66, 0.7], 0.02, 4, 34), FUR, [0.22, 0.64, -0.2]); add(g, blob([0.42, 0.46, 0.42], 0.02, 4, 26), FUR, [0.68, 0.46, 0.26]); add(g, blob([0.27, 0.17, 0.34], 0.02, 4, 20), FUR, [0.62, 0.17, 0.56], [0, 0.4, 0]);
  add(g, sweep([[-0.75, 0.42, 0.1], [-0.82, 0.2, 0.42], [-0.45, 0.17, 0.72]], [0.24, 0.23, 0.17], { n: 14, m: 14 }), FUR); add(g, sweep([[0.3, 0.42, 0.3], [0.32, 0.22, 0.66], [-0.12, 0.17, 0.82]], [0.24, 0.23, 0.18], { n: 14, m: 14 }), FUR);
});
const headOfSleeper = model((h) => {
  add(h, blob([0.53, 0.47, 0.46], 0.015, 4, 30), FUR); for (const s of [-1, 1]) { part(h, 'ball', '#97582b', [s * 0.43, 0.33, -0.02], [0.18, 0.18, 0.11]); part(h, 'ball', '#7a441e', [s * 0.43, 0.33, 0.06], [0.11, 0.11, 0.05]); part(h, 'ball', '#a86632', [s * 0.21, 0.07, 0.4], [0.13, 0.12, 0.07]); part(h, TUBE([[s * 0.33, 0.06, 0.425], [s * 0.27, 0.005, 0.47], [s * 0.15, -0.005, 0.49], [s * 0.09, 0.04, 0.485]], 0.019, 12), '#3b2017', [0, 0, 0], one); } brow(h, [0.22, 0.25, 0.41], 0.17, -0.22);
  const m = muzzle(h, [0, -0.16, 0.43]); part(m, 'ball', '#c4283a', [0.05, -0.1, 0.17], [0.09, 0.05, 0.05], [0, 0, 0.2], GLOSS);
});
// Awake and angry, with one free arm for the slap: arm.rotation.y 1.7 is drawn back, -1.2 is after the slap.
export function angryBear() {
  const g = new THREE.Group(); g.add(bodyOfBear()); const c = (g.userData.cap = nightcap()); c.position.set(0.08, 2.4, 0.04); c.scale.setScalar(0.72); c.rotation.z = -0.08; g.add(c);
  g.userData.arm = pivot(g, [0.55, 1.5, 0.1], (b) => { add(b, sweep([[-0.08, 0, -0.05], [0, 0, 0.45], [0, 0, 1]], [0.2, 0.25, 0.27], { n: 12, m: 16 }), FUR); add(b, blob([0.2, 0.42, 0.42], 0.02, 4, 26), FUR, [0, 0, 1.15]); add(b, blob([0.1, 0.26, 0.26], 0.03, 6, 20), PALE, [-0.13, 0, 1.12]); for (const y of [-0.27, 0, 0.27]) part(b, 'cone', '#fff3df', [0, y, 1.6 - Math.abs(y) * 0.45], [0.065, 0.2, 0.065], [PI / 2 + y * 0.9, 0, 0], GLOSS); }); return g;
}
const bodyOfBear = model((g) => {
  add(g, blob([0.68, 0.86, 0.6], 0.015, 4, 34), FUR, [0, 1.02, 0]); const belly = blob([1, 1, 1], 0, 1, 40); const p = belly.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getY(i)); const k = 1 + Math.abs(S(a * 11)) * 0.06; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i)); } add(g, belly, PALE, [0, 0.95, 0.3], [-0.05, 0, 0], [0.42, 0.56, 0.34]);
  add(g, blob([0.54, 0.47, 0.47], 0.015, 4, 30), FUR, [0, 1.98, 0.1]); for (const k of [-1, 1]) { part(g, 'ball', '#97582b', [k * 0.44, 2.32, 0.04], [0.19, 0.19, 0.11]); part(g, 'ball', '#7a441e', [k * 0.44, 2.32, 0.12], [0.12, 0.12, 0.05]); add(g, blob([0.29, 0.22, 0.38], 0.02, 4, 22), FUR, [k * 0.35, 0.18, 0.12], [0, k * 0.25, 0]); }
  add(g, sweep([[-0.45, 1.62, 0.05], [-0.8, 1.42, 0.3], [-1.05, 1.12, 0.5]], [0.2, 0.26, 0.24], { n: 12, m: 16 }), FUR);
  eyes(g, [0.2, 2.1, 0.5], 0.13, { look: [0, -0.1] }); brow(g, [0.2, 2.27, 0.53], 0.27, 0.5, '#4a2415'); const m = muzzle(g, [0, 1.84, 0.52]); part(m, 'ball', '#c4283a', [0, -0.1, 0.17], [0.13, 0.065, 0.05], [0, 0, 0], GLOSS);
});

// ------------------------------------------------------------ things to throw
export const snowball = model((g) => {
  add(g, blob([0.33, 0.33, 0.33], 0.075, 5, 52), (x, y, z) => ['#ffffff', '#93b4fa', 0.42 + lumps(x * 17, y * 17, z * 17) * 0.4 + lumps(x * 60, y * 60, z * 60) * 0.2 - y * 1.1]);
  const flake = baked((f) => { for (let i = 0; i < 3; i++) part(f, 'box', '#ffffff', [0, 0, 0], [0.012, 0.13, 0.01], [0, 0, i * PI / 3], GLOW); for (let i = 0; i < 6; i++) { const a = i * PI / 3; for (const s of [-1, 1]) part(f, 'box', '#ffffff', [S(a) * 0.045 + S(a + s) * 0.012, C(a) * 0.045 + C(a + s) * 0.012, 0], [0.008, 0.03, 0.01], [0, 0, -a - s], GLOW); } });
  for (let i = 0; i < 9; i++) { const y = 0.75 - i * 0.18; const r = Math.sqrt(1 - y * y); const a = i * 2.4 + 0.5; const f = flake.clone(); f.position.set(S(a) * r, y, C(a) * r).multiplyScalar(0.345); f.lookAt(f.position.clone().multiplyScalar(2)); f.scale.setScalar(i % 3 ? 0.55 : 1); g.add(f); }
});
const SOLE = (k) => { const s = new THREE.Shape(); s.moveTo(0, 0.62 * k + 0.02); s.bezierCurveTo(0.34 * k, 0.62 * k, 0.34 * k, 0.1, 0.23 * k, -0.12); s.bezierCurveTo(0.19 * k, -0.3, 0.27 * k, -0.62 * k, 0, -0.62 * k); s.bezierCurveTo(-0.27 * k, -0.62 * k, -0.19 * k, -0.3, -0.23 * k, -0.12); s.bezierCurveTo(-0.34 * k, 0.1, -0.34 * k, 0.62 * k, 0, 0.62 * k + 0.02); return s; };
const slab = (k, depth, bevel) => { const g = new THREE.ExtrudeGeometry(SOLE(k), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 14 }); g.clearGroups(); g.rotateX(PI / 2); g.scale(1, 1, 1); return mergeVertices(g); }; // lies flat, the toes at +z
export const slipper = model((g) => {
  add(g, slab(1, 0.09, 0.035), '#6b1f5c', [0, 0.02, 0]); add(g, slab(0.93, 0.03, 0.02), '#e86fa6', [0, 0.09, 0]); add(g, slab(0.8, 0.03, 0.025), (x, y, z) => ['#fff6ef', '#f3dcd8', 0.4 + lumps(x * 40, 1, z * 40)], [0, 0.12, 0]);
  const pts = SOLE(1.13).getSpacedPoints(44); pts.slice(0, 44).forEach((p, i) => { const q = pts[(i + 1) % 44]; part(g, RBOX, '#ffe3dc', [p.x, -0.025, p.y], [0.014, 0.02, 0.05], [0, Math.atan2(q.x - p.x, q.y - p.y), 0]); });
  const heart = solidShape((s) => { s.moveTo(0, -0.05); s.bezierCurveTo(-0.09, 0.01, -0.05, 0.07, 0, 0.03); s.bezierCurveTo(0.05, 0.07, 0.09, 0.01, 0, -0.05); }, 0.02, 0.012); for (const s of [-1, 1]) part(g, heart, GOLD, [s * 0.245, -0.02, -0.42], one, [0, s * PI / 2, 0], METAL);
  const at = [0, 0.1, 0.27]; const size = [0.31, 0.25, 0.37]; part(g, 'ball', '#d81f7c', at, size); fur(g, at, size, 3600, 0.032, '#dd1f80', '#ff5cae', { above: -0.15, thick: 0.01, lean: 0.9 });
  const band = TORUS(0.265, 0.045); add(g, band, '#5a1a4c', [0, 0.1, -0.02], [-0.3, 0, 0], [1.02, 0.95, 1.3]);
  for (const [x, y, z, r] of [[0, 0.44, 0.2, 0.115], [-0.14, 0.38, 0.27, 0.1], [0.14, 0.39, 0.23, 0.1], [0.02, 0.37, 0.38, 0.11], [0.11, 0.34, 0.1, 0.09], [-0.1, 0.36, 0.12, 0.09]]) { part(g, 'ball', '#f3e6e2', [x, y, z], [r, r, r]); fur(g, [x, y, z], [r, r, r], 420, 0.017, '#f3e6e2', '#ffffff', { thick: 0.008, lean: 0.4 }); }
});
export const cake = model((g) => {
  const sponge = (x, y, z) => ['#fff4ea', '#f3ddd2', 0.4 + lumps(x * 24, y * 24, z * 24) * 0.6]; const pink = '#f768a8'; const tier = (r, h) => turned([[0, 0], [r - 0.02, 0], [r, 0.02], [r, h - 0.02], [r - 0.02, h], [0, h]], 40);
  add(g, tier(0.5, 0.38), sponge, [0, 0.02, 0]); part(g, TORUS(0.505, 0.022), GOLD, [0, 0.03, 0], one, [PI / 2, 0, 0], METAL); add(g, icing(0.5, 0.4, drops([[0.2, 0.17, 0.2], [0.75, 0.09, 0.2], [1.25, 0.14, 0.17], [1.9, 0.07, 0.2], [2.45, 0.16, 0.2], [3.1, 0.08, 0.2], [3.7, 0.15, 0.18], [4.3, 0.08, 0.2], [4.9, 0.14, 0.2], [5.45, 0.06, 0.18], [5.9, 0.1, 0.16]], 0.06)), pink, [0, 0, 0], [0, 0, 0], one, true);
  add(g, tier(0.3, 0.27), sponge, [0, 0.42, 0]); part(g, TORUS(0.305, 0.016), GOLD, [0, 0.45, 0], one, [PI / 2, 0, 0], METAL); add(g, icing(0.3, 0.7, drops([[0.1, 0.1, 0.26], [0.8, 0.05, 0.28], [1.5, 0.09, 0.26], [2.2, 0.04, 0.3], [2.9, 0.1, 0.26], [3.7, 0.05, 0.3], [4.4, 0.09, 0.26], [5.1, 0.05, 0.28], [5.7, 0.08, 0.24]], 0.045), 0.025), pink, [0, 0, 0], [0, 0, 0], one, true);
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.35; part(g, 'ball', '#d9101f', [S(a) * 0.42, 0.495, C(a) * 0.42], [0.078, 0.074, 0.078], [0, 0, 0], GLOSS); part(g, 'ball', '#6b0a12', [S(a) * 0.42, 0.565, C(a) * 0.42], [0.018, 0.012, 0.018]); part(g, 'ball', GOLD, [S(a + 0.52) * 0.43, 0.45, C(a + 0.52) * 0.43], [0.028, 0.028, 0.028], [0, 0, 0], METAL); }
  part(g, 'cyl', '#35b2ef', [0, 0.84, 0], [0.05, 0.22, 0.05]); part(g, TUBE(Array.from({ length: 25 }, (_, i) => [S(i * 0.7) * 0.047, 0.74 + i * 0.0083, C(i * 0.7) * 0.047]), 0.013, 60), '#a6e4ff', [0, 0, 0], one); part(g, TORUS(0.062, 0.016), GOLD, [0, 0.735, 0], one, [PI / 2, 0, 0], METAL); part(g, 'cyl', '#2b1d3a', [0, 0.975, 0], [0.008, 0.05, 0.008]);
  part(g, turned([[0, -0.07], [0.04, -0.045], [0.052, 0], [0.035, 0.05], [0.012, 0.1], [0, 0.125]], 14), '#cc6a00', [0, 1.05, 0], one, [0, 0, 0], GLOW); part(g, 'ball', '#e0b840', [0, 1.03, 0.016], [0.032, 0.05, 0.048], [0, 0, 0], GLOW);
});
export const cracker = model((g) => {
  const red = '#d31a25'; const R = 0.22; part(g, new THREE.CylinderGeometry(R, R, 0.66, 32), red, [0, -0.04, 0], one); for (const y of [0.27, -0.35]) { part(g, turned([[R - 0.02, -0.08], [R + 0.03, -0.085], [R + 0.045, -0.065], [R + 0.022, -0.045], [R + 0.022, 0.045], [R + 0.045, 0.065], [R + 0.03, 0.085], [R - 0.03, 0.08]], 36), GOLD, [0, y, 0], one, [0, 0, 0], METAL); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; part(g, new THREE.TorusGeometry(0.03, 0.009, 6, 14, 4.6), GOLD, [S(a) * (R + 0.024), y, C(a) * (R + 0.024)], one, [0, a, 0], METAL); } }
  part(g, 'cyl', '#a8121c', [0, 0.31, 0], [R, 0.03, R]); for (const s of [1, -1]) part(g, STAR(0.145, 0.03), GOLD, [0, -0.04, s * (R + 0.005)], one, [0, s < 0 ? PI : 0, 0], METAL);
  add(g, sweep([[0, 0.3, 0], [0, 0.42, 0], [0.06, 0.52, 0], [0.13, 0.55, 0]], [0.034, 0.034, 0.034, 0.03], { n: 40, m: 10, ridges: 9, deep: 0.16 }), (x, y) => ['#fff3e2', '#d9bfa6', 0.5 + S(y * 170) * 0.5]);
  part(g, 'ball', '#e8c848', [0.17, 0.57, 0], [0.05, 0.05, 0.05], [0, 0, 0], GLOW); for (let i = 0; i < 8; i++) { const a = i * PI / 4; part(g, 'ball', '#cc7400', [0.17 + S(a) * 0.115, 0.57 + C(a) * 0.115, 0], [0.016, i % 2 ? 0.035 : 0.055, 0.016], [0, 0, -a], GLOW); }
});
export const gift = (c = '#e5333f', r = '#ffb52e') => baked((g) => {
  add(g, softBox(0.8, 0.8, 0.8, 0.045), c, [0, 0.4, 0]); add(g, softBox(0.19, 0.82, 0.82, 0.03), r, [0, 0.4, 0]); add(g, softBox(0.82, 0.82, 0.19, 0.03), r, [0, 0.4, 0]); for (const k of [-1, 1]) add(g, sweep([[0, 0.82, 0], [k * 0.13, 0.95, 0.03], [k * 0.3, 0.93, 0.04]], [0.05, 0.1, 0.075], { n: 12, m: 12, flat: 0.8 }), r);
});
const coil = (turns, r, t, h = 1) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: turns * 12 + 1 }, (_, i) => V(C(i * PI / 6) * r, (i / (turns * 12)) * h, S(i * PI / 6) * r))), turns * 20, t, 8);
export const fist = model((g) => { // punches towards +z
  const c = (x, y, z) => ['#d9141f', '#b30d18', 0.35 + lumps(x * 9, y * 9, z * 9) * 0.4]; add(g, blob([0.47, 0.45, 0.5], 0.015, 3, 34), c, [0.02, 0.03, 0.16], [0, 0, 0], one, true); add(g, sweep([[0, 0, -0.34], [0, -0.03, -0.1], [0, -0.05, 0.1]], [0.29, 0.34, 0.36], { n: 8, m: 20 }), c, [0, 0, 0], [0, 0, 0], one, true);
  add(g, sweep([[0.25, -0.12, -0.2], [0.45, -0.02, 0], [0.47, 0.08, 0.22], [0.36, 0.14, 0.44]], [0.13, 0.19, 0.18, 0.12], { n: 18, m: 16 }), c, [0, 0, 0], [0, 0, 0], one, true);
  for (let i = 0; i < 13; i++) { const a = -0.5 + i * 0.16; part(g, RBOX, '#ffb52e', [0.03, 0.03 + S(a + 0.5) * 0.456, 0.16 + C(a + 0.5) * 0.506], [0.018, 0.018, 0.045], [PI / 2 - a - 0.5 + PI / 2, 0, 0]); }
  part(g, new THREE.CylinderGeometry(0.33, 0.35, 0.1, 30), GOLD, [0, 0, -0.36], one, [PI / 2, 0, 0], METAL); part(g, TORUS(0.33, 0.03), GOLD, [0, 0, -0.31], one, [0, 0, 0], METAL); add(g, turned([[0, 0], [0.3, 0], [0.34, 0.04], [0.34, 0.16], [0.28, 0.2], [0, 0.18]], 30), '#f3efff', [0, 0, -0.4], [-PI / 2, 0, 0]);
});
export const glove = model((g) => { const b = gift('#1f6fe0'); b.scale.setScalar(0.9); g.add(b); part(g, coil(5, 0.15, 0.035, 0.5), '#cfd3e2', [0, 0.72, 0], one, [0, 0, 0], METAL); const f = fist(); f.rotation.set(-0.35, 0, 0); f.position.set(0, 1.5, 0.05); g.add(f); });
export const banana = model((g) => {
  const Y = (x, y, z) => ['#ffcf1f', '#e8a512', 0.35 + lumps(x * 22, y * 9, z * 22) * 0.5]; for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.rotation.y = i * PI / 2 + 0.5 + S(i * 9) * 0.15; g.add(p); const up = [0.2, 0.05, 0.24, 0.1][i];
    add(p, sweep([[0, 0.27, 0], [0.1, 0.21, 0], [0.24, 0.1, 0], [0.42, 0.045, 0], [0.56, 0.06 + up * 0.3, 0], [0.6 - up * 0.15, 0.08 + up, 0]], [0.06, 0.13, 0.16, 0.145, 0.095, 0.03], { n: 26, m: 14, flat: 0.32 }), Y, [0, 0, 0], [0, 0, 0], one, true); add(p, sweep([[0.12, 0.235, 0], [0.25, 0.135, 0], [0.42, 0.082, 0], [0.55, 0.098 + up * 0.3, 0], [0.575 - up * 0.15, 0.1 + up * 0.9, 0]], [0.03, 0.085, 0.085, 0.05, 0.01], { n: 20, m: 10, flat: 0.25 }), '#ffdb45'); }
  add(g, sweep([[0, 0.22, 0], [0, 0.34, 0], [0.03, 0.46, 0.01], [0.075, 0.56, 0.02]], [0.075, 0.06, 0.055, 0.065], { n: 16, m: 12, ridges: 3, deep: 0.04 }), (x, y, z) => ['#6e3f22', '#4a2816', 0.5 + S(Math.atan2(x, z) * 9) * 0.5]); part(g, 'cyl', '#9a6238', [0.083, 0.578, 0.022], [0.058, 0.02, 0.058], [0, 0, -0.4]);
});
// Lies flat. legs: a table that wants to be a pizza. Without them it is worn on the face.
const PIE = (legs) => model((g) => {
  const ring = new THREE.TorusGeometry(0.75, 0.11, 14, 60); ring.deleteAttribute('uv'); const p = ring.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getY(i)); const k = 1 + S(a * 9) * 0.012 + S(a * 23 + 1) * 0.008; p.setXY(i, p.getX(i) * k, p.getY(i) * k); } ring.computeVertexNormals(); add(g, ring, (x, y, z) => ['#d68233', '#a4551c', 0.35 + lumps(x * 16, y * 16, z * 16) * 0.6], [0, 0.03, 0], [PI / 2, 0, 0]); part(g, 'cyl', '#b8692a', [0, -0.02, 0], [0.76, 0.1, 0.76]);
  add(g, icing(0.68, 0.075, (a) => 0.02 + S(a * 7) * 0.004, 0.022), (x, y, z) => ['#ffd668', '#f7b63c', 0.35 + lumps(x * 14, 1, z * 14) * 0.6], [0, 0, 0], [0, 0, 0], one, true);
  for (let i = 0; i < 7; i++) { const a = i * 1.047; const r = i ? 0.45 : 0; const at = [S(a) * r, 0.105, C(a) * r]; add(g, turned([[0, 0.022], [0.12, 0.02], [0.145, 0.028], [0.155, 0.01], [0.15, -0.02], [0, -0.02]], 24), (x, y, z) => ['#d4202a', '#a3121c', 0.35 + lumps(x * 45, y, z * 45) * 0.7], at, [0, i, 0], one, true); }
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.52; const at = [S(a) * 0.3, 0.115, C(a) * 0.3]; if (i % 2) part(g, TORUS(0.042, 0.022), '#17121c', at, one, [PI / 2, 0, 0], GLOSS); else add(g, softBox(0.1, 0.05, 0.07, 0.015), '#2f9a2c', at, [0.1, i, 0.1], one, true); const b = a + 0.1; for (let j = 0; j < 4; j++) part(g, 'ball', '#2f7a25', [S(b) * 0.6 + S(j * 1.6) * 0.02, 0.1, C(b) * 0.6 + C(j * 1.6) * 0.02], [0.02, 0.008, 0.02]); }
  if (!legs) return;
  for (const a of [0.15, 1.72, 3.29, 4.86]) { const q = [S(a) * 0.6, 0, C(a) * 0.6]; add(g, turned([[0, -0.62], [0.06, -0.61], [0.095, -0.56], [0.1, -0.5], [0.07, -0.44], [0.062, -0.4], [0.07, 0], [0, 0]], 18), '#ffc75a', q, [0, 0, 0], one, true); part(g, TORUS(0.075, 0.017), GOLD, [q[0], -0.41, q[2]], one, [PI / 2, 0, 0], METAL); }
  for (const [a, h] of [[-0.42, 0.24], [-0.28, 0.13], [0.42, 0.26], [0.55, 0.12], [2.3, 0.22], [3.9, 0.18]]) { const [x, z] = [S(a), C(a)]; add(g, sweep([[x * 0.62, 0.06, z * 0.62], [x * 0.76, 0.13, z * 0.76], [x * 0.862, 0.05, z * 0.862], [x * 0.88, -h * 0.6, z * 0.88], [x * 0.88, -h, z * 0.88]], [0.06, 0.035, 0.026, 0.02, 0.036], { n: 22, m: 10 }), '#ffd668', [0, 0, 0], [0, 0, 0], one, true); }
});
const table = PIE(true); const flatPie = PIE(false); export const pizza = (legs = true) => (legs ? table() : flatPie());
// One floor of the tree with fat needles, and the snow that lies on it.
function floor(r, h, lobes, deep, wave) {
  const N = lobes * 8; const rows = [[0, 1], [0.3, 0.74], [0.62, 0.42], [0.88, 0.14], [1, 0], [0.97, -0.08], [0.8, -0.05], [0, 0.02]]; const pos = []; const idx = [];
  rows.forEach(([q, y], j) => { const k = Math.min(1, q); for (let i = 0; i < N; i++) { const a = (i / N) * TAU; const b = Math.abs(S(a * lobes / 2)); const d = k * k; const R = r * q * (1 - deep * d * (1 - b) + S(a * 3 + r * 9) * 0.02 * d); pos.push(S(a) * R, (y - wave * d * b - (j > 3 ? 0 : S(a * 5 + j) * 0.012 * k)) * h, C(a) * R); } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i; const b = j * N + ((i + 1) % N); idx.push(a, a + N, b, b, a + N, b + N); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const TREE = (flame) => model((g) => {
  const levels = [[0.42, 0.98, 1], [1.08, 0.8, 0.9], [1.68, 0.6, 0.85]]; const on = (y0, r, h, k) => [r * k, y0 + h * (1 - k) * 0.93];
  levels.forEach(([y, r, h], i) => { add(g, floor(r, h, 13 - i * 2, 0.13, 0.07), (x, q, z) => ['#1f7a48', '#0f4a2e', 0.45 + lumps(x * 11, q * 16, z * 11) * 0.5 + (q < 0.05 ? 0.2 : 0)], [0, y, 0], [0, i, 0]); add(g, floor(r * [0.74, 0.77, 0.84][i], h * 0.7, 9 - i, 0.14, 0.17), (x, q, z) => ['#ffffff', '#cbd3fa', 0.3 + lumps(x * 16, q * 16, z * 16) * 0.5], [0, y + h * 0.42, 0], [0, i * 2, 0]); });
  levels.forEach(([y, r, h], i) => { const pts = []; for (let k = 0; k <= 40; k++) { const a = (k / 40) * TAU; const [q, v] = on(y, r, h, 0.86 + S(a * 3 + i) * 0.05); pts.push([S(a) * (q + 0.05), v + 0.05, C(a) * (q + 0.05)]); } part(g, TUBE(pts, 0.016, 90), GOLD, [0, 0, 0], one, [0, 0, 0], METAL); for (let k = 0; k < 7 - i; k++) { const a = k * TAU / (7 - i) + i * 0.7; const [q, v] = on(y, r, h, 0.9); part(g, 'ball', ['#d01860', '#c88a10', '#0c80c8'][(k + i) % 3], [S(a) * (q + 0.06), v + 0.03, C(a) * (q + 0.06)], [0.078, 0.078, 0.078], [0, 0, 0], GLOW); part(g, 'ball', GOLD, [S(a + 0.45) * (q + 0.04), v - 0.05, C(a + 0.45) * (q + 0.04)], [0.042, 0.042, 0.042], [0, 0, 0], METAL); } });
  part(g, STAR(0.27, 0.07, 0.48), GOLD, [0, 2.72, 0], one, [0, 0, 0], METAL); part(g, 'cyl', '#6b4226', [0, 0.25, 0], [0.16, 0.4, 0.16]);
  if (flame) { part(g, turned([[0.14, 0.32], [0.24, 0.3], [0.22, 0.24], [0.24, 0.18], [0.22, 0.12], [0.2, 0.06], [0.1, 0.08]], 24), GOLD, [0, 0, 0], one, [0, 0, 0], METAL); part(g, turned([[0, -0.38], [0.05, -0.24], [0.13, -0.06], [0.13, 0.06], [0, 0.1]], 16), '#c85200', [0, 0, 0], one, [0, 0, 0], GLOW); part(g, turned([[0, -0.2], [0.05, -0.1], [0.075, 0], [0, 0.08]], 12), '#d8a020', [0, 0, 0.07], one, [0, 0, 0], GLOW); }
});
export const rocket = TREE(true); export const tree = TREE(false);
export const THROWN = { snowball, cake, cracker, glove, slipper, penguin, bigball: snowball, rocket, banana };

// ------------------------------------------------------------ machines
const stud = (g, p, r = 0.05) => part(g, 'ball', GOLD, p, [r, r, r], [0, 0, 0], METAL);
// The arm swings, so only the base is joined.
export function catapult() {
  const g = new THREE.Group(); g.add(baseOfCatapult()); const arm = pivot(g, [0, 0.95, 0.1], (a) => {
    beam(a, [0, 0, -0.42], [0.14, 0.13, 1.2], 'z', [0, 0, 0], '#d08a48', '#a4632c'); add(a, turned([[0, -0.14], [0.17, -0.12], [0.28, -0.03], [0.33, 0.08], [0.31, 0.11], [0.27, 0.09], [0.2, 0.0], [0, -0.05]], 28), (x, y, z) => ['#8a4f2a', '#6b3a1c', 0.4 + S(z * 40) * 0.4], [0, 0.02, -1.22]); for (let i = 0; i < 5; i++) part(a, TORUS(0.095, 0.024), '#4a2c20', [0, 0, -0.1 + i * 0.045], [1, 0.95, 1]); });
  arm.rotation.x = -0.45; g.userData.arm = arm; return g;
}
const baseOfCatapult = model((b) => {
  for (const k of [-1, 1]) { beam(b, [k * 0.42, 0.3, 0], [0.15, 0.22, 1.5], 'z'); beam(b, [k * 0.42, 0.72, 0.1], [0.17, 0.85, 0.2], 'y'); stud(b, [k * 0.51, 0.95, 0.1], 0.06); stud(b, [k * 0.5, 0.3, 0.55]); stud(b, [k * 0.5, 0.3, -0.62]); for (const z of [-0.48, 0.48]) { const w = new THREE.Group(); w.position.set(k * 0.6, 0.27, z); w.rotation.z = PI / 2; b.add(w); add(w, turned([[0, -0.07], [0.24, -0.07], [0.27, -0.045], [0.27, 0.045], [0.24, 0.07], [0.2, 0.062], [0.14, 0.07], [0.08, 0.062], [0, 0.07]], 28), (x, y, z2) => ['#8f552c', '#6b3a1c', 0.5 + S(Math.hypot(x, z2) * 90) * 0.4]); stud(b, [k * 0.68, 0.27, z], 0.065); } }
  for (const z of [-0.48, 0.48]) part(b, 'cyl', '#6b3a1c', [0, 0.27, z], [0.045, 1.1, 0.045], [0, 0, PI / 2]); part(b, 'cyl', '#6b3a1c', [0, 0.95, 0.1], [0.06, 0.95, 0.06], [0, 0, PI / 2]); for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) part(b, TORUS(0.07, 0.024), '#4a2c20', [(i - 4) * 0.055, 0.95, 0.1], one, [0, PI / 2, 0]);
});
// set(h): how long the spring is. It is drawn as it looks at rest, h = 0.5.
export function spring() {
  const g = new THREE.Group(); const c = new THREE.Group(); for (const y of [0.075, 0.24, 0.405]) { const r = TORUS(0.43, 0.066); r.rotateX(PI / 2 + 0.05); r.translate(0, y, 0); r.scale(1, 2, 1); part(c, r, '#dd1f2b', [0, 0, 0], one, [0, 0, 0], GLOSS); } for (const [a, y] of [[0.6, 0.16], [2.7, 0.16], [4.8, 0.16], [1.6, 0.32], [3.7, 0.32], [5.8, 0.32]]) part(c, 'cyl', '#a8121c', [S(a) * 0.4, y * 2, C(a) * 0.4], [0.03, 0.34, 0.03]); const s = bake(c); s.scale.y = 0.5;
  const top = baked((t) => { add(t, turned([[0, -0.02], [0.58, -0.02], [0.63, 0.01], [0.64, 0.15], [0.61, 0.18], [0.55, 0.17], [0.53, 0.1], [0, 0.1]], 40), (x, y, z) => ['#a9683a', '#7d4723', 0.45 + S(y * 60 + S(Math.atan2(x, z) * 3) * 2) * 0.45]); for (let i = 0; i < 9; i++) stud(t, [S(i * TAU / 9) * 0.635, 0.08, C(i * TAU / 9) * 0.635], 0.042); add(t, blob([0.55, 0.16, 0.55], 0.06, 4, 36), (x, y, z) => ['#fffaf4', '#dcd6ee', 0.25 + lumps(x * 9, 1, z * 9) * 0.6], [0, 0.17, 0]); fur(t, [0, 0.17, 0], [0.545, 0.155, 0.545], 1500, 0.014, '#f1ecf6', '#ffffff', { above: 0.05, thick: 0.012, lean: 1 }); });
  g.add(s, top); g.userData.set = (h) => { s.scale.y = h; top.position.y = h; }; g.userData.set(0.5); return g;
}
export { part, TORUS, TUBE, turned, stud, STAR, coil, grain, beam, lumps, RBOX, GOLD };
