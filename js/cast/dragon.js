import { THREE, PI, one, part, baked, mouth, brows, spring, FEEL, TUBE, GLOW, METAL, solidShape } from './kit.js';

const C = '#55a761'; const LITE = '#74c070'; const DEEP = '#3a8a4e'; const YELLOW = '#f2c95c'; const FOLD = '#d9a63e'; const HORN = '#e0a03a'; const HORN2 = '#b8741f'; const CREAM = '#f3e6cf'; const CREAM2 = '#dcc9a8'; const RED = '#d8303a'; const ORANGE = '#ee8448'; const S = Math.sin; const O = [0, 0, 0];
const MID = new THREE.SphereGeometry(1, 14, 10); const DOT = new THREE.SphereGeometry(1, 8, 6);
const LATHE = (pts, from, size, n = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n, from, size);
// A tube that grows thinner; ribs: how many rings it has.
const taper = (curve, n, r, k = 1, ribs = 0, seg = 12) => { const g = new THREE.TubeGeometry(curve, n, 1, seg); const p = g.attributes.position; const c = new THREE.Vector3(); const v = new THREE.Vector3(); for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, c); const q = r * (1 - k * i / n) * (1 + (ribs ? Math.abs(S(ribs * PI * i / n)) * 0.13 : 0)); for (let j = 0; j <= seg; j++) { const m = i * (seg + 1) + j; v.fromBufferAttribute(p, m).sub(c).multiplyScalar(q).add(c); p.setXYZ(m, v.x, v.y, v.z); } } g.computeVertexNormals(); return g; };
const FLAT = new THREE.BoxGeometry(1, 1, 1);
const STAR = solidShape((s) => { for (let i = 0; i <= 10; i++) { const r = i % 2 ? 0.17 : 0.3; const a = i * PI / 5; s[i ? 'lineTo' : 'moveTo'](S(a) * r, Math.cos(a) * r); } }, 0.05, 0.04);
const WING = solidShape((s) => { s.moveTo(0, 0); s.quadraticCurveTo(0.12, 0.4, 0.62, 0.56); s.quadraticCurveTo(0.6, 0.36, 0.74, 0.16); s.quadraticCurveTo(0.56, 0.2, 0.5, -0.06); s.quadraticCurveTo(0.36, 0.06, 0.24, -0.16); s.quadraticCurveTo(0.14, -0.06, 0, 0); }, 0.02, 0.015);
const HEART = solidShape((s) => { s.moveTo(0, -0.1); s.bezierCurveTo(-0.2, 0.05, -0.1, 0.16, 0, 0.07); s.bezierCurveTo(0.1, 0.16, 0.2, 0.05, 0, -0.1); }, 0.01, 0.008);
const TAIL = new THREE.CatmullRomCurve3([[0.1, 0.62, -0.42], [0.45, 0.32, -0.72], [0.95, 0.4, -0.72], [1.18, 0.82, -0.62], [1.12, 1.2, -0.55], [0.9, 1.24, -0.52], [0.86, 1.08, -0.52]].map((p) => new THREE.Vector3(...p)));

