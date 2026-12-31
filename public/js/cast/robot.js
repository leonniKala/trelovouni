import { THREE, PI, one, METAL, part as kitPart, baked, mouth, brows, spring, FEEL, TUBE, GLOW, INK } from './kit.js';

const TEAL = '#1f9d90'; const DEEP = '#157a70'; const ORANGE = '#ee7a26'; const STEEL = '#aeb5bf'; const IRON = '#7f8894'; const LIGHT = '#cfd6de';
const STEELS = new Set(['#aeb5bf', '#7f8894', '#cfd6de']); const part = (g, geo, c, p, s, r, e) => kitPart(g, geo, c, p, s, r, e || (STEELS.has(c) ? METAL : undefined)); // tin shines
const TINY = new THREE.SphereGeometry(1, 6, 4); const MID = new THREE.SphereGeometry(1, 12, 8); const O = [0, 0, 0]; const S = Math.sin; const FLAT = 0.93; // the can is a little flatter from front to back
const LATHE = (pts, seg = 30, from = PI, len = PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, from, len); // the seam is at the back
const HOOP = (r, t) => new THREE.TorusGeometry(r, t, 6, 24); const RING = (r, t) => new THREE.TorusGeometry(r, t, 5, 11);
const on = (r, a, y) => [S(a) * r, y, Math.cos(a) * r * FLAT]; // a point around the can, angle 0 = front
const frame = (g, p, a, fn) => { const f = new THREE.Group(); f.position.set(...p); f.rotation.y = a; g.add(f); fn(f); };
const rivet = (g, p, r = 0.026) => part(g, TINY, LIGHT, p, [r, r, r]);
const DIAL = [0.28, 1.13, 0.455]; const DIAL_A = 0.5;

