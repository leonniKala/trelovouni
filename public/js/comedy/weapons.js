// WeaponAnimationController: the weapons when they work. x.v (0..2) chooses the variant.
// Always the same order: a short throw, the blow from the side that explains the way (x.from), the victim flies at once, comes down, and only then the joke (gags.js).
import * as P from '../props.js';
import * as G from '../gadgets.js';
import { V, ease } from './director.js';
import { pressBall, trail, dodge, olive, pepperoni } from './stuff.js';
import * as J from './gags.js';
import { flight, fallTime } from '../shared/path.js';
const { sin: S, cos: C, PI, abs, max, random } = Math; const three = (f) => [f, f, f];
export const CREAM = { n: 30, colors: ['#fff3f7', '#ff9fc4', '#e5333f'], geo: 'ball', size: 0.16, speed: 5, life: 0.9 };

async function snowball(x) {
  const { p, foe } = x; const m = await pressBall(x); await x.swing(m, { ms: 260 }); await x.strike(m, foe, { ms: 720, high: x.pick(2, 1.4, 2.8), spin: (k) => { m.rotation.set(k * 11, k * 5, 0); trail(x, m); }, pass: () => dodge(x, foe, 'duck', 260) });
  x.drop(m); x.sfx('splat'); x.blow(foe, { n: 26, colors: ['#ffffff', '#dfe8ff'], stop: 30, press: 0.5, knock: 0.8 }); x.pieces(foe, { n: 7, size: 0.15 }); x.snow(x.cheek(foe), 26); const suit = J.inSnow(x, foe, x.v !== 1); x.playLaugh(p, foe.root.position);
  return (to) => x.fall(foe, to, { land: x.pick('pancake', 'head', 'roll'), flips: x.pick(-1, -2, 1), high: 1.9, gag: () => J.snowman(x, foe, suit) });
}

async function slipper(x) {
  const { p, foe } = x; const m = P.slipper(); await x.show(m, { size: 0.95, mood: 'strict', rot: [0.4, 0.4, 0], ms: 340 }); await x.swing(m, { ms: 240 });
  await x.strike(m, foe, { ms: 760, high: 1.4, spin: (k) => m.rotation.set(0.2, k * 30, 0.25), pass: () => dodge(x, foe, x.pick('duck', 'jump', 'duck'), 260) }); x.sfx('slap'); x.blow(foe, { n: 14, stop: 85, press: 0.85, knock: 1.35, size: 1 }); J.sting(x, foe); m.visible = false; x.playLaugh(p, foe.root.position);
  return (to) => x.fall(foe, to, { land: x.pick('pancake', 'bottom', 'belly'), flips: 1, high: 1.8, ms: 850, crown: m, gag: () => (x.v === 1 ? J.scolded(x, foe, m) : J.kicked(x, foe, m)) });
}

