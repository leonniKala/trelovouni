import { THREE, PI, one, part, baked, cheeks, mouth, brows, spring, FEEL } from './kit.js';

const SKIN = '#cb4a2c'; const DARK = '#7d2417'; const SHINE = '#e8805c'; const TWIST = '#9c3322'; const BLUE = '#2560c0'; const MUSTARD = '#ffc41f';
const TINY = new THREE.SphereGeometry(1, 6, 4); const O = [0, 0, 0]; const S = Math.sin;
const LATHE = (pts, seg = 24, from = PI, len = PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, from, len); // the seam is at the back
const ARC = (r, h, y, a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const v = a + ((b - a) * i) / n; return [Math.max(0, Math.cos(v) * r), y + S(v) * h]; });
const on = (r, a, y) => [S(a) * r, y, Math.cos(a) * r]; // a point around the body, angle 0 = front
const WIRE = (pts, r, n, k = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, k);
const grill = (g, r, a, b, y0, y1, c = DARK, w = 0.024) => { part(g, WIRE(Array.from({ length: 6 }, (_, i) => { const y = y0 + ((y1 - y0) * i) / 5; return on(r(y), a + ((b - a) * i) / 5, y); }), w, 7, 5), c, O, one); for (const [q, y] of [[a, y0], [b, y1]]) part(g, TINY, c, on(r(y), q, y), [w, w, w]); };
const bun = (y) => 0.45 + 0.24 * Math.max(0, S((PI * (y - 0.5)) / 1.02)) ** 0.55;
const dome = (y) => 0.432 * Math.sqrt(1 - (y / 0.36) ** 2);