export default {
  eyes: { y: 1.9, z: 0.5, gap: 0.26, r: 0.21, p: 0.6 }, pose: { r: [-0.3, 0.55, 0.5, 1.5], l: [-0.3, 0.6, 0.4, 1.95] }, upright: 1, arm: { c: IRON, y: 1.45, x: 0.63, ring: ORANGE }, leg: { c: IRON, x: 0.2 }, shoe: INK, hop: 0.1, waddle: 0.12, wheel: 0.5,
  body(g) {
    // The tin: pressed ribs low down, a dent on one side.
    const pts = [[0.4, 0.93]]; for (let i = 0; i <= 19; i++) { const y = i < 16 ? 0.94 + i * 0.02675 : 1.341 + (i - 15) * 0.21475; pts.push([0.56 + (y > 1.0 && y < 1.32 ? S((y - 1) * (PI * 2) / 0.107) * 0.011 : 0), y]); }
    const can = LATHE(pts, 28); const p = can.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); const z = p.getZ(i); const a = Math.atan2(x, z); const k = 1 - 0.13 * Math.exp(-(((a + 1.2) / 0.28) ** 2) - ((p.getY(i) - 1.14) / 0.1) ** 2); p.setXYZ(i, x * k, p.getY(i), z * k); } can.computeVertexNormals(); part(g, can, TEAL, O, [1, 1, FLAT]);
    for (const y of [0.96, 2.18]) { part(g, HOOP(0.565, 0.05), ORANGE, [0, y, 0], [1, FLAT, 1.1], [PI / 2, 0, 0]); for (let i = 0; i < 9; i++) rivet(g, on(0.615, (i + 0.5) * PI / 4.5, y)); }
    part(g, 'cyl', '#0e3f3c', [0, 2.2, 0], [0.54, 0.1, 0.5]); part(g, 'cyl', DEEP, [0, 0.95, 0], [0.5, 0.05, 0.46]);
    // Old paper label: he used to hold tomatoes.
    part(g, LATHE([[0.567, 1.36], [0.567, 2.02]], 18, 1.2, 3.2), '#fff1d0', O, [1, 1, FLAT]); for (const y of [1.42, 1.96]) part(g, LATHE([[0.571, y - 0.03], [0.571, y + 0.03]], 18, 1.2, 3.2), '#e5533f', O, [1, 1, FLAT]);
    part(g, 'cyl', '#fff1d0', on(0.585, 1.2, 1.69), [0.028, 0.66, 0.028], [0, 0, 0.04]); frame(g, on(0.57, 2.3, 1.68), 2.35, (f) => { part(f, MID, '#e5333f', O, [0.17, 0.15, 0.04]); for (let i = -1; i < 2; i++) part(f, TINY, '#4fa83d', [i * 0.06, 0.13, 0.03], [0.06, 0.025, 0.02], [0, 0, i * -0.6]); part(f, TINY, '#ff9a8a', [-0.07, 0.05, 0.035], [0.035, 0.025, 0.012]); });
    // Sticking plaster beside the mouth, a riveted patch at the back.
    frame(g, on(0.565, -0.86, 1.4), -0.86, (f) => { for (const k of [-1, 1]) part(f, 'box', '#f3c49a', [0, 0, 0.008 + k * 0.004], [0.27, 0.085, 0.03], [0, 0, k * 0.7]); part(f, 'box', '#fbe3cc', [0, 0, 0.02], [0.08, 0.08, 0.03], [0, 0, 0.785]); });
    frame(g, on(0.56, -2.35, 1.4), -2.35, (f) => { part(f, 'box', '#ffd23f', O, [0.3, 0.26, 0.05], [0, 0, 0.12]); for (const x of [-1, 1]) for (const y of [-1, 1]) rivet(f, [x * 0.11, y * 0.09, 0.028]); });
    for (const k of [-1, 1]) {
      // Goggles that do not match, shoulders, fork with shock absorbers.
      part(g, 'cyl', IRON, [k * 0.26, 1.9, 0.35], [0.25, 0.3, 0.25], [PI / 2, 0, 0]); part(g, HOOP(0.252, 0.04), k > 0 ? ORANGE : LIGHT, [k * 0.26, 1.9, 0.5], one);
      part(g, 'cyl', ORANGE, [k * 0.58, 1.45, 0], [0.15, 0.1, 0.15], [0, 0, PI / 2]); part(g, RING(0.12, 0.03), LIGHT, [k * 0.635, 1.45, 0], one, [0, PI / 2, 0]);
      part(g, 'box', IRON, [k * 0.29, 0.68, 0], [0.08, 0.5, 0.15]); part(g, 'cyl', IRON, [k * 0.29, 0.48, 0], [0.13, 0.09, 0.13], [0, 0, PI / 2]); part(g, 'ball', '#ffd23f', [k * 0.34, 0.48, 0], [0.05, 0.07, 0.07]); for (let i = 0; i < 2; i++) part(g, RING(0.105, 0.032), ORANGE, [k * 0.29, 0.7 + i * 0.12, 0], one, [PI / 2, 0, 0]);
    }
    // Mouth plate, lamps, pressure gauge.
    part(g, 'cyl', '#f1f0ee', [0, 1.45, 0.48], [0.33, 0.12, 0.23], [PI / 2, 0, 0]); for (const k of [-1, 1]) for (const o of [0, 0.06]) part(g, 'box', '#e5533f', on(0.572, k * (0.66 + o), 1.66), [0.022, 0.085, 0.02], [0, k * 0.7, -0.35]); for (const k of [-1, 1]) part(g, TINY, IRON, [k * 0.285, 1.45, 0.54], [0.022, 0.022, 0.018]);
    [[-0.36, '#ff4f6e'], [-0.19, '#ffe066']].forEach(([x, c]) => { const z = 0.52 * Math.sqrt(1 - (x / 0.56) ** 2); part(g, 'cyl', LIGHT, [x, 1.13, z], [0.075, 0.06, 0.075], [PI / 2, 0, x * -1.5]); part(g, 'ball', c, [x * 1.04, 1.13, z + 0.03], [0.055, 0.055, 0.045], O, GLOW); });
    frame(g, DIAL, DIAL_A, (f) => { part(f, 'cyl', '#ffffff', O, [0.115, 0.08, 0.115], [PI / 2, 0, 0]); part(f, new THREE.TorusGeometry(0.115, 0.024, 5, 16), ORANGE, [0, 0, 0.035], one); for (let i = 0; i < 5; i++) { const a = -1.2 + i * 0.6; part(f, 'box', i > 3 ? '#e5333f' : INK, [S(-a) * -0.078, Math.cos(a) * 0.078, 0.042], [0.014, 0.03, 0.008], [0, 0, -a]); } });
    // Exhaust pipe behind the shoulder.
    part(g, TUBE([[0.34, 1.16, -0.36], [0.4, 1.2, -0.58], [0.42, 1.4, -0.64], [0.42, 2.0, -0.66], [0.47, 2.3, -0.72]], 0.06, 10), IRON, O, one); part(g, RING(0.065, 0.028), ORANGE, [0.47, 2.3, -0.72], one, [PI / 2 - 0.2, 0, 0]); part(g, 'cyl', INK, [0.47, 2.305, -0.72], [0.05, 0.03, 0.05]); part(g, 'box', LIGHT, [0.42, 1.75, -0.53], [0.16, 0.06, 0.26]);
  },
  live(body) {
    // The colander is a lid with its hinge on the left.
    const X = 0.52; const lid = baked((g) => {
      const arc = Array.from({ length: 8 }, (_, i) => [Math.cos(i * 0.2) * 0.57, S(i * 0.2) * 0.4]); part(g, LATHE(arc, 28), STEEL, [X, 0, 0], [1, 1, FLAT]); part(g, LATHE(arc.map(([r, y]) => [r - 0.015, y - 0.01]).reverse(), 16), IRON, [X, 0, 0], [1, 1, FLAT]);
      part(g, HOOP(0.585, 0.035), LIGHT, [X, 0, 0], [1, FLAT, 1], [PI / 2, 0, 0]); for (const [v, n] of [[0.42, 11], [0.82, 7]]) for (let i = 0; i < n; i++) { const q = on(Math.cos(v) * 0.565, (i / n) * PI * 2, S(v) * 0.397); q[0] += X; part(g, TINY, '#3d465c', q, [0.036, 0.036, 0.036]); }
      for (const k of [-1, 1]) part(g, new THREE.TorusGeometry(0.12, 0.028, 5, 8, PI), ORANGE, [X + k * 0.59, 0.02, 0], one, [PI / 2, 0, -k * PI / 2]);
      part(g, 'cyl', LIGHT, [X, 0.4, 0], [0.17, 0.05, 0.17]);
    }); lid.position.set(-X, 2.24, 0); body.add(lid);
    const coil = baked((g) => { part(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 26 }, (_, n) => new THREE.Vector3(Math.cos(n * 1.2) * 0.085, n * 0.0115, S(n * 1.2) * 0.085))), 66, 0.019, 4), IRON, O, one); part(g, 'cyl', ORANGE, [0, 0.3, 0], [0.085, 0.07, 0.085]); }); coil.position.set(X, 0.42, 0); lid.add(coil);
    const bulbs = ['#ffc93a', '#ff4040', '#6df06a', '#7cc8ff'].map((c) => { const b = baked((g) => part(g, MID, c, [0, 0.42, 0], [0.13, 0.145, 0.13], O, GLOW)); coil.add(b); return b; });
    const toast = baked((g) => { part(g, 'box', '#b5713a', [0, -0.03, 0], [0.36, 0.34, 0.09]); part(g, 'box', '#f7d794', [0, -0.03, 0], [0.3, 0.28, 0.1]); for (const k of [-1, 1]) { part(g, 'cyl', '#b5713a', [k * 0.1, 0.13, 0], [0.105, 0.09, 0.09], [PI / 2, 0, 0]); part(g, 'cyl', '#f7d794', [k * 0.09, 0.115, 0], [0.08, 0.1, 0.07], [PI / 2, 0, 0]); } part(g, 'box', '#fff07a', [0.02, 0.02, 0.055], [0.12, 0.1, 0.03], [0, 0, 0.3]); }); body.add(toast);
    const shut = [-1, 1].map((s) => { const l = baked((g) => part(g, new THREE.SphereGeometry(0.243, 16, 7, 0, PI * 2, 0, PI / 2), DEEP, O, one)); l.position.set(s * 0.26, 1.9, 0.5); l.userData.s = s; body.add(l); return l; });
    const say = mouth(body, { y: 1.47, z: 0.56, w: 0.22 }); const brow = brows(body, { y: 2.23, z: 0.61, gap: 0.26, w: 0.15, h: 0.045 });
    const needle = baked((g) => { part(g, 'box', '#e5333f', [0, 0.035, 0], [0.018, 0.09, 0.012]); part(g, 'ball', INK, O, [0.022, 0.022, 0.016]); }); needle.position.set(DIAL[0] + S(DIAL_A) * 0.052, DIAL[1], DIAL[2] + Math.cos(DIAL_A) * 0.052); body.add(needle);
    const key = baked((g) => { part(g, 'cyl', LIGHT, [0, 0, -0.1], [0.035, 0.24, 0.035], [PI / 2, 0, 0]); for (const k of [-1, 1]) part(g, RING(0.1, 0.035), '#ffd23f', [k * 0.12, 0, -0.23], one); part(g, 'ball', '#ffd23f', [0, 0, -0.23], [0.05, 0.05, 0.05]); }); key.position.set(0, 1.68, -0.52); body.add(key);
    const puffs = [0, 0.5].map((o) => { const b = baked((g) => { part(g, 'ball', '#ffffff', O, [0.119, 0.11, 0.11]); part(g, TINY, '#eef3f8', [0.1, 0.03, 0], [0.08, 0.08, 0.08]); part(g, TINY, '#eef3f8', [-0.09, -0.02, 0.03], [0.09, 0.08, 0.08]); }); b.userData.o = o; b.position.y = 2.3; body.add(b); return b; });
    const hinge = spring(170, 10); const hop = spring(240, 9); const bread = spring(150, 9); const ax = spring(130, 3.5); const az = spring(130, 3.5); const long = spring(260, 5); const press = spring(90, 7); const open = spring(300, 18); const tilt = spring(220, 15); const up = spring(220, 15); const blind = spring(240, 18); body.userData.parts = { lid, coil, toast, key, needle };
    return (c, dt) => {
      const m = c.mood; const t = c.t; const feel = c.feel || FEEL.idle;
      // Gag: he rattles, the colander flips open and out jumps a slice of toast.
      const q = m === 'idle' ? (t % 9) - 2.8 : -1; const gag = q > 0 && q < 2.4; const cook = gag && q < 0.6; const pop = gag && q >= 0.6 && q < 1.9;
      let lift = 0.03; let jump = 0; let rise = 1.95; let sx = 0; let sz = S(t * 1.7) * 0.08; let bar = 0.35 + S(t * 1.3) * 0.08; let lids = -0.8; let lamp = 0; let wind = 1.2; let smoke = false; let o = feel[0]; let w = feel[1]; let u = feel[2];
      switch (m) {
        case 'run': jump = Math.abs(S(t * 9)) * 0.06; sx = -0.3; sz = S(t * 9) * 0.3; bar = 0.7; lids = -0.95; wind = 9; smoke = true; break;
        case 'tiptoe': sx = -0.2; bar = 0.2; lids = -1.3; wind = 0.6; lamp = 3; break;
        case 'panic': lift = 0.25 + S(t * 24) * 0.25; sz = S(t * 17) * 0.6; bar = 1; lids = -1.5; lamp = t % 0.3 < 0.15 ? 1 : 0; wind = 22; smoke = true; break;
        case 'fly': lift = 0.45 + S(t * 13) * 0.3; jump = 0.1; sz = S(t * 11) * 0.8; sx = S(t * 8) * 0.5; bar = 0.95; lids = -1.5; lamp = 1; wind = 16; smoke = true; break;
        case 'sit': lift = 0.3; sz = 0.6; sx = S(t * 5) * 0.4; bar = 0.05; lids = -1.2; lamp = t % 0.8 < 0.4 ? 0 : 3; wind = 0; break;
        case 'teeter': jump = 0.05; sz = S(t * 4.3 - 1) * 0.6; sx = -S(t * 6 - 0.6) * 0.6; bar = 0.8; lids = -1.5; lamp = t % 0.5 < 0.25 ? 1 : 0; wind = 5; break;
        case 'windup': sx = -0.5; bar = 1; lids = -0.45; lamp = 1; wind = -14; smoke = true; break;
        case 'throw': sx = 0.8; jump = 0.12; bar = 0.9; lids = -0.6; lamp = 1; wind = 20; break;
        case 'cheer': lift = 1.15; rise = 2.2 + Math.abs(S(t * 6)) * 0.65; sz = S(t * 12) * 0.4; bar = 0.75; lids = -1.1; lamp = 2; wind = 10; break;
        case 'scared': jump = Math.abs(S(t * 40)) * 0.03; sz = S(t * 45) * 0.15; bar = 0.1; lids = -1.5; lamp = 3; wind = 0; break;
        case 'squeeze': lift = 0.2 + S(t * 8) * 0.17; jump = 0.05; sz = S(t * 8) * 0.3; bar = 1; lids = -1.3; lamp = 1; wind = 0; smoke = true; break;
        case 'smug': sz = -0.25; sx = -0.15; bar = 0.5; lids = -0.3; lamp = 2; wind = 2; break;
      }
      if (cook) { jump = Math.abs(S(t * 32)) * 0.05; bar = 0.4 + q; o = 0.12; u = 0.6; lids = -0.5; lamp = t % 0.2 < 0.1 ? 1 : 0; wind = 14; } else if (pop) { lift = 1.15; rise = q < 1.4 ? 2.85 : 2; o = 1.1; u = 1; lids = -1.3; lamp = 2; bar = 0; } else if (gag) { o = 0.6; u = 0.5; }
      // Lid, toast and jump
      const h = THREE.MathUtils.clamp(hinge(lift, dt), 0, 1.35); lid.rotation.z = h; lid.position.y = 2.22 + THREE.MathUtils.clamp(hop(jump + c.sq * 0.35, dt), 0, 0.3);
      toast.position.set(0.24, THREE.MathUtils.clamp(bread(rise, dt), 1.9, 2.95), 0); toast.rotation.z = -0.12 + S(t * 9) * 0.05; toast.visible = h > 0.3 && (pop || m === 'cheer' || (gag && toast.position.y > 2));
      // Antenna on its spring
      coil.rotation.x = THREE.MathUtils.clamp(ax(sx - body.rotation.x * 0.8, dt), -0.9, 0.9); coil.rotation.z = THREE.MathUtils.clamp(az(sz - h * 0.6 - body.rotation.z * 1.5 + c.po[0] * 0.25, dt), -1, 1); coil.scale.y = THREE.MathUtils.clamp(1 + long(-c.sq * 0.8 + jump, dt), 0.6, 1.5);
      for (let i = 0; i < bulbs.length; i++) bulbs[i].visible = i === lamp;
      // Face: shutters close for a blink, hang low when he is smug, slant when he is angry.
      say(Math.max(0, open(o, dt))); brow(tilt(w, dt), up(u, dt)); const l = blind(c.lidTo ?? lids, dt); const shutNow = c.blink < 0 && c.eye < 1.2;
      for (const e of shut) { e.rotation.x = shutNow ? 0.9 : l; e.rotation.z = -e.userData.s * w * 0.3; e.scale.setScalar(c.eye); }
      const b = THREE.MathUtils.clamp(press(bar, dt), 0, 1.05); needle.rotation.set(0, DIAL_A, 1.2 - b * 2.4 + S(t * 47) * (0.03 + b * 0.09)); key.rotation.z -= wind * dt;
      // Smoke from the exhaust, steam from the open tin
      const steam = pop || m === 'cheer'; for (const f of puffs) { f.visible = smoke || steam; if (!f.visible) continue; const p = (t * 1.5 + f.userData.o) % 1; if (steam) f.position.set(0.1 + S(p * 5 + f.userData.o * 6) * 0.1, 2.35 + p * 0.8, 0.22); else f.position.set(0.49 + p * 0.12, 2.36 + p * 0.55, -0.74 - p * 0.35); f.scale.setScalar(0.15 + S(p * PI) * 0.95); }
    };
  },
  prop(g) {
    part(g, 'cyl', '#aeb5bf', [0, 0.14, 0.12], [0.065, 0.56, 0.05]); part(g, 'cyl', ORANGE, [0, 0.06, 0.12], [0.068, 0.26, 0.055]); for (const y of [-0.02, 0.14]) part(g, RING(0.066, 0.012), '#c95f1c', [0, y, 0.12], [1, 0.82, 1], [PI / 2, 0, 0]);
    part(g, new THREE.TorusGeometry(0.13, 0.055, 6, 12, PI * 1.45), LIGHT, [0, 0.53, 0.12], one, [0, 0, PI * 0.775]); part(g, RING(0.075, 0.035), LIGHT, [0, -0.19, 0.12], one);
  },
};