// The spring with the fist, from the box to a point. Shared with backfires.js.
export function puncher(x) {
  const fist = P.fist(); const coil = P.baked((g) => P.part(g, P.coil(6, 0.15, 0.035, 1), '#cfd3e2', [0, 0, 0], [1, 1, 1], [PI / 2, 0, 0])); fist.scale.setScalar(0.8); const d = V();
  const reach = (a, b, k) => { fist.position.lerpVectors(a, b, k); d.copy(b).sub(a).normalize(); fist.lookAt(fist.position.clone().add(d)); coil.position.copy(a); coil.lookAt(fist.position); coil.scale.set(1, 1, max(0.01, a.distanceTo(fist.position) - 0.2)); };
  return async (box, who) => { // out it comes. The blow is over in a moment, and the fist goes home while the victim is flying
    const a = box.position.clone().add(V(0, 0.85, 0)); x.add(fist, a, 0.8); x.add(coil, a); x.sfx('spring'); x.burst(a, { n: 12, colors: ['#ffb52e', '#1f6fe0'], geo: 'flat', speed: 4 }); await x.w.tween(80, (k) => reach(a, x.cheek(who, 0.35), k), ease.in); const end = x.cheek(who, -0.12); x.sfx('slap'); x.sfx('press');
    const c = fist.position.clone(); const r = who.root.position.clone(); const push = x.side(who, x.away * 0.42).sub(x.side(who, 0)); x.mood(who, 'dazed', { gaze: null }); await x.w.tween(45, (k) => { reach(a, V().lerpVectors(c, end, k).addScaledVector(push, k), 1); who.who.press = k; who.root.position.copy(r).addScaledVector(push, k); who.flip.rotation.z = -x.away * 0.22 * k; }, ease.out); end.add(push); x.blow(who, { n: 14, size: 1.6, stop: 45, press: 1, knock: 1.3 }); // the cheek gives way first, then everything goes along
    x.tween(800, (k) => reach(a, end, 1.25 - k * 0.7 + S(k * 28) * 0.2 * (1 - k))).then(() => { x.vanish(fist); x.vanish(coil); x.puff(box.position, 8); x.vanish(box); }); };
}
async function glove(x) {
  const { p, foe } = x; const h = x.from; const box = P.gift('#1f6fe0'); const punch = puncher(x); x.shot(p, { dist: 6.6 }); x.audience.watch(p.root); x.mood(p, 'offer', { gaze: foe }); x.sfx('innocent'); x.add(box, x.hands(p), 0.35); await x.tween(300, () => box.position.copy(x.hands(p)));
  await x.cross(box, foe, { ms: 650, high: 2.6, to: x.side(foe, h * 1.5, 0, 0.2), spin: (k) => { box.scale.setScalar(0.35 + k * 0.6); box.rotation.y = k * 6; } }); box.rotation.y = 0; x.sfx('ding'); x.puff(box.position, 6); x.shot(x.side(foe, h * 0.6, 0.3), { dist: 6.6 }); x.turn(foe, h * 0.7, 160); x.mood(foe, x.pick('yum', 'peek', 'offer'), { gaze: box }); await x.tween(360, (k) => { box.rotation.z = S(k * 40) * 0.06; }); box.rotation.z = 0;
  await punch(box, foe); x.playLaugh(p, foe.root.position);
  return (to) => x.fall(foe, to, { land: x.pick('head', 'bottom', 'belly'), turn: x.pick(4, 0, 2), flips: x.pick(0, -2, 1), high: x.pick(2.2, 3.2, 2.4), gag: () => x.pick(J.intact, J.bump, J.casual)(x, foe) });
}

async function cake(x) {
  const { p, foe } = x; const m = P.cake(); await x.show(m, { size: 0.95, over: false, mood: 'offer', ms: 340 }); x.sfx('choir', { vol: 0.6 }); await x.swing(m, { ms: 260 }); m.scale.setScalar(0.95);
  await x.strike(m, foe, { ms: 760, high: x.pick(2.2, 1.6, 2.8), spin: (k) => { m.rotation.set(0, k * 14, S(k * 9) * 0.3); if (k > 0.4 && foe.who.mood !== 'yum') x.mood(foe, 'yum', { gaze: m }); } });
  x.drop(m); x.sfx('splat'); x.burst(x.cheek(foe), CREAM); x.blow(foe, { n: 10, colors: ['#ff9fc4', '#d9101f'], stop: 50, press: 0.45, knock: 0.7 }); x.pieces(foe, { n: 6, colors: ['#fff3f7', '#ff9fc4', '#e9b872'], size: 0.12 }); J.inCream(x, foe); x.playLaugh(p, foe.root.position);
  return (to) => x.fall(foe, to, { land: x.pick('bottom', 'roll', 'pancake'), high: 1.9, ms: 900, flips: x.pick(1, -2, 1), gag: () => J.dessert(x, foe) });
}

