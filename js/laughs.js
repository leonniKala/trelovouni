// How everybody laughs when their weapon hits or a trap helps them. Made on the spot, like all sounds: a buzzing voice, a breath before every "ha",
// and three filters that shape it into a vowel, as a mouth does. No words.
const MOUTH = { a: [820, 1250, 2600], e: [520, 1850, 2550], i: [330, 2250, 3000], o: [480, 860, 2500], u: [340, 720, 2300] };
// ha: [when, how long, pitch at the start, pitch at the end, vowel, how loud]
const row = (n, from, gap, len, pitch, vowel, loud = 1) => Array.from({ length: n }, (_, i) => { const p = pitch(i); return [from + i * gap, len, p, p * 0.86, vowel, loud]; });
const VOICES = {
  // Deep and hoarse, runs out of breath, one last long one
  grandpa: { size: 0.92, breath: 0.5, rasp: [31, 0.45], vol: 1.3, ha: [...row(5, 0.05, 0.215, 0.16, (i) => 146 - i * 7, 'o'), [1.62, 0.5, 138, 84, 'o', 0.9]], more: (k) => k.air(1.14, 0.42, 700, 2300, 0.1) },
  // Two slow ones, then she cannot stop
  granny: { size: 1.14, breath: 0.35, rasp: [47, 0.2], vol: 0.85, ha: [[0.05, 0.17, 430, 380, 'e', 0.8], [0.32, 0.17, 450, 390, 'e', 0.9], ...row(7, 0.62, 0.118, 0.09, (i) => 470 + i * 24 + (i % 2) * 40, 'i'), [1.48, 0.46, 690, 350, 'i', 0.95]] },
  // Giggles and a squeal
  baby: { size: 1.45, breath: 0.3, vol: 0.8, ha: [...row(3, 0.05, 0.115, 0.085, (i) => 540 + i * 80, 'a'), ...row(4, 0.5, 0.105, 0.08, (i) => 600 + i * 75, 'e'), [1.02, 0.42, 820, 1180, 'i', 0.8], ...row(3, 1.56, 0.12, 0.085, (i) => 700 - i * 50, 'a', 0.8)] },
  // Under water
  octopus: { size: 0.84, breath: 0.15, rasp: [13, 0.5], vol: 0.9, ha: [0, 1, 2, 3, 4].map((i) => [0.05 + i * 0.24, 0.19, 170 + (i % 2) * 30, 250 + (i % 2) * 40, i % 2 ? 'o' : 'u', 1]).concat([[1.34, 0.42, 280, 150, 'u', 0.9]]), more: (k) => { for (let i = 0; i < 9; i++) k.note(0.16 + i * 0.19, 0.07, 280 + (i * 137) % 260, 850 + (i * 211) % 500, 0.07); } },
  // Exactly the same "ha" every time, then a little tune
  robot: { size: 1, wave: 'square', rasp: [72, 0.8], vol: 1.15, ha: [220, 220, 277, 220, 220, 330, 277, 220].map((f, i) => [0.05 + i * 0.15 + (i > 3 ? 0.12 : 0), 0.1, f, f, 'a', 1]), more: (k) => [660, 880, 1320].forEach((f, i) => k.note(1.46 + i * 0.09, 0.08, f, f, 0.06, 'square')) },
  // Every "hyah" slides up, a snort in the middle
  sausage: { size: 1.06, breath: 0.4, vol: 1.1, ha: [...[0, 1, 2, 3].map((i) => [0.05 + i * 0.24, 0.17, 205 + i * 18, 330 + i * 30, i % 2 ? 'a' : 'e', 1]), ...row(4, 1.42, 0.14, 0.1, (i) => 380 - i * 24, 'a', 0.9)], more: (k) => k.air(1.04, 0.3, 260, 420, 0.5, 27) },
  // Booming, and it ends with a hiccup of smoke
  dragon: { size: 0.76, breath: 0.35, rasp: [23, 0.5], vol: 1.35, ha: [[0.05, 0.36, 88, 128, 'u', 0.9], ...row(4, 0.48, 0.225, 0.17, (i) => 142 - i * 9, 'a')], more: (k) => { k.note(1.52, 0.09, 260, 720, 0.13); k.air(1.62, 0.4, 900, 260, 0.22); } },
};
export const LAUGHERS = Object.keys(VOICES);
// Returns how long it lasts. noise: a buffer with a second of noise.
export function laugh(ctx, out, noise, who, { rate = 1, at = 0.02 } = {}) {
  const v = VOICES[who]; if (!v) return 0; const t0 = ctx.currentTime + at; const end = Math.max(...v.ha.map((h) => h[0] + h[1])); const stop = t0 + Math.max(end, 2.1) + 0.1;
  const all = ctx.createGain(); all.gain.value = v.vol; all.connect(out); const throat = ctx.createGain(); throat.gain.value = 1;
  const teeth = MOUTH.a.map((f, i) => { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = [5, 9, 9][i]; b.frequency.value = f * v.size; const g = ctx.createGain(); g.gain.value = [1, 0.75, 0.4][i]; throat.connect(b).connect(g).connect(all); return b; });
  const chest = ctx.createBiquadFilter(); chest.type = 'lowpass'; chest.frequency.value = 420 * v.size; const low = ctx.createGain(); low.gain.value = 0.22; throat.connect(chest).connect(low).connect(all);
  if (v.rasp) { const [hz, deep] = v.rasp; throat.gain.value = 1 - deep / 2; const l = ctx.createOscillator(); l.type = 'triangle'; l.frequency.value = hz; const d = ctx.createGain(); d.gain.value = deep / 2; l.connect(d).connect(throat.gain); l.start(t0); l.stop(stop); }
  const loud = ctx.createGain(); loud.gain.value = 0; loud.connect(throat); const voices = [1, 1.012].map((q, i) => { const o = ctx.createOscillator(); o.type = v.wave || 'sawtooth'; const g = ctx.createGain(); g.gain.value = i ? 0.35 : 0.8; o.connect(g).connect(loud); o.start(t0); o.stop(stop); return [o, q]; });
  const air = ctx.createBufferSource(); air.buffer = noise; air.loop = true; const puff = ctx.createGain(); puff.gain.value = 0; air.connect(puff).connect(throat); air.start(t0); air.stop(stop);
  for (const [when, len, a, b, vowel, vol] of v.ha) {
    const t = t0 + when; const wobble = 1 + (Math.random() - 0.5) * (v.wave ? 0 : 0.05); MOUTH[vowel].forEach((f, i) => teeth[i].frequency.setTargetAtTime(f * v.size, Math.max(t0, t - 0.03), 0.012));
    for (const [o, q] of voices) { o.frequency.setValueAtTime(a * q * rate * wobble, t); o.frequency.exponentialRampToValueAtTime(b * q * rate * wobble, t + len); }
    loud.gain.setValueAtTime(0, t); loud.gain.linearRampToValueAtTime(vol, t + 0.022); loud.gain.linearRampToValueAtTime(vol * 0.7, t + len * 0.6); loud.gain.linearRampToValueAtTime(0, t + len);
    if (v.breath) { puff.gain.setValueAtTime(0, Math.max(t0, t - 0.035)); puff.gain.linearRampToValueAtTime(v.breath * vol, t + 0.004); puff.gain.linearRampToValueAtTime(v.breath * 0.12, t + 0.05); puff.gain.linearRampToValueAtTime(0, t + len); }
  }
  v.more?.({
    note(when, len, a, b, vol, type = 'sine') { const t = t0 + when; const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.linearRampToValueAtTime(0, t + len); o.connect(g).connect(all); o.start(t); o.stop(t + len + 0.02); },
    air(when, len, a, b, vol, flap = 0) { const t = t0 + when; const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.3); g.gain.linearRampToValueAtTime(0, t + len); const m = ctx.createGain(); if (flap) { m.gain.value = 0.5; const l = ctx.createOscillator(); const d = ctx.createGain(); d.gain.value = 0.5; l.frequency.value = flap; l.connect(d).connect(m.gain); l.start(t); l.stop(t + len); } n.connect(f).connect(g).connect(m).connect(all); n.start(t); n.stop(t + len + 0.02); },
  }); return stop - t0;
}