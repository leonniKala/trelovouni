// What gives things weight: the way through the air, sliding after a landing, what flies up from the ground, pieces that roll away.
import * as THREE from 'three';
import { ZONES, zoneOf } from '../scenery.js';
const { sin: S, PI, abs, max, min, random } = Math; const rnd = (a, b) => a + random() * (b - a);

// Off with a bang, hangs in the air for a moment, comes down faster and faster. The whole way takes as long as before.
export const flying = (t) => t + 0.45 * S(2 * PI * t) / (2 * PI);
// How far somebody slides on after each kind of landing. They touch the ground so much earlier and stop on their tile.
export const SKID = { pancake: 0.5, bottom: 1, head: 0.35, roll: 1.35, belly: 1.3, proud: 0.3, sit: 0.4 };

const green = (pos) => [0, 2].includes(ZONES.indexOf(zoneOf(pos)));
// Snow or grass and earth, thrown up in the direction s.
export function spray(x, p, at, n = 8) {
  if (green(p.pos)) { x.burst(at, { n, colors: ['#6fbf4a', '#8fce5a', '#4c9a4f'], geo: 'leaf', size: 0.11, speed: 3, g: 5, life: 0.8, sway: 0.5 }); x.burst(at, { n: max(1, n >> 2), colors: ['#8a5a36', '#6d4527'], geo: 'ball', size: 0.07, speed: 2.6, g: 8, life: 0.6 }); }
  else { x.burst(at, { n, colors: ['#ffffff', '#e4eeff'], geo: 'ball', size: 0.09, speed: 3, g: 7, life: 0.7 }); x.burst(at, { n: max(1, n >> 2), colors: ['#ffffff'], fade: true, size: 0.24, speed: 1.4, g: 0.4, life: 0.7 }); }
}

const BALL = new THREE.IcosahedronGeometry(1, 1); const FLAT = new THREE.CircleGeometry(1, 22).rotateX(-PI / 2); const PAINT = {}; const paint = (c) => (PAINT[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }));
const DENT = [new THREE.MeshBasicMaterial({ color: '#27406e', transparent: true, opacity: 0.17, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), new THREE.MeshBasicMaterial({ color: '#2c1c10', transparent: true, opacity: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })];
// The mark on the ground where somebody came down and slid on: a dent, and little heaps beside it. from: where it began, seen from the own tile.
export function mark(x, p, from) {
  const wood = green(p.pos); const at = { pos: p.pos, offset: p.offset }; const colors = wood ? ['#6d4527', '#5f9c3d'] : ['#ffffff', '#eef4ff'];
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(FLAT, DENT[wood ? 1 : 0]); x.add(m, x.side(at, from * (1 - i / 2), 0.035), 1); m.scale.set(0.5 - i * 0.05, 1, 0.36 - i * 0.03); m.rotation.y = x.view(at); }
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(BALL, paint(colors[i % 2])); m.castShadow = true; const s = i % 2 ? 1 : -1; x.add(m, x.side(at, from * (0.9 - i * 0.19) + rnd(-0.1, 0.1), 0.05, s * rnd(0.4, 0.52)), 1); const r = rnd(0.055, 0.115); m.scale.set(r * 1.2, r * 0.8, r); m.rotation.y = i; }
}

// Pieces that fall off, jump twice, roll a little and lie there until they melt. s, f: which way they are thrown, along the path and to the front.
export function pieces(x, p, { n = 6, colors = ['#ffffff'], size = 0.13, up = 1, s = 0, f = 0.7, make = null, ms = 1900, at: s0 = 0 } = {}) {
  if (x.w.skip || x.dead) return; const at = { pos: p.pos, offset: p.offset }; const T = ms / 1000; let last = 0;
  const all = Array.from({ length: n }, (_, i) => { const r = size * rnd(0.6, 1.25); const m = make ? make(i) : new THREE.Mesh(BALL, paint(colors[i % colors.length])); m.castShadow = true; x.add(m, x.side(at, s0, up), 1); const k = make ? rnd(0.85, 1.1) : r; m.scale.setScalar(k); return { m, k, r: make ? 0.05 : r * 0.85, s: s0 + rnd(-0.1, 0.1), y: up + rnd(-0.1, 0.2), f: rnd(0, 0.3), vs: s * rnd(0.6, 1.4) + rnd(-1.6, 1.6), vy: rnd(1.2, 3.4), vf: f * rnd(-0.2, 1.6), spin: rnd(-9, 9) }; });
  x.w.tween(ms, (k) => {
    const dt = min(0.05, (k - last) * T); last = k; const end = max(0.001, 1 - max(0, (k - 0.82) / 0.18));
    for (const q of all) { q.vy -= 15 * dt; q.s += q.vs * dt; q.y += q.vy * dt; q.f += q.vf * dt; if (q.f > 0.62 || q.f < -1) { q.f = min(0.62, max(-1, q.f)); q.vf *= -0.3; } if (q.y < q.r) { q.y = q.r; if (abs(q.vy) > 0.9) q.vy *= -0.38; else q.vy = 0; q.vs *= 0.72; q.vf *= 0.72; } if (q.y <= q.r) { const drag = Math.exp(-2.4 * dt); q.vs *= drag; q.vf *= drag; q.spin = -q.vs / max(0.1, q.r); } q.m.position.copy(x.side(at, q.s, q.y, q.f)); q.m.rotation.z += q.spin * dt; q.m.scale.setScalar(q.k * end); }
  }, (t) => t).then(() => all.forEach((q) => x.drop(q.m)));
}