export function blast(x, at, who) { x.sfx('bang'); x.sfx('party', { vol: 0.6 }); x.confetti(at, 60); x.w.fx.ring(at, 2.4, '#ffe066'); x.stars(at, 16); x.burst(at, { n: 12, colors: ['#6a6272', '#a19aac'], fade: true, size: 0.42, speed: 3, g: -0.6, life: 1.1 }); x.shake(0.15); x.hitstop(45); if (who) { x.boing(who, 10); x.jolt(who, 1.1, 0.5); x.playHatBounce(who); } }
export const sparks = (x, m) => { if (random() < 0.5) { const u = m.localToWorld(V(0.17, 0.57, 0)); x.burst(u, { n: 2, colors: ['#ffe066', '#ff9d2e'], glow: true, size: 0.055, speed: 2.4, life: 0.4 }); } };
async function cracker(x) {
  const { p, foe } = x; const h = x.from; const m = P.cracker(); await x.show(m, { size: 1.1, mood: 'sly', ms: 340 }); await x.swing(m, { ms: 260 }); await x.cross(m, foe, { ms: 760, high: 2.4, to: x.side(foe, h * 0.95, 0.42, 0.25), spin: (k) => { m.rotation.set(k * 12, 0, 0); sparks(x, m); } }); m.rotation.set(0, 0, 0.15); x.sfx('plop'); x.shot(foe, { dist: 6.6 });
  x.turn(foe, h * 0.6, 160); x.mood(foe, x.pick('inspect', 'blow', 'fear'), { gaze: m }); x.sfx('fuse'); await x.tween(520, (k) => { sparks(x, m); m.scale.setScalar(1.1 + abs(S(k * 9)) * 0.2); });
  const at = m.position.clone(); x.drop(m); blast(x, at, foe); x.playLaugh(p, foe.root.position);
  return (to) => x.fall(foe, to, { land: x.pick('belly', 'pancake', 'head'), high: x.pick(2.6, 3, 3.6), flips: 2, level: 3, smoke: true, gag: () => J.sooty(x, foe) });
}

// The clown shoots out of the box and butts. Shared with backfires.js.
export async function butt(x, box, who) {
  const u = box.userData; x.sfx('spring'); x.sfx('horn'); await x.w.tween(120, (k) => { u.open(k); u.out(k * 1.75); u.tongue(k * 1.3); }, ease.back); x.mood(who, 'surprise', { gaze: box }); await x.w.tween(110, (k) => u.lean(k * 1.15), ease.in); x.sfx('slap'); x.blow(who, { size: 1.6, stop: 70, press: 0.9, knock: 1.2 });
  x.tween(700, (k) => { u.lean(S(k * 24) * 0.4 * (1 - k)); }).then(() => { x.sfx('haSausage', { vol: 0.6 }); return x.tween(320, (k) => { u.out(1.75 * (1 - k)); u.tongue(1 - k); u.open(1 - k); }); }).then(() => x.vanish(box));
}
async function clown(x) {
  const { p, foe } = x; const h = x.from; const box = G.clownBox(); const u = box.userData; await x.show(box, { size: 0.55, over: false, mood: 'offer', ms: 340 }); await x.cross(box, foe, { ms: 700, high: 2.4, to: x.side(foe, h * 1.5, 0, 0.1), spin: (k) => box.scale.setScalar(0.55 + k * 0.5) }); x.puff(box.position, 6); x.sfx('bump'); box.rotation.y = x.view(foe) - h * 0.9; x.shot(x.side(foe, h * 0.7, 0.3), { dist: 6.8 });
  x.turn(foe, h * 0.7, 160); x.mood(foe, x.pick('inspect', 'ear', 'peek'), { gaze: box }); x.sfx('crank'); await x.tween(560, (k) => { u.crank.rotation.x -= 0.28; box.scale.set(1.05, 1.05 + S(k * 40) * 0.05, 1.05); }, ease.lin); await butt(x, box, foe); x.playLaugh(p, foe.root.position);
  return (to) => x.fall(foe, to, { land: x.pick('bottom', 'head', 'pancake'), high: 2.4, flips: x.pick(1, 2, -1), turn: x.pick(0, 2, 0), gag: () => J.honk(x, foe) });
}

async function pizza(x) {
  const { p, foe } = x; const face = x.v === 1; const m = P.pizza(false); await x.show(m, { size: 0.85, mood: 'proud', rot: [0.25, 0, 0], ms: 340 }); await x.swing(m, { ms: 260 });
  await x.strike(m, foe, { ms: 820, high: 1.5, spin: (k) => { m.rotation.set(0.2, k * 26, 0); if (k > 0.4 && foe.who.mood !== 'yum') { x.mood(foe, 'yum', { gaze: m }); x.sfx('sniff'); } } }); x.sfx('splat'); x.blow(foe, { n: 14, colors: ['#ffd35c', '#d8382f', '#2f8f46'], stop: 50, press: 0.4, knock: 0.7 }); x.pieces(foe, { n: 5, make: (i) => (i % 2 ? olive() : pepperoni()) }); J.onHead(x, foe, m, face); x.playLaugh(p, foe.root.position);
  return (to) => x.fall(foe, to, { land: x.pick('bottom', 'pancake', 'roll'), high: 1.9, flips: 1, gag: () => J.cheesy(x, foe, m, face) });
}

