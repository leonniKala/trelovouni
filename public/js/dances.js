// How every hero dances at the top after winning. b counts beats.
// move(b): y: height, side: to the side, turn: around itself, flip: head over heels (radians).
// pose(b, t): the body, the same as in gaits.js. arm(s) and el(s): s < 0 is the right hand, which holds the thing.
const { PI, sin: S, cos: K, abs, floor, max, min } = Math;
const go = (k, a, b) => { const x = min(1, max(0, (k - a) / (b - a))); return x * x * (3 - 2 * x); };
const hump = (k, a, b) => (k <= a || k >= b ? 0 : S(((k - a) / (b - a)) * PI));
const beat = (b) => abs(S(b * PI)); // up between the beats, down on them
export const TEMPO = 2.1; // beats in a second

export const DANCES = {
  // Zeibekiko: arms wide open, slow turns, and down to slap the floor.
  grandpa: {
    move(b) { const q = b % 16; return { turn: go(q, 1, 6) * PI * 2 - go(q, 11, 15) * PI * 2, side: S(b * PI / 4) * 0.35, y: hump(q, 14, 15.4) * 0.5 }; },
    pose(b) {
      const q = b % 16; const low = go(q, 6.5, 7.4) - go(q, 9.6, 10.6); const slap = low * abs(S(b * PI)); const sway = S(b * PI / 2);
      return { lean: 0.06 + low * 0.55, roll: sway * 0.22 * (1 - low), twist: S(b * PI / 4) * 0.25, bob: -0.2 * low, hold: 1 - low * 0.4, eye: 1 + low * 0.2, arm: (s) => (low > 0.5 && s > 0 ? [-0.9 + slap * 0.6, 0.2] : [-0.15, 1.5 + s * sway * 0.3]), el: (s) => [0.1, 0.35 + s * sway * 0.25], leg: (s) => (s > 0 ? max(0, sway) : max(0, -sway)) * -0.95 * (1 - low) - low * 0.5 };
    },
  },
  // Can-can with the bag whirling over her head.
  granny: {
    move: (b) => ({ y: beat(b) * 0.22, side: S(b * PI / 8) * 0.3, turn: go(b % 16, 12, 15) * PI * 2 }),
    pose(b, t) {
      const n = floor(b) % 2 ? 1 : -1; const kick = S((b % 1) * PI);
      return { lean: -0.12 - kick * 0.16, roll: n * kick * 0.16, twist: n * kick * 0.3, hold: 0, eye: 1.1, arm: (s) => (s < 0 ? [S(t * 13) * 0.45, 2.75 + K(t * 13) * 0.35] : [0.1, 0.95]), el: (s) => (s < 0 ? [0.15, 0] : [0.1, -1.7]), leg: (s) => (s === n ? -1.75 * kick : 0.1) };
    },
  },
  // Belly dance with eight hips. The wheel spins like a wheel of fortune.
  octopus: {
    move: (b) => ({ y: beat(b) * 0.12, side: S(b * PI / 2) * 0.4, turn: go(b % 12, 8, 11.5) * PI * 4 }),
    pose(b, t) {
      const w = S(b * PI);
      return { lean: K(b * PI) * 0.16, roll: w * 0.24, twist: w * 0.5, hold: 1, spin: b * 2.4, arm: (s) => (s < 0 ? [-0.9, 1.1 + w * 0.2] : [S(t * 5) * 0.3, 1.9 + S(b * PI + 1) * 0.6]), el: (s) => (s < 0 ? [0.5, 0.6] : [0.2, S(b * PI * 2) * 0.8]), leg: (s) => max(0, s * w) * -0.6 };
    },
  },
  // Bounces on the nappy and claps, then spins on its head.
  baby: {
    move(b) { const q = b % 16; const up = go(q, 7, 8.2) - go(q, 14, 15.2); return { flip: up * PI, turn: go(q, 7.8, 14.6) * PI * 10, y: (1 - up) * beat(b) * 0.4 + hump(q, 7, 8.2) * 0.8 + hump(q, 14, 15.2) * 0.8 }; },
    pose(b, t) {
      const q = b % 16; const up = go(q, 7, 8.2) - go(q, 14, 15.2);
      if (up > 0.5) return { lean: 0, roll: 0, twist: 0, eye: 1.4, arm: (s) => [0, 1.5 + S(t * 9 + s) * 0.15], el: () => [0.1, 0], leg: (s) => 1.35 + S(t * 14 + s) * 0.6 };
      const clap = abs(S(b * PI)); return { lean: -0.7, roll: S(b * PI) * 0.16, twist: S(b * PI / 2) * 0.3, bob: 0, eye: 1.15, arm: () => [-1.55, 0.05 + clap * 0.75], el: () => [0.15, -0.35], leg: (s) => -1.4 + S(b * PI * 2 + s) * 0.25 };
    },
  },
  // The twist, down to the ground and up again, and a somersault to finish.
  sausage: {
    move(b) { const q = b % 12; return { y: hump(q, 10, 11.8) * 1.5, flip: go(q, 10.2, 11.6) * PI * 2, turn: S(b * PI) * 0.6 * (q < 10 ? 1 : 0), side: S(b * PI / 6) * 0.35 }; },
    pose(b) {
      const q = b % 12; const low = q < 10 ? (1 - K((q / 10) * PI * 4)) / 2 : 0; const w = S(b * PI);
      return { lean: 0.12 * low, roll: w * 0.2, twist: w * -0.75, bob: -0.24 * low, eye: 1.1, arm: (s) => [s * w * 0.9, q > 10 ? 2.5 : 0.75], el: () => [1.1, 0], leg: (s) => s * w * 0.3 - low * 0.35 };
    },
  },
  // The robot, of course: every beat a new corner, with a jerk.
  robot: {
    move(b) { const n = floor(b); const k = go(b - n, 0, 0.22); const at = (i) => [0, 0.7, -0.7, 0, PI / 2, PI, PI * 1.5, PI * 2][((i % 8) + 8) % 8]; const from = at(n - 1) === PI * 2 ? 0 : at(n - 1); return { turn: from + (at(n) - from) * k, y: hump(b - n, 0, 0.25) * 0.1, side: 0 }; },
    pose(b, t) {
      const n = floor(b) % 8; const shake = S((b % 1) * 40) * max(0, 0.25 - (b % 1)) * 0.5; const R = [[-1.5, 0.1], [0, 1.55], [0, 1.55], [-1.5, 0.1], [0, 1.55], [-1.5, 0.1], [0, 1.55], [0, 2.8]][n]; const L = [[0, 1.55], [-1.5, 0.1], [0, 1.55], [-1.5, 0.1], [0, 1.55], [0, 1.55], [-1.5, 0.1], [0, 2.8]][n];
      return { lean: [0, 0.3, 0, -0.2, 0, 0.3, 0, -0.1][n] + shake, roll: [0.2, 0, -0.2, 0, 0.2, 0, -0.2, 0][n], twist: shake, hold: 0, eye: n === 7 ? 1.4 : 1, arm: (s) => (s < 0 ? R : L), el: (s) => (n % 2 ? [1.55, 0] : [0, s * (n % 4 ? 1.5 : -1.5)]), leg: () => 0 };
    },
  },
  // A ballerina of two tons: pirouettes on one toe, a leap, and the whole mountain shakes.
  dragon: {
    move(b) { const q = b % 12; return { turn: go(q, 1, 7.5) * PI * 6, y: 0.05 + hump(q, 8.5, 10.5) * 1.1, side: S(b * PI / 6) * 0.25 }; },
    pose(b, t) {
      const q = b % 12; const spin = go(q, 0.5, 1.5) - go(q, 7, 8); const leap = hump(q, 8.4, 10.6);
      return { lean: -0.05 + leap * 0.15, roll: spin * S(b * PI * 2) * 0.05 + (1 - spin) * S(b * PI) * 0.14, twist: 0, bob: q > 10.5 && q < 11.3 ? -0.14 : 0, hold: 1, flap: leap, eye: 1 + leap * 0.15, arm: (s) => (s < 0 ? [-0.7, 0.8 + spin * 0.7] : [-0.2, 1 + spin * 1.75 + leap * 0.5]), el: (s) => (s < 0 ? [0.8, 0.2] : [0.3, spin * -0.7]), leg: (s) => (s > 0 ? -1.15 * spin - 1.1 * leap : 1 * leap) };
    },
  },
};
