import { THREE, PI, one, METAL, baked, mouth, brows, spring } from './kit.js';
import { part, TUBE, lathe, fatter, lids, feelings } from './granny.js';

const SKIN = '#efb58c'; const HAIR = '#f7f5fa'; const SHADE = '#cfcbdb'; const SHIRT = '#2f8246'; const CLOTH = '#775a40'; const STRIPE = '#a08260'; const DARK = '#4c3726'; const RED = '#e5333f'; const GOLD = '#ffc93c'; const CAP = '#77757e'; const CAP2 = '#5b5962'; const WOOD = '#9a6237';
const OCTO = new THREE.CylinderGeometry(1, 1, 1, 8); const EYES = { y: 1.97, z: 0.4, gap: 0.185, r: 0.155, p: 0.62, up: -0.12 }; const CAPY = 2.28;
const PANTS = [[0.02, 0.4], [0.36, 0.41], [0.54, 0.48], [0.63, 0.64], [0.645, 0.84], [0.61, 1.06], [0.57, 1.22]];
const LID = { idle: -0.66, run: -0.5, windup: -0.25, throw: -0.35, cheer: -0.4, smug: 0.02 };
const AFRAID = { panic: 4.2, fly: 5, sit: 3.6, teeter: 3.4, scared: 4, cheer: 3 }; // speed of the jumping cap
const POP = { panic: 1, fly: 1, sit: 0.7 }; // the false teeth jump out