// ------------------------------------------------------------ the ones for the own feet
// Lays the peel down and looks like an angel. Whoever steps on it later gets a scene from slips.js.
async function banana(x) {
  const { p } = x; const m = P.banana(); await x.show(m, { size: 1.1, mood: 'sly' }); const goal = x.w.spot(p.pos); const a = m.position.clone();
  if (x.v === 0) { x.mood(p, 'whistle', { gaze: null }); x.sfx('innocent'); await x.wait(420); x.sfx('slip'); await x.tween(420, (k) => { m.position.lerpVectors(a, goal, k); m.position.y += S(k * PI) * 0.4; m.rotation.y = k * 3; }, ease.in); }
  else if (x.v === 1) { x.turn(p, 0.5); x.mood(p, 'hurl', { gaze: null }); x.sfx('whoosh'); await x.tween(780, (k) => { m.position.lerpVectors(a, goal, k); m.position.y += S(k * PI) * 2.4; m.rotation.x = k * PI * 6; }, ease.lin); m.rotation.x = 0; x.mood(p, 'proud', { gaze: 'camera' }); }
  else { x.mood(p, 'poke', { gaze: m }); await x.tween(520, (k) => m.position.lerpVectors(a, goal, k)); for (const q of [0.5, -0.4]) { x.sfx('tick'); await x.tween(200, (k) => { m.rotation.y += q * 0.1 * k; }); } x.mood(p, 'nod', { gaze: m }); }
  x.sfx('squish'); m.scale.setScalar(1.3); x.w.tween(200, (k) => m.scale.setScalar(1.3 + S(k * PI) * 0.2)); x.mood(p, x.pick('hush', 'whistle', 'sneaky'), { gaze: 'camera' }); x.sfx('hush'); x.audience.laugh(1, p.root); await x.wait(620); return null;
}

