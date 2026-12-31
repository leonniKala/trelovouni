// Models with moving parts for the surprises that were picked on the map: elephant, cannon, seesaw, ostrich, clown in a box. After the pictures photos/stoxos/13-15.
// All of them look towards +z. What moves is in userData.
import * as THREE from 'three';
import { GLOW, GLOSS, METAL } from './alpine.js';
import { part, add, baked, pivot, softBox, sweep, blob, eyes, turned, stud, coil, grain, lumps, TORUS, TUBE, GOLD } from './props.js';
export { pizza, angryBear } from './props.js';

// Simple eyes and rings for the drawings of ideas.js.
export const googly = (g, y, z, gap, r) => { for (const s of [-1, 1]) { part(g, 'ball', '#ffffff', [s * gap, y, z], [r, r * 1.1, r * 0.7]); part(g, 'ball', '#17111f', [s * gap * 0.85, y, z + r * 0.6], [r * 0.45, r * 0.55, r * 0.25]); } };
export const ring = (r, t) => new THREE.TorusGeometry(r, t, 10, 24);

const PI = Math.PI; const S = Math.sin; const C = Math.cos; const one = [1, 1, 1]; const no = [0, 0, 0];
const skin = (a, b, f = 8) => (x, y, z) => [a, b, 0.4 + lumps(x * f, y * f, z * f) * 0.5];
const brow = (b, x, y, z, w, tilt, c) => { for (const s of [-1, 1]) add(b, softBox(w, w * 0.28, w * 0.3, w * 0.12), c, [s * x, y, z], [0, s * 0.3, s * tilt]); };

