// How every hero crosses a tile. The pace is in shared/data.js, because the server waits for it too.
// path(k, i, last, top): k runs 0..1 on one tile, i is the number of the tile, last = the one where it stops, top = the finish.
//   p: how far it is, y: height, side: to the side, flip: somersault (radians).
// pose(k, i, t, last): the body. arm(s) and el(s): s < 0 is the right hand, which holds the thing. Forwards is minus.
// beats(i, last): [when, sound, wobble, what the ground does].
const { PI, sin: S, abs, min, max } = Math;
const go = (k, a, b) => { const x = min(1, max(0, (k - a) / (b - a))); return x * x * (3 - 2 * x); };
const hump = (k, a, b) => (k <= a || k >= b ? 0 : S(((k - a) / (b - a)) * PI));
const ouch = (i) => i % 3 === 1; const third = (i) => i % 3 === 2;

export const GAITS = {
  // Plants the stick, then drags one foot after the other up to it.
  grandpa: {
    path: (k) => ({ p: (go(k, 0.32, 0.62) + go(k, 0.66, 0.96)) / 2, y: (hump(k, 0.32, 0.62) + hump(k, 0.66, 0.96)) * 0.08 }),
    pose(k) {
      const a = hump(k, 0.32, 0.62); const b = hump(k, 0.66, 0.96); const reach = go(k, 0, 0.24) - go(k, 0.36, 0.96);
      return { lean: 0.3 + reach * 0.1, roll: (a - b) * 0.13, twist: reach * 0.22, bob: -0.03, hold: 1, arm: (s) => (s < 0 ? [-0.2 - reach * 0.95 - hump(k, 0, 0.24) * 0.3, 0.4] : [0.55, 0.7]), el: (s) => (s < 0 ? [0.4 - reach * 0.2, -0.15] : [-0.3, -1.7]), leg: (s) => (s > 0 ? a : b) * -0.6 };
    },
    beats: () => [[0.27, 'cane', 0], [0.6, 'shuffle', -1], [0.95, 'shuffle', -1]],
  },
  // Bent, one hand (with the bag) on her waist, swinging from hip to hip. Every third tile the back cracks and she has to straighten up.
  granny: {
    path(k, i) { const e = ouch(i) ? 0.62 : 0.98; const h = e / 2; return { p: (go(k, 0, h) + go(k, h, e)) / 2, y: (hump(k, 0, h) + hump(k, h, e)) * 0.08 }; },
    pose(k, i, t) {
      const e = ouch(i) ? 0.62 : 0.98; const a = hump(k, 0, e / 2); const b = hump(k, e / 2, e); const o = ouch(i) ? hump(k, 0.6, 1.05) : 0;
      return { lean: 0.36 - o * 0.62, roll: (a - b) * 0.24, twist: (a - b) * 0.2, eye: 1 + o * 0.45, hold: 0.8, arm: (s) => (s < 0 ? [0.75 - o * 0.15, 0.75] : [-0.35 + (a - b) * 0.6, 0.45 + o * 1.3]), el: (s) => (s < 0 ? [0.1, -1.75] : [0.7, 0.1]), leg: (s) => (s > 0 ? a : b) * -0.6 };
    },
    beats: (i) => (ouch(i) ? [[0.3, 'shuffle', -1], [0.6, 'shuffle', -1], [0.66, 'crack', 3]] : [[0.48, 'shuffle', -1.4], [0.96, 'shuffle', -1.4]]),
  },
  // A captain on dry land: turns his wheel and sails in curves, as if the mountain rolled under him.
  octopus: {
    path: (k, i) => ({ p: k, y: 0.07 + abs(S(k * PI * 2)) * 0.08, side: S((i + k) * PI) * 0.3 }),
    pose(k, i, t) {
      const w = S((i + k) * PI);
      return { lean: 0.06 + S(k * PI * 2) * 0.08, roll: w * -0.27, twist: w * 0.35, hold: 1, spin: w * -3, arm: (s) => (s < 0 ? [-1.05, 0.12] : [-1.15 - w * 0.25, 0.15]), el: (s) => (s < 0 ? [0.55, -0.35] : [0.5 + w * 0.2, -0.75]), leg: (s) => S(t * 15 + (s > 0 ? PI : 0)) * 0.45 };
    },
    beats: () => [[0.35, 'squish', -1.6], [0.85, 'squish', -1.6]],
  },
  // Crawls at full speed with a wagging bottom; every third tile is a frog jump on the tummy.
  baby: {
    path: (k, i) => (third(i) ? { p: go(k, 0.12, 0.85), y: hump(k, 0.12, 0.85) * 0.85 } : { p: k, y: abs(S(k * PI * 3)) * 0.07 }),
    pose(k, i, t) {
      if (third(i)) { const f = hump(k, 0.08, 0.95); return { lean: -0.18 * f, roll: 0, twist: 0, eye: 1 + f * 0.4, arm: () => [-0.9 * f, 0.15 + 1.3 * f], el: () => [0.1, 0], leg: () => 1.35 + f * 0.35 }; }
      const w = S(t * 24); return { lean: 0.04, roll: w * 0.13, twist: w * 0.24, bob: abs(w) * 0.05, arm: (s) => [w * -s * 0.75, 0.14], el: () => [0.12, 0], leg: (s) => 1.35 + w * s * 0.45 };
    },
    beats: (i) => (third(i) ? [[0.1, 'pop', 3], [0.86, 'boing', -6]] : [[0.3, 'pat', -0.6], [0.63, 'pat', -0.6], [0.95, 'pat', -0.6]]),
  },
  // Has no knees to speak of: jumps like in a sack race, and every third jump is a somersault.
  sausage: {
    path: (k, i) => ({ p: go(k, 0.12, 0.9), y: hump(k, 0.12, 0.9) * (third(i) ? 1.35 : 0.8), flip: third(i) ? go(k, 0.18, 0.86) * PI * 2 : 0 }),
    pose(k, i) {
      const f = hump(k, 0.1, 0.92); const down = 1 - go(k, 0, 0.14) + go(k, 0.9, 1);
      return { lean: 0.22 - go(k, 0.12, 0.9) * 0.34, roll: (i % 2 ? 1 : -1) * f * 0.12, twist: 0, bob: -0.12 * down, eye: 1 + f * 0.3, arm: () => [-0.2, 0.35 + f * 1.9], el: () => [0.5 - f * 0.4, 0], leg: () => (0.5 - go(k, 0.12, 0.9)) * 1.1 * f };
    },
    beats: (i) => [[0.12, third(i) ? 'whoosh' : 'hop', 4], [0.9, 'step', -5]],
  },
  // One wheel and no brakes: sets off leaning back, rolls faster and faster, cannot stop, comes back.
  robot: {
    path: (k, i, last, top) => { const p = last ? (k < 0.4 ? k / 0.4 : 1 + (top ? 0 : S(((k - 0.4) / 0.6) * PI) * 0.34)) : i ? k : k * k * (2 - k); return { p, y: 0.05 + abs(S(k * PI * 2)) * 0.03, side: last ? 0 : S((i + k) * PI) * 0.14 }; },
    pose(k, i, t, last) {
      const stop = last ? go(k, 0.3, 0.45) - go(k, 0.88, 1) : 0; const start = i ? 0 : 1 - go(k, 0.3, 1);
      return { lean: 0.24 - start * 0.55 - stop * 0.72 + stop * S(t * 9) * 0.1, roll: S((i + k) * PI) * 0.2 * (1 - stop), twist: stop * S(t * 13) * 0.25, eye: 1.2 + stop * 0.45, arm: (s) => [S(t * (stop ? 24 : 13) + s) * (0.35 + stop * 0.7), 1.15 + stop * 1.1 + S(t * 17 + s) * 0.25], el: () => [0.2, 0], leg: () => 0 };
    },
    beats: (i, last) => (last ? [[0.05, 'motor', 0], [0.42, 'skid', -4, 'dust'], [0.98, 'step', -3]] : [[0.05, 'motor', 0]]),
  },
  // Tiny wings, big belly: flaps like mad, hardly leaves the ground and lands like a sack. The biscuit stays level.
  dragon: {
    path: (k) => ({ p: go(k, 0.14, 0.82), y: hump(k, 0.14, 0.82) * 0.62 + hump(k, 0.2, 0.76) * S(k * 60) * 0.04 }),
    pose(k, i, t) {
      const f = go(k, 0.08, 0.2) - go(k, 0.74, 0.84); const side = i % 2 ? 1 : -1;
      return { lean: 0.1 + f * 0.12, roll: side * (0.16 * f - hump(k, 0.8, 1) * 0.1), twist: side * 0.16 * f, bob: -0.08 * (1 - f), eye: 1 + f * 0.12, hold: 1, flap: f, arm: (s) => (s < 0 ? [-0.95, 0.5] : [0, 0.9 + f * (0.7 + S(t * 34) * 0.5)]), el: (s) => (s < 0 ? [1.1, 0.1] : [0.1, 0.2]), leg: (s) => f * (0.25 + S(t * 26 + (s > 0 ? PI : 0)) * 0.55) };
    },
    beats: () => [[0.14, 'flutter', 3], [0.82, 'thud', -7, 'shake']],
  },
};
