import { THREE, PI, one, METAL, part as kitPart, baked, mouth, brows, spring, FEEL } from './kit.js';

// Shared by the two grandparents: lighter shapes, because they have many small details.
const BALLS = [[0.47, 20, 11], [0.35, 18, 10], [0.2, 12, 7], [0.1, 8, 5], [0.045, 7, 4], [0, 6, 3]].map(([min, a, b]) => [min, new THREE.SphereGeometry(1, a, b)]); const ROD = new THREE.CylinderGeometry(1, 1, 1, 8);
export const part = (g, geo, c, p, s, ...rest) => kitPart(g, geo === 'ball' ? BALLS.find(([min]) => Math.max(...s) >= min)[1] : geo === 'cyl' && s[0] < 0.1 ? ROD : geo, c, p, s, ...rest);
const TORUS = (r, t) => new THREE.TorusGeometry(r, t, 5, 18);
const HALF = (r) => new THREE.SphereGeometry(r, 12, 5, 0, PI * 2, 0, PI / 2);
export const TUBE = (points, r, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), n, r, 5);
// A round shape from its outline [[radius, height], ...]; from/size cut out a slice (0 = front), waves make pleats that fade towards the front and the top.
export function lathe(outline, { n = 32, from = PI, size = PI * 2, waves = 0, amp = 0 } = {}) {
  const g = new THREE.LatheGeometry(outline.map(([r, y]) => new THREE.Vector2(r, y)), n, from, size);
  if (waves) {
    const p = g.attributes.position; const lo = outline[0][1]; const hi = outline[outline.length - 1][1];
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)); const k = 1 + amp * Math.cos(a * waves) * (1 - Math.cos(a)) / 2 * (hi - p.getY(i)) / (hi - lo); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals();
  }
  return g;
}
// The same outline, a little fatter: for things sewn on top of it.
export const fatter = (outline, d) => outline.map(([r, y]) => [r + d, y]);
// Real eyelids that also blink. Returns step(c, dt, angle): -1.2 wide open, 0 half closed, 1 shut.
export function lids(parent, { y, z, gap, r }, colour, rim, lashes) {
  const R = r * 1.17; let a = -0.6;
  const l = [-1, 1].map((s) => {
    const m = baked((q) => {
      part(q, HALF(R), colour, [0, 0, 0], one); part(q, new THREE.TorusGeometry(R, 0.016, 4, 16), rim, [0, 0, 0], one, [PI / 2, 0, 0]);
      if (lashes) for (const f of [0.35, 0.7, 1.05]) part(q, 'cone', rim, [s * Math.sin(f) * (R + 0.03), 0.015, Math.cos(f) * (R + 0.03)], [0.017, 0.085, 0.017], [PI / 2 - 0.5, 0, -s * f]);
    });
    m.position.set(s * gap, y, z); parent.add(m); return m;
  });
  return (c, dt, want) => { const angle = c.lidTo ?? want; const shut = c.blink < 0.06 && c.eye < 1.2; a += ((shut ? 1 : angle) - a) * Math.min(1, dt * (shut ? 40 : 14)); for (const m of l) { m.rotation.x = a; m.scale.setScalar(Math.max(0.8, c.eye)); } };
}
// Slides softly from one FEEL to the next. Returns step(mood, dt) -> [open, tilt, up], always the same array.
export function feelings() { const f = [0.78, 0, 0.12]; return (mood, dt, now) => { const to = now || FEEL[mood] || FEEL.idle; const k = Math.min(1, dt * 13); for (let i = 0; i < 3; i++) f[i] += (to[i] - f[i]) * k; return f; }; }