// trunk(reach, bulge): 0 hangs down, 1 points forward; a lump at `bulge` (0 at the face, 1 at the tip). cheeks(0..1): how full it is.
export function elephant() {
  const g = new THREE.Group(); const c = skin('#8091a8', '#66768e'); const u = g.userData;
  g.add(baked((b) => {
    add(b, blob([0.87, 0.83, 0.95], 0.012, 4, 34), c, [0, 1.02, -0.55]); add(b, sweep([[0, 1.1, -1.42], [0, 0.95, -1.6], [0.05, 0.7, -1.62]], [0.06, 0.045, 0.03], { n: 10 }), c); part(b, 'ball', '#4d5a70', [0.06, 0.64, -1.62], [0.07, 0.11, 0.07]);
    for (const s of [-1, 1]) for (const z of [-1.02, -0.1]) { add(b, sweep([[s * 0.45, 0.75, z], [s * 0.47, 0.4, z], [s * 0.47, 0.07, z + 0.01]], [0.28, 0.25, 0.27], { n: 10, m: 18 }), c); for (const x of [-0.13, 0, 0.13]) part(b, 'ball', '#f5f1f6', [s * 0.47 + x, 0.09, z + 0.23 - Math.abs(x) * 0.4], [0.075, 0.08, 0.07], no, GLOSS); }
    part(b, new THREE.TorusGeometry(0.6, 0.085, 12, 40), '#d9222e', [0, 1.18, 0.02], [1.02, 1, 1.3], [-0.42, 0, 0]);
  }));
  const head = (u.head = pivot(g, [0, 1.45, 0.2], (b) => {
    add(b, blob([0.66, 0.64, 0.58], 0.012, 4, 32), c, [0, 0.08, 0.1]); eyes(b, [0.24, 0.3, 0.55], 0.165, { look: [0, -0.1], turn: 0.2 }); brow(b, 0.27, 0.56, 0.55, 0.27, -0.38, '#3a3440');
    for (const s of [-1, 1]) { add(b, sweep([[s * 0.3, -0.24, 0.5], [s * 0.34, -0.36, 0.66], [s * 0.35, -0.34, 0.82]], [0.075, 0.06, 0.012], { n: 10 }), '#fffaf0', no, no, one, true); }
  }));
  const ears = [-1, 1].map((s) => pivot(head, [s * 0.45, 0.16, -0.02], (b) => { const e = new THREE.Group(); e.position.set(s * 0.43, 0, -0.06); e.rotation.set(0, s * -0.32, s * -0.08); b.add(e); add(e, blob([0.5, 0.63, 0.13], 0.012, 4, 30), c); add(e, blob([0.35, 0.47, 0.08], 0.02, 5, 26), skin('#f58a9d', '#e8748a'), [-s * 0.02, -0.02, 0.085]); }));
  u.ears = (k) => ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.y = -s * k * 1.75; e.position.z = -0.02 + k * 0.72; }); // 1: both ears over the face
  const lid = [-1, 1].map((s) => pivot(head, [s * 0.24, 0.46, 0.56], (b) => add(b, blob([0.19, 0.19, 0.15], 0, 1, 16), c, [0, -0.17, 0]))); u.lids = (k) => lid.forEach((l) => { l.visible = k > 0.03; l.scale.y = Math.max(0.03, k); }); u.lids(0);
  const cheek = [-1, 1].map((s) => pivot(head, [s * 0.36, -0.12, 0.42], (b) => add(b, blob([0.25, 0.25, 0.21], 0.01, 3, 24), c)));
  const N = 13; const links = Array.from({ length: N }, (_, i) => pivot(head, no, (b) => { const k = i / (N - 1); const r = 0.27 - k * 0.115; if (i === N - 1) part(b, 'ball', '#e0202c', no, [0.155, 0.155, 0.155], no, GLOSS); else add(b, blob([r, r, 0.1], 0.01, 3, 20), c); })); const from = new THREE.Vector3(); const to = new THREE.Vector3();
  u.trunk = (reach, bulge = -1, sway = 0) => links.forEach((l, i) => {
    const k = i / (N - 1); const down = [S(k * 3 + sway) * 0.1 * k, -0.08 - k * 0.95, 0.66 + S(k * PI) * 0.12 + k * k * 0.25]; const out = [S(k * 5 + sway) * 0.05, -0.08 - S(k * PI) * 0.3 - k * 0.1, 0.66 + k * 1.35];
    l.position.set(...[0, 1, 2].map((n) => down[n] + (out[n] - down[n]) * reach)); l.scale.setScalar(1 + (bulge < 0 ? 0 : 1.1 * Math.max(0, 1 - Math.abs(k - bulge) * 4)));
    if (i) { from.copy(links[i - 1].position); to.copy(l.position).sub(from); l.rotation.set(-Math.atan2(to.y, to.z), 0, 0); if (i === 1) links[0].rotation.copy(l.rotation); } // every ring lies across the trunk
  });
  u.cheeks = (k) => cheek.forEach((q, i) => { q.scale.setScalar(1 + k * 1.1); q.position.x = (i ? 1 : -1) * (0.36 + k * 0.16); });
  u.tip = () => links[N - 1].getWorldPosition(new THREE.Vector3()); u.trunk(0.45); return g;
}