export default {
  eyes: EYES, arm: { c: SHIRT, y: 1.42, x: 0.54, w: 0.135 }, leg: { c: CLOTH, x: 0.24, w: 0.17 }, shoe: '#8f4327', sole: '#d8b58a', stitch: '#e8c59a', pose: { r: [-0.35, 0.62, 0.5, -0.4], l: [-0.35, 0.55, 0.5, 1.85] }, upright: 1, hop: 0.32, waddle: 0.24,
  body(g) {
    const flat = [1, 1, 0.9]; const slice = (pts, at, w, c, n = 1) => part(g, lathe(pts, { n, from: at - w, size: w * 2 }), c, [0, 0, 0], flat);
    // Trousers up to the chest: pinstripes, waistband, pockets and a patch.
    part(g, lathe(PANTS), CLOTH, [0, 0, 0], flat); for (let i = 0; i < 18; i++) slice(fatter(PANTS.slice(2), 0.007), (i + 0.5) * PI / 9, 0.018, STRIPE); slice(fatter(PANTS.slice(3), 0.01), 0, 0.014, DARK);
    part(g, lathe([[0.55, 1.17], [0.592, 1.18], [0.588, 1.27], [0.54, 1.28]]), DARK, [0, 0, 0], flat); part(g, 'ball', GOLD, [0, 1.225, 0.53], [0.04, 0.04, 0.025]);
    for (const k of [-1, 1]) { part(g, TUBE([[k * 0.34, 1.12, 0.47], [k * 0.44, 1.0, 0.42], [k * 0.55, 0.96, 0.31]], 0.016, 8), DARK, [0, 0, 0], one); }
    slice([[0.66, 0.6], [0.668, 0.72], [0.665, 0.82]], -0.55, 0.17, '#ff9f45', 4); slice([[0.67, 0.68], [0.673, 0.72]], -0.55, 0.17, '#ffd08a', 4); slice([[0.669, 0.6], [0.674, 0.72], [0.671, 0.82]], -0.55, 0.03, '#ffd08a', 2);
    for (let i = 0; i < 8; i++) { const a = -0.55 + [-0.19, 0.19][i % 2]; const y = 0.62 + (i >> 1) * 0.06; part(g, 'box', '#fff3dc', [Math.sin(a) * 0.665, y, Math.cos(a) * 0.6], [0.045, 0.014, 0.014], [0, a, 0]); }
    // Shirt with sleeves, collar, bow tie and red braces that go over the shoulders.
    part(g, 'ball', SHIRT, [0, 1.3, 0], [0.56, 0.31, 0.5]); part(g, 'ball', '#ffffff', [0, 1.315, 0.5], [0.026, 0.026, 0.016]);
    for (const k of [-1, 1]) {
      part(g, 'ball', '#378f50', [k * 0.51, 1.42, 0], [0.165, 0.155, 0.165]); part(g, 'ball', '#fff3dc', [k * 0.17, 1.475, 0.38], [0.15, 0.05, 0.1], [0.5, k * 0.3, -k * 0.35]);
      part(g, TUBE([[k * 0.2, 1.18, 0.5], [k * 0.23, 1.35, 0.465], [k * 0.27, 1.5, 0.32], [k * 0.29, 1.58, 0], [k * 0.26, 1.48, -0.34], [k * 0.17, 1.18, -0.51]], 0.042, 22), RED, [0, 0, 0], one); part(g, 'ball', GOLD, [k * 0.2, 1.215, 0.545], [0.045, 0.045, 0.025]);
      part(g, 'cone', '#ffb52e', [k * 0.105, 1.395, 0.5], [0.09, 0.17, 0.06], [0, k * 0.15, k * PI / 2]); part(g, 'ball', RED, [k * 0.13, 1.41, 0.545], [0.02, 0.02, 0.014]);
      // Big ears with a tuft, fluffy hair on the sides, bags under the eyes.
      part(g, 'ball', SKIN, [k * 0.5, 1.9, 0], [0.11, 0.18, 0.13], [0, 0, -k * 0.15]); part(g, 'ball', '#e59a7c', [k * 0.545, 1.9, 0.05], [0.055, 0.11, 0.085], [0, 0, -k * 0.15]); for (const r of [-0.5, 0, 0.5]) part(g, 'cone', HAIR, [k * 0.6, 1.9 + r * 0.06, 0.08], [0.018, 0.11, 0.018], [0.4, 0, -k * (1.4 - r)]);
      for (const [x, y, z, r, dark] of [[0.45, 2.14, -0.06, 0.155], [0.53, 2.1, -0.18, 0.15, 1], [0.5, 1.94, -0.24, 0.17], [0.4, 1.76, -0.3, 0.15, 1], [0.24, 1.72, -0.36, 0.15], [0.3, 2.1, -0.3, 0.2]]) part(g, 'ball', dark ? '#e3e0ec' : HAIR, [k * x, y, z], [r, r * 0.95, r]);
      part(g, 'ball', '#e2a582', [k * 0.205, 1.775, 0.41], [0.115, 0.04, 0.06], [0, k * 0.3, k * 0.12]); for (const y of [1.94, 2.0]) part(g, 'ball', '#d6966f', [k * 0.405, y, 0.27], [0.055, 0.011, 0.012], [0, k * 0.9, k * (y - 1.97) * 7]);
      part(g, 'ball', '#ff9a90', [k * 0.33, 1.76, 0.34], [0.11, 0.085, 0.07], [0, k * 0.6, 0]);
    }
    part(g, 'ball', '#e59a1e', [0, 1.395, 0.53], [0.05, 0.055, 0.045]); part(g, 'ball', HAIR, [0, 1.94, -0.26], [0.42, 0.3, 0.22]);
    // Head, chin and a nose like a potato. One brave hair is left under the cap.
    part(g, 'ball', SKIN, [0, 1.94, 0.04], [0.47, 0.48, 0.44]); part(g, 'ball', SKIN, [0, 1.74, 0.08], [0.43, 0.28, 0.38]); part(g, 'ball', SKIN, [0, 1.54, 0.29], [0.2, 0.12, 0.16]);
    part(g, 'ball', '#ec8f74', [0, 1.83, 0.55], [0.155, 0.14, 0.165]); for (const k of [-1, 1]) part(g, 'ball', '#e88368', [k * 0.11, 1.79, 0.51], [0.075, 0.07, 0.08]); part(g, 'ball', '#ffc9b5', [-0.05, 1.9, 0.675], [0.042, 0.026, 0.02], [-0.5, 0, 0.3]);
    part(g, TUBE([[0, 2.4, 0.02], [0.02, 2.47, 0.02], [0.08, 2.5, 0.03], [0.1, 2.46, 0.04]], 0.014, 8), SHADE, [0, 0, 0], one);
  },
  live(body) {
    const add = (x, y, z, fn) => { const m = baked(fn); m.position.set(x, y, z); body.add(m); return m; };
    const cap = add(0, CAPY, 0, (q) => {
      part(q, 'cyl', CAP2, [0, 0, 0.02], [0.5, 0.12, 0.48]); part(q, 'ball', CAP, [0, 0.15, -0.02], [0.64, 0.23, 0.62], [0.08, 0, 0]); part(q, 'ball', CAP, [0, 0.09, 0.26], [0.5, 0.13, 0.36], [0.24, 0, 0]); part(q, 'ball', CAP2, [0, 0, 0.47], [0.4, 0.05, 0.28], [0.2, 0, 0]); part(q, 'ball', CAP2, [0, 0.38, -0.03], [0.07, 0.045, 0.07]);
      for (let i = 0; i < 4; i++) part(q, new THREE.TorusGeometry(1, 0.012, 5, 24, PI), CAP2, [0, 0.15, -0.02], [0.645, 0.235, 0.63], [0, i * PI / 4, 0]); for (let i = 0; i < 44; i++) { const a = i * 2.4; const h = 0.42 + (i / 44) * 0.55; const r = Math.sqrt(1 - h * h); part(q, 'ball', i % 2 ? '#8f8d97' : '#65636c', [Math.sin(a) * r * 0.63, 0.147 + h * 0.23 - Math.cos(a) * r * 0.045, Math.cos(a) * r * 0.61 - 0.01], [0.04, 0.006, 0.01], [0, a + (i % 2 ? 0.8 : -0.8), 0]); } // tweed seams
    });
    // Each half of the moustache flaps on its own hinge under the nose.
    const mous = [-1, 1].map((k) => { const m = add(k * 0.02, 1.7, 0.5, (q) => {
      for (const [x, y, z, a, b, d] of [[0.12, -0.01, 0.055, 0.16, 0.095, 0.1], [0.27, -0.045, 0.01, 0.145, 0.085, 0.09], [0.4, -0.02, -0.06, 0.1, 0.066, 0.07], [0.48, 0.05, -0.1, 0.06, 0.055, 0.05], [0.5, 0.12, -0.1, 0.035, 0.04, 0.035]]) part(q, 'ball', HAIR, [k * x, y, z], [a, b, d], [0, k * 0.25, -k * 0.2]);
      for (const [x, y, z] of [[0.13, 0.02, 0.145], [0.16, -0.045, 0.135], [0.29, -0.035, 0.093]]) part(q, 'ball', SHADE, [k * x, y, z], [0.085, 0.011, 0.014], [0, k * 0.25, -k * 0.25]);
    }); m.userData.k = k; return m; });
    const say = mouth(body, { y: 1.55, z: 0.46, w: 0.16 });
    const teeth = add(0, 1.6, 0.51, (q) => { for (const k of [-1, 1]) { part(q, 'ball', '#ff7f93', [0, k * 0.072, -0.01], [0.1, 0.022, 0.04]); for (let i = -2; i < 3; i++) part(q, 'box', '#ffffff', [i * 0.036, k * 0.043, 0.012 - Math.abs(i) * 0.008], [0.032, 0.046, 0.03], [0, i * 0.15, 0]); } });
    // A pocket watch swings on its chain.
    const watch = add(0.27, 1.13, 0.525, (q) => {
      for (let i = 0; i < 5; i++) part(q, 'ball', '#e0a21f', [0, -i * 0.028, 0.01], [0.015, 0.018, 0.015]); part(q, OCTO, GOLD, [0, -0.25, 0.03], [0.13, 0.05, 0.13], [PI / 2, PI / 8, 0], METAL); part(q, 'cyl', '#ffffff', [0, -0.25, 0.056], [0.09, 0.01, 0.09], [PI / 2, 0, 0]);
      part(q, 'box', DARK, [0, -0.228, 0.065], [0.014, 0.06, 0.008]); part(q, 'box', DARK, [0.02, -0.25, 0.065], [0.05, 0.014, 0.008]);
    });
    // Snore bubble: grows out of the nose.
    const bubble = add(0.09, 1.79, 0.58, (q) => { part(q, 'ball', '#a9e4ff', [0.35, 0.1, 0.94], one); part(q, 'ball', '#ffffff', [0.05, 0.5, 1.72], [0.2, 0.14, 0.1], [-0.5, 0, 0.4]); });
    const film = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.62, roughness: 0.1 }); bubble.traverse((o) => { if (o.isMesh) { o.material = film; o.castShadow = false; } }); bubble.visible = false; bubble.scale.setScalar(0.005);
    const brow = brows(body, { y: 2.2, z: 0.415, gap: 0.2, w: 0.165, h: 0.066, c: HAIR }); const wise = body.children[body.children.length - 1];
    const lid = lids(body, EYES, '#e9b48c', '#b97a58', false); const feel = feelings();
    const sMous = spring(210, 7); const sWatch = spring(45, 2.5); const sOut = spring(160, 9); const sCap = spring(200, 9); let was = 'idle'; let hop = 0; let vh = 0; let bow = 0; let asleep = false; let ax = 0; body.userData.parts = { cap, left: mous[0], right: mous[1], watch, teeth };

    return (c, dt) => {
      const d = Math.min(dt, 0.04); const t = c.t; const m = c.mood; const S = Math.sin; const f = feel(m, dt, c.feel); let open = f[0]; let tilt = f[1]; let up = f[2]; let angle = LID[m] ?? -1.15; let blow = 0; const arm = c.arms[0];
      if (m !== was) { if (AFRAID[m]) vh = AFRAID[m]; was = m; }
      // The gag: he nods off on his stick, blows a bubble with his nose, it bursts and he wakes with a jump.
      const u = m === 'idle' ? t % 18 - 9.4 : -1; const doze = u > 0 && u < 5.4;
      if (doze) {
        asleep = true; const snore = 0.5 - 0.5 * Math.cos(u * 3.6); angle = Math.min(1, -0.42 + u * 1.3); if (u > 1.1) c.blink = 0; open = 0.12 + snore * 0.4; tilt = 0.45; up = -0.15; blow = (1 - snore) * 0.4 + S(t * 30) * 0.12 * (1 - snore);
        bow += (Math.min(1, u / 1.6) * (0.3 - snore * 0.1) - bow) * Math.min(1, dt * 5); const s = Math.max(0, u - 1.3) / 4.1 * (0.09 + (1 - snore) * 0.12); bubble.visible = s > 0.005; bubble.scale.setScalar(Math.max(0.005, s)); ax += (-0.45 - ax) * Math.min(1, dt * 6); arm.rotation.x = ax; body.rotation.x = bow;
      } else {
        bubble.visible = false; bow = body.rotation.x; ax = arm.rotation.x;
        if (asleep) { asleep = false; c.blink = 2.5; if (m === 'idle') { vh = 3.4; c.eye = 1.75; c.boing(-3.5); } }
        if (u >= 5.4 && u < 6.7) { angle = -1.15; up = 1; tilt = 0.8; open = 0.9; c.eye = Math.max(c.eye, 1.35); }
      }
      if (open > 0.75) open += S(t * 21) * 0.12;
      say(open); brow(tilt, up); if (m === 'smug') wise.position.y += 0.09; lid(c, dt, angle);
      // False teeth: hidden, then inside the mouth, and in a panic they jump out chattering.
      const out = Math.max(0, sOut(POP[m] ? Math.max(0, S(t * 4.5)) * POP[m] : 0, dt)); teeth.visible = out > 0.05; teeth.position.z = 0.51 + out * 0.32; teeth.position.y = 1.6 - out * 0.05; teeth.scale.y = Math.min(1, Math.max(0.5, open)) * (1 + out * S(t * 38) * 0.25); teeth.rotation.x = out * S(t * 19) * 0.25;
      const flap = open > 0.75 ? 0.32 + S(t * 27) * 0.24 : m === 'smug' ? 0.2 + S(t * 5) * 0.06 : m === 'idle' && t % 5 > 4.6 ? S(t * 32) * 0.14 : 0; const lift = Math.max(-0.3, sMous(flap + blow - c.sq * 0.9, dt)); for (const h of mous) { h.rotation.z = h.userData.k * lift; h.rotation.y = -h.userData.k * lift * 0.35; }
      // The cap flies up, turns and lands with a bounce.
      vh -= 15 * d; hop += vh * d; if (hop <= 0) { hop = 0; vh = m === 'panic' || m === 'fly' ? 2.6 : vh < -1 ? -vh * 0.32 : 0; }
      cap.position.y = CAPY + hop; cap.rotation.z = Math.min(1, hop * 2.5) * S(t * 8) * 0.4 - body.rotation.z * 0.2; cap.rotation.x = -Math.min(0.35, hop * 0.6); cap.scale.y = 1 + sCap(hop > 0 ? 0.12 : c.sq * 0.8, dt);
      watch.rotation.z = sWatch(-body.rotation.z * 1.6 + S(t * 2.3) * 0.14 + (m === 'run' ? S(t * 9) * 0.3 : 0), dt); watch.rotation.x = Math.min(0, -Math.abs(body.rotation.x) * 0.5 - Math.abs(c.sq) * 0.8);
    };
  },
  prop(g) {
    // Walking stick with a hook, a brass ring and a rubber foot.
    part(g, 'cyl', WOOD, [0, -0.23, 0.12], [0.055, 1.08, 0.055]); part(g, new THREE.TorusGeometry(0.13, 0.047, 8, 16, PI), WOOD, [0, 0.3, 0.25], one, [0, PI / 2, 0]); part(g, 'ball', '#7a4825', [0, 0.29, 0.38], [0.056, 0.05, 0.056]);
    part(g, 'cyl', GOLD, [0, 0.12, 0.12], [0.068, 0.07, 0.068], [0, 0, 0], METAL); part(g, 'cyl', '#3a3346', [0, -0.76, 0.12], [0.075, 0.11, 0.075]); for (const y of [-0.05, -0.27]) part(g, 'ball', '#7a4825', [0.01, y, 0.155], [0.022, 0.03, 0.016]);
  },
};
