import { THREE, PI, FEEL, one, part, baked, mouth, brows, spring } from './kit.js';

const SKIN = '#fcc7a0'; const BLUE = '#6cb0ea'; const HAIR = '#8f4f24'; const PINK = '#e8447a'; const YELLOW = '#ffd23f'; const S = Math.sin;
const NY = 0.7; const NZ = -0.44; const NR = 0.42; // middle and size of the nappy: the baby sits on it
const CLIP = new THREE.Vector3(0.24, 0.84, 0.74); const UP = new THREE.Vector3(0, 1, 0); const V = new THREE.Vector3();

// Lighter shapes for the small parts.
const DOT = new THREE.SphereGeometry(1, 7, 5); const MID = new THREE.SphereGeometry(1, 12, 8); const RING = (r, t) => new THREE.TorusGeometry(r, t, 6, 20); const SOFT = new THREE.SphereGeometry(1, 16, 11);

export default {
  eyes: { y: 1.47, z: 0.97, gap: 0.22, r: 0.19, p: 0.68 }, glove: ['mitt', 'mitt'], arm: { c: BLUE, y: 0.95, x: 0.46, z: 0.3, w: 0.165 }, leg: { c: BLUE, x: 0.26, y: 0.45, z: -0.38 }, shoe: YELLOW, hop: 0.1, waddle: 0.1, crawl: true, tag: 1.85, look: 0.95,
  body(g) {
    // Romper with a waistband, chubby thighs and a dirty bib.
    part(g, 'ball', BLUE, [0, 0.8, -0.05], [0.45, 0.38, 0.58]); part(g, RING(0.41, 0.035), '#5fa8e0', [0, 0.78, -0.12], [1.05, 0.92, 1]);
    for (const k of [-1, 1]) { part(g, MID, BLUE, [k * 0.28, 0.43, -0.33], [0.18, 0.2, 0.21]); part(g, RING(0.185, 0.03), '#ffffff', [k * 0.28, 0.5, -0.33], one, [PI / 2, 0, 0]); part(g, MID, BLUE, [k * 0.35, 0.95, 0.28], [0.18, 0.17, 0.19]); part(g, DOT, YELLOW, [k * 0.425, 0.86, 0.06], [0.03, 0.06, 0.06]); }
    part(g, SOFT, '#ff9fc4', [0, 0.73, 0.56], [0.34, 0.27, 0.06], [-0.3, 0, 0]); part(g, SOFT, '#fff8e6', [0, 0.735, 0.585], [0.29, 0.225, 0.06], [-0.3, 0, 0]);
    for (const [x, y, r] of [[-0.09, 0.7, 0.07], [-0.02, 0.65, 0.045], [-0.14, 0.62, 0.03]]) part(g, DOT, '#ff9a3d', [x, y, 0.645 + (y - 0.735) * -0.31], [r, r * 0.8, 0.025]);
    part(g, DOT, YELLOW, [CLIP.x, CLIP.y, CLIP.z - 0.06], [0.055, 0.055, 0.07]);
    // Head: huge, with full cheeks, chin and ears.
    part(g, 'ball', SKIN, [0, 1.4, 0.5], [0.62, 0.56, 0.54]); part(g, 'ball', SKIN, [0, 1.0, 0.68], [0.24, 0.18, 0.2]); part(g, 'ball', '#f7b795', [0, 1.28, 1.045], [0.065, 0.055, 0.055]);
    for (const k of [-1, 1]) { part(g, SOFT, SKIN, [k * 0.3, 1.2, 0.66], [0.31, 0.26, 0.3]); part(g, 'ball', '#ff9aa8', [k * 0.45, 1.15, 0.91], [0.1, 0.07, 0.04], [0, k * 0.5, 0]); part(g, MID, SKIN, [k * 0.62, 1.36, 0.46], [0.1, 0.14, 0.09]); part(g, DOT, '#f7b795', [k * 0.665, 1.36, 0.49], [0.05, 0.085, 0.065]); }
    for (const [x, z, r] of [[-0.12, 0.5, 0.13], [0.12, 0.48, 0.13], [0, 0.64, 0.12], [0, 0.36, 0.13]]) part(g, MID, HAIR, [x, 1.915, z], [r, 0.055, r * 0.9]);
  },
  live(body) {
    const add = (fn, x = 0, y = 0, z = 0, to = body) => { const m = baked(fn); m.position.set(x, y, z); to.add(m); return m; };
    const nappy = add((q) => {
      part(q, 'ball', '#ffffff', [0, 0, 0], [0.53, NR, NR]); for (const k of [-1, 1]) { part(q, MID, '#e8eefb', [k * 0.33, -0.16, -0.05], [0.21, 0.23, 0.32]); part(q, DOT, '#ff7fb0', [k * 0.47, 0.17, 0.1], [0.06, 0.08, 0.08]); part(q, 'cyl', '#c9d3e0', [k * 0.5, 0.11, -0.04], [0.016, 0.22, 0.016], [PI / 2.6, 0, 0]); }
      part(q, MID, '#ffc928', [0, 0.06, -0.415], [0.13, 0.09, 0.04]); part(q, MID, '#ffc928', [0.09, 0.17, -0.385], [0.065, 0.065, 0.04]); part(q, 'cone', '#ff8a2a', [0.17, 0.165, -0.385], [0.03, 0.08, 0.02], [0, 0, -PI / 2]); part(q, DOT, '#2b1d3a', [0.105, 0.185, -0.425], [0.013, 0.015, 0.01]); // a duck on the bottom
    }, 0, NY, NZ);
    const puff = add((q) => { for (const [x, y, z, r] of [[0, 0, 0, 0.2], [0.17, 0.07, -0.05, 0.14], [-0.16, 0.05, -0.04, 0.15], [0.03, 0.17, -0.06, 0.13]]) part(q, MID, y > 0.1 ? '#d3ef8a' : '#b5e061', [x, y, z], [r, r, r]); }); puff.visible = false;
    const curl = add((q) => { part(q, new THREE.TorusGeometry(0.16, 0.064, 10, 24, PI * 1.6), HAIR, [0, 0.17, 0], one, [0, 0, -1.5]); part(q, 'ball', HAIR, [0.16 * Math.cos(PI * 1.6 - 1.5), 0.17 + 0.16 * S(PI * 1.6 - 1.5), 0], [0.066, 0.066, 0.066]); part(q, 'ball', HAIR, [0.01, 0.01, 0], [0.066, 0.066, 0.066]); }, 0, 1.94, 0.56);
    // Mouth with a single tooth. The dummy hangs on a ribbon that starts at the bib.
    const face = new THREE.Group(); face.position.set(0, 1.04, 0.93); face.rotation.x = 0.45; body.add(face); const say = mouth(face, { y: 0, z: 0, w: 0.15, teeth: false }); const tooth = add((q) => part(q, 'box', '#ffffff', [0, 0, 0], [0.065, 0.07, 0.035]), 0.03, 0, 0.045, face);
    const dummy = add((q) => { part(q, 'ball', PINK, [0, 0, 0], [0.185, 0.13, 0.05]); part(q, DOT, '#ffb3cc', [0, 0, 0.035], [0.08, 0.07, 0.04]); part(q, RING(0.08, 0.024), YELLOW, [0, -0.02, 0.09], one); part(q, DOT, '#ffe2b8', [0, 0, -0.08], [0.06, 0.06, 0.07]); });
    const ribbon = add((q) => part(q, 'box', '#5fc9b8', [0, 0.5, 0], [0.045, 1, 0.018]), CLIP.x, CLIP.y, CLIP.z);
    const tears = [0, 1, 2, 3].map(() => add((q) => { part(q, DOT, '#7fd4ff', [0, 0, 0], [0.055, 0.06, 0.055]); part(q, 'cone', '#7fd4ff', [0, 0.07, 0], [0.04, 0.08, 0.04]); }));
    const top = new THREE.Group(); body.add(top); const brow = brows(top, { y: 1.71, z: 0.92, gap: 0.22, w: 0.13, h: 0.04, c: HAIR });
    const dx = spring(130, 9); const dy = spring(110, 8); const dz = spring(170, 9); const swell = spring(210, 7); const wag = spring(110, 6); const bend = spring(120, 4.5); const nod = spring(120, 4.5); let open = 0.35; let tilt = 0; let up = 0; let done = false; body.userData.parts = { nappy, curl, dummy };
    return (c, dt) => {
      const { t, mood } = c; const f = c.feel || FEEL.idle; const k = Math.min(1, dt * 11); const r = body.rotation;
      // When it leans back, turn around the nappy instead of the ground, so that it sits on its bottom.
      const cs = Math.cos(r.x); const sn = S(r.x); body.position.z = NZ - NY * sn - NZ * cs; if (r.x < -0.02) body.position.y = Math.max(body.position.y, NR + 0.02 - NY * cs + NZ * sn);
      // Gag: pushes hard, a little green cloud comes out, then it laughs with its one tooth.
      const g = mood === 'idle' ? (t % 13) - 8.5 : -1; const push = g > 0 && g < 1.5; const laugh = g >= 1.5 && g < 3.4; if (laugh && !done) c.boing(3); done = laugh;
      const p = laugh ? (g - 1.5) / 1.9 : 0; puff.visible = laugh; puff.position.set(S(p * 9) * 0.05, 0.75 + p * 0.55, -0.98 - p * 0.3); puff.scale.setScalar(Math.max(0.01, S(Math.sqrt(p) * PI) * 1.15));
      const fat = swell((push ? g * 0.14 + S(t * 60) * 0.02 : 0) - c.sq * 0.5 + (mood === 'run' ? S(t * 22) * 0.05 : mood === 'panic' ? S(t * 40) * 0.07 : 0), dt); nappy.scale.set(1 + fat, 1 + fat * 0.6, 1 + fat * 0.7); nappy.rotation.z = wag(-r.z * 1.4 + (mood === 'idle' && t % 5 > 3.9 ? S(t * 17) * 0.1 : 0), dt);
      curl.rotation.z = bend(-r.z * 3 + S(t * 2.1) * 0.1 + (push ? S(t * 50) * 0.12 : 0), dt); curl.rotation.x = nod(-r.x * 0.6 + c.sq * 2 + (c.eye - 1) * 0.5, dt);
      const out = laugh || f[0] > 0.88; const want = laugh ? 0.9 + S(t * 24) * 0.18 : push ? 0.12 : f[0]; open += (want - open) * k; say(out ? open * (1 + S(t * 23) * 0.07) : Math.min(open, 0.35)); tooth.visible = out && open > 0.5; tooth.position.y = 0.028;
      // Dummy: sucked in bursts, or it pops out and swings on the ribbon.
      const suck = push ? S(t * 26) * 0.02 : (t % 3.2 < 2.2 ? S(t * 8.5) * 0.035 : 0.01); const hot = f[0] > 1 ? 1 : 0.5;
      dummy.position.set(dx(out ? 0.3 + S(t * 6) * 0.13 * hot : 0, dt), 1.04 + dy(out ? -0.5 + S(t * 11) * 0.1 * hot : 0, dt), 1.03 + dz(out ? 0.02 + S(t * 7) * 0.08 * hot : suck, dt)); if (!out) dummy.position.z = Math.max(0.985, dummy.position.z);
      const far = Math.min(1, (1.04 - dummy.position.y) * 2); dummy.rotation.set(0.3 - far * 0.2, far * 0.5, far * S(t * 6) * 0.6 + (1 - Math.abs(far)) * S(t * 4.2) * 0.06);
      V.copy(dummy.position); V.y -= 0.06 * (1 - far); V.z += 0.02; V.sub(CLIP); const len = V.length(); ribbon.scale.y = len; ribbon.quaternion.setFromUnitVectors(UP, V.multiplyScalar(1 / Math.max(0.01, len)));
      const cry = f[1] > 0.7; for (let i = 0; i < 4; i++) { const q = (t * 1.7 + i * 0.27) % 1; const d = tears[i]; const s = i % 2 ? 1 : -1; d.visible = cry; d.position.set(s * (0.38 + q * 0.62), 1.5 + q * 1.3 - q * q * 1.9, 1.03 + q * 0.12); d.rotation.z = s * (1.9 * (1 - q) - 0.6); d.scale.setScalar(0.25 + S(q * PI) * 1.1); }
      tilt += ((push ? -1 : laugh ? 0.5 : f[1]) - tilt) * k; up += ((laugh ? 1 : f[2]) - up) * k; brow(tilt, up); const e = Math.max(0, c.eye - 1) * 0.1; top.position.set(0, e, -(e + up * 0.13));
    };
  },
  prop(g) {
    part(g, 'cyl', '#ffffff', [0, 0.06, 0.18], [0.04, 0.34, 0.04], [PI / 2.4, 0, 0]); part(g, 'ball', PINK, [0, 0.16, 0.4], [0.17, 0.17, 0.17]); part(g, RING(0.165, 0.03), YELLOW, [0, 0.16, 0.4], one); part(g, 'ball', '#5fc9b8', [0, 0.02, 0.03], [0.065, 0.065, 0.065]);
    for (const k of [-1, 1]) { part(g, DOT, '#ffffff', [k * 0.09, 0.2, 0.53], [0.03, 0.03, 0.025]); part(g, DOT, '#ffffff', [k * 0.1, 0.27, 0.47], [0.03, 0.03, 0.03]); }
  },
};