// The barrel lies flat like the mouth of a cave; barrel.rotation.x lifts it.
export function cannon(legs = false) {
  const g = new THREE.Group(); const u = g.userData; const red = skin('#d9202b', '#b3121d', 6);
  g.add(baked((b) => {
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.set(s * 0.7, 0.56, 0); w.rotation.z = PI / 2; b.add(w); add(w, turned([[0.4, -0.08], [0.53, -0.085], [0.56, -0.05], [0.56, 0.05], [0.53, 0.085], [0.4, 0.08], [0.385, 0], [0.4, -0.08]], 44), (x, y, z) => ['#94522b', '#6e3a1c', 0.45 + S(Math.hypot(x, z) * 110) * 0.4]); for (let i = 0; i < 4; i++) add(b, softBox(0.08, 0.86, 0.1, 0.02, 5), grain('y', '#d9954c', '#ad6c30'), [s * 0.7, 0.56, 0], [i * PI / 4 + 0.2, 0, 0]); part(b, 'cyl', GOLD, [s * 0.77, 0.56, 0], [0.14, 0.09, 0.14], [0, 0, PI / 2], METAL); stud(b, [s * 0.82, 0.56, 0], 0.115); }
    add(b, softBox(0.5, 0.2, 1.05, 0.04, 6), grain('z', '#94522b', '#6e3a1c'), [0, 0.4, -0.4]); part(b, 'cyl', '#6e3a1c', [0, 0.56, 0], [0.07, 1.4, 0.07], [0, 0, PI / 2]);
  }));
  u.barrel = pivot(g, [0, 0.8, 0], (b) => {
    add(b, turned([[0, -1], [0.2, -0.97], [0.4, -0.84], [0.51, -0.6], [0.53, -0.35], [0.51, 1.15]], 44), red, no, [PI / 2, 0, 0]); part(b, turned([[0.5, 1.07], [0.6, 1.1], [0.63, 1.2], [0.62, 1.29], [0.5, 1.33], [0.43, 1.3]], 44), GOLD, no, one, [PI / 2, 0, 0], METAL);
    part(b, turned([[0, 0.6], [0.4, 0.6], [0.43, 0.7], [0.44, 1.31]], 36, true), '#2a1a1e', no, one, [PI / 2, 0, 0]);
    for (const z of [-0.45, 0.32]) part(b, turned([[0.52, -0.09], [0.56, -0.085], [0.575, -0.06], [0.575, 0.06], [0.56, 0.085], [0.52, 0.09]], 44), GOLD, [0, 0, z], one, [PI / 2, 0, 0], METAL); for (let i = 0; i < 7; i++) { const a = i * 0.898; part(b, 'ball', GOLD, [S(a) * 0.52, C(a) * 0.52, 0.74], [0.095, 0.095, 0.095], no, METAL); } stud(b, [0, 0, -1.04], 0.13);
    add(b, sweep([[0, 0.48, -0.62], [0, 0.68, -0.64], [0, 0.84, -0.7]], [0.05, 0.05, 0.05], { n: 24, ridges: 6, deep: 0.1 }), '#f3e8dc');
    if (legs) for (const s of [-1, 1]) { part(b, 'cyl', '#fff6e0', [s * 0.17, 0, 1.5], [0.09, 0.55, 0.09], [PI / 2, 0, s * -0.3]); part(b, 'ball', '#3f8fe8', [s * 0.26, 0.08, 1.8], [0.13, 0.24, 0.12]); }
  });
  const at = (x, y, z) => u.barrel.localToWorld(new THREE.Vector3(x, y, z)); u.mouth = (z = 1.3) => at(0, 0, z); u.fuse = () => at(0, 0.85, -0.7); if (legs) u.barrel.rotation.x = -0.6; return g;
}

