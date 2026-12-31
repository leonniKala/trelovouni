// All sounds are made on the spot with WebAudio: nothing to download.
import { anim } from './comedy/options.js';
import { TUNES, DANCING } from './music.js';
import { laugh } from './laughs.js';
let bus = null; let speed = 1; let ctx = null; let out = null; let noiseBuf = null; let musicTimer = null;
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
export const prefs = { sound: read('tr.sound', true), music: read('tr.music', true) };
export function setPref(k, v) {
  prefs[k] = v;
  save('tr.' + k, v);
  if (k === 'music') v ? startMusic() : stopMusic();
}

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    out = ctx.createDynamicsCompressor();
    out.connect(ctx.destination); bus = out;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (prefs.music) startMusic();
  }
  if (ctx.state === 'suspended') ctx.resume();
}
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

function tone(f0, f1, len, { type = 'sine', vol = 0.2, at = 0, wob = 0, wobHz = 8 } = {}) {
  f0 *= speed; f1 *= speed; len /= speed; at /= speed;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(bus);
  if (wob) {
    const l = ctx.createOscillator(); const lg = ctx.createGain();
    l.frequency.value = wobHz; lg.gain.value = wob;
    l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + len);
  }
  o.start(t); o.stop(t + len + 0.02);
}
function noise(len, { vol = 0.2, at = 0, f = 1000, to = f, q = 1, type = 'bandpass' } = {}) {
  len /= speed; at /= speed;
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource(); const b = ctx.createBiquadFilter(); const g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true;
  b.type = type; b.Q.value = q;
  b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(b).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + len);
}
const rnd = (a, b) => a + Math.random() * (b - a);

