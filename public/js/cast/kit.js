// Tools for building the characters: smooth shapes, faces that change with the mood.
import * as THREE from 'three';
import { part as rawPart } from '../critters.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { bake, GLOW, GLOSS, METAL, RBOX } from '../alpine.js';
export { THREE, bake, GLOW, GLOSS, METAL };
export const PI = Math.PI; export const INK = '#2b1d3a'; export const one = [1, 1, 1];
const BALLS = [[0.3, 22, 15], [0.12, 14, 10], [0, 8, 6]].map(([min, a, b]) => [min, new THREE.SphereGeometry(1, a, b)]); const CONE = new THREE.ConeGeometry(1, 1, 16);
// part(group, 'ball' | 'box' | 'cone' | 'cyl' | geometry, colour, [x, y, z], [sx, sy, sz], [rx, ry, rz], extra)
export const part = (g, geo, c, p, s, ...rest) => rawPart(g, geo === 'ball' ? BALLS.find(([min]) => Math.max(...s) >= min)[1] : geo === 'cone' ? CONE : geo, c, p, s, ...rest);
export const baked = (fn) => { const g = new THREE.Group(); fn(g); return bake(g); };
export { RBOX };
export const TORUS = (r, t) => new THREE.TorusGeometry(r, t, 10, 28);
// A flat drawing made thick, with round edges.
export const solidShape = (draw, depth, bevel) => { const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 7 }); g.translate(0, 0, -depth / 2); g.clearGroups(); return mergeVertices(g); };
const SMILE = solidShape((s) => { s.moveTo(-1, 0.14); s.quadraticCurveTo(0, -0.2, 1, 0.14); s.bezierCurveTo(1.08, -0.7, 0.55, -1.2, 0, -1.2); s.bezierCurveTo(-0.55, -1.2, -1.08, -0.7, -1, 0.14); }, 0.2, 0.08);
mouth.made = null; // the mouths of the hero that is being built
export const HALF = (r) => new THREE.SphereGeometry(r, 20, 12, 0, PI * 2, 0, PI / 2);
export const TUBE = (points, r, n = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), n, r, 10);
export const moustache = (g, y, z, c = INK, w = 0.2) => { for (const k of [-1, 1]) { part(g, 'ball', c, [k * w * 0.8, y, z], [w, w * 0.42, 0.09], [0, 0, -k * 0.35]); part(g, 'ball', c, [k * w * 1.75, y + w * 0.35, z - 0.03], [w * 0.4, w * 0.3, 0.07], [0, 0, k * 0.7]); } };
export const smile = (g, y, z, w = 0.16) => { part(g, 'ball', '#7a1f33', [0, y, z], [w, w * 0.62, 0.05]); part(g, 'box', '#ffffff', [0, y + w * 0.36, z + 0.03], [w * 1.2, w * 0.3, 0.05]); };
export const cheeks = (g, y, z, x) => { for (const k of [-1, 1]) part(g, 'ball', '#ff9aa8', [k * x, y, z], [0.1, 0.07, 0.05]); };