// tilt(a): a > 0 lifts the right end. seat(-1) is the left end, seat(1) the right one.
export function seesaw() {
  const g = new THREE.Group(); const u = g.userData; const c = skin('#74798a', '#5a5f70');
  g.add(baked((b) => { add(b, turned([[0, 0.66], [0.1, 0.64], [0.25, 0.52], [0.36, 0.34], [0.44, 0.12], [0.47, 0.05]], 36), skin('#1f72e6', '#1659c0', 5)); part(b, TORUS(0.47, 0.045), GOLD, [0, 0.05, 0], one, [PI / 2, 0, 0], METAL); for (const s of [-1, 1]) stud(b, [0, 0.7, s * 0.36], 0.115); }));
  const plank = pivot(g, [0, 0.7, 0], (b) => { for (let i = 0; i < 7; i++) add(b, softBox(0.429, 0.15, 0.65, 0.03), i % 2 ? '#f6efec' : skin('#e0202c', '#c41823', 9), [(i - 3) * 0.429, 0, 0]); part(b, 'cyl', GOLD, [-0.92, 0.17, 0], [0.055, 0.26, 0.055], no, METAL); stud(b, [-0.92, 0.3, 0], 0.056); });
  const seal = (u.seal = pivot(g, no, (b) => {
    add(b, blob([0.57, 0.52, 0.5], 0.012, 4, 32), c, [0, 0.5, 0]); add(b, blob([0.36, 0.36, 0.34], 0.01, 4, 28), c, [0, 1.06, 0.08]); add(b, blob([0.4, 0.38, 0.3], 0.01, 4, 26), '#f6f1ee', [0, 0.46, 0.25]); for (const s of [-1, 1]) part(b, 'ball', '#f6f1ee', [s * 0.08, 0.95, 0.38], [0.12, 0.1, 0.1]); part(b, 'ball', '#f6f1ee', [0, 0.89, 0.37], [0.1, 0.09, 0.09]); part(b, 'ball', '#15101a', [0, 1.01, 0.48], [0.075, 0.055, 0.05], no, GLOSS); eyes(b, [0.15, 1.15, 0.35], 0.11, { look: [0, 0.1] });
    for (const s of [-1, 1]) add(b, blob([0.15, 0.06, 0.3], 0.02, 4, 16), c, [s * 0.18, 0.1, -0.5], [0, s * -0.4, 0]);
  }));
  u.ball = pivot(seal, [0, 1.65, 0.08], (b) => { part(b, 'ball', '#ffc21f', no, [0.25, 0.25, 0.25], no, GLOSS); part(b, 'cyl', '#e0202c', no, [0.254, 0.07, 0.254], no, GLOSS); });
  const arms = [-1, 1].map((s) => pivot(seal, [s * 0.45, 0.66, 0.12], (b) => add(b, sweep([[0, 0, 0], [s * 0.3, 0.02, 0.02], [s * 0.6, 0.08, 0.02]], [0.09, 0.13, 0.05], { n: 12, flat: 0.75 }), c))); u.flap = (a) => arms.forEach((p, i) => { p.rotation.z = (i ? 1 : -1) * a; });
  const end = (s) => { g.updateWorldMatrix(true, true); return plank.localToWorld(new THREE.Vector3(s * 1.28, 0.08, 0)); };
  u.seat = end; u.sit = () => { seal.position.copy(g.worldToLocal(end(1))); }; u.tilt = (a) => { plank.rotation.z = a; }; u.tilt(-0.3); u.sit(); u.flap(0.5); return g;
}