const FX = {
  bell: () => [523, 1046, 1318, 2093].forEach((f, i) => tone(f, f * 0.995, 1.6 - i * 0.3, { vol: 0.16 / (i + 1) })),
  roar: () => { tone(170, 70, 0.9, { type: 'sawtooth', vol: 0.3, wob: 35, wobHz: 24 }); noise(0.9, { f: 500, to: 180, vol: 0.4 }); },
  snore: () => { noise(0.6, { f: 200, to: 420, q: 4, vol: 0.5 }); tone(900, 500, 0.4, { at: 0.65, vol: 0.06 }); },
  splat: () => { noise(0.16, { f: 700, to: 200, vol: 0.7 }); tone(200, 70, 0.14, { vol: 0.25 }); },
  slap: () => { noise(0.07, { f: 1800, vol: 0.9 }); tone(320, 120, 0.12, { at: 0.02, vol: 0.3 }); },
  bang: () => { noise(0.5, { f: 900, to: 90, q: 0.6, vol: 0.55 }); tone(120, 35, 0.4, { vol: 0.4 }); },
  rumble: () => { noise(2, { f: 90, to: 300, q: 0.7, vol: 0.9 }); tone(60, 40, 1.8, { vol: 0.3, wob: 15, wobHz: 9 }); },
  wind: () => { noise(1.3, { f: 350, to: 1300, q: 5, vol: 0.5 }); noise(1, { at: 0.5, f: 1200, to: 400, q: 5, vol: 0.4 }); },
  freeze: () => [2400, 1900, 2800, 2200, 3100].forEach((f, i) => tone(f, f * 0.9, 0.12, { at: i * 0.05, vol: 0.08 })),
  goat: () => tone(430, 360, 0.7, { type: 'sawtooth', vol: 0.16, wob: 45, wobHz: 14 }),
  eagle: () => { tone(2100, 1000, 0.8, { vol: 0.13, wob: 130, wobHz: 13 }); },
  click: () => tone(520, 760, 0.07, { type: 'triangle', vol: 0.15 }),
  cane: () => { tone(820, 420, 0.06, { type: 'triangle', vol: 0.2 }); noise(0.03, { f: 2200, vol: 0.3 }); },
  shuffle: () => noise(0.15, { f: rnd(500, 700), to: 300, q: 0.8, vol: 0.32 }),
  crack: () => { for (const at of [0, 0.05, 0.12]) noise(0.025, { at, f: rnd(1400, 2400), q: 3, vol: 0.7 }); },
  squish: () => tone(rnd(210, 260), rnd(480, 560), 0.13, { vol: 0.15 }),
  pat: () => tone(rnd(380, 460), 240, 0.05, { type: 'triangle', vol: 0.13 }),
  hop: () => tone(rnd(230, 270), 620, 0.2, { vol: 0.16 }),
  motor: () => tone(rnd(90, 105), 150, 0.3, { type: 'sawtooth', vol: 0.07, wob: 18, wobHz: 28 }),
  skid: () => { tone(1500, 900, 0.45, { type: 'sawtooth', vol: 0.05, wob: 120, wobHz: 30 }); noise(0.45, { f: 2400, to: 900, q: 3, vol: 0.35 }); },
  flutter: () => { for (let i = 0; i < 6; i++) noise(0.05, { at: i * 0.06, f: 520, to: 260, vol: 0.4 }); },
  thud: () => { tone(120, 42, 0.2, { vol: 0.32 }); noise(0.1, { f: 240, vol: 0.45 }); },
  step: () => tone(rnd(260, 330), 170, 0.08, { type: 'triangle', vol: 0.16 }),
  dice: () => { for (let i = 0; i < 7; i++) noise(0.05, { at: i * 0.1 + rnd(0, 0.04), f: rnd(1500, 3000), q: 4, vol: 0.35 }); },
  coin: () => { tone(990, 990, 0.08, { type: 'square', vol: 0.06 }); tone(1320, 1320, 0.22, { type: 'square', vol: 0.06, at: 0.07 }); },
  lose: () => { tone(330, 300, 0.16, { type: 'triangle', vol: 0.18 }); tone(247, 200, 0.3, { type: 'triangle', vol: 0.18, at: 0.15 }); },
  fart: () => {
    const len = rnd(0.55, 1.1);
    tone(rnd(95, 130), rnd(50, 70), len, { type: 'sawtooth', vol: 0.32, wob: 26, wobHz: rnd(19, 30) });
    noise(len, { f: 240, to: 110, q: 1.5, vol: 0.3 });
    if (Math.random() < 0.6) tone(150, 90, 0.14, { type: 'sawtooth', vol: 0.25, at: len + 0.12, wob: 20, wobHz: 28 });
  },
  cluck: () => { [0, 0.16, 0.32].forEach((at) => tone(520, 330, 0.09, { type: 'sawtooth', vol: 0.12, at })); tone(480, 980, 0.3, { type: 'sawtooth', vol: 0.13, at: 0.5 }); },
  quack: () => [0, 0.22].forEach((at) => tone(420, 260, 0.16, { type: 'sawtooth', vol: 0.14, at, wob: 40, wobHz: 60 })),
  boing: () => tone(160, 620, 0.42, { vol: 0.3, wob: 70, wobHz: 13 }),
  slip: () => { tone(1500, 280, 0.6, { vol: 0.2 }); noise(0.18, { at: 0.62, f: 300, vol: 0.6 }); tone(110, 50, 0.25, { at: 0.62, vol: 0.45 }); },
  whoosh: () => noise(0.6, { f: 300, to: 2600, q: 1.5, vol: 0.35 }),
  party: () => { // eight bars to dance to
    const q = 0.476; const tune = [64, 67, 69, 67, 72, 69, 67, 64, 62, 64, 67, 64, 69, 67, 64, 60]; for (let i = 0; i < 32; i++) { const at = i * q; tone(i % 2 ? 98 : 65.4, i % 2 ? 98 : 65.4, 0.2, { type: 'triangle', vol: 0.16, at }); if (i % 2) noise(0.05, { at, f: 1900, q: 1.2, vol: 0.28 }); else tone(130, 48, 0.13, { at, vol: 0.26 }); const n = hz(tune[i % 16] + (i > 15 ? 12 : 0)); tone(n, n, 0.2, { type: 'triangle', vol: 0.12, at }); if (i % 4 !== 3) tone(n * 1.5, n * 1.5, 0.12, { type: 'triangle', vol: 0.06, at: at + q / 2 }); }
  },
  tada: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, f, i === 3 ? 0.55 : 0.14, { type: 'triangle', vol: 0.2, at: i * 0.11 })),
  chaos: () => { tone(200, 900, 0.5, { type: 'triangle', vol: 0.16, wob: 60, wobHz: 11 }); tone(900, 500, 0.35, { type: 'triangle', vol: 0.14, at: 0.5, wob: 60, wobHz: 14 }); },
  flush: () => { noise(1.4, { f: 1200, to: 260, q: 0.8, vol: 0.4 }); tone(300, 90, 0.5, { at: 0.9, vol: 0.2, wob: 40, wobHz: 12 }); },
  donkey: () => { tone(620, 700, 0.28, { type: 'sawtooth', vol: 0.15, wob: 30, wobHz: 30 }); tone(260, 210, 0.4, { type: 'sawtooth', vol: 0.18, at: 0.3, wob: 25, wobHz: 24 }); noise(0.12, { at: 0.75, f: 200, vol: 0.8 }); },
  taxi: () => [0, 0.2].forEach((at) => { tone(440, 440, 0.14, { type: 'square', vol: 0.07, at }); tone(554, 554, 0.14, { type: 'square', vol: 0.07, at }); }),
  build: () => [0, 0.17, 0.34].forEach((at) => { noise(0.05, { at, f: 1800, q: 5, vol: 0.5 }); tone(900, 700, 0.05, { at, type: 'square', vol: 0.05 }); }),
  magic: () => [880, 1108, 1318, 1760, 2217].forEach((f, i) => tone(f, f, 0.25, { at: i * 0.06, vol: 0.09 })),
  pop: () => tone(rnd(420, 560), 980, 0.08, { vol: 0.25 }),
  bad: () => tone(180, 90, 0.3, { type: 'sawtooth', vol: 0.18 }),
  sniff: () => noise(0.4, { f: 700, to: 2200, q: 3, vol: 0.35 }),
  sneeze: () => { noise(0.55, { f: 2600, to: 300, q: 0.7, vol: 0.9 }); tone(520, 90, 0.5, { type: 'sawtooth', vol: 0.3, wob: 40, wobHz: 22 }); noise(0.4, { at: 0.35, f: 500, to: 200, vol: 0.4 }); },
  crank: () => [60, 60, 62, 62, 64, 67, 64, 60].forEach((n, i) => { tone(hz(n + 12), hz(n + 12), 0.18, { type: 'triangle', vol: 0.16, at: i * 0.2 }); tone(1500, 1400, 0.03, { type: 'square', vol: 0.03, at: i * 0.2 + 0.1 }); }),
  lick: () => { tone(240, 900, 0.5, { vol: 0.2, wob: 50, wobHz: 18 }); noise(0.5, { f: 500, to: 1500, q: 4, vol: 0.3 }); },
  seal: () => [0, 0.3, 0.6].forEach((at) => tone(330, 230, 0.22, { type: 'sawtooth', vol: 0.17, at, wob: 35, wobHz: 26 })),
  creak: () => tone(130, 420, 1.4, { type: 'sawtooth', vol: 0.09, wob: 25, wobHz: 17 }),
  tick: () => tone(1100, 1100, 0.04, { type: 'square', vol: 0.05 }),
  // --- comedy: only noises, never words. The names with a hero in them are laughs (ha) and gasps (oh).
  alert: () => { tone(880, 1320, 0.09, { type: 'triangle', vol: 0.16 }); tone(1320, 1760, 0.14, { type: 'triangle', vol: 0.14, at: 0.08 }); }, huh: () => tone(300, 520, 0.24, { type: 'triangle', vol: 0.16 }),
  scurry: () => { for (let i = 0; i < 12; i++) tone(rnd(300, 420), 180, 0.04, { type: 'triangle', vol: 0.13, at: i * 0.055 }); }, birds: () => { for (let i = 0; i < 7; i++) tone(rnd(2100, 2900), rnd(2300, 3300), 0.09, { vol: 0.05, at: i * 0.13 }); [784, 988, 784].forEach((f, i) => tone(f, f, 0.3, { vol: 0.05, at: i * 0.3 })); },
  grumble: () => { [0, 0.14, 0.3, 0.42].forEach((at, i) => tone(150 + (i % 2) * 40, 105, 0.12, { type: 'sawtooth', vol: 0.12, at, wob: 14, wobHz: 26 })); }, phew: () => { noise(0.55, { f: 1500, to: 500, q: 2, vol: 0.3 }); tone(520, 260, 0.5, { vol: 0.08 }); },
  yawn: () => { tone(260, 420, 0.45, { type: 'triangle', vol: 0.13, wob: 6, wobHz: 5 }); tone(420, 150, 0.8, { type: 'triangle', vol: 0.13, at: 0.42 }); noise(1, { at: 0.2, f: 700, to: 260, q: 2, vol: 0.12 }); },
  sigh: () => { noise(0.6, { f: 900, to: 300, q: 2, vol: 0.2 }); tone(330, 165, 0.65, { type: 'triangle', vol: 0.13 }); }, nervous: () => [0, 0.16, 0.36, 0.5].forEach((at, i) => tone(420 + i * 18, 470, 0.08, { type: 'triangle', vol: 0.12, at, wob: 20, wobHz: 30 })),
  triumph: () => { [523, 659, 784, 659, 784, 1046, 784, 1046, 1318, 1046, 1318, 1568].forEach((f, i) => { tone(f, f, 0.13, { type: 'square', vol: 0.045, at: i * 0.13 }); tone(f / 2, f / 2, 0.12, { type: 'triangle', vol: 0.12, at: i * 0.13 }); }); }, clap: () => { for (let i = 0; i < 9; i++) noise(0.035, { at: i * 0.13 + rnd(0, 0.03), f: rnd(1300, 1900), q: 1.5, vol: 0.45 }); }, slowclap: () => { for (let i = 0; i < 4; i++) noise(0.05, { at: i * 0.36, f: 1300, q: 1.4, vol: 0.55 }); },
  whistleUp: () => tone(380, 1700, 0.75, { vol: 0.13, wob: 12, wobHz: 9 }), whistleDown: () => tone(1700, 260, 0.5, { vol: 0.14, wob: 14, wobHz: 11 }), stretch: () => tone(130, 520, 0.26, { type: 'triangle', vol: 0.22, wob: 26, wobHz: 34 }), rubber: () => tone(170, 760, 0.8, { type: 'sawtooth', vol: 0.06, wob: 40, wobHz: 24 }), bump: () => { tone(190, 70, 0.16, { vol: 0.34 }); noise(0.06, { f: 380, vol: 0.4 }); tone(240, 420, 0.12, { vol: 0.14, at: 0.05 }); }, plop: () => { tone(620, 140, 0.14, { vol: 0.26 }); noise(0.07, { f: 420, vol: 0.4 }); },
  wobble: () => tone(260, 330, 0.55, { vol: 0.14, wob: 110, wobHz: 11 }), spring: () => { tone(210, 640, 0.34, { vol: 0.24, wob: 90, wobHz: 17 }); tone(420, 960, 0.2, { type: 'triangle', vol: 0.07, at: 0.04 }); }, press: () => tone(420, 150, 0.6, { type: 'triangle', vol: 0.13, wob: 24, wobHz: 27 }), hoho: () => [0, 0.21, 0.42, 0.66, 0.9].forEach((at, i) => { tone(105 - i * 5, 74, 0.17, { type: 'sawtooth', vol: 0.17, at, wob: 9, wobHz: 20 }); noise(0.14, { at, f: 170, q: 1.4, vol: 0.4 }); }),
  zap: () => { for (let i = 0; i < 5; i++) tone(rnd(700, 2400), rnd(90, 400), 0.05, { type: 'square', vol: 0.06, at: i * 0.07 }); }, reboot: () => [392, 523, 784].forEach((f, i) => tone(f, f, 0.1, { type: 'square', vol: 0.06, at: i * 0.12 })), powerdown: () => tone(620, 45, 0.7, { type: 'square', vol: 0.07 }), rattle: () => { for (let i = 0; i < 8; i++) noise(0.03, { at: i * 0.09, f: 4200, q: 3, vol: 0.35 }); }, squirt: () => { noise(0.22, { f: 700, to: 1600, q: 3, vol: 0.35 }); tone(180, 90, 0.2, { type: 'sawtooth', vol: 0.1 }); }, ratchet: () => { for (let i = 0; i < 6; i++) noise(0.02, { at: i * 0.07, f: 2600, q: 5, vol: 0.4 }); },
  innocent: () => [784, 988, 880, 1175, 988].forEach((f, i) => tone(f, f * 1.02, 0.15, { vol: 0.09, at: i * 0.17, wob: 8, wobHz: 7 })), hush: () => noise(0.55, { f: 5200, to: 4300, q: 1.2, vol: 0.16 }), bubble: () => { tone(300, 900, 0.07, { vol: 0.2 }); tone(500, 1300, 0.06, { vol: 0.13, at: 0.08 }); }, inhale: () => { noise(0.8, { f: 350, to: 2400, q: 2.4, vol: 0.42 }); tone(180, 420, 0.8, { vol: 0.08 }); }, munch: () => { for (let i = 0; i < 3; i++) noise(0.07, { at: i * 0.17, f: 900, to: 500, q: 1.4, vol: 0.4 }); }, roll: () => { noise(0.9, { f: 130, to: 260, q: 0.8, vol: 0.6 }); tone(70, 110, 0.9, { vol: 0.18, wob: 14, wobHz: 12 }); }, crunch: () => { for (const at of [0, 0.04, 0.09]) noise(0.05, { at, f: rnd(1200, 2600), q: 1.6, vol: 0.4 }); },
  ding: () => { tone(1568, 1568, 0.5, { vol: 0.13 }); tone(3136, 3136, 0.3, { vol: 0.05 }); }, cowbell: () => [0, 0.13, 0.24].forEach((at) => { tone(830, 815, 0.16, { type: 'square', vol: 0.05, at }); tone(560, 555, 0.18, { type: 'square', vol: 0.05, at }); }), hoof: () => { noise(0.12, { f: 500, to: 220, vol: 0.45 }); tone(170, 90, 0.08, { vol: 0.2 }); }, horn: () => { tone(233, 226, 0.38, { type: 'sawtooth', vol: 0.2, wob: 7, wobHz: 32 }); tone(311, 302, 0.38, { type: 'square', vol: 0.09 }); }, fuse: () => { for (let i = 0; i < 9; i++) noise(0.05, { at: i * 0.06, f: rnd(4200, 7000), q: 2, vol: 0.16 }); }, glint: () => { tone(2093, 2637, 0.3, { vol: 0.07 }); tone(3136, 3951, 0.25, { vol: 0.04, at: 0.06 }); }, machine: () => { for (let i = 0; i < 4; i++) { noise(0.04, { at: i * 0.12, f: 900, q: 4, vol: 0.5 }); tone(120, 90, 0.06, { type: 'square', vol: 0.07, at: i * 0.12 }); } }, blow: () => noise(0.35, { f: 1300, to: 700, q: 1.2, vol: 0.3 }), spit: () => { noise(0.18, { f: 900, to: 300, q: 1, vol: 0.45 }); tone(260, 130, 0.12, { vol: 0.12 }); }, steps: () => [0, 0.17].forEach((at) => tone(330, 190, 0.07, { type: 'triangle', vol: 0.14, at })), flap: () => { for (let i = 0; i < 3; i++) noise(0.09, { at: i * 0.14, f: 420, to: 180, vol: 0.5 }); }, choir: () => [523, 659, 784].forEach((f) => tone(f, f, 0.6, { vol: 0.06, wob: 5, wobHz: 6 })),
  haGrandpa: () => [0, 0.2, 0.4, 0.62, 0.86].forEach((at, i) => { tone(185 - i * 7, 120, 0.15, { type: 'sawtooth', vol: 0.15, at, wob: 14, wobHz: 31 }); noise(0.11, { at, f: 420, q: 1.8, vol: 0.22 }); }), haGranny: () => { [0, 0.13].forEach((at) => tone(430, 390, 0.07, { type: 'triangle', vol: 0.09, at })); [0.42, 0.55, 0.68, 0.81, 0.95, 1.1].forEach((at, i) => tone(640 + (i % 2) * 90, 470, 0.1, { type: 'triangle', vol: 0.18, at, wob: 26, wobHz: 24 })); },
  haBaby: () => [0, 0.12, 0.24, 0.42, 0.54, 0.7].forEach((at, i) => tone(820 + (i % 3) * 130, 1150, 0.08, { vol: 0.15, at })), haOctopus: () => [0, 0.2, 0.4, 0.62].forEach((at, i) => { tone(155, 105, 0.15, { type: 'triangle', vol: 0.24, at }); tone(rnd(340, 520), rnd(900, 1300), 0.06, { vol: 0.1, at: at + 0.09 }); }), haRobot: () => [0, 0.11, 0.22, 0.38, 0.49, 0.6].forEach((at, i) => tone([440, 440, 587, 440, 440, 740][i], [440, 440, 587, 440, 440, 740][i], 0.07, { type: 'square', vol: 0.07, at })), haSausage: () => [0, 0.15, 0.3, 0.45, 0.62].forEach((at, i) => tone(290 + i * 34, 520 + i * 40, 0.12, { type: 'triangle', vol: 0.19, at, wob: 60, wobHz: 19 })), haDragon: () => [0, 0.16, 0.32, 0.5].forEach((at) => { tone(480, 340, 0.11, { type: 'sawtooth', vol: 0.09, at, wob: 30, wobHz: 28 }); noise(0.14, { at: at + 0.06, f: 700, to: 260, q: 1, vol: 0.28 }); }),
  ohGrandpa: () => tone(170, 300, 0.26, { type: 'sawtooth', vol: 0.13, wob: 12, wobHz: 25 }), ohGranny: () => tone(480, 860, 0.24, { type: 'triangle', vol: 0.18 }), ohBaby: () => tone(760, 1250, 0.2, { vol: 0.17 }), ohOctopus: () => { tone(200, 380, 0.22, { type: 'triangle', vol: 0.22 }); tone(400, 1100, 0.07, { vol: 0.12, at: 0.2 }); }, ohRobot: () => { tone(500, 500, 0.07, { type: 'square', vol: 0.08 }); tone(1000, 1000, 0.12, { type: 'square', vol: 0.08, at: 0.08 }); }, ohSausage: () => tone(280, 720, 0.24, { type: 'triangle', vol: 0.18, wob: 40, wobHz: 16 }), ohDragon: () => { tone(400, 640, 0.2, { type: 'sawtooth', vol: 0.09 }); noise(0.2, { at: 0.1, f: 800, to: 300, vol: 0.25 }); },
};
const FUNNY = new Set(Object.keys(FX).slice(Object.keys(FX).indexOf('alert')));
// o: { vol, rate }. Returns { cut() }, to stop it in the middle.
export function play(name, { vol = 1, rate = 1 } = {}) {
  if (!ctx || !prefs.sound || document.hidden || (dancing && name !== 'click') || !FX[name] || (FUNNY.has(name) && !anim.funny)) return null; const g = ctx.createGain(); g.gain.value = vol; g.connect(out); bus = g; speed = rate; try { FX[name](); } finally { bus = out; speed = 1; }
  setTimeout(() => g.disconnect(), 20000); return { cut() { g.gain.setTargetAtTime(0, ctx.currentTime, 0.02); } };
}

