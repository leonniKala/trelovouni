import { THREE, PI, INK, FEEL, one, part, baked, TUBE, mouth, brows, spring } from './kit.js';

const C = '#ee6479'; const PALE = '#ffc0b8'; const DARK = '#d64463'; const NAVY = '#1f3468'; const GOLD = '#ffd23f'; const S = Math.sin;
// Lighter shapes for the small parts.
const CLAW = new THREE.ConeGeometry(1, 1, 6); const DOT = new THREE.SphereGeometry(1, 7, 5); const STICK = new THREE.CylinderGeometry(1, 1, 1, 6); const KNEE = new THREE.SphereGeometry(1, 10, 6); const SOFT = new THREE.SphereGeometry(1, 16, 11); const MID = new THREE.SphereGeometry(1, 12, 8); const RING = (r, t) => new THREE.TorusGeometry(r, t, 6, 20);
// Tentacles in every mood: speed, size of the wave, then the bend of the three joints (+ is down, - is up).
const WAVE = {
  idle: [2, 0.1, 0.5, -0.75, -1], run: [9, 0.24, 0.25, -0.35, -0.7], tiptoe: [4, 0.1, 0.85, -0.7, -1], panic: [22, 0.36, -0.15, -0.2, -0.3], fly: [15, 0.42, -0.1, 0.1, -0.2], sit: [11, 0.26, 0.05, -0.3, -0.6], teeter: [13, 0.38, 0, -0.1, -0.4],
  windup: [8, 0.18, 0.3, -0.8, -1], throw: [6, 0.15, 0, 0.1, 0.1], cheer: [10, 0.34, -0.2, -0.4, -0.6], scared: [30, 0.07, 0.8, -1.1, -1.4], squeeze: [9, 0.24, 0.3, 0.3, 0.2], smug: [2.5, 0.12, 0.45, -0.9, -1.3],
};