// A taxi with feathers. run(t) moves the legs; neck.rotation.x 2.7 is a head in the snow.
export function ostrich() {
  const g = new THREE.Group(); const u = g.userData; const p = skin('#f78fa6', '#ec7a94', 12); const black = skin('#2f2a35', '#17141c', 10);
  const body = (u.body = pivot(g, [0, 1.2, 0], (b) => { for (let i = 0; i < 11; i++) add(b, blob([0.36, 0.3, 0.4], 0.05, 5, 22), black, [S(i * 0.571) * 0.38, 0.05 + (i % 3) * 0.13, C(i * 0.571) * 0.45 - 0.1], [0, i, 0.2]); add(b, blob([0.42, 0.3, 0.5], 0.04, 5, 22), black, [0, 0.3, -0.1]); for (let i = 0; i < 4; i++) add(b, blob([0.14, 0.27, 0.14], 0.04, 5, 16), '#fdf3f0', [(i - 1.5) * 0.17, 0.42 + (i % 2) * 0.12, -0.78], [-0.6, 0, (1.5 - i) * 0.2]); }));
  u.neck = pivot(body, [0, 0.2, 0.42], (b) => {
    for (let i = 0; i < 8; i++) add(b, blob([0.145 - i * 0.004, 0.125, 0.145 - i * 0.004], 0.01, 4, 18), p, [S(i * 0.5) * 0.05, i * 0.185, i * 0.035]); add(b, blob([0.25, 0.25, 0.26], 0.01, 4, 24), p, [0, 1.56, 0.36]);
    add(b, blob([0.2, 0.06, 0.23], 0.02, 4, 20), '#ffa51c', [0, 1.49, 0.66], [0.1, 0, 0], one, true); add(b, blob([0.16, 0.045, 0.17], 0, 4, 18), '#e8860f', [0, 1.43, 0.62], [0.25, 0, 0], one, true); eyes(b, [0.14, 1.7, 0.5], 0.15, { look: [0, 0] });
    add(b, softBox(0.6, 0.24, 0.26, 0.035), '#ffb91f', [0, 1.95, 0.32], no, one, true); for (const x of [-0.18, 0, 0.18]) for (const s of [-1, 1]) add(b, softBox(0.11, 0.12, 0.03, 0.01), '#17111f', [x, 1.95, 0.32 + s * 0.13]);
  });
  const legs = [-1, 1].map((s) => pivot(g, [s * 0.22, 1.15, 0], (b) => { add(b, sweep([[0, 0.05, 0], [0, -0.5, 0], [0, -1.02, 0]], [0.09, 0.08, 0.075], { n: 8 }), p); add(b, blob([0.12, 0.1, 0.12], 0, 1, 16), p, [0, -0.52, 0]); add(b, blob([0.13, 0.08, 0.27], 0.02, 3, 18), p, [0, -1.07, 0.1]); }));
  u.run = (t) => { legs.forEach((l, i) => { l.rotation.x = S(t + i * PI) * 0.95; }); body.position.y = 1.2 + Math.abs(S(t)) * 0.12; u.neck.rotation.x = S(t * 2) * 0.13; };
  u.stand = () => legs.forEach((l) => { l.rotation.x = 0; }); u.back = () => body.localToWorld(new THREE.Vector3(0, 0.3, -0.1)); return g;
}