export default {
  eyes: { y: 2.17, z: 0.5, gap: 0.265, r: 0.265, p: 0.52, iris: '#8a4a1c', look: [-0.38, -0.24] }, arm: { c: C, y: 1.36, x: 0.5, w: 0.13 }, leg: { c: C, x: 0.32, w: 0.24 }, shoe: C, hand: C, glove: ['mitt', 'claw'], hands: [RED, C], hop: 0.42, waddle: 0.26, tag: 2.6, look: 1.72, far: 1.12, upright: 1,
  pose: { r: [-0.55, 0.42, 1.15, 0.05], l: [0.25, 1.0, 0.1, -2.05] },
  foot(g, hip) { part(g, 'ball', C, [0, -hip + 0.17, 0.08], [0.27, 0.19, 0.36]); part(g, 'cyl', DEEP, [0, -hip + 0.03, 0.08], [0.25, 0.06, 0.34]); for (const x of [-0.15, 0, 0.15]) { part(g, MID, C, [x, -hip + 0.13, 0.34], [0.1, 0.11, 0.13]); part(g, 'cone', CREAM, [x, -hip + 0.08, 0.47], [0.055, 0.17, 0.05], [PI / 2 + 0.25, 0, 0]); } },
  body(g) {
    part(g, 'ball', C, [0, 0.88, -0.02], [0.74, 0.6, 0.64]); part(g, 'ball', C, [0, 1.32, 0], [0.5, 0.42, 0.45]); part(g, 'ball', YELLOW, [0, 0.93, 0.2], [0.55, 0.62, 0.5]);
    for (const [y, r, z] of [[0.52, 0.42, 0.14], [1.1, 0.5, 0.17], [1.24, 0.46, 0.17], [1.36, 0.4, 0.15]]) part(g, new THREE.TorusGeometry(1, 0.03, 6, 24, PI * 0.8), FOLD, [0, y, z], [r, r * 0.92, 0.5], [PI / 2, 0, PI * 0.1 + PI]);
    for (const [x, y, z] of [[0.46, 1.3, 0.2], [0.52, 1.18, 0.12], [-0.6, 0.62, 0.22], [-0.52, 0.5, 0.3], [0.62, 0.66, 0.18], [0.54, 0.52, 0.28]]) part(g, DOT, LITE, [x, y, z], [0.075, 0.06, 0.05]);
    // Head: full cheeks, a yellow snout with two nostrils, flour on the nose, lips ready to blow. Bigger than life.
    const all = g; g = new THREE.Group(); g.scale.setScalar(1.18); g.position.y = 1.9 * (1 - 1.18); all.add(g);
    part(g, 'ball', C, [0, 2.06, -0.02], [0.56, 0.48, 0.5]); part(g, 'ball', C, [0, 1.86, 0.08], [0.54, 0.34, 0.46]); part(g, 'ball', YELLOW, [0, 1.79, 0.42], [0.41, 0.28, 0.36]); part(g, 'ball', YELLOW, [0, 1.62, 0.32], [0.26, 0.14, 0.22]);
    for (const [x, y, z, r] of [[0, 2.0, 0.55, 0.09], [0.07, 1.97, 0.58, 0.06], [-0.06, 1.95, 0.62, 0.06], [0.02, 1.93, 0.67, 0.05]]) part(g, DOT, '#ffffff', [x, y, z], [r, r * 0.6, r * 0.8]);
    for (const [x, y, z, r] of [[0, 2.48, 0.22, 0.09], [0.11, 2.45, 0.2, 0.07], [-0.1, 2.44, 0.2, 0.07], [0.02, 2.39, 0.33, 0.07], [0.5, 2.2, 0.14, 0.07], [0.54, 2.08, 0.1, 0.06], [-0.5, 2.18, 0.14, 0.06]]) part(g, DOT, LITE, [x, y, z], [r, r * 0.8, r * 0.6]);
    for (const k of [-1, 1]) {
      part(g, MID, FOLD, [k * 0.11, 1.95, 0.64], [0.07, 0.05, 0.06]); part(g, DOT, '#7a4a1a', [k * 0.12, 1.95, 0.695], [0.028, 0.022, 0.014]); part(g, MID, '#f0905a', [k * 0.44, 1.86, 0.35], [0.13, 0.1, 0.07], [0, k * 0.75, 0]);
      const h = new THREE.CatmullRomCurve3([[0.34, 2.36, -0.02], [0.55, 2.4, 0], [0.66, 2.58, 0.04], [0.6, 2.82, 0.08]].map(([x, y, z]) => new THREE.Vector3(k * x, y, z))); part(g, taper(h, 56, 0.2, 0.78, 7, 16), HORN, O, one); part(g, MID, HORN2, h.getPoint(1).toArray(), [0.05, 0.06, 0.05]); // ribbed horns
      part(g, 'cone', C, [k * 0.62, 2.12, -0.08], [0.1, 0.34, 0.06], [0, 0, -k * 1.25]); part(g, 'cone', LITE, [k * 0.6, 2.12, -0.05], [0.06, 0.24, 0.05], [0, 0, -k * 1.25]);
    }
    g = all;
    // Checked scarf: a roll around the neck, a triangle in front, a knot at the side.
    for (let i = 0; i < 22; i++) { const a = i * PI / 11; part(g, DOT, i % 2 ? RED : '#fff6ee', [S(a) * 0.5, 1.5 + Math.cos(a) * -0.15, Math.cos(a) * 0.5 + 0.03], [0.09, 0.09, 0.09]); }
    for (let r = 0; r < 8; r++) for (let c = -7 + r; c <= 7 - r; c++) { const x = c * 0.056; const y = 1.37 - r * 0.056; const z = 0.61 + r * 0.024 - x * x * 0.7; part(g, FLAT, (r + c) % 2 === 0 ? RED : r % 2 ? '#f0959a' : '#fff6ee', [x, y, z], [0.058, 0.058, 0.05], [-0.22, x * 0.9, 0]); }
    part(g, MID, RED, [0.52, 1.46, 0.3], [0.11, 0.1, 0.09]); for (const [t, y] of [[-0.9, 1.54], [-2, 1.3]]) { part(g, 'cone', RED, [0.7, y, 0.32], [0.1, 0.26, 0.05], [0, 0, -t]); part(g, DOT, '#fff6ee', [0.74, y, 0.37], [0.028, 0.028, 0.03]); }
    // Waist apron with a pocket and a stitched heart, tied at the side.
    const cloth = [[0.72, 0.42], [0.735, 0.62], [0.755, 0.86], [0.74, 1.0]]; part(g, LATHE(cloth, -0.72, 1.44), CREAM, O, [1, 1, 0.97]); part(g, LATHE([[0.735, 0.96], [0.755, 1.0], [0.735, 1.05]], 0, PI * 2, 30), CREAM2, O, [1, 1, 0.95]); part(g, LATHE([[0.732, 0.42], [0.737, 0.47]], -0.72, 1.44), CREAM2, O, [1, 1, 0.97]);
    part(g, LATHE([[0.742, 0.54], [0.75, 0.68], [0.767, 0.84]], -0.36, 0.72, 8), '#fbf1de', O, [1, 1, 0.97]); for (let i = 0; i < 9; i++) { const a = -0.33 + i * 0.0825; part(g, FLAT, RED, [S(a) * 0.768, 0.82, Math.cos(a) * 0.745], [0.034, 0.014, 0.012], [0, a, 0]); if (i < 5) for (const k of [-1, 1]) part(g, FLAT, RED, [S(k * 0.33) * (0.752 + i * 0.005), 0.58 + i * 0.05, Math.cos(0.33) * (0.735 + i * 0.005)], [0.013, 0.03, 0.012], [0, k * 0.33, 0]); }
    part(g, HEART, RED, [0, 0.69, 0.742], [0.8, 0.8, 1], [-0.05, 0, 0]);
    for (const [x, y, r, w] of [[-0.8, 1.1, 0.5, 0.17], [-0.86, 0.94, -0.35, 0.16]]) part(g, MID, CREAM, [x, y, 0.16], [w, 0.09, 0.07], [0, 0.6, r]); part(g, MID, CREAM2, [-0.72, 1.0, 0.2], [0.075, 0.075, 0.075]); for (const [x, y, r] of [[-0.86, 0.76, -0.25], [-0.76, 0.72, 0.1]]) part(g, 'box', CREAM, [x, y, 0.18], [0.09, 0.36, 0.03], [0, 0.5, r]);
  },
  live(body) {
    const add = (fn, x = 0, y = 0, z = 0) => { const m = baked(fn); m.position.set(x, y, z); body.add(m); return m; };
    const hat = add((q) => { part(q, 'cyl', CREAM, [0, 0.12, 0], [0.4, 0.3, 0.39]); for (let i = 0; i < 12; i++) { const a = i * PI / 6; part(q, DOT, CREAM2, [S(a) * 0.392, 0.12, Math.cos(a) * 0.382], [0.02, 0.14, 0.02]); } for (let i = 0; i < 7; i++) { const a = i * 0.8976; part(q, MID, i % 2 ? CREAM : '#f8eedb', [S(a) * 0.41, 0.47 + (i % 2) * 0.06, Math.cos(a) * 0.38], [0.3, 0.27, 0.29]); } part(q, 'ball', CREAM, [0, 0.6, 0], [0.46, 0.27, 0.44]); }, 0.03, 2.38, -0.08); hat.scale.set(1.16, 1, 1.12);
    const tail = add((q) => { part(q, taper(TAIL, 40, 0.28, 0.72), C, O, one); part(q, MID, C, TAIL.getPoint(1).toArray(), [0.085, 0.085, 0.085]); const N = 22; for (let i = 0; i < N; i++) { const k = i / (N - 1); const p = TAIL.getPointAt(k); const r = 0.28 * (1 - k * 0.72); const t = TAIL.getTangentAt(k); const up = new THREE.Vector3(-t.y, t.x, 0).normalize(); part(q, DOT, i % 2 ? YELLOW : FOLD, [p.x + up.x * r * -0.5, p.y + up.y * r * -0.5, p.z + r * 0.12], [r * 0.72, r * 0.72, r * 0.72]); if (i % 3 === 1 && k < 0.93) { const f = 1 - k * 0.45; part(q, 'cone', ORANGE, [p.x + up.x * (r + 0.06), p.y + up.y * (r + 0.06), p.z - 0.02], [0.08 * f, 0.22 * f, 0.05 * f], [0, 0, Math.atan2(-up.x, up.y)]); } } });
    for (let i = 0; i < 4; i++) tail.add(baked((q) => part(q, 'cone', ORANGE, [0, 1.15 - i * 0.2, -0.46 - S(i) * 0.08], [0.09, 0.2, 0.07], [-1.1, 0, 0])));
    const wings = [-1, 1].map((k) => { const w = add((q) => { part(q, WING, ORANGE, O, [k, 1, 1]); part(q, TUBE([[0, -0.02, 0.02], [k * 0.12, 0.33, 0.02], [k * 0.36, 0.5, 0.02], [k * 0.64, 0.57, 0.02]], 0.045, 14), DEEP, O, one); for (const [x, y] of [[0.74, 0.16], [0.5, -0.05]]) part(q, TUBE([[k * 0.22, 0.4, 0.03], [k * x * 0.75, (y + 0.42) / 2, 0.035], [k * x, y, 0.03]], 0.018, 8), '#c9602c', O, one); }, k * 0.32, 1.42, -0.34); w.scale.setScalar(1.15); return w; });
    const lips = add((q) => { part(q, new THREE.TorusGeometry(0.055, 0.038, 8, 16), '#ee9a3f', O, one); part(q, DOT, '#5a1a10', O, [0.045, 0.045, 0.02]); }, 0, 1.73, 0.9);
    // Fire: a wavy ribbon of glowing drops.
    const flame = Array.from({ length: 7 }, (_, i) => add((q) => { const r = 0.045 + i * 0.017; part(q, DOT, ['#ffa812', '#ff7a08'][i % 2], O, [r, r, r * 1.3], O, GLOW); })); const puff = add((q) => { for (const [x, y, r] of [[0, 0, 0.13], [0.12, 0.05, 0.09], [-0.1, 0.06, 0.1]]) part(q, MID, '#eee8f0', [x, y, 0], [r, r, r]); }); puff.visible = false;
    const brow = brows(body, { y: 2.44, z: 0.5, gap: 0.25, w: 0.22, h: 0.065, c: '#5a2a16' }); const lean = spring(120, 7); const hop = spring(170, 7); const wag = spring(60, 6); let tilt = -0.9; let up = 0; let fire = 0.4; let done = true; body.userData.parts = { hat, tail, left: wings[0], right: wings[1], lips }; const jaw = new THREE.Group(); jaw.position.set(0, 1.73, 0.86); jaw.rotation.x = 0.12; body.add(jaw); const say = mouth(jaw, { y: 0, z: 0, w: 0.2 }); let open = 0; // he blows, but he also laughs
    return (c, dt) => {
      const { t, mood: m } = c; const f = c.feel || FEEL.idle; const k = Math.min(1, dt * 10); const wild = m === 'panic' || m === 'fly' || m === 'cheer' || !!c.act?.tears || m === 'scram';
      // The gag: a deep breath, then a hiccup of fire that toasts the biscuit and lifts his hat.
      const g = m === 'idle' ? (t % 11) - 7.5 : -1; const breath = g > 0 && g < 0.9; const blast = g >= 0.9 && g < 1.7; if (g < 0) done = false; if (blast && !done) { done = true; c.boing(-3.6); }
      fire += ((breath ? 0 : blast ? 1.5 : m === 'idle' || m === 'smug' ? 0.42 + S(t * 3) * 0.08 : wild || m === 'throw' ? 1.2 : 0.15) - fire) * Math.min(1, dt * 12);
      flame.forEach((b, i) => { const q = (i + (t * 4) % 1) / 7; b.visible = fire > 0.2; b.position.set(-q * 0.68 * fire + S(t * 9 - i) * 0.03, 1.73 - q * 0.12 + S(t * 11 - i * 1.4) * 0.05 * (0.4 + q), 0.95 + q * 0.5 * fire); b.scale.setScalar(Math.max(0.05, S(Math.min(1, q + 0.12) * PI) * (0.6 + fire * 0.55))); });
      puff.visible = g > 1.7 && g < 3; if (puff.visible) { const q = (g - 1.7) / 1.3; puff.position.set(-0.4, 1.7 + q * 0.7, 1.1); puff.scale.setScalar(S(q * PI) * 1.1 + 0.02); }
      const talks = !!c.act; jaw.visible = talks; lips.visible = !talks; open += (f[0] - open) * k; if (talks) { fire *= 0.6; say(open); } lips.scale.setScalar(1 + fire * 0.3 + Math.max(0, f[0] - 0.8) * 1.2); tilt += ((f[1] > 0.5 ? f[1] : -0.95) - tilt) * k; up += (f[2] * 0.7 - up) * k; brow(tilt, up);
      hat.position.y = 2.38 + Math.max(0, hop((blast ? 0.22 : 0) + (wild ? 0.1 + S(t * 18) * 0.06 : 0) - c.sq * 0.3, dt)); hat.rotation.z = -0.07 + lean(-body.rotation.z * 1.3 + (wild ? S(t * 14) * 0.16 : 0), dt); hat.rotation.x = -0.06 + (breath ? -0.08 : 0);
      tail.rotation.y = wag(S(t * (wild ? 9 : m === 'run' ? 9 : 1.6)) * (wild ? 0.35 : 0.13), dt); const beat = c.flap ? S(t * 48) * 0.85 * c.flap : m === 'fly' || m === 'panic' ? S(t * 26) * 0.8 : m === 'run' || m === 'cheer' ? S(t * 12) * 0.45 : S(t * 2.2) * 0.14; wings.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (0.25 + beat); });
    };
  },
  prop(all) {
    // A baking tray with the best biscuit of the mountain, tilted so that everybody can admire it.
    const g = new THREE.Group(); g.rotation.x = 0.5; g.position.set(0, 0.02, 0.05); g.scale.setScalar(0.86); all.add(g);
    part(g, 'box', '#b9b2ae', [0, 0.2, 0.14], [0.86, 0.035, 0.6], O, METAL); for (const k of [-1, 1]) { part(g, 'cyl', '#d5cfca', [0, 0.235, 0.14 + k * 0.3], [0.03, 0.88, 0.03], [0, 0, PI / 2], METAL); part(g, 'cyl', '#d5cfca', [k * 0.43, 0.235, 0.14], [0.03, 0.6, 0.03], [PI / 2, 0, 0], METAL); }
    part(g, STAR, '#d58a3c', [0, 0.26, 0.14], [1.05, 1.05, 1], [-PI / 2, 0, 0]); for (const [x, z] of [[0, 0], [0.13, 0.02], [-0.12, 0.05], [0.06, -0.14], [-0.07, 0.17], [0.1, 0.17]]) part(g, DOT, '#4a2413', [x, 0.335, 0.14 + z], [0.036, 0.03, 0.036]);
  },
};
