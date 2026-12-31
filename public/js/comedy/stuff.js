// Small things the scenes need (carrot, snow, cream, cheese), and moves that several scenes share.
import * as THREE from 'three';
import * as P from '../props.js';
import { blob } from '../props.js';
import { V, ease, part as seg } from './director.js';
const { sin: S, cos: C, PI, abs, max, min, random } = Math;
const { add, baked } = P; const part = (g, geo, c, at = [0, 0, 0], size = [1, 1, 1], rot = [0, 0, 0], ...more) => P.part(g, geo, c, at, size, rot, ...more);
const once = (fn) => { let m = null; return () => (m ??= baked(fn)).clone(); };

export const carrot = once((g) => { add(g, P.turned([[0, 0.5], [0.035, 0.4], [0.07, 0.2], [0.1, 0.03], [0.07, -0.02], [0, -0.03]], 14), '#ff8a1f', [0, 0, 0], [PI / 2, 0, 0]); for (const z of [0.1, 0.22, 0.32]) part(g, P.TORUS(0.095 - z * 0.13, 0.008), '#d9660a', [0, 0, z]); });
export const glob = once((g) => add(g, blob([0.5, 0.47, 0.5], 0.05, 4, 24), '#ffffff'));
export const cherry = once((g) => { part(g, 'ball', '#d9101f', [0, 0, 0], [0.13, 0.125, 0.13]); add(g, P.TUBE([[0, 0.1, 0], [0.04, 0.2, 0], [0.12, 0.27, 0]], 0.014, 10), '#3f7a2a'); });
export const pepperoni = once((g) => { part(g, 'cyl', '#c81f28', [0, 0, 0], [0.17, 0.05, 0.17], [PI / 2, 0, 0]); for (const [x, y] of [[0.06, 0.05], [-0.07, 0.02], [0.01, -0.08]]) part(g, 'ball', '#8f0f18', [x, y, 0.025], [0.025, 0.025, 0.012]); });
export const olive = once((g) => part(g, P.TORUS(0.08, 0.045), '#17121c'));
export const feather = once((g) => add(g, blob([0.07, 0.3, 0.02], 0.02, 5, 14), '#8f4f28'));
export const candle = once((g) => { part(g, 'cyl', '#35b2ef', [0, 0.16, 0], [0.05, 0.32, 0.05]); part(g, 'ball', '#ffb52e', [0, 0.41, 0], [0.05, 0.09, 0.05]); });
export const bubble = () => { const m = new THREE.Mesh(BALL, BUBBLE); return m; };
const BALL = new THREE.SphereGeometry(1, 20, 14); const BUBBLE = new THREE.MeshStandardMaterial({ color: '#cfeaff', transparent: true, opacity: 0.55, roughness: 0.05 });
const lump = (color, r) => { const m = glob(); if (color !== '#ffffff') m.traverse((o) => { if (o.isMesh) { o.material = SOFT[color] ??= new THREE.MeshStandardMaterial({ color, roughness: 0.5 }); } }); m.scale.set(...r.map((n) => n * 2)); return m; };
const SOFT = {};

// Dressed as a snowman: everything white but the eyes. Returns the group; size 1 is ready to be seen.
export function snowSuit(x, p, { full = true, nose = true } = {}) {
  const { y, z, gap } = p.who.def.eyes; const g = new THREE.Group(); const put = (r, at, c = '#ffffff') => { const m = lump(c, r); m.position.set(...at); g.add(m); return m; };
  put([0.62, 0.3, 0.52], [0, y + 0.47, z - 0.42]); for (const s of [-1, 1]) put([0.27, 0.34, 0.26], [s * (gap + 0.4), y - 0.12, z - 0.22]); put([0.5, 0.24, 0.28], [0, y - 0.44, z - 0.08]); if (full) { put([0.92, 0.72, 0.82], [0, max(0.55, y - 1.05), z - 0.5]); for (const h of [0.1, -0.16]) { const b = new THREE.Mesh(BALL, SOFT.coal ??= new THREE.MeshStandardMaterial({ color: '#241c2c' })); b.scale.setScalar(0.07); b.position.set(0, max(0.55, y - 1.05) + h, z + 0.31); g.add(b); } }
  x.wear(p, g, [0, 0, 0]); if (nose) { const n = carrot(); n.scale.setScalar(1.15); n.position.set(0, y - 0.24, z + 0.16); g.add(n); g.userData.nose = n; } return g;
}
// Cream with two holes for the eyes.
export function creamMask(x, p) {
  const { y, z, gap } = p.who.def.eyes; const g = new THREE.Group(); for (const [a, b, r, c] of [[0, -0.36, 0.34, '#fff3f7'], [-0.4, -0.18, 0.25, '#ffb3d1'], [0.42, -0.2, 0.25, '#fff3f7'], [0, 0.36, 0.3, '#ff9fc4'], [-0.36, 0.3, 0.24, '#fff3f7'], [0.38, 0.3, 0.24, '#ffb3d1'], [0.12, -0.62, 0.17, '#ff9fc4'], [-0.2, -0.66, 0.14, '#fff3f7']]) { const m = lump(c, [r, r * 0.9, 0.2]); m.position.set(a * (0.55 + gap), y + b, z + 0.02); g.add(m); } const c = cherry(); c.position.set(0, y - 0.18, z + 0.28); g.add(c); x.wear(p, g, [0, 0, 0]); return g;
}
// Melted cheese between two points, thin when it is long.
export class Cheese {
  constructor(x, n = 4) { this.g = new THREE.Group(); this.all = Array.from({ length: n }, () => { const m = new THREE.Mesh(STICK, SOFT.cheese ??= new THREE.MeshStandardMaterial({ color: '#ffd35c', roughness: 0.35 })); this.g.add(m); return m; }); x.add(this.g); }
  set(a, b, wide = 0.3, side = V(1, 0, 0)) { this.all.forEach((m, i) => { const o = (i / (this.all.length - 1) - 0.5) * 2 * wide; A.copy(a).addScaledVector(side, o); B.copy(b).addScaledVector(side, o * 0.6); D.copy(A).sub(B); const l = max(0.02, D.length()); m.position.copy(A).add(B).multiplyScalar(0.5); const w = min(0.12, 0.06 / l + 0.022); m.scale.set(w, l, w); m.quaternion.setFromUnitVectors(UP, D.normalize()); }); this.g.visible = true; }
  hide() { this.g.visible = false; }
}
const STICK = new THREE.CylinderGeometry(1, 1, 1, 8); const UP = V(0, 1, 0); const A = V(); const B = V(); const D = V();