// open(k) lifts the lid. out(h) lets the clown out by h. lean(a) bends it forward. tongue(k) sticks it out.
export function clownBox(h = 0) {
  const g = new THREE.Group(); const m = new THREE.Group(); m.scale.setScalar(0.72); g.add(m); const u = g.userData; const violet = skin('#7a35c4', '#6426ab', 6);
  m.add(baked((b) => { add(b, softBox(1.15, 1, 1.15, 0.05), violet, [0, 0.5, 0]); part(b, 'box', '#2e1052', [0, 1.001, 0], [0.92, 0.004, 0.92]); for (const r of [0, PI / 2, PI, -PI / 2]) for (const s of [-1, 1]) for (const k of [-1, 1]) { const q = new THREE.Vector3(s * 0.27, 0.5 + k * 0.24, 0.575).applyAxisAngle(new THREE.Vector3(0, 1, 0), r); if (r === PI / 2) continue; part(b, 'ball', GOLD, q.toArray(), [0.12, 0.12, 0.06], [0, r, 0], METAL); } part(b, 'cyl', GOLD, [0.6, 0.5, 0], [0.13, 0.07, 0.13], [0, 0, PI / 2], METAL); }));
  u.crank = pivot(m, [0.6, 0.5, 0], (b) => { part(b, TUBE([[0, 0, 0], [0.16, 0, 0], [0.22, 0.05, 0], [0.22, 0.28, 0], [0.26, 0.34, 0], [0.34, 0.34, 0]], 0.055, 24), GOLD, no, one, no, METAL); part(b, 'ball', '#e0202c', [0.42, 0.34, 0], [0.14, 0.14, 0.14], no, GLOSS); });
  const lid = pivot(m, [0, 1, -0.57], (b) => { add(b, softBox(1.2, 0.1, 1.2, 0.035), violet, [0, 0.05, 0.57]); add(b, softBox(0.95, 0.03, 0.95, 0.01), '#4a1a82', [0, -0.002, 0.57]); }); u.open = (k) => { lid.rotation.x = -1.95 * k; };
  const neck = pivot(m, [0, 0.8, 0]); const wire = baked((b) => part(b, coil(5, 0.24, 0.05), '#cfd3e2', no, one, [PI / 2, 0, 0], METAL)); wire.rotation.x = -PI / 2; neck.add(wire); // along +z from 0 to 1, then stood up
  const head = pivot(neck, no, (b) => {
    add(b, blob([0.5, 0.52, 0.46], 0.008, 4, 32), '#fff4ec'); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(b, blob([0.25, 0.18, 0.25], 0.03, 4, 22), skin('#ff7a16', '#e0600a'), [s * (0.56 - Math.abs(i - 1) * 0.04), -0.14 + i * 0.2, -0.05]); eyes(b, [0.18, 0.2, 0.36], 0.155, { look: [0, -0.1], turn: 0.2 });
    part(b, 'ball', '#e01521', [0, 0, 0.5], [0.155, 0.155, 0.145], no, GLOSS); add(b, new THREE.TorusGeometry(0.17, 0.07, 12, 28), '#d9141f', [0, -0.25, 0.38], [0.25, 0, 0], [1.25, 0.62, 0.9], true); part(b, 'ball', '#6b0a18', [0, -0.25, 0.37], [0.17, 0.08, 0.06]);
    const t = new THREE.Group(); t.position.set(0.05, 0.42, 0); t.rotation.z = -0.13; b.add(t); add(t, turned([[0.33, 0], [0.24, 0.2], [0.12, 0.45], [0.02, 0.68], [0, 0.69]], 28), skin('#2f86f5', '#1f6fe0')); for (let i = 0; i < 12; i++) { const a = i * PI / 6; part(t, 'ball', GOLD, [S(a) * 0.325, 0.0, C(a) * 0.325], [0.095, 0.075, 0.05], [0, a, 0], METAL); } stud(t, [0, 0.76, 0], 0.14);
  });
  const tongue = pivot(head, [0, -0.28, 0.42], (b) => { add(b, sweep([[0, 0.02, 0], [0, 0.05, 0.3], [0, 0, 0.58], [0, -0.1, 0.72]], [0.12, 0.15, 0.17, 0.1], { n: 16, m: 14, flat: 0.4 }), skin('#ff8fa3', '#f57a92'), no, no, one, true); }); u.tongue = (k) => { tongue.scale.setScalar(Math.max(0.01, k)); tongue.rotation.x = 0.7 - k * 0.8; };
  u.out = (l) => { neck.visible = l > 0.03; wire.scale.z = Math.max(0.01, l); head.position.y = l; head.scale.setScalar(Math.min(1, 0.3 + l * 1.4)); }; u.lean = (a) => { neck.rotation.x = a; head.rotation.x = -a * 0.55; };
  u.open(h > 0 ? 1 : 0); u.out(h); u.tongue(h > 0 ? 0.8 : 0); return g;
}

// The shape somebody leaves in a wall.
export const dent = () => baked((g) => { const c = '#150e22'; part(g, 'ball', c, [0, 1.15, 0], [0.36, 0.36, 0.12]); part(g, 'ball', c, [0, 0.6, 0], [0.4, 0.5, 0.12]); for (const s of [-1, 1]) { part(g, 'ball', c, [s * 0.52, 0.95, 0], [0.42, 0.13, 0.1], [0, 0, s * 0.6]); part(g, 'ball', c, [s * 0.3, 0.08, 0], [0.16, 0.42, 0.1], [0, 0, s * 0.45]); } for (let i = 0; i < 7; i++) part(g, 'box', '#6d6480', [Math.sin(i * 0.9) * 1.05, 0.65 + Math.cos(i * 0.9) * 1.05, -0.02], [0.05, 0.4, 0.05], [0, 0, -i * 0.9]); });