const SKIN = '#f3bd96'; const DRESS = '#7e46b4'; const DARK = '#5d2f8c'; const CREAM = '#fff3dc'; const PINK = '#ff7fae'; const GOLD = '#ffc93c'; const HAIR = '#e9e6f2'; const SHADE = '#c6c0d8';
const EYES = { y: 2.02, z: 0.42, gap: 0.2, r: 0.155, p: 0.64 };
const WAIST = 1.0; const SKIRT = [[0.79, -0.7], [0.765, -0.62], [0.68, -0.4], [0.58, -0.18], [0.5, 0]]; // heights from the waist
const skirtAt = (y) => { for (let i = 1; i < SKIRT.length; i++) if (y <= SKIRT[i][1]) { const [r0, y0] = SKIRT[i - 1]; const [r1, y1] = SKIRT[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return 0.5; };
const cut = (lo, hi, d) => [[skirtAt(lo) + d, lo], [skirtAt((lo + hi) / 2) + d, (lo + hi) / 2], [skirtAt(hi) + d, hi]];
const CURL = new THREE.TorusGeometry(1, 0.24, 4, 10, 5);
// How far the lids are open, how much the glasses slip.
const LID = { idle: -0.7, run: -0.6, windup: -0.3, throw: -0.35, cheer: -0.5, smug: -0.05 };
const SLIP = { run: 0.25, panic: 0.6, fly: 0.35, sit: 0.9, teeter: 0.5, throw: 0.6, scared: 0.5, smug: 0.75 };

export default {
  eyes: EYES, arm: { c: DRESS, y: 1.36, x: 0.5, w: 0.125 }, leg: { c: '#4f2f74', x: 0.22, w: 0.15 }, shoe: '#4f2f74', glove: ['fist', 'open'], pose: { r: [-0.1, 0.42, 0.35, -0.2], l: [-0.2, 0.62, 0.35, 1.25] }, upright: 1, hop: 0.4, waddle: 0.2,
  body(g) {
    // Dress top, the bib of the apron, puffed sleeves with a cuff, a lace collar.
    part(g, 'ball', DRESS, [0, 1.12, 0], [0.54, 0.42, 0.47]); part(g, 'ball', DRESS, [0, 1.22, 0.16], [0.44, 0.26, 0.34]); part(g, 'ball', CREAM, [0, 1.2, 0.2], [0.38, 0.27, 0.335]);
    for (const k of [-1, 1]) {
      part(g, 'ball', '#9560c6', [k * 0.48, 1.37, 0], [0.18, 0.17, 0.18]); part(g, TUBE([[k * 0.25, 1.33, 0.41], [k * 0.31, 1.46, 0.27], [k * 0.3, 1.52, 0], [k * 0.2, 1.4, -0.36], [k * 0.12, 1.05, -0.47]], 0.035, 12), CREAM, [0, 0, 0], one);
      for (const [y, r] of [[1.1, 0.03], [1.24, 0.03]]) part(g, 'ball', PINK, [k * 0.13, y, 0.51], [r, r, 0.03]);
    }
    for (let i = 0; i < 10; i++) { const a = (i + 0.5) * PI / 5; part(g, 'ball', '#ffffff', [Math.sin(a) * 0.35, 1.49, Math.cos(a) * 0.33], [0.125, 0.045, 0.12]); }
    // The bow of the apron at the back.
    for (const k of [-1, 1]) { part(g, 'ball', CREAM, [k * 0.17, 1.03, -0.52], [0.17, 0.11, 0.07], [0, 0, k * 0.35]); part(g, 'ball', CREAM, [k * 0.1, 0.84, -0.6], [0.06, 0.2, 0.04], [0.25, 0, k * 0.3]); } part(g, 'ball', PINK, [0, 1.02, -0.56], [0.07, 0.07, 0.06]);
    // Head: soft jowls, a small chin, a round nose.
    part(g, 'ball', SKIN, [0, 1.96, 0.04], [0.52, 0.47, 0.46]); part(g, 'ball', SKIN, [0, 1.8, 0.08], [0.5, 0.34, 0.42]); part(g, 'ball', SKIN, [0, 1.55, 0.3], [0.16, 0.1, 0.14]);
    part(g, 'ball', '#f2a58c', [0, 1.86, 0.53], [0.12, 0.105, 0.115]); part(g, 'ball', '#ffd3c2', [-0.035, 1.91, 0.62], [0.035, 0.022, 0.02]);
    // Hair: a big cap at the back and fat curls all around the face.
    part(g, 'ball', HAIR, [0, 2.1, -0.1], [0.57, 0.46, 0.48]); part(g, 'ball', HAIR, [0, 2.42, 0.25], [0.2, 0.13, 0.17]);
    for (const k of [-1, 1]) {
      for (const [x, y, z, a, b, d, dark] of [[0.24, 2.37, 0.23, 0.19, 0.13, 0.16], [0.43, 2.22, 0.15, 0.14, 0.17, 0.18, 1], [0.54, 2.0, 0, 0.11, 0.17, 0.18], [0.5, 1.79, -0.05, 0.11, 0.13, 0.14, 1], [0.34, 1.72, -0.3, 0.17, 0.15, 0.16]]) part(g, 'ball', dark ? '#d9d4e6' : HAIR, [k * x, y, z], [a, b, d]);
      part(g, CURL, SHADE, [k * 0.46, 2.23, 0.3], [0.06, 0.065, 0.06], [0, k * 0.5, 0]); part(g, CURL, SHADE, [k * 0.635, 2.0, 0.03], [0.065, 0.075, 0.06], [0, k * 1.4, 0]); part(g, CURL, SHADE, [k * 0.08, 2.44, 0.4], [0.05, 0.05, 0.05], [-0.3, 0, 0]);
      part(g, 'ball', GOLD, [k * 0.53, 1.68, 0.05], [0.03, 0.03, 0.03]); part(g, 'ball', '#ffffff', [k * 0.53, 1.62, 0.05], [0.055, 0.055, 0.055]);
      for (const y of [1.99, 2.05]) part(g, 'ball', '#dba37f', [k * 0.45, y, 0.27], [0.05, 0.01, 0.012], [0, k * 0.9, k * (y - 2.02) * 6]);
    }
  },
  live(body) {
    const add = (x, y, z, fn) => { const m = baked(fn); m.position.set(x, y, z); body.add(m); return m; };
    // The skirt hangs from the waist and swings.
    const skirt = add(0, WAIST, 0, (q) => {
      const flat = [1, 1, 0.92];
      part(q, lathe(SKIRT, { n: 44, waves: 11, amp: 0.07 }), DRESS, [0, 0, 0], flat); part(q, lathe(cut(-0.69, -0.63, 0.012), { n: 44, waves: 11, amp: 0.07 }), DARK, [0, 0, 0], flat); part(q, lathe([[0.7, -0.77], [0.72, -0.72], [0.7, -0.62]], { n: 48, waves: 12, amp: 0.09 }), '#ffffff', [0, 0, 0], flat); part(q, 'cyl', '#ffffff', [0, -0.7, 0], [0.7, 0.02, 0.64]);
      for (let i = 0; i < 11; i++) { const a = 1.12 + i * 0.405; const y = [-0.24, -0.52, -0.38][i % 3]; const r = skirtAt(y); const s = [Math.sin(a), Math.cos(a) * 0.92]; part(q, 'ball', '#ffd6f2', [s[0] * r, y, s[1] * r], [0.07, 0.07, 0.07]); part(q, 'ball', GOLD, [s[0] * (r + 0.045), y, s[1] * (r + 0.045)], [0.036, 0.036, 0.036]); }
      const slice = (lo, hi, d, w, c, at = 0) => part(q, lathe(cut(lo, hi, d), { n: 10, from: at - w, size: w * 2 }), c, [0, 0, 0], flat);
      slice(-0.6, 0, 0.026, 0.72, CREAM); slice(-0.6, -0.53, 0.032, 0.72, PINK); slice(-0.49, -0.47, 0.032, 0.72, PINK); slice(-0.38, -0.17, 0.045, 0.34, '#ffe0ea'); slice(-0.2, -0.16, 0.052, 0.34, PINK);
      const z = (skirtAt(-0.28) + 0.05) * 0.92; for (const k of [-1, 1]) part(q, 'ball', '#e5333f', [k * 0.033, -0.265, z], [0.048, 0.045, 0.03]); part(q, 'cone', '#e5333f', [0, -0.312, z + 0.004], [0.07, 0.085, 0.026], [PI, 0, 0]);
      part(q, TORUS(0.505, 0.042), PINK, [0, 0, 0], [1, 0.92, 1], [PI / 2, 0, 0]);
    });
    // Bun with a ribbon and two knitting needles.
    const bun = add(0, 2.42, -0.1, (q) => {
      part(q, 'cyl', '#e5333f', [0, 0.1, 0], [0.17, 0.09, 0.17]); part(q, 'ball', HAIR, [0, 0.24, 0], [0.26, 0.2, 0.26]);
      part(q, new THREE.TorusGeometry(0.22, 0.03, 6, 22), SHADE, [0, 0.26, 0], [1.03, 1.03, 1], [PI / 2 - 0.35, 0.2, 0]); part(q, CURL, SHADE, [0.03, 0.31, 0.2], [0.075, 0.07, 0.07], [-0.5, 0, 0]);
      for (const k of [-1, 1]) { const c = k > 0 ? '#2fb8a6' : PINK; part(q, 'cyl', c, [0, 0.25, -0.03 * k], [0.018, 0.84, 0.018], [0, 0, k * 1.05]); part(q, 'ball', c, [-k * 0.37, 0.46, -0.03 * k], [0.045, 0.045, 0.045]); part(q, 'cone', '#e5333f', [k * 0.1, 0.09, 0.2], [0.075, 0.15, 0.045], [0, 0, k * PI / 2]); } part(q, 'ball', '#c22533', [0, 0.09, 0.21], [0.04, 0.04, 0.04]);
    });
    const pearls = add(0, 1.55, 0, (q) => { for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.27; const r = 0.066 - Math.abs(i - 5) * 0.004; part(q, 'ball', '#ffffff', [Math.sin(a) * 0.37, -0.05 - Math.cos(a) * 0.12, Math.cos(a) * 0.49], [r, r, r]); } });
    const glasses = add(0, EYES.y, 0, (q) => {
      for (const k of [-1, 1]) {
        part(q, TORUS(0.21, 0.027), GOLD, [k * 0.215, 0, 0.57], one); part(q, 'ball', GOLD, [k * 0.41, 0.13, 0.555], [0.085, 0.036, 0.03], [0, 0, k * 0.6]); part(q, 'ball', PINK, [k * 0.42, 0.137, 0.58], [0.026, 0.026, 0.02]);
        part(q, TUBE([[k * 0.42, 0.04, 0.55], [k * 0.52, 0.03, 0.3], [k * 0.56, 0, 0.05]], 0.02, 8), GOLD, [0, 0, 0], one); part(q, TUBE([[k * 0.54, 0.02, 0.18], [k * 0.62, -0.22, 0.2], [k * 0.52, -0.46, 0.14], [k * 0.3, -0.56, -0.1]], 0.014, 12), '#e0a21f', [0, 0, 0], one);
      }
    });
    const blush = add(0, 1.8, 0, (q) => { for (const k of [-1, 1]) part(q, 'ball', '#ff9aa8', [k * 0.345, 0, 0.36], [0.115, 0.09, 0.075], [0, k * 0.6, 0]); });
    const W = 0.15; const say = mouth(body, { y: 1.66, z: 0.48, w: W, rim: '#c22a3c' });
    const brow = brows(body, { y: 2.285, z: 0.43, gap: 0.21, w: 0.14, h: 0.042, c: '#80608f' }); const wise = body.children[body.children.length - 1];
    const lid = lids(body, EYES, '#c9a0e2', '#4a2b63', true); const feel = feelings();
    const sBun = spring(150, 6); const sNod = spring(130, 6); const sSkirt = spring(70, 6); const sSwing = spring(70, 6); const sSlip = spring(190, 11); const sPearl = spring(170, 6); let ax = 0; let done = true; body.userData.parts = { skirt, bun, pearls, glasses, blush };

    return (c, dt) => {
      const t = c.t; const m = c.mood; const S = Math.sin; const b = body.rotation; const f = feel(m, dt, c.feel); let open = f[0]; let tilt = f[1]; let up = f[2]; let angle = LID[m] ?? -1.15; let slip = SLIP[m] || 0; const arm = c.arms[0];
      // The gag: the glasses slide down in three clicks, she peers over them, shakes the slipper at you and pushes them back with a jerk.
      const u = m === 'idle' ? t % 18 - 9.6 : -1; let wag = false;
      if (u > 0 && u < 5) {
        slip = u < 4.5 ? Math.min(3, 1 + Math.floor(u / 0.5)) / 3 : 0;
        if (u > 1.4 && u < 4.5) { wag = true; done = false; angle = -0.25; tilt = -0.95; up = 0.35; open = 0.35 + Math.max(0, S(t * 11)) * 0.45; }
        if (u >= 4.5) { up = 0.8; angle = -1.1; if (!done) { done = true; c.boing(-2.2); } }
      } else if (m === 'idle') open += S(t * 2.1) * 0.05;
      if (wag) { ax += (-1.95 + S(t * 11) * 0.34 - ax) * Math.min(1, dt * 12); arm.rotation.x = ax; } else ax = arm.rotation.x;
      if (open > 0.75) open += S(t * 23) * 0.13; // shouting trembles
      say(open);
      brow(tilt, up); if (m === 'smug') wise.position.y += 0.1; lid(c, dt, angle);
      const joy = m === 'cheer' || m === 'smug' ? 1 : 0; blush.position.y += (1.8 + joy * 0.035 - blush.position.y) * Math.min(1, dt * 10); blush.scale.y = 1 + joy * 0.12;
      const wild = m === 'panic' || m === 'fly'; const drop = Math.max(-0.35, sSlip(slip + (wild ? S(t * 21) * 0.35 : 0) + c.sq * 0.8, dt)); glasses.position.y = EYES.y - drop * 0.14; glasses.position.z = drop * 0.05; glasses.rotation.z = wild ? S(t * 17) * 0.09 : 0;
      bun.rotation.z = sBun(-b.z * 1.6 + S(t * 1.7) * 0.05 + (wild ? S(t * 24) * 0.25 : 0), dt); bun.rotation.x = sNod(-b.x * 0.55 + (m === 'scared' ? S(t * 40) * 0.12 : 0), dt); bun.scale.y = 1 + c.sq * 0.6;
      pearls.rotation.x = Math.min(0.02, -Math.abs(sPearl(c.sq * 1.4 + b.z * 0.6 + (wild ? S(t * 15) * 0.5 : 0), dt))); pearls.rotation.z = -b.z * 0.5;
      // The skirt hangs straight when she leans, puffs up like a parachute when she flies and folds when she sits.
      const sit = m === 'sit'; const fall = m === 'fly'; skirt.rotation.x = sSkirt(-b.x * 0.75, dt); skirt.rotation.z = sSwing(-b.z * 1.3 + (m === 'run' ? S(t * 9) * 0.07 : 0), dt); const q = Math.min(1, dt * 9);
      const wide = sit ? 1.14 : fall ? 1.15 + S(t * 16) * 0.05 : 1; skirt.scale.x += (wide - skirt.scale.x) * q; skirt.scale.z = skirt.scale.x; skirt.scale.y += ((sit ? 0.6 : fall ? 0.82 : 1) - skirt.scale.y) * q;
    };
  },
  prop(g) {
    // The handbag that hits like a hammer.
    part(g, new THREE.TorusGeometry(0.15, 0.03, 7, 18, PI), '#d9467e', [0, -0.2, 0.02], [1, 1.5, 1]); part(g, 'ball', '#e0508a', [0, -0.42, 0.02], [0.27, 0.23, 0.17]); part(g, 'ball', '#c93a72', [0, -0.53, 0.02], [0.23, 0.13, 0.15]); part(g, new THREE.TorusGeometry(0.19, 0.032, 7, 18), GOLD, [0, -0.24, 0.02], [1, 0.55, 1], [PI / 2, 0, 0], METAL); for (const k of [-1, 1]) part(g, 'ball', GOLD, [k * 0.035, -0.19, 0.03], [0.045, 0.045, 0.045], [0, 0, 0], METAL); for (const k of [-1, 0, 1]) part(g, 'ball', '#c93a72', [k * 0.12, -0.36, 0.17 - Math.abs(k) * 0.03], [0.012, 0.09, 0.02], [0, 0, k * 0.3]);
  },
  slipper(g) {
    // The famous slipper.
    part(g, 'ball', '#a83a6b', [0, -0.03, 0.12], [0.165, 0.05, 0.37]); part(g, 'ball', '#ffd1e2', [0, 0.01, 0.12], [0.15, 0.045, 0.35]); part(g, 'box', '#a83a6b', [0, -0.06, -0.1], [0.2, 0.06, 0.16]); part(g, HALF(1), '#ff6fa5', [0, 0.01, 0.27], [0.17, 0.2, 0.225]);
    for (let i = 0; i < 6; i++) { const a = PI * i / 5; part(g, 'ball', '#ffffff', [Math.cos(a) * 0.15, 0.03 + Math.sin(a) * 0.17, 0.12], [0.05, 0.05, 0.05]); }
    part(g, 'ball', '#ffffff', [0, 0.24, 0.29], [0.095, 0.09, 0.095]); for (let i = 0; i < 5; i++) { const a = i * PI * 0.4; part(g, 'ball', '#fff0f6', [Math.cos(a) * 0.075, 0.23, 0.29 + Math.sin(a) * 0.075], [0.05, 0.05, 0.05]); }
  },
};
