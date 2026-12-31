// CharacterExpressionController: every pose and face of the comedy scenes, the same names for all heroes.
// POSES[mood](t, dir): t = seconds since the mood began, dir = -1 / 1, the side the character is busy with.
//   lean (+ forwards), roll, twist, bob: the body. arm(s, n): [forwards (minus), sideways], el(s): [bend, sideways], leg(s). s < 0 is the right hand.
//   eye: size of the eyes, small: size of the pupils, lid: -1.2 wide open .. 1 shut, joy: eyes closed from laughter, dizzy: spirals instead of pupils.
//   face: [mouth open 0..1.4, brow -1 angry .. 1 frightened, raised 0..1], shape: 'o' | 'sad' | 'flat' | 'wave' instead of the smile, tongue: 0..1.
//   blush 0..1, puffed cheeks 0..1, sweat / tears / anger / stars: small things that fly around the head, quick: how fast the body gets there.
const { sin: S, cos: C, abs, min, max, PI } = Math;
const go = (t, a, b) => { const x = min(1, max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const hump = (t, a, b) => (t <= a || t >= b ? 0 : S(((t - a) / (b - a)) * PI));
const both = (x, z) => () => [x, z]; const still = () => 0;
const belly = (t) => (s) => [-0.55 + S(t * 14 + s) * 0.08, 0.3]; const bellyEl = () => [1.25, -0.85]; // both hands on the belly
const hips = () => [0.1, 0.95]; const hipsEl = () => [0.15, -1.75];

export const POSES = {
  // --- something happens
  surprise: (t) => { const j = hump(t, 0, 0.3); return { lean: -0.24, bob: j * 0.4, eye: 1.32, small: 0.6, arm: (s) => [-0.25, 1.85 + S(t * 9 + s) * 0.08], el: () => [0.35, 0.2], leg: (s) => s * 0.22 * j, face: [1.05, 0.7, 1], shape: 'o', quick: 24 }; },
  fear: (t) => ({ lean: -0.16, bob: -0.05, jx: S(t * 52) * 0.03, eye: 1.42, small: 0.5, arm: () => [-1.5, 0.35], el: () => [1.7, -0.5], leg: (s) => S(t * 44) * 0.07 * s, face: [0.75, 1, 1], shape: 'wave', sweat: 1, quick: 20 }),
  gulp: (t) => ({ lean: -0.08, eye: 1.25, small: 0.55, arm: () => [0.05, 0.16], el: () => [0.1, 0], leg: still, bob: -hump(t, 0.25, 0.5) * 0.08, face: [0.3, 1, 0.9], shape: 'wave', sweat: 1 }),
  relief: (t) => ({ lean: -0.12 + go(t, 0.1, 0.6) * 0.2, bob: -go(t, 0.1, 0.6) * 0.06, eye: 0.95, lid: -0.05, arm: (s) => (s > 0 ? [-2.35, 0.1 + S(t * 6) * 0.25] : [0, 0.2]), el: (s) => (s > 0 ? [1.35, -0.7] : [0.2, 0]), leg: still, face: [0.75, 0.5, 0.6] }),
  // The smile dies slowly, the eyes grow, a drop of sweat.
  realize: (t) => { const k = go(t, 0.12, 0.7); return { lean: -0.05 - k * 0.1, eye: 1 + k * 0.32, small: 1 - k * 0.48, arm: (s) => [-0.3, 1.9 - k * 1.1 + s * 0.05], el: () => [0.5, 0.3], leg: still, face: [0.95 - k * 0.7, k, 0.2 + k * 0.8], shape: k > 0.75 ? 'wave' : null, sweat: k > 0.6 ? 1 : 0 }; },
  deadpan: (t) => ({ lean: 0.02, eye: 1, lid: -0.1, small: 0.85, arm: () => [0, 0.14], el: () => [0.05, 0], leg: still, face: [0.2, -0.15, 0.2], shape: 'flat', bob: 0, still: 1, t }),
  dizzy: (t) => ({ lean: S(t * 2.7) * 0.18, roll: S(t * 3.3) * 0.24, twist: C(t * 2.1) * 0.35, bob: 0, eye: 1.2, dizzy: 1, arm: (s) => [S(t * 3 + s) * 0.35, 1.05 + S(t * 4 + s) * 0.3], el: () => [0.3, 0.1], leg: (s) => S(t * 3.3 + s) * 0.28, face: [0.7, 0.4, 0.7], shape: 'wave', stars: 1 }),
  // --- plans
  sly: (t, d) => ({ lean: 0.2, roll: d * 0.08, twist: d * 0.3, eye: 0.98, lid: 0.02, arm: (s) => [-0.95 + S(t * 11) * 0.1 * s, 0.12], el: (s) => [1.0 - S(t * 11) * 0.18 * s, -0.75], leg: still, bob: abs(S(t * 5.5)) * 0.04, face: [0.7, -0.85, 0.35] }),
  strict: (t) => ({ lean: 0.1, eye: 1, lid: 0, arm: (s) => (s < 0 ? [-2.2 + S(t * 9) * 0.25, 0.25] : hips()), el: (s) => (s < 0 ? [0.5, 0] : hipsEl()), leg: still, face: [0.3, -1, 0.1], shape: 'flat' }),
  carry: (t) => ({ lean: -0.1, eye: 1, arm: both(-2.75, 0.1), el: () => [0.25, -0.15], leg: still, bob: abs(S(t * 7)) * 0.05, face: [0.95, -0.3, 0.5] }),
  offer: (t) => ({ lean: 0.12, eye: 1.02, arm: both(-1.35, 0.12), el: () => [0.35, -0.2], leg: still, bob: abs(S(t * 4)) * 0.04, face: [1, 0.2, 0.7] }),
  knead: (t) => ({ lean: 0.18, eye: 1, lid: -0.2, arm: (s) => [-1.15, 0.12 + abs(S(t * 8)) * 0.12], el: (s) => [0.75, -0.45], leg: still, roll: S(t * 8) * 0.05, face: [0.65, -0.8, 0.3], tongue: 0 }),
  coil: (t) => ({ lean: -0.42, twist: -0.75, roll: 0.12, eye: 1, lid: -0.1, arm: (s) => (s < 0 ? [1.5 + S(t * 24) * 0.12, 0.5] : [-1.2, 0.5]), el: () => [0.3, 0], leg: (s) => (s > 0 ? -1.15 : 0.12), bob: 0.05, face: [0.8, -1, 0.1] }),
  hurl: () => ({ lean: 0.62, twist: 0.6, eye: 1.05, arm: (s) => (s < 0 ? [-1.5, 0.2] : [1, 0.7]), el: () => [0.05, 0], leg: (s) => (s > 0 ? 0.3 : -0.85), face: [1.15, -1, 0.2], quick: 32 }),
  peek: (t) => ({ lean: 0.6, eye: 1.18, arm: (s) => [-0.55, 0.25], el: () => [0.4, 0], leg: still, bob: 0, face: [0.4, 0.4, 0.8], shape: 'o' }),
  lookup: () => ({ lean: -0.34, eye: 1.18, small: 0.8, arm: () => [0.1, 0.3], el: () => [0.2, 0], leg: still, face: [0.55, 0.7, 1], shape: 'o' }),
  glance: (t) => ({ twist: S(t * 4.2) * 0.75, lean: 0.06, eye: 1.15, arm: () => [-0.2, 0.3], el: () => [0.7, 0], leg: still, face: [0.3, 0.5, 0.7], shape: 'flat' }),
  ear: (t, d) => ({ lean: 0.35, roll: -d * 0.42, eye: 1.1, arm: (s) => (s === d ? [-2.2, 0.5] : [0, 0.4]), el: (s) => (s === d ? [1.7, -0.3] : [0.4, 0]), leg: still, face: [0.35, 0.3, 0.8], shape: 'o' }),
  poke: (t) => ({ lean: 0.4, eye: 1.1, arm: (s) => (s > 0 ? [-1.45 + S(t * 9) * 0.18, 0.05] : [0.3, 0.4]), el: (s) => (s > 0 ? [0.1, 0] : [0.4, 0]), leg: still, face: [0.45, 0.3, 0.7] }),
  rub: (t) => ({ lean: 0.15, eye: 1.18, arm: (s) => [-1.0 + S(t * 16) * 0.14 * s, 0.1], el: () => [0.9, -0.6], leg: still, bob: abs(S(t * 8)) * 0.08, face: [1.05, 0.2, 0.9] }),
  hush: (t, d) => ({ lean: 0.22, twist: d * 0.4, eye: 1.2, small: 0.8, arm: (s) => (s > 0 ? [-1.75, 0.05] : [-0.4, 1]), el: (s) => (s > 0 ? [1.65, -0.45] : [0.5, 0]), leg: still, face: [0.35, 0.5, 0.8], shape: 'o' }),
  shrug: (t) => { const k = go(t, 0, 0.18) - go(t, 0.7, 1); return { lean: -0.05, roll: 0.14 * k, bob: 0.06 * k, eye: 1, lid: -0.35, arm: () => [-0.5 * k, 0.35 + 0.6 * k], el: () => [0.9 * k, 0.9 * k], leg: still, face: [0.3, 0.3, 0.8 * k], shape: 'flat' }; },
  brace: () => ({ lean: 0.3, eye: 1.25, small: 0.6, arm: both(-1.45, 0.15), el: () => [0.1, -0.1], leg: (s) => (s > 0 ? -0.5 : 0.5), face: [0.5, 1, 0.8], shape: 'wave', sweat: 1 }),
  hatgrip: (t) => ({ lean: -0.05, bob: -0.12, jx: S(t * 40) * 0.015, eye: 1.2, small: 0.6, arm: both(-2.6, 0.35), el: () => [1.05, -0.65], leg: (s) => s * 0.2, face: [0.5, 1, 0.8], shape: 'wave', sweat: 1 }),
  hug: (t) => ({ lean: 0.25, eye: 1.4, small: 0.5, jx: S(t * 48) * 0.02, arm: both(-1.6, 0.25), el: () => [0.7, -0.95], leg: (s) => -0.75, bob: 0, face: [0.9, 1, 1], shape: 'wave' }),
  flutter: (t) => ({ lean: 0.9, roll: S(t * 9) * 0.12, eye: 1.45, small: 0.5, arm: both(-2.6, 0.2), el: () => [0.2, -0.25], leg: (s) => 1.0 + S(t * 26 + s * 1.5) * 0.35, face: [1.3, 1, 1], shape: 'o', quick: 20 }),
  airwalk: (t) => ({ lean: 0.08, eye: 1, arm: (s) => [S(t * 9 + (s > 0 ? PI : 0)) * 0.8, 0.3], el: () => [0.7, 0], leg: (s) => S(t * 9 + (s > 0 ? 0 : PI)) * 0.85, face: [0.8, 0, 0.3] }),
  hang: (t) => ({ lean: 0, roll: S(t * 2.4) * 0.12, eye: 1.4, small: 0.5, arm: both(-0.3, 1.2), el: () => [0.2, 0], leg: (s) => S(t * 5 + s) * 0.25, face: [0.5, 1, 1], shape: 'wave', sweat: 1 }),
  goodbye: (t) => ({ lean: 0, roll: 0.1, eye: 1.1, arm: (s) => (s > 0 ? [-0.2, 2.35 + S(t * 13) * 0.45] : [0, 0.5]), el: () => [0.1, 0], leg: (s) => S(t * 6 + s * 1.5) * 0.4, face: [0.8, 0.8, 0.9] }),
  oneleg: (t) => ({ lean: S(t * 7) * 0.12, roll: S(t * 5) * 0.2, eye: 1.25, small: 0.7, arm: (s) => [S(t * 7 + s) * 0.3, 1.55 + S(t * 5) * 0.4 * s], el: () => [0.1, 0], leg: (s) => (s > 0 ? -1.15 : 0.05), face: [0.5, 0.9, 0.9], shape: 'wave', sweat: 1 }),
  windmill: (t) => ({ lean: S(t * 9) * 0.34, roll: S(t * 7) * 0.14, eye: 1.4, small: 0.55, arm: (s) => [(t * 19 * s) % (PI * 2), 0.7], el: () => [0, 0], leg: (s) => S(t * 27 + (s > 0 ? 0 : PI)) * 0.95, face: [1.1, 1, 1], shape: 'o', spin: 1 }),
  scram: (t) => ({ lean: 0.42, eye: 1.35, small: 0.6, arm: (s) => [S(t * 24 + (s > 0 ? PI : 0)) * 1.3 - 0.3, 0.35], el: () => [1.3, 0], leg: (s) => S(t * 24 + (s > 0 ? 0 : PI)) * 1.35, bob: abs(S(t * 24)) * 0.06, face: [1.25, 1, 1], shape: 'o', sweat: 1 }),
  sneaky: (t) => ({ lean: 0.24, bob: abs(S(t * 4.5)) * 0.14, eye: 1.2, small: 0.75, arm: (s) => [-0.75, 0.55 + S(t * 4.5) * 0.1 * s], el: () => [1.4, 0.3], leg: (s) => S(t * 4.5 + (s > 0 ? 0 : PI)) * 0.7, face: [0.25, 0.7, 0.8], shape: 'flat', sweat: 1 }),
  sat: (t) => ({ lean: -0.1, bob: -0.32, eye: 1, lid: -0.15, small: 0.8, arm: () => [0.15, 0.5], el: () => [0.1, 0], leg: () => -1.45, face: [0.25, 0.1, 0.4], shape: 'flat', t }),
  sneeze: (t) => { const a = go(t, 0, 0.45); const b = go(t, 0.5, 0.58); return { lean: -0.36 * a + b * 1.0, eye: b ? 0.9 : 1.05, joy: b ? 1 : 0, lid: 0.3, arm: () => [-0.4 - b * 0.4, 0.5 + a * 0.3], el: () => [0.8, 0], leg: still, face: [0.6 + a * 0.6, 0.6, 0.9], shape: 'o', quick: 26 }; },
  taste: (t) => ({ lean: 0.04, roll: S(t * 5) * 0.08, eye: 1, lid: -0.2, arm: (s) => (s > 0 ? [-1.7, 0.15] : [0, 0.3]), el: (s) => (s > 0 ? [1.6, -0.45] : [0.4, 0]), leg: still, face: [0.35 + abs(S(t * 13)) * 0.35, 0.1, 0.8], tongue: max(0, S(t * 6.5)) }),
  yum: (t) => ({ lean: -0.06, roll: S(t * 4.5) * 0.14, twist: S(t * 2.2) * 0.2, eye: 1, joy: 1, arm: both(-1.75, 0.35), el: () => [1.75, -0.35], leg: still, face: [0.85, 0.3, 0.9], blush: 0.6 }),
  nod: (t) => ({ lean: 0.1 + S(t * 9) * 0.16, eye: 1, joy: t % 1 > 0.5 ? 1 : 0, arm: (s) => (s > 0 ? [-1.35, 0.3] : [0, 0.3]), el: (s) => (s > 0 ? [0.9, 0] : [0.4, 0]), leg: still, face: [0.85, 0, 0.7] }),
  blow: () => ({ lean: 0.3, eye: 1, lid: 0.1, arm: () => [0.1, 0.3], el: () => [0.2, 0], leg: still, face: [0.5, 0.5, 0.2], shape: 'o' }),
  beg: (t) => ({ lean: -0.18, bob: -0.12, jx: S(t * 44) * 0.02, eye: 1.4, small: 0.55, arm: (s) => [-1.9 + S(t * 8) * 0.12, 0.05], el: () => [1.1, -0.65], leg: (s) => s * 0.12, face: [0.8, 1, 1], shape: 'wave', sweat: 1 }),
  search: (t) => ({ lean: 0.22, roll: S(t * 6) * 0.14, twist: S(t * 6) * 0.22, eye: 1.1, arm: (s) => [0.05 + max(0, S(t * 12 + (s > 0 ? 0 : PI))) * -0.7, 0.35], el: () => [0.9, -0.7], leg: still, face: [0.35, 0.9, 0.6], shape: 'wave', sweat: 1 }),
  tug: (t) => ({ lean: -0.4 + S(t * 13) * 0.08, eye: 1.1, lid: 0.2, arm: both(-1.55, 0.12), el: () => [0.7 + S(t * 13) * 0.15, -0.35], leg: (s) => (s > 0 ? -0.5 : 0.35), face: [0.5, -0.4, 0.1], shape: 'wave' }),
  boot: (t) => ({ lean: -0.2 + hump(t, 0.1, 0.5) * 0.1, eye: 1, lid: 0.05, arm: (s) => [0.3 * s, 0.9], el: () => [0.6, 0], leg: (s) => (s > 0 ? 0.7 * go(t, 0, 0.16) - 2.1 * go(t, 0.18, 0.26) + 1.4 * go(t, 0.5, 0.8) : 0.05), face: [0.7, -1, 0.1], shape: 'sad', anger: 1, quick: 30 }),
  dust: (t) => ({ lean: 0.18, roll: S(t * 9) * 0.1, eye: 1, lid: -0.1, arm: (s) => [-0.35 + S(t * 15 + s) * 0.35, 0.3], el: () => [0.8, -0.6], leg: still, face: [0.35, -0.5, 0.2], shape: 'flat' }),
  // --- too early for a party
  victory: (t) => ({ lean: -0.12, bob: abs(S(t * 7)) * 0.35, roll: S(t * 7) * 0.16, twist: S(t * 2) * 0.4, eye: 1, joy: 1, arm: (s) => [-0.2, 2.45 + S(t * 14 + s) * 0.25], el: () => [0.3, 0], leg: (s) => s * abs(S(t * 7)) * 0.45, face: [1.2, 0.1, 0.9] }),
  flex: (t) => ({ lean: -0.26, roll: S(t * 5) * 0.12, eye: 0.98, lid: -0.05, arm: (s) => [-0.1, 1.55], el: (s) => [0.1, 1.55 + S(t * 10) * 0.25], leg: still, bob: abs(S(t * 5)) * 0.07, face: [1, -0.6, 0.6] }),
  boogie: (t) => ({ lean: 0.05, roll: S(t * 8) * 0.26, twist: C(t * 8) * 0.35, bob: abs(S(t * 8)) * 0.1, eye: 1, joy: 1, arm: (s) => [-0.9 + S(t * 8 + s) * 0.3, 0.5], el: () => [1.4, 0.2], leg: (s) => S(t * 8 + (s > 0 ? 0 : PI)) * 0.35, face: [1.05, -0.2, 0.7] }),
  proud: (t) => ({ lean: -0.3, twist: 0.25, eye: 1, lid: 0.15, arm: hips, el: hipsEl, leg: still, bob: abs(S(t * 3)) * 0.03, face: [0.7, -0.4, 0.9] }),
  // --- the others
  smile: (t, d) => ({ lean: 0, twist: d * 0.35, eye: 1.05, arm: () => [0, 0.28], el: () => [0.5, -0.1], leg: still, bob: abs(S(t * 4)) * 0.03, face: [0.9, 0.2, 0.8] }),
  watch: (t, d) => ({ lean: 0.08, twist: d * 0.4, eye: 1.12, arm: () => [-0.1, 0.3], el: () => [0.6, -0.2], leg: still, face: [0.45, 0.4, 0.7], shape: 'o' }),
  gasp: (t, d) => ({ lean: -0.18, twist: d * 0.35, bob: hump(t, 0, 0.25) * 0.16, eye: 1.28, small: 0.65, arm: () => [-1.8, 0.4], el: () => [1.7, -0.35], leg: still, face: [0.9, 0.8, 1], shape: 'o', quick: 20 }),
  hold: (t, d) => ({ lean: 0.18, twist: d * 0.2, roll: S(t * 27) * 0.05, bob: abs(S(t * 27)) * 0.03, jx: S(t * 40) * 0.012, eye: 1, joy: 1, arm: (s) => (s > 0 ? [-1.85, 0.1] : [-0.5, 0.3]), el: (s) => (s > 0 ? [1.75, -0.55] : [1.2, -0.8]), leg: still, face: [0.12, 0.5, 0.9], shape: 'flat', puffed: 1, blush: 0.8 }),
  laugh: (t, d) => ({ lean: -0.12 + S(t * 13) * 0.07, twist: d * 0.25, roll: S(t * 3) * 0.08, bob: abs(S(t * 13)) * 0.09, eye: 1, joy: 1, arm: (s) => (s === d ? [-0.35, 1.45] : [-0.55, 0.3]), el: (s) => (s === d ? [0.15, 0] : [1.25, -0.85]), leg: (s) => abs(S(t * 6.5)) * 0.12 * s, face: [1.15, 0.2, 0.9] }),
  clap: (t, d) => ({ lean: 0.02, twist: d * 0.3, bob: abs(S(t * 8)) * 0.06, eye: 1, joy: t % 2 > 0.8 ? 1 : 0, arm: (s) => [-1.15, 0.2 + abs(S(t * 11)) * 0.28], el: () => [0.55, -0.55 + abs(S(t * 11)) * 0.3], leg: still, face: [1.05, 0.1, 0.8] }),
  slowclap: (t, d) => ({ lean: -0.12, twist: d * 0.3, eye: 1, lid: 0.12, arm: (s) => [-1.05, 0.16 + abs(S(t * 4.4)) * 0.42], el: () => [0.6, -0.6 + abs(S(t * 4.4)) * 0.3], leg: still, face: [0.6, -0.55, 0.8] }),
  // Cannot stand up any more: back, belly, knee, back again.
  biglaugh: (t, d) => { const q = t % 2.4; const fwd = go(q, 0.95, 1.2) - go(q, 2.1, 2.4); return { lean: -0.42 + fwd * 1.05 + S(t * 15) * 0.06, twist: d * 0.2, roll: S(t * 5) * 0.1, bob: abs(S(t * 15)) * 0.1 - fwd * 0.1, eye: 1, joy: 1, arm: (s) => (fwd > 0.5 && s === d ? [-0.7 + S(t * 13) * 0.6, 0.2] : belly(t)(s)), el: (s) => (fwd > 0.5 && s === d ? [0.4, -0.2] : bellyEl()), leg: (s) => S(t * 7.5 + s) * 0.22, face: [1.3, 0.4, 1], tears: 1 }; },
  point: (t, d) => ({ lean: -0.1 + S(t * 14) * 0.05, twist: d * 0.45, bob: abs(S(t * 14)) * 0.07, eye: 1, joy: 1, arm: (s) => (s === d ? [-0.75 + S(t * 7) * 0.12, 1.15] : belly(t)(s)), el: (s) => (s === d ? [0.05, 0] : bellyEl()), leg: still, face: [1.2, 0.2, 0.9] }),
  warn: (t, d) => ({ lean: 0.1, twist: d * 0.45, bob: abs(S(t * 9)) * 0.08, eye: 1.25, small: 0.7, arm: (s) => (s === d ? [-0.85 + S(t * 16) * 0.25, 1.1] : [-0.4, 0.4]), el: (s) => (s === d ? [0.05, 0] : [0.6, 0]), leg: still, face: [0.9, 0.8, 1], shape: 'o' }),
  bow: (t) => { const k = go(t, 0.1, 0.35) - go(t, 0.85, 1.15); return { lean: k * 1.05, eye: 1, joy: k > 0.5 ? 1 : 0, arm: (s) => (s > 0 ? [-0.6 * k, 0.3] : [0.8 * k, 0.3 + 0.7 * k]), el: (s) => (s > 0 ? [1.4 * k, -0.9 * k] : [0.2, 0]), leg: (s) => (s > 0 ? 0.35 * k : 0), face: [0.95, 0, 0.8] }; },
  // --- afterwards
  angry: (t) => ({ lean: 0.24, roll: S(t * 11) * 0.09, jx: S(t * 38) * 0.015, eye: 1.05, lid: 0, arm: (s) => (s < 0 ? [-2.2 + S(t * 15) * 0.4, 0.3] : [0.2, 0.5]), el: (s) => (s < 0 ? [0.6, 0] : [0.9, 0]), leg: (s) => max(0, S(t * 11 + (s > 0 ? 0 : PI))) * -0.55, face: [0.85, -1, 0], shape: 'sad', anger: 1, blush: 0.7 }),
  sad: (t) => ({ lean: 0.42, bob: -0.05 - S(t * 2) * 0.02, eye: 1, lid: 0.05, arm: () => [-0.12, 0.08], el: () => [0.1, 0], leg: still, face: [0.5, 0.9, 0.2], shape: 'sad' }),
  shame: (t) => { const d = S(t * 3.6) > 0 ? 1 : -1; return { lean: 0.26, twist: d * 0.3, bob: -0.04, eye: 1.05, small: 0.8, arm: () => [0.75, 0.15], el: () => [0.2, -0.75], leg: (s) => (s > 0 ? -0.18 + S(t * 6) * 0.18 : 0), face: [0.35, 0.8, 0.5], shape: 'wave', blush: 1, sweat: 1, dart: d }; },
  whistle: (t) => ({ lean: -0.16, roll: S(t * 3) * 0.12, twist: 0.3, eye: 1, arm: () => [0.75, 0.15], el: () => [0.2, -0.75], leg: (s) => (s > 0 ? S(t * 6) * 0.2 : 0), bob: abs(S(t * 3)) * 0.04, face: [0.25, 0.4, 1], shape: 'o', up: 1, blush: 0.6 }),
  pout: (t) => ({ lean: 0.05, twist: -0.4, eye: 1, lid: 0.1, arm: (s) => [-0.75, 0.12], el: () => [1.25, -1.05], leg: (s) => (s > 0 ? max(0, S(t * 12)) * -0.2 : 0), face: [0.4, -0.9, 0], shape: 'sad' }),
  dazed: (t) => ({ lean: 0, roll: S(t * 3) * 0.08, eye: 1.25, small: 0.45, arm: () => [0, 0.5], el: () => [0.1, 0], leg: still, face: [0.6, 0.3, 0.9], shape: 'o', t }),
  // --- waiting
  yawn: (t) => { const k = hump(t, 0, 2.2); return { lean: -0.22 * k, eye: 1, lid: -0.5 + k * 1.1, arm: (s) => (s > 0 ? [-1.9 * k, 0.3] : [-0.35, 0.62]), el: (s) => (s > 0 ? [1.7 * k, -0.4 * k] : [0.5, -0.4]), leg: still, face: [0.5 + k * 0.7, 0.5 * k, k], shape: k > 0.35 ? 'o' : null }; },
  look_far: (t) => ({ lean: 0.14, twist: S(t * 1.1) * 0.7, eye: 1.05, lid: -0.3, arm: (s) => (s > 0 ? [-2.5, 0.15] : [-0.35, 0.42]), el: (s) => (s > 0 ? [1.5, -0.45] : [1.05, 0]), leg: still, face: [0.5, -0.2, 0.6] }),
  fiddle: (t) => ({ lean: 0.1, roll: S(t * 2.5) * 0.05, eye: 1, lid: -0.2, arm: (s) => (s > 0 ? [-1.55 + S(t * 7) * 0.08, 0.1] : [-0.2, 0.35]), el: (s) => (s > 0 ? [1.55, -0.55 + S(t * 7) * 0.1] : [0.5, 0]), leg: still, face: [0.5, 0.1, 0.6] }),
  inspect: (t) => ({ lean: 0.24, eye: 1.05, lid: -0.1, arm: (s) => (s < 0 ? [-1.25, 0.05] : [-0.5, 0.3]), el: (s) => (s < 0 ? [1.1, -0.35] : [1.0, -0.6]), leg: still, face: [0.4, -0.3, 0.6] }),
  hop: (t) => ({ lean: 0, bob: abs(S(t * 6)) * 0.22, roll: S(t * 6) * 0.08, eye: 1, arm: () => [0, 0.5 + abs(S(t * 6)) * 0.4], el: () => [0.4, 0], leg: still, face: [0.95, 0, 0.6] }),
  shake: (t) => ({ lean: 0.06, roll: S(t * 9) * 0.1, eye: 1, joy: t % 1.6 > 1 ? 1 : 0, arm: (s) => (s < 0 ? [-1.7 + S(t * 17) * 0.5, 0.35] : [0, 0.4]), el: () => [0.5, 0], leg: still, face: [1, 0, 0.8] }),
};
// The faces they pull while a mood of the old kind (fly, scared ...) is on: only small additions.
export const EXTRA = { panic: { sweat: 1, small: 0.6 }, fly: { small: 0.6 }, scared: { small: 0.6 }, teeter: { small: 0.65 }, sit: { small: 0.6 } };