export default {
  eyes: { y: 2.06, z: 0.37, gap: 0.19, r: 0.18, p: 0.6 }, arm: { c: '#c0452a', y: 1.42, x: 0.56, w: 0.115 }, leg: { c: '#c0452a', x: 0.24 }, pose: { r: [-0.3, 0.6, 0.6, 1.0], l: [-0.35, 1.1, 0.35, -1.8] }, upright: 1, shoe: BLUE, hop: 0.8, waddle: 0.2,
  body(g) {
    part(g, LATHE([...ARC(0.42, 0.38, 0.8, -PI / 2, 0), [0.42, 1], [0.405, 1.3], [0.42, 1.6], [0.43, 2], ...ARC(0.43, 0.43, 2.36, 0, PI / 2)]), SKIN, O, one);
    // The bun is an open coat: golden outside, soft lips along the opening.
    const E = 0.9; part(g, LATHE(Array.from({ length: 13 }, (_, i) => [bun(0.5 + i * 0.085), 0.5 + i * 0.085]), 24, E, PI * 2 - E * 2), '#e6a54e', O, one);
    for (const k of [-1, 1]) {
      const lip = Array.from({ length: 7 }, (_, i) => { const y = 0.6 + i * 0.137; return on(bun(y) - 0.09, k * E, y); }); part(g, WIRE(lip, 0.1, 12, 9), '#ffe8ba', O, one); for (const p of [lip[0], lip[6]]) part(g, 'ball', '#ffe8ba', p, [0.1, 0.1, 0.1]);
      grill(g, () => 0.426, k * 1.0, k * 1.75, 1.72, 1.9); grill(g, () => 0.43, k * 1.0, k * 1.75, 2.0, 2.18); grill(g, () => 0.43, k * 2.3, k * 3.0, 1.75, 1.95); grill(g, () => 0.43, k * 2.3, k * 3.0, 2.05, 2.25);
    }
    [[1.15, 1.2], [1.3, 0.85], [1.5, 1.08], [1.75, 0.76], [1.85, 1.28], [2.15, 1.02], [2.45, 1.3], [2.5, 0.78], [2.9, 1.08]].forEach(([a, y]) => { for (const k of [-1, 1]) part(g, TINY, '#fff6dc', on(bun(y) + 0.004, k * a, y), [0.028, 0.048, 0.016], [0, k * a, 0]); });
    // Lettuce frill: up one side of the opening, round the neck, down the other side.
    const leaf = []; for (let i = 0; i <= 12; i++) leaf.push(on(0.46, -0.74 + (i % 2 ? 0.08 : -0.06), 0.66 + i * 0.07)); for (let i = 1; i < 26; i++) leaf.push(on(i % 2 ? 0.55 : 0.46, -0.78 - (i * (PI * 2 - 1.56)) / 26, 1.53 + (i % 2 ? 0.05 : -0.01))); for (let i = 12; i >= 0; i--) leaf.push(on(0.46, 0.74 + (i % 2 ? -0.08 : 0.06), 0.66 + i * 0.07));
    part(g, WIRE(leaf, 0.06, 120, 6), '#57ab2f', O, one);
    const zig = Array.from({ length: 6 }, (_, n) => { const x = n % 2 ? 0.15 : -0.15; return [x, 0.62 + n * 0.108, Math.sqrt(0.176 - x * x) + 0.025]; }); part(g, WIRE(zig, 0.052, 60, 8), MUSTARD, O, one); part(g, 'ball', MUSTARD, zig[0], [0.065, 0.08, 0.055]); part(g, 'ball', MUSTARD, zig[5], [0.05, 0.05, 0.05]);
    cheeks(g, 1.8, 0.3, 0.31); grill(g, () => 0.422, -1.05, -0.95, 1.62, 1.7, SHINE, 0.02);
  },
  live(body) {
    // The top: two ball joints, so it bends like rubber without opening a gap.
    const low = baked((g) => part(g, LATHE([...ARC(0.433, 0.433, 0, -PI / 2, 0), ...ARC(0.433, 0.433, 0.14, 0, PI / 2)]), SKIN, O, one)); low.position.y = 2.36; body.add(low);
    const tip = baked((g) => {
      part(g, LATHE([...ARC(0.434, 0.434, 0, -PI / 2, 0), ...ARC(0.434, 0.36, 0, 0, PI / 2)]), SKIN, O, one);
      grill(g, dome, -0.85, -0.1, 0.09, 0.2); grill(g, dome, 0.1, 0.85, 0.1, 0.21); grill(g, dome, 1.4, 2.2, 0.08, 0.2); grill(g, dome, -2.2, -1.4, 0.08, 0.2); grill(g, dome, 2.7, 3.5, 0.08, 0.2);
      grill(g, dome, 0.45, 0.8, 0.27, 0.25, SHINE, 0.022);
      // Twisted skin tied with string, like the end of a sweet.
      const f = LATHE([[0.13, 0.32], [0.07, 0.38], [0.065, 0.42], [0.12, 0.49], [0.19, 0.56], [0.17, 0.57], [0.08, 0.5], [0, 0.48]], 30); const p = f.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const x = p.getX(i); const z = p.getZ(i); const k = 1 + Math.max(0, y - 0.42) * 1.6 * S(Math.atan2(x, z) * 6); p.setXYZ(i, x * k, y + (k - 1) * 0.12, z * k); } f.computeVertexNormals();
      part(g, f, TWIST, O, one); part(g, new THREE.TorusGeometry(0.075, 0.026, 8, 18), '#fff1d0', [0, 0.4, 0], one, [PI / 2, 0, 0]); part(g, WIRE([[0.06, 0.4, 0.05], [0.14, 0.42, 0.1], [0.2, 0.35, 0.13], [0.22, 0.29, 0.17]], 0.016, 10, 5), '#fff1d0', O, one);
      part(g, 'cyl', '#f0d9a8', [-0.265, 0.47, 0.02], [0.016, 0.44, 0.016], [0, 0, 0.3]); part(g, 'ball', '#e5333f', [-0.335, 0.69, 0.02], [0.035, 0.035, 0.035]);
    }); tip.position.y = 0.14; low.add(tip);
    const flag = baked((g) => { for (let i = 0; i < 5; i++) part(g, 'box', i % 2 ? '#ffffff' : BLUE, [-0.12, (i - 2) * 0.032, 0], [0.23, 0.032, 0.014]); }); flag.position.set(-0.3, 0.585, 0.02); flag.rotation.order = 'ZYX'; flag.rotation.z = 0.3; tip.add(flag);
    const tie = baked((g) => { for (const k of [-1, 1]) { part(g, 'cone', BLUE, [k * 0.14, 0, 0], [0.14, 0.26, 0.07], [0, 0, (k * PI) / 2]); part(g, 'ball', '#1f4f9e', [k * 0.265, 0, 0], [0.025, 0.14, 0.07]); for (const [x, y] of [[0.2, 0.05], [0.19, -0.05], [0.12, 0]]) part(g, TINY, '#ffffff', [k * x, y, 0.045 + (0.2 - x) * 0.05], [0.02, 0.02, 0.02]); } part(g, 'ball', '#1f4f9e', [0, 0, 0.02], [0.06, 0.075, 0.075]); }); tie.position.set(0, 1.34, 0.5); body.add(tie);
    const say = mouth(body, { y: 1.68, z: 0.42, w: 0.18 }); const brow = brows(body, { y: 2.34, z: 0.47, gap: 0.19, w: 0.15 });
    const drops = [-1, 1].map((k) => { const d = baked((g) => { part(g, 'ball', '#8fdcff', O, [0.06, 0.065, 0.06]); part(g, 'cone', '#8fdcff', [0, 0.075, 0], [0.05, 0.11, 0.05]); }); d.userData.k = k; d.position.y = 2.2; body.add(d); return d; });
    const blob = baked((g) => { part(g, 'ball', MUSTARD, O, [0.085, 0.1, 0.085]); part(g, 'cone', MUSTARD, [0, 0.11, 0], [0.06, 0.13, 0.06]); });
    const splat = baked((g) => { part(g, 'ball', MUSTARD, O, [0.085, 0.055, 0.04]); part(g, 'ball', MUSTARD, [-0.075, 0.015, 0], [0.035, 0.03, 0.025]); part(g, 'ball', MUSTARD, [0.07, -0.03, 0], [0.03, 0.04, 0.025]); }); splat.position.set(0, 1.82, 0.46);
    const tongue = baked((g) => { part(g, 'ball', '#ff8fa3', [0, 0.11, 0], [0.065, 0.125, 0.035]); part(g, 'box', '#e0637c', [0, 0.1, 0.034], [0.012, 0.13, 0.008]); }); tongue.position.set(0, 1.65, 0.5); blob.position.y = 2; body.add(blob, splat, tongue);
    const bz = spring(110, 5); const bx = spring(110, 5); const tall = spring(220, 7); const wave = spring(90, 4); const open = spring(260, 16); const tilt = spring(200, 14); const up = spring(200, 14); let turn = 0; body.userData.parts = { low, tip, flag, tie };
    return (c, dt) => {
      const m = c.mood; const t = c.t; const feel = c.feel || FEEL.idle; const fear = feel[1] >= 0.8 && m !== 'squeeze';
      // Gag: he is so full of mustard that he hiccups it out of his knot, gets it on the nose and licks it off.
      const q = m === 'idle' ? (t % 9) - 3 : -1; const gag = q > 0 && q < 2.8;
      let z = -0.26 + S(t * 1.7) * 0.06; let x = 0; let h = 1; let o = feel[0]; let w = feel[1]; let u = feel[2];
      switch (m) {
        case 'run': z += S(t * 9 - 0.8) * 0.4; break;
        case 'tiptoe': z += S(t * 5) * 0.15; x = -0.25; break;
        case 'panic': z = S(t * 21) * 0.5; x = -0.4; h = 1.12; break;
        case 'fly': z = S(t * 13) * 0.7; x = S(t * 9) * 0.35; h = 1.1; break;
        case 'sit': z = -0.6; x = 0.2; h = 0.85; break; // dizzy, the tip hangs
        case 'teeter': z += S(t * 4.3 - 1) * 0.5; x = -S(t * 6 - 0.6) * 0.5; break;
        case 'windup': x = -0.6; h = 0.9; break;
        case 'throw': x = 0.5; h = 1.15; break;
        case 'cheer': z = S(t * 12) * 0.45; h = 1 + S(t * 12) * 0.12; break;
        case 'scared': z = -0.1 + S(t * 50) * 0.06; x = -0.2; h = 0.85; break;
        case 'squeeze': h = 1.12 + S(t * 8) * 0.12; z = S(t * 8) * 0.2; break;
        case 'smug': z = -0.45 + S(t * 3) * 0.12; break;
      }
      if (gag) { if (q < 0.5) { h = 0.72 + S(t * 40) * 0.03; o = 0.1; u = 1; w = 0.8; } else if (q < 0.75) { h = 1.35; o = 1.2; u = 1; } else if (q < 1.3) { o = 0.5; u = 1; w = 0.5; } else if (q < 1.75) { o = 0.1; w = 0.6; } else { o = 0.9; u = 0.6; } }
      z = THREE.MathUtils.clamp(bz(z - body.rotation.z * 1.3 + c.po[0] * 0.2, dt), -0.9, 0.9); x = THREE.MathUtils.clamp(bx(x - body.rotation.x * 0.7, dt), -0.8, 0.5); h = THREE.MathUtils.clamp(tall(h - c.sq * 0.5, dt), 0.65, 1.4);
      low.rotation.set(x * 0.42, 0, z * 0.42); tip.rotation.set(x * 0.58, 0, z * 0.58); const fat = 1 / Math.sqrt(h); tip.scale.set(0.5 + fat * 0.5, h, 0.5 + fat * 0.5);
      flag.rotation.y = wave(S(t * (fear || m === 'run' || m === 'cheer' ? 17 : 4)) * 0.4 - z * 0.8, dt);
      say(Math.max(0, open(o, dt))); brow(tilt(w, dt), up(u, dt));
      if (m === 'cheer') turn += dt * 15; else { turn %= PI; turn -= turn * Math.min(1, dt * 8); }
      tie.rotation.z = turn + (m === 'cheer' ? 0 : fear ? S(t * 38) * 0.16 : m === 'run' ? S(t * 9) * 0.22 : S(t * 2.3) * 0.05); tie.scale.x = gag && q > 0.5 && q < 0.8 ? 1.3 : 1;
      for (const d of drops) { const k = d.userData.k; d.visible = fear; if (!fear) continue; const p = (t * 1.6 + (k > 0 ? 0.5 : 0)) % 1; d.position.set(k * (0.46 + p * 0.5), 2.2 + p * 1.1 - p * p * 1.3, 0.12); d.rotation.z = k * (p * 2.6 - 0.9); d.scale.setScalar(Math.min(1, (1 - p) * 3) * 1.15); }
      blob.visible = gag && q >= 0.5 && q < 1.3; if (blob.visible) { const p = (q - 0.5) / 0.8; blob.position.set(0.12 * (1 - p), 3 - 1.18 * p + 2.4 * p * (1 - p), 0.64 * Math.min(1, p * 1.5) - 0.12 * p); blob.rotation.x = p < 0.4 ? PI : 0; }
      splat.visible = gag && q >= 1.3 && q < 2.3; if (splat.visible) splat.scale.set(q < 1.4 ? 1.35 : 1, q < 2 ? 1 : Math.max(0.05, (2.3 - q) / 0.3), 1);
      tongue.visible = gag && q > 1.75 && q < 2.45; if (tongue.visible) { tongue.scale.y = Math.max(0.05, S(((q - 1.75) / 0.7) * PI)); tongue.rotation.z = S(q * 22) * 0.35; }
    };
  },
  prop(g) {
    part(g, LATHE([[0, -0.14], [0.13, -0.14], [0.15, -0.11], [0.15, 0.02], [0.135, 0.09], [0.15, 0.16], [0.15, 0.27], [0.12, 0.33], [0.07, 0.36], [0, 0.37]], 20), MUSTARD, [0, 0, 0.12], one);
    part(g, 'cyl', '#e5333f', [0, 0.37, 0.12], [0.085, 0.05, 0.085]); part(g, 'cone', '#e5333f', [0, 0.48, 0.12], [0.06, 0.2, 0.06]); part(g, 'ball', MUSTARD, [0.01, 0.575, 0.12], [0.03, 0.035, 0.03]);
    part(g, 'cyl', '#ffffff', [0, 0.09, 0.12], [0.153, 0.15, 0.153]); part(g, 'ball', '#dd5a3c', [0, 0.09, 0.27], [0.075, 0.03, 0.02], [0, 0, 0.4]); part(g, new THREE.TorusGeometry(0.146, 0.014, 5, 18), '#e8a800', [0, -0.1, 0.12], one, [PI / 2, 0, 0]);
  },
};