// What the face does in every mood. open: mouth 0..1.4, brow: -1 angry .. 1 frightened, up: raised brows 0..1
export const FEEL = {
  idle: [0.78, 0, 0.12], run: [0.85, -0.3, 0.1], tiptoe: [0.12, 0.6, 0.7], panic: [1.4, 1, 1], fly: [1.3, 1, 1], sit: [1.3, 0.8, 1], teeter: [0.9, 1, 0.8], windup: [0.5, -1, 0], throw: [1.1, -1, 0.2], cheer: [1.2, 0.1, 0.9], scared: [0.8, 1, 1], squeeze: [0.15, 1, 0.5], smug: [0.55, -0.7, 0.4],
};
// A mouth that opens and closes. Returns set(open).
export function mouth(parent, { y, z, w = 0.17, lips = '#5a1226', teeth = true, tongue = true, rim = null }) { // an open smile with one tooth
  const T = w * 0.4;
  const g = new THREE.Group(); g.position.set(0, y, z); parent.add(g);
  const hole = baked((q) => { part(q, SMILE, lips, [0, 0, 0], [w, w, 0.2]); if (rim) part(q, SMILE, rim, [0, w * 0.06, -0.016], [w * 1.2, w * 1.2, 0.2]); }); hole.position.y = T; g.add(hole); const top = teeth && baked((q) => part(q, RBOX, '#ffffff', [0, 0, 0], [w * 0.52, w * 0.34, 0.06])); const t = tongue && baked((q) => part(q, 'ball', '#f0707f', [0, 0, 0], [w * 0.6, w * 0.27, 0.045]));
  if (top) { top.position.set(-w * 0.06, T - w * 0.17, 0.032); g.add(top); } if (t) { t.position.z = 0.026; g.add(t); }
  mouth.made?.push(g); const odd = {}; let lick = null; // other mouths, made when they are needed: round, sad, a straight and a wavy line
  const make = { o: (q) => { part(q, 'ball', '#2a0713', [0, 0, 0], [w * 0.5, w * 0.62, 0.05]); part(q, TORUS(w * 0.52, w * 0.15), rim || lips, [0, 0, 0.01], [1, 1.2, 1]); }, sad: (q) => { part(q, SMILE, lips, [0, -w * 0.9, 0], [w * 0.95, w * 0.95, 0.2], [0, 0, PI]); part(q, 'ball', '#f0707f', [0, -w * 0.32, 0.026], [w * 0.45, w * 0.2, 0.04]); }, flat: (q) => part(q, 'ball', lips, [0, 0, 0], [w * 0.8, w * 0.13, 0.045]), wave: (q) => part(q, TUBE(Array.from({ length: 9 }, (_, i) => [(i - 4) * w * 0.24, (i % 2 ? 1 : -1) * w * 0.17, 0]), w * 0.12, 30), lips, [0, 0, 0], one) };
  return (open) => { const who = g.userData.who; const shape = make[who?.shape] ? who.shape : null; for (const n in odd) odd[n].visible = n === shape;
    const out = who?.licking || 0; if (out > 0.05 && !lick) { lick = baked((q) => part(q, 'ball', '#ff7f93', [0, -w * 0.42, 0], [w * 0.36, w * 0.5, 0.05])); lick.position.set(0, T - w * 0.5, 0.09); g.add(lick); } if (lick) { lick.visible = out > 0.05; lick.scale.y = Math.max(0.05, out); lick.rotation.z = Math.sin(who.t * 9) * 0.5; }
    hole.visible = !shape; if (shape) { if (!odd[shape]) { odd[shape] = baked(make[shape]); g.add(odd[shape]); } const m = odd[shape]; const q = Math.max(0.35, open); m.position.set(0, T - w * 0.45, 0.02); m.scale.set(shape === 'o' ? 0.6 + q * 0.35 : 1, shape === 'o' ? 0.35 + q * 0.75 : shape === 'flat' ? 1 : 0.5 + q * 0.6, 1); if (shape === 'wave') m.rotation.z = Math.sin(who.t * 24) * 0.09; if (top) top.visible = false; if (t) t.visible = false; return; }
    const k = Math.max(0.1, open); hole.scale.set(1.1 - k * 0.12, k * 0.84, 1); if (top) top.visible = k > 0.42; if (t) { t.position.y = T - w * k * 0.72; t.visible = k > 0.5; } };
}
// Two eyebrows. Returns set(tilt, up).
export function brows(parent, { y, z, gap, w = 0.17, h = 0.055, c = INK }) {
  const l = [-1, 1].map((s) => { const b = baked((q) => part(q, 'ball', c, [0, 0, 0], [w * 1.06, h * 1.5, 0.085])); b.position.set(s * gap, y, z); b.userData.s = s; parent.add(b); return b; });
  return (tilt, up) => l.forEach((b) => { b.rotation.z = -b.userData.s * tilt * 0.45; b.position.y = y + up * 0.13; });
}
// Follows a target like jelly. Returns step(target, dt).
export function spring(stiff = 120, damp = 9) { let x = 0; let v = 0; return (to, dt) => { const d = Math.min(dt, 0.03); v += ((to - x) * stiff - v * damp) * d; x += v * d; return x; }; }