// The Christmas tree with an engine. Shared with backfires.js.
export const flame = (x, tree, n = 2) => { x.burst(tree.position.clone().add(V(0, -0.1, 0)), { n, colors: ['#ffb13d', '#ff5b3d', '#ffe066'], glow: true, size: 0.14, speed: 1.6, g: 1, life: 0.45 }); if (random() < 0.5) x.burst(tree.position, { n: 1, colors: ['#ffffff', '#dfe6ff'], fade: true, size: 0.32, speed: 1.2, g: -0.2, life: 0.9 }); };
const kicked = (t) => t + 0.3 * S(2 * PI * t) / (2 * PI);
export async function ride(x, tree, to, { ms = 1700, high = 4.5, wild = 0.5, seat = 1.15 } = {}) {
  const { p } = x; const from = tree.position.clone(); const y0 = p.root.position.y; await x.w.tween(130, (k) => { tree.position.y = from.y - 0.16 * k; tree.scale.set(0.62 * (1 + 0.16 * k), 0.62 * (1 - 0.24 * k), 0.62 * (1 + 0.16 * k)); p.root.position.y = y0 - 0.3 * k; p.who.flat = 1 - 0.28 * k; flame(x, tree); }, ease.out); tree.position.copy(from); tree.scale.setScalar(0.62); x.shake(0.15); x.boing(p, 6); if (!x.calm) p.who.whip(x.away * 5, -4); let heading = null; let bank = 0; let puffs = 0; /* it goes down before it goes up */ x.mood(p, 'hang', { gaze: null }); x.sfx('whoosh'); x.sfx('whistleUp', { rate: 0.8 }); x.shot(p, { dist: 11, el: 0.2, fast: 7, glide: true }); const last = from.clone(); const v = V();
  await x.w.travel(tree, from, to, fallTime(ms, flight(from, to)), high, (k) => { v.copy(tree.position).sub(last); last.copy(tree.position); const f = S(k * PI); if (v.x * v.x + v.z * v.z > 0.0004) { const h = Math.atan2(v.x, v.z); const t = heading === null ? 0 : Math.atan2(S(h - heading), C(h - heading)); heading = h; bank += (max(-0.55, Math.min(0.55, t * 9)) - bank) * 0.12; } tree.rotation.set(S(k * 17) * 0.25 * wild, tree.rotation.y + 0.09, S(k * 13) * 0.35 * wild - bank); if (k > puffs) { puffs += 0.03 + random() * 0.03; x.burst(tree.position, { n: 1, colors: ['#ffffff', '#eef2ff', '#ffe9d2'], fade: true, size: 0.17 + random() * 0.15, speed: 0.5, g: -0.12, life: 1.7, grow: 0.3 }); } p.root.position.copy(tree.position); p.root.position.y += seat; p.flip.rotation.z = S(k * 40) * 0.12 - f * 0.5 * x.away - bank * 0.8; p.flip.rotation.x = -f * 0.7; p.who.flat = 1 + f * 0.25; if (!x.w.skip) flame(x, tree); const a = k * 30; if (random() < 0.4) x.burst(tree.position.clone().add(V(C(a) * 0.9, 1, S(a) * 0.9)), { n: 1, colors: ['#ff4d6d', '#ffd23f', '#5ec8f2'], geo: 'ball', size: 0.1, speed: 0.4, g: 2, life: 0.8 }); }, kicked);
  p.flip.rotation.set(0, 0, 0); p.who.flat = 1; tree.rotation.set(0, 0, 0); x.arrive(p);
}
// It grows under the feet, lights up, and is gone.
export async function sprout(x, tree) {
  const { p } = x; const a = x.home(p); x.shot(p, { dist: 7.6, up: 1.4 }); x.audience.watch(p.root); x.mood(p, 'peek', { gaze: null }); x.sfx('rumble', { vol: 0.5 }); x.sfx('magic'); x.add(tree, a, 0.01); x.puff(a, 10); await x.tween(520, (k) => { tree.scale.setScalar(max(0.01, 0.62 * k)); p.root.position.y = a.y + 1.2 * k; }, ease.back); x.boing(p); x.mood(p, 'inspect', { gaze: tree });
  for (let i = 0; i < 4; i++) { x.sfx('ding', { rate: 0.8 + i * 0.15, vol: 0.7 }); x.burst(tree.position.clone().add(V(C(i * 2) * 0.55, 0.35 + i * 0.27, 0.5)), { n: 5, colors: [['#ff4d6d', '#ffd23f', '#5ec8f2', '#7ee081'][i]], glow: true, size: 0.07, speed: 1.6, life: 0.5 }); await x.wait(80); }
  x.mood(p, 'hug', { gaze: 'camera' }); x.sfx('fuse'); await x.tween(300, (k) => { tree.position.x = a.x + S(k * 60) * 0.04; tree.rotation.z = S(k * 50) * 0.05; p.root.position.x = tree.position.x; if (random() < 0.4) flame(x, tree, 1); }, ease.lin); x.sfx('bang', { vol: 0.5 }); x.puff(a, 22); x.snow(a, 24); x.shake(0.13);
}
async function rocket(x) {
  const { p } = x; const tree = P.rocket(); await sprout(x, tree);
  return async (to) => { await ride(x, tree, to, { wild: x.pick(0.5, 1, 1.6), high: x.pick(4.2, 6, 3.4) }); x.sfx('bump'); x.impact(to); x.puff(to, 14); x.tween(200, (k) => { p.root.position.y = to.y + 1.15 * (1 - k); }).then(() => { p.root.position.copy(to); }); await x.vanish(tree, 220); x.confetti(x.on(p, 1), 14); x.playSpectatorReaction(2, p); const star = P.baked((g) => P.part(g, P.STAR(0.3, 0.07, 0.48), P.GOLD, [0, 0, 0], [1, 1, 1], [0, 0, 0])); x.add(star, x.crown(p)); x.shot(p, { dist: 6.6 }); x.mood(p, x.pick('dazed', 'proud', 'victory'), { gaze: 'camera' }); await x.onHead(p, star, { size: 1 }); x.stars(x.crown(p), 10); x.sfx('tada', { vol: 0.6 }); x.playPrematureCelebration(p); await x.wait(900); };
}

export const WEAPONS = { snowball: three(snowball), slipper: three(slipper), glove: three(glove), cake: three(cake), cracker: three(cracker), clown: three(clown), banana: three(banana), pizza: three(pizza), rocket: three(rocket) };