// The big laugh of one hero (laughs.js), if the player wants to hear it.
export function joy(who, { vol = 1 } = {}) {
  if (!ctx || !prefs.sound || !anim.laughs || document.hidden || dancing) return; const g = ctx.createGain(); g.gain.value = vol; g.connect(out); laugh(ctx, g, noiseBuf, who, { rate: 0.96 + Math.random() * 0.08 }); setTimeout(() => g.disconnect(), 4000);
}

// ------------------------------------------------------------ music (the notes are in music.js)
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const LEAD = { // how the melody sounds
  whistle: (f, len, at) => { tone(f * 0.94, f, 0.05, { vol: 0.02, at }); tone(f, f, len * 1.05, { vol: 0.055, at: at + 0.02, wob: f * 0.008, wobHz: 6 }); noise(0.05, { at, f: f * 2, q: 4, vol: 0.02 }); },
  marimba: (f, len, at) => { tone(f, f, 0.34, { vol: 0.075, at }); tone(f * 4, f * 4, 0.07, { vol: 0.018, at }); tone(f / 2, f / 2, 0.22, { type: 'triangle', vol: 0.022, at }); },
  clarinet: (f, len, at) => { tone(f, f, len * 0.9 + 0.03, { type: 'triangle', vol: 0.05, at }); tone(f / 2, f / 2, len * 0.85 + 0.03, { type: 'square', vol: 0.011, at }); },
  piano: (f, len, at) => { const l = Math.min(0.7, len + 0.25); tone(f, f, l, { type: 'triangle', vol: 0.055, at }); tone(f * 2, f * 2, l * 0.5, { vol: 0.018, at }); tone(f * 1.003, f * 1.003, l * 0.8, { type: 'triangle', vol: 0.018, at }); },
  uke: (f, len, at) => { tone(f, f, 0.3, { type: 'triangle', vol: 0.055, at }); tone(f * 2, f * 2, 0.12, { type: 'triangle', vol: 0.018, at }); noise(0.015, { at, f: 2600, q: 2, vol: 0.05 }); },
  brass: (f, len, at) => { tone(f, f, len * 1.1, { type: 'sawtooth', vol: 0.034, at }); tone(f * 1.006, f * 1.006, len, { type: 'square', vol: 0.016, at }); tone(f / 2, f / 2, len, { type: 'triangle', vol: 0.05, at }); },
};
// A little band: tuba, plucked chords, a brush, fingers that snap. The second time another player leads and a second voice joins in.
function tune(s, i, at, pass) {
  const n = s.notes[i % s.steps]; const k = i % 8; const c = s.chords[Math.floor((i % s.steps) / (s.half || s.bar / 2))]; if (i % 2) at += s.swing * s.step;
  if (n) { LEAD[pass ? s.second : s.sound](hz(n[0]), n[1] * s.step, at); if (pass && n[1] > 1) { let q = c[1]; while (q < n[0] - 14) q += 12; while (q > n[0] - 3) q -= 12; tone(hz(q), hz(q), n[1] * s.step, { type: 'triangle', vol: 0.02, at }); } }
  if (k % 4 === 0) { const f = hz(c[0] - (k ? 5 : 0)); tone(f * 1.04, f, 0.24, { type: 'triangle', vol: 0.1, at }); tone(f * 2, f * 2, 0.12, { type: 'triangle', vol: 0.025, at }); }
  if (k % 4 === 2) { c.slice(1).forEach((q, j) => tone(hz(q), hz(q), 0.12, { type: 'triangle', vol: 0.024, at: at + j * 0.012 })); noise(0.03, { at, f: 2400, q: 5, vol: 0.05 }); }
  noise(0.03, { at, f: 6500, q: 1.5, vol: k % 2 ? 0.008 : 0.016 });
  if (i % 64 > 60) tone(k % 2 ? 1250 : 940, k % 2 ? 1200 : 900, 0.05, { type: 'triangle', vol: 0.03, at }); // wood blocks close every eight bars
}
function party(s, i, at) {
  const n = s.notes[i % s.steps]; const more = Math.floor(i / s.steps) % 2 ? 2 : 0; const k = i % 16; const c = s.chords[Math.floor((i % s.steps) / 8)].map((q) => q + more);
  if (n) LEAD.brass(hz(n[0] + more), n[1] * s.step, at);
  if (k % 4 === 0) { tone(135, 45, 0.2, { vol: 0.3, at }); tone(hz(c[0] + (k % 8 ? 7 : 0)), hz(c[0] + (k % 8 ? 7 : 0)), 0.2, { type: 'triangle', vol: 0.14, at }); }
  if (k % 4 === 2) { c.slice(1).forEach((q) => tone(hz(q), hz(q), 0.1, { type: 'square', vol: 0.014, at })); noise(0.05, { at, f: 8000, q: 2, vol: 0.05 }); }
  if (k % 8 === 4) for (const d of [0, 0.012, 0.024]) noise(0.09, { at: at + d, f: 1700, q: 1.1, vol: 0.13 }); // hands clap
  if (i % 128 > 119) noise(0.06, { at, f: 2300, q: 0.8, vol: 0.04 + (i % 8) * 0.012 }); // a roll on the drum before it starts again
}
let track = 0; let dancing = false; let hall = null; let begin = 0; // begin: when the party music started
function startMusic() {
  if (!ctx || musicTimer) return; const mine = (hall = ctx.createGain()); mine.connect(out); let i = 0; let next = ctx.currentTime + 0.12; begin = next;
  musicTimer = setInterval(() => {
    if (ctx.state !== 'running') return; if (next < ctx.currentTime) { const late = ctx.currentTime + 0.05 - next; next += late; begin += late; }
    bus = mine;
    try {
      while (next < ctx.currentTime + 0.4) {
        const at = next - ctx.currentTime; if (dancing) { party(DANCING, i, at); i++; next += DANCING.step; continue; }
        const s = TUNES[track % TUNES.length]; tune(s, i, at, Math.floor(i / s.steps)); i++; next += s.step; if (i >= s.steps * 2) { i = 0; track++; next += 0.9; } // every song twice, then the next one
      }
    } finally { bus = out; }
  }, 120);
}
function stopMusic() { clearInterval(musicTimer); musicTimer = null; const h = hall; hall = null; if (h) { h.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => h.disconnect(), 700); } }
// The winner dances: only the party music is heard, no bangs and no bells.
export function dance(on) { if (dancing === on) return; dancing = on; if (musicTimer) { stopMusic(); startMusic(); } else if (on && ctx && prefs.music) startMusic(); }
// The beat that is heard now, or null without music. The dancer follows it.
export const beatNow = () => (dancing && musicTimer && ctx.state === 'running' ? Math.max(0, (ctx.currentTime - begin) / DANCING.step / 4) : null);
export function quiet() { stopMusic(); }
export function nextSong() { track++; if (!ctx) return ''; stopMusic(); startMusic(); return TUNES[track % TUNES.length].name; }