export default {
  eyes: { y: 1.72, z: 0.6, gap: 0.26, r: 0.225, p: 0.58 }, arm: { c: C, y: 1.1, x: 0.53, w: 0.12 }, leg: { c: C, x: 0.26, w: 0.17 }, shoe: '#28509e', glove: ['fist', 'mitt'], pose: { r: [-0.35, 0.42, 1.05, 0], l: [-0.1, 0.42, 0.5, -0.25] }, upright: 1, hop: 0.5, waddle: 0.16, tag: 2.75,
  body(g) {
    // Head: a big dome with full jowls.
    part(g, 'ball', C, [0, 1.72, 0], [0.78, 0.72, 0.7]); part(g, SOFT, C, [0, 1.34, 0.08], [0.56, 0.42, 0.56]);
    for (const [x, y, r] of [[-0.55, 2.0, 0.1], [-0.66, 1.84, 0.06], [0.6, 1.96, 0.08], [0.7, 1.7, 0.06], [-0.7, 1.6, 0.07]]) part(g, DOT, DARK, [x, y, 0.69 * Math.sqrt(Math.max(0, 1 - (x / 0.78) ** 2 - ((y - 1.72) / 0.72) ** 2))], [r, r * 0.85, 0.04], [0, x * 1.7, 0]);
    for (const [x, y, z, r] of [[0.25, 1.95, -0.6, 0.12], [-0.2, 1.7, -0.67, 0.09], [0.12, 1.5, -0.65, 0.07]]) part(g, DOT, DARK, [x, y, z], [r, r * 0.85, 0.05]);
    for (const k of [-1, 1]) part(g, 'ball', '#ff5f7c', [k * 0.5, 1.41, 0.45], [0.11, 0.075, 0.05], [0, k * 0.8, 0]);
    // Captain's jacket: shirt, bow, buttons, belt, epaulettes.
    part(g, SOFT, NAVY, [0, 0.82, 0], [0.52, 0.4, 0.46]); part(g, MID, C, [0, 0.57, 0], [0.52, 0.26, 0.47]); part(g, MID, '#ffffff', [0, 0.95, 0.22], [0.17, 0.3, 0.27]);
    for (const k of [-1, 1]) {
      part(g, DOT, '#e5333f', [k * 0.09, 0.91, 0.5], [0.095, 0.065, 0.045], [0, 0, k * 0.3]); for (const y of [0.92, 0.8]) part(g, DOT, GOLD, [k * 0.26, y, 0.405], [0.045, 0.045, 0.03]);
      part(g, MID, GOLD, [k * 0.56, 1.2, 0], [0.18, 0.06, 0.16], [0, 0, -k * 0.25]); for (const a of [-1.2, -0.4, 0.4, 1.2]) part(g, DOT, '#f0a92e', [k * (0.56 + Math.cos(a) * 0.16), 1.13, S(a) * 0.14], [0.03, 0.065, 0.03]);
    }
    part(g, DOT, '#b81f35', [0, 0.91, 0.53], [0.04, 0.045, 0.035]); part(g, RING(0.5, 0.04), '#5b3420', [0, 0.69, 0], [1, 0.9, 1], [PI / 2, 0, 0]); part(g, 'box', GOLD, [0, 0.69, 0.475], [0.17, 0.12, 0.05]); part(g, 'box', '#5b3420', [0, 0.69, 0.495], [0.09, 0.05, 0.03]);
  },
  live(body) {
    // Four back tentacles: three joints each, suckers underneath, a curled tip.
    const LEN = [0.42, 0.36]; const RAD = [0.21, 0.16, 0.11];
    const tent = [-1.75, 1.75].map((a, n) => {
      const joints = []; let at = new THREE.Group(); at.position.set(S(a) * 0.32, 0.52, Math.cos(a) * 0.3); at.rotation.y = a; body.add(at);
      for (let i = 0; i < 3; i++) {
        const j = new THREE.Group(); if (i) j.position.z = LEN[i - 1]; at.add(j); joints.push(j); at = j; const r = RAD[i];
        j.add(baked((q) => {
          part(q, KNEE, C, [0, 0, 0], [r, r, r]);
          if (i < 2) { part(q, new THREE.CylinderGeometry(RAD[i + 1], r, LEN[i], 12, 1, true), C, [0, 0, LEN[i] / 2], one, [PI / 2, 0, 0]); for (const k of [0.3, 0.75]) part(q, DOT, PALE, [0, -r + k * (r - RAD[i + 1]), LEN[i] * k], [r * 0.5, 0.035, r * 0.45]); }
          else { part(q, TUBE([[0, 0, 0], [0, 0.02, 0.12], [0, 0.13, 0.26], [0, 0.3, 0.24], [0, 0.36, 0.1], [0, 0.26, 0.03], [0, 0.18, 0.09]], 0.085, 16), C, [0, 0, 0], one); part(q, DOT, C, [0, 0.18, 0.09], [0.086, 0.086, 0.086]); part(q, DOT, PALE, [0, -0.045, 0.1], [0.045, 0.03, 0.04]); part(q, DOT, PALE, [0, 0.1, 0.255], [0.04, 0.04, 0.025]); }
        }));
      }
      return { joints, n, s: a < 0 ? -1 : 1 };
    });
    // The cap lies loosely on the head. A crab lives under it.
    const cap = new THREE.Group(); body.add(cap); cap.add(baked((q) => {
      part(q, 'cyl', NAVY, [0, 0.02, 0], [0.58, 0.22, 0.54]); part(q, SOFT, '#ffffff', [0, 0.27, -0.12], [0.8, 0.21, 0.66]); part(q, RING(0.59, 0.034), GOLD, [0, 0.07, 0], [1, 0.93, 1], [PI / 2, 0, 0]);
      part(q, MID, INK, [0, -0.05, 0.48], [0.38, 0.04, 0.22], [0.2, 0, 0]); part(q, MID, NAVY, [0, 0.14, 0.56], [0.15, 0.16, 0.07]);
      part(q, STICK, GOLD, [0, 0.13, 0.64], [0.018, 0.19, 0.018]); part(q, 'box', GOLD, [0, 0.19, 0.64], [0.12, 0.028, 0.03]); part(q, new THREE.TorusGeometry(0.033, 0.013, 5, 9), GOLD, [0, 0.25, 0.63], one); part(q, new THREE.TorusGeometry(0.08, 0.018, 5, 8, PI), GOLD, [0, 0.12, 0.64], one, [0, 0, PI]);
    }));
    const crab = baked((q) => {
      const o = '#ff9a1f'; part(q, MID, o, [0, 0.11, 0], [0.18, 0.11, 0.13]);
      for (const k of [-1, 1]) { part(q, STICK, o, [k * 0.07, 0.23, 0.05], [0.015, 0.1, 0.015]); part(q, DOT, '#ffffff', [k * 0.07, 0.29, 0.06], [0.055, 0.06, 0.05]); part(q, DOT, INK, [k * 0.065, 0.29, 0.105], [0.025, 0.03, 0.015]); part(q, STICK, o, [k * 0.2, 0.15, 0.04], [0.025, 0.14, 0.025], [0, 0, -k * 0.9]); part(q, DOT, o, [k * 0.27, 0.22, 0.05], [0.085, 0.075, 0.05]); part(q, CLAW, o, [k * 0.31, 0.31, 0.05], [0.03, 0.09, 0.03]); part(q, CLAW, o, [k * 0.23, 0.31, 0.05], [0.03, 0.09, 0.03]); }
      part(q, DOT, '#8a3a10', [0, 0.1, 0.125], [0.05, 0.02, 0.015]);
    }); crab.visible = false; body.add(crab);
    // Moustache: two halves with curled ends, hinged under the nose.
    const tache = [-1, 1].map((k) => { const m = baked((q) => { part(q, MID, '#8c4a24', [k * 0.14, -0.01, 0], [0.18, 0.09, 0.09], [0, 0, -k * 0.25]); part(q, 'ball', '#8c4a24', [k * 0.29, -0.01, -0.04], [0.11, 0.06, 0.065], [0, 0, k * 0.45]); part(q, 'ball', '#8c4a24', [k * 0.385, 0.06, -0.08], [0.045, 0.065, 0.05]); }); m.position.set(0, 1.37, 0.71); body.add(m); return m; });
    const face = new THREE.Group(); face.position.set(0, 1.16, 0.6); face.rotation.x = 0.25; body.add(face); const say = mouth(face, { y: 0, z: 0.02, w: 0.2 });
    const top = new THREE.Group(); body.add(top); const brow = brows(top, { y: 2.03, z: 0.63, gap: 0.27, w: 0.16, h: 0.05, c: '#8c4a24' });
    const lift = spring(170, 9); const lag = spring(260, 13); const tip = spring(90, 6); const flap = spring(150, 6); const now = [...WAVE.idle]; let ph = 0; let open = 0.78; let tilt = 0; let up = 0; let peek = 0; let shut = true; body.userData.parts = { cap, crab, left: tache[0], right: tache[1], arm0: tent[0].joints[0], arm1: tent[1].joints[0] };
    return (c, dt) => {
      const { t, mood } = c; const f = c.feel || FEEL.idle; const w = WAVE[mood] || WAVE.idle; const k = Math.min(1, dt * 10); const S1 = S(t * 21);
      // Gag: the crab lifts the cap, looks around, and the cap slams down again.
      const g = mood === 'idle' ? (t % 12) - 8.8 : -1; const show = g > 0 && g < 2.4; if (!show && !shut && mood === 'idle') c.boing(-2.4); shut = !show;
      peek += ((show ? 1 : 0) - peek) * Math.min(1, dt * (show ? 9 : 20)); const wild = mood === 'panic' || mood === 'fly' || mood === 'cheer';
      for (let i = 0; i < 5; i++) now[i] += (w[i] - now[i]) * k; ph = (ph + dt * now[0]) % (PI * 200);
      for (const { joints, n, s } of tent) for (let i = 0; i < 3; i++) { const j = joints[i]; j.rotation.x = now[2 + i] + S(ph + n * 1.7 - i * 0.9) * now[1] * (1 + i * 0.4); j.rotation.y = S(ph * 0.8 + n * 2.1 - i) * now[1] * 1.3 * s; }
      const y = body.position.y; const jump = Math.max(0, lag(y, dt) - y); const h = Math.max(0, lift(peek * 0.6 + (c.eye - 1) * 0.5 + (wild ? 0.12 + S1 * 0.05 : 0), dt) + jump * 0.6 - Math.max(0, c.sq) * 0.3);
      const sway = tip(-body.rotation.z * 0.9 + (wild ? S(t * 13) * 0.16 : S(t * 1.3) * 0.02), dt); cap.position.set(0, 2.24 + h, -0.02 - peek * 0.2); cap.rotation.set(0.06 - peek * 0.42 - (c.eye - 1) * 0.15, 0, 0.1 + sway + peek * S(t * 9) * 0.05);
      const pop = Math.max(peek, wild ? Math.min(1, h * 2.4) : 0); crab.visible = pop > 0.05; crab.position.set(S(t * 3.1) * 0.05 * pop, 2.12 + pop * 0.24, 0.26); crab.rotation.set(0, S(t * 3.1) * 0.7, S(t * 12) * 0.12);
      const a = flap(show ? S(t * 24) * 0.16 : (f[0] - 0.78) * 0.16 + S(t * 2.2) * 0.04 + (f[0] > 1 ? S1 * 0.14 : 0) - c.sq * 0.9, dt); tache[0].rotation.z = -a; tache[1].rotation.z = a; tache[0].position.y = tache[1].position.y = 1.37 + Math.max(0, open - 0.5) * 0.05;
      open += ((show ? 0.75 : f[0]) - open) * k; say(open * (open > 0.95 ? 1 + S1 * 0.08 : 1)); tilt += ((show ? 0.7 : f[1]) - tilt) * k; up += ((show ? 0.9 : f[2]) - up) * k; brow(tilt, up); const e = Math.max(0, c.eye - 1) * 0.12; top.position.set(0, e, -(e + up * 0.13) * 0.8);
    };
  },
  prop(g) {
    const w = '#744321'; part(g, 'cyl', w, [0, -0.12, 0.14], [0.055, 0.62, 0.055]); part(g, RING(0.27, 0.05), w, [0, 0.34, 0.14], one); part(g, DOT, GOLD, [0, 0.34, 0.15], [0.085, 0.085, 0.07]);
    for (let i = 0; i < 6; i++) { const a = i * PI / 3; part(g, STICK, '#b9824f', [S(a) * 0.22, 0.34 + Math.cos(a) * 0.22, 0.14], [0.028, 0.4, 0.028], [0, 0, -a]); part(g, DOT, '#d9a066', [S(a) * 0.44, 0.34 + Math.cos(a) * 0.44, 0.14], [0.052, 0.062, 0.052], [0, 0, -a]); }
  },
};