export const FLAKES = { n: 1, colors: ['#ffffff'], geo: 'ball', size: 0.08, speed: 0.7, g: 2, life: 0.7 };
export const trail = (x, o, what = FLAKES, often = 0.45) => { if (random() < often) x.burst(o.position, what); };
// Presses a snowball: twice, very pleased with it.
export async function pressBall(x, size = 0.95) {
  const { p, foe } = x; const m = P.snowball(); x.shot(p, { dist: 6.4 }); x.audience.watch(p.root); x.face(p, foe, 260, 0.6); x.mood(p, 'knead', { gaze: null }); x.add(m, x.hands(p), 0.2); x.sfx('crunch');
  await x.tween(620, (k) => { const q = abs(S(k * PI * 2)); m.position.copy(x.hands(p)); m.scale.set(size * (0.3 + k * 0.7) * (1 + q * 0.25), size * (0.3 + k * 0.7) * (1 - q * 0.3), size * (0.3 + k * 0.7)); m.rotation.y = k * 5; if (random() < 0.25) x.burst(m.position, FLAKES); }); x.sfx('crunch', { rate: 1.3 }); m.scale.setScalar(size); x.mood(p, 'sly', { gaze: foe }); await x.peak(260); return m;
}
// Out of the way: down, or up with a little jump.
export async function dodge(x, who, how = 'duck', ms = 320) {
  x.voice(who, 'oh', 0.6); if (how === 'duck') { x.mood(who, 'fear'); await x.tween(ms * 0.35, (k) => { who.who.flat = 1 - k * 0.52; }, ease.out); await x.peak(ms * 0.5); x.tween(200, (k) => { who.who.flat = 0.48 + k * 0.52; }, ease.back); } else { x.mood(who, 'fear'); const a = who.root.position.clone(); x.sfx('hop'); await x.tween(ms, (k) => { who.root.position.y = a.y + S(k * PI) * 1.1; }, ease.lin); who.root.position.copy(a); x.boing(who); }
}
// Runs on the spot, or up and down in front of the own tile.
export async function scamper(x, who, ms = 700, wide = 0.7, laps = 2) { x.playPanic(who); const a = who.root.position.clone(); const h = x.home(who); await x.tween(ms, (k) => { const s = S(k * PI * 2 * laps) * wide; const q = x.side(who, s); who.root.position.copy(q); who.root.rotation.y = x.view(who) + (C(k * PI * 2 * laps) > 0 ? 1 : -1) * 0.9; if (random() < 0.12) x.puff(q, 2); }, ease.lin); who.root.position.copy(a.distanceTo(h) < 1 ? a : h); }
// A sneeze that everybody hears.
export async function sneeze(x, who) { x.mood(who, 'sneeze', { gaze: null }); x.sfx('inhale'); await x.tween(420, (k) => { who.who.flat = 1 + k * 0.18; }); await x.peak(140); x.sfx('sneeze'); who.who.flat = 0.72; x.shake(0.1); x.tween(160, (k) => { who.who.flat = 0.72 + k * 0.28; }); }
// After a backfire: the fall of the one who threw it, and the last word belongs to the other.
export const shamed = async (x, to, o = {}) => { x.audience.gasp(x.p.root); await x.fall(x.p, to, { own: true, ...o }); await x.foeLaughs(700); };
export { seg };
