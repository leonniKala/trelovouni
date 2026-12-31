// WeaponBackfireController: the weapon changes its mind. Nothing on the screen gives it away before the course changes.
// The order: sly throw, the target gets away, a party that comes too early, the blow from the side that explains the way (x.from), the flight at once, and then the joke (gags.js).
import * as THREE from 'three';
import * as P from '../props.js';
import * as G from '../gadgets.js';
import { V, ease } from './director.js';
import { pressBall, trail, dodge, shamed } from './stuff.js';
import { CREAM, blast, sparks, sprout, ride, puncher, butt } from './weapons.js';
import * as J from './gags.js';
const { sin: S, cos: C, PI, abs } = Math; const three = (f) => [f, f, f];
const sideOf = (x) => Math.sign(x.foe.pos - x.p.pos) || 1;

// Over the target and away.
async function miss(x, m, spin, high = 1.8) { const { foe } = x; const s = sideOf(x); let low = false; await x.cross(m, foe, { ms: 760, high, to: x.side(foe, s * 3.5, 2.4, -0.3), spin: (k) => { spin(k); if (k > 0.5 && !low) { low = true; dodge(x, foe, x.pick('duck', 'jump', 'duck'), 320); } } }); m.visible = false; }
// The thrower is already celebrating.
async function tooEarly(x, ms = 460) { const { p, foe } = x; x.mood(foe, 'relief', { gaze: null }); x.shot(p, { dist: 7, cut: !x.close(p, foe), fast: 9 }); x.turn(p, 0, 120); x.playPrematureCelebration(p); await x.wait(ms); }
// And there it is again.
async function home(x, m, { spin, up = 2.4, ms = 420, to } = {}) { const { p } = x; await tooEarly(x); m.visible = true; x.sfx('whistleDown', { rate: 1.7 }); x.look(p, m); await x.comeBack(m, { s: x.from, from: 6, up, ms, high: 0.5, spin, to: to || (() => x.cheek(p)) }); }
const wow = async (x) => { x.mood(x.p, 'realize', { gaze: 'camera' }); await x.peak(300); };

async function snowball(x) {
  const { p } = x; const m = await pressBall(x); await x.swing(m, { ms: 260 }); await miss(x, m, (k) => { m.rotation.x = k * 12; trail(x, m); }); const size = x.pick(3.2, 2.8, 2.2); m.scale.setScalar(size); x.sfx('roll');
  await home(x, m, { up: x.pick(3.4, 1, 2), ms: x.pick(430, 560, 430), to: () => x.cheek(p, 0.9), spin: (k) => { m.rotation.z = x.away * k * -9; trail(x, m); } }); // out of the sky, or rolling along the path
  x.drop(m); x.sfx('splat'); x.sfx('bang', { vol: 0.4 }); x.blow(p, { n: 30, colors: ['#ffffff', '#dfe8ff'], size: 2.2 }); x.snow(x.on(p, 0.8), 60); x.puff(x.home(p), 14); const suit = J.inSnow(x, p);
  return (to) => shamed(x, to, { land: x.pick('pancake', 'roll', 'bottom'), high: 2, flips: x.pick(1, 2, -1), gag: () => J.snowman(x, p, suit) });
}

async function slipper(x) {
  const { p } = x; const m = P.slipper(); await x.show(m, { size: 0.95, mood: 'strict', rot: [0.4, 0.4, 0], ms: 340 }); await x.swing(m, { ms: 240 }); const spin = (k) => m.rotation.set(0.2, k * 26, 0.25); await miss(x, m, spin, 1.4); await home(x, m, { spin, up: 1.7 }); x.sfx('slap'); x.sfx('bang', { vol: 0.3 }); x.blow(p, { size: 1.6 }); m.visible = false;
  return (to) => shamed(x, to, { land: x.pick('belly', 'bottom', 'pancake'), high: 1.8, flips: 1, ms: 850, crown: m, gag: () => (x.v === 1 ? J.scolded(x, p, m) : J.kicked(x, p, m)) });
}

// The present is sent back, unopened.
async function glove(x) {
  const { p, foe } = x; const s = sideOf(x); const h = x.from; const box = P.gift('#1f6fe0'); const punch = puncher(x); x.shot(p, { dist: 6.6 }); x.audience.watch(p.root); x.mood(p, 'offer', { gaze: foe }); x.sfx('innocent'); x.add(box, x.hands(p), 0.35); await x.tween(300, () => box.position.copy(x.hands(p)));
  await x.cross(box, foe, { ms: 650, high: 2.6, to: x.side(foe, -s * 1.35, 0, 0.25), spin: (k) => { box.scale.setScalar(0.35 + k * 0.6); box.rotation.y = k * 6; } }); box.rotation.y = 0; x.sfx('ding'); x.shot(foe, { dist: 6.6 }); x.turn(foe, -s * 0.7, 160); x.mood(foe, x.pick('peek', 'inspect', 'shrug'), { gaze: box }); await x.wait(380); x.mood(foe, 'boot', { gaze: box }); await x.wait(220); x.sfx('bump'); const a = box.position.clone(); await x.tween(260, (k) => { box.position.copy(a); box.position.y += k * 6; box.rotation.z = k * 5; }, ease.in); box.rotation.z = 0;
  await tooEarly(x, 380); x.sfx('whistleDown', { rate: 1.6 }); await x.comeBack(box, { s: h, from: 4, up: 4, ms: 360, high: 0, to: () => x.side(p, h * 1.5, 0, 0.2), spin: (k) => { box.rotation.y = k * 7; } }); box.rotation.y = 0; x.sfx('bump'); x.puff(box.position, 6); x.party?.cut?.(); x.mood(p, 'realize', { gaze: box }); await x.peak(180); await punch(box, p);
  return (to) => shamed(x, to, { land: x.pick('pancake', 'belly', 'head'), turn: x.pick(3, 0, 2), flips: x.pick(0, 2, 1), high: 2.4, gag: async () => { await wow(x); await x.pick(J.bump, J.stagger, J.casual)(x, p); } });
}

async function cake(x) {
  const { p } = x; const m = P.cake(); await x.show(m, { size: 0.95, over: false, mood: 'offer', ms: 340 }); x.sfx('choir', { vol: 0.6 }); await x.swing(m, { ms: 260 }); m.scale.setScalar(0.95); const spin = (k) => { m.rotation.y = k * 12; }; await miss(x, m, spin, 2.2); await home(x, m, { spin, up: x.pick(1.7, 3.6, 2.4) });
  x.drop(m); x.sfx('splat'); x.blow(p, { n: 26, colors: ['#fff3f7', '#ff9fc4', '#d9101f'], size: 1.7 }); x.burst(x.cheek(p), CREAM); J.inCream(x, p); J.inSnow(x, p);
  return (to) => shamed(x, to, { land: x.pick('bottom', 'pancake', 'roll'), high: 2, flips: 1, gag: () => J.dessert(x, p, x.v !== 1) });
}

// Like a hot potato: caught, and sent back with thanks.
async function cracker(x) {
  const { p, foe } = x; const h = x.from; const m = P.cracker(); await x.show(m, { size: 1.1, mood: 'sly', ms: 340 }); await x.swing(m, { ms: 260 }); const spin = (k) => { m.rotation.x = k * 12; sparks(x, m); };
  await x.cross(m, foe, { ms: 700, high: 2.4, to: () => x.hands(foe), spin }); m.rotation.set(0, 0, 0.1); x.sfx('pop'); x.boing(foe, -4); x.playSurprise(foe, m); x.sfx('fuse'); await x.tween(280, () => { m.position.copy(x.hands(foe)); sparks(x, m); }); x.mood(foe, 'hurl'); x.sfx('whoosh', { rate: 1.3 }); const a = m.position.clone(); const out = x.side(foe, -sideOf(x) * 3, 3.4); await x.tween(260, (k) => { m.position.lerpVectors(a, out, k); spin(k); }); m.visible = false;
  await tooEarly(x, 340); m.visible = true; await x.comeBack(m, { s: h, from: 5, up: 3, ms: 360, high: 0.4, spin, to: () => x.side(p, h * 0.9, 0.42, 0.25) }); m.rotation.set(0, 0, 0.15); x.sfx('plop'); x.party?.cut?.(); x.mood(p, 'deadpan', { gaze: m }); x.sfx('fuse'); await x.tween(360, () => sparks(x, m)); const at = m.position.clone(); x.drop(m); blast(x, at, p);
  return (to) => shamed(x, to, { land: x.pick('pancake', 'head', 'bottom'), high: 3, flips: 2, smoke: true, gag: () => J.sooty(x, p) });
}

// The clown looks at the target. No. Not this one.
async function clown(x) {
  const { p, foe } = x; const s = sideOf(x); const h = x.from; const box = G.clownBox(); const u = box.userData; await x.show(box, { size: 0.55, over: false, mood: 'offer', ms: 340 }); await x.cross(box, foe, { ms: 700, high: 2.4, to: x.side(foe, -s * 1.5, 0, 0.1), spin: (k) => box.scale.setScalar(0.55 + k * 0.5) }); x.sfx('bump'); x.puff(box.position, 6); const r = x.view(foe) + s * 0.7; box.rotation.y = r; x.shot(x.side(foe, -s * 0.7, 0.3), { dist: 6.8 }); x.turn(foe, -s * 0.7, 160);
  x.mood(foe, 'fear', { gaze: box }); x.sfx('pop'); await x.w.tween(160, (k) => { u.open(k); u.out(k * 1.35); }, ease.back); x.sfx('tick'); await x.tween(460, (k) => { box.rotation.y = r + S(k * PI * 4) * 0.35; u.lean(0.2); }); await x.tween(160, (k) => { u.out(1.35 * (1 - k)); u.lean(0.2 * (1 - k)); u.open(1 - k); }); x.sfx('hop'); const a = box.position.clone(); await x.tween(260, (k) => { box.position.lerpVectors(a, x.side(foe, -s * 4, 3), k); });
  await tooEarly(x, 380); box.rotation.y = x.view(p) - h * 0.9; await x.comeBack(box, { s: h, from: 5, up: 3, ms: 360, high: 0.6, to: () => x.side(p, h * 1.5, 0, 0.1) }); x.sfx('bump'); x.puff(box.position, 6); x.party?.cut?.(); x.turn(p, h * 0.6, 120); x.mood(p, 'realize', { gaze: box }); await x.peak(200); await butt(x, box, p);
  return (to) => shamed(x, to, { land: x.pick('head', 'bottom', 'pancake'), high: 2.6, flips: x.pick(2, 1, -2), gag: () => J.honk(x, p) });
}

// The peel comes home. The event of the slip that follows belongs to this scene (world.slip).
async function banana(x) {
  const { p, foe } = x; x.peel = true; const m = P.banana(); const s = sideOf(x); await x.show(m, { size: 1.1, mood: 'sly', ms: 340 }); await x.swing(m, { ms: 260 }); await x.cross(m, foe, { ms: 700, high: 2, to: x.side(foe, -s * 1.1, 0, 0.35), spin: (k) => { m.rotation.x = k * PI * 4; } }); m.rotation.set(0, 0, 0); m.scale.setScalar(1.3); x.sfx('squish'); x.shot(foe, { dist: 6.6 }); x.mood(foe, 'boot', { gaze: m }); await x.wait(260); x.sfx('slip'); const a = m.position.clone(); await x.tween(300, (k) => { m.position.lerpVectors(a, x.side(foe, -s * 5.5, 0, 0.4), k); m.rotation.y = k * 7; }, ease.in); m.visible = false;
  await tooEarly(x, 380); m.visible = true; x.sfx('slip', { rate: 0.8 }); await x.comeBack(m, { s: x.from, from: 5, up: 0, ms: 420, high: 0, curve: ease.lin, spin: (k) => { m.rotation.y = -k * 9; }, to: () => x.side(p, x.from * 0.1, 0, 0.1) }); x.party?.cut?.(); x.sfx('squish'); x.sfx('slip', { rate: 1.3 }); m.visible = false; x.stars(x.home(p), 8); x.boing(p, 8); x.voice(p, 'oh');
  return (to) => shamed(x, to, { land: x.pick('bottom', 'pancake', 'belly'), high: 2.2, flips: -1, crown: m, gag: async () => { await wow(x); if (x.v === 1) await J.casual(x, p); else await J.stagger(x, p); x.mood(foe, 'bow', { gaze: 'camera' }); } });
}

async function pizza(x) {
  const { p } = x; const m = P.pizza(false); await x.show(m, { size: 0.85, mood: 'proud', rot: [0.25, 0, 0], ms: 340 }); await x.swing(m, { ms: 260 }); const spin = (k) => { m.rotation.set(0.2, k * 26, 0); }; await miss(x, m, spin, 1.6); await home(x, m, { spin, up: x.pick(3, 1.7, 2.4) }); x.sfx('splat'); x.blow(p, { n: 24, colors: ['#ffd35c', '#d8382f', '#2f8f46'], size: 1.7 }); J.onHead(x, p, m, false);
  return (to) => shamed(x, to, { land: x.pick('roll', 'pancake', 'bottom'), high: 2, flips: 1, gag: () => (x.v === 2 ? J.cheesy(x, p, m, false) : J.melted(x, p, m)) });
}

// It starts well. It only does not know which way is up.
async function rocket(x) {
  const { p, foe } = x; const tree = P.rocket(); await sprout(x, tree);
  return async (to) => {
    await ride(x, tree, to, { wild: x.pick(1.6, 1, 2.2), high: x.pick(4.5, 3.4, 5.6) }); x.audience.gasp(p.root); p.root.position.copy(to); const bulbs = new THREE.Group(); const e = p.who.def.eyes; ['#ff4d6d', '#ffd23f', '#5ec8f2', '#7ee081', '#c78bff'].forEach((c0, i) => { for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(BULB, new THREE.MeshBasicMaterial({ color: c0 })); const q = (i * 3 + j) * 1.15; b.position.set(S(q) * 0.85, 0.35 + (i * 3 + j) * (e.y / 16), C(q) * 0.85 + (e.z - 0.6) * 0.6); b.scale.setScalar(0.1); bulbs.add(b); } }); x.wear(p, bulbs, [0, 0, 0]); x.vanish(tree, 260); x.confetti(x.on(p, 1), 20);
    await x.playLanding(p, x.pick('pancake', 'head', 'belly')); x.tween(2600, (k) => bulbs.children.forEach((b, i) => { b.scale.setScalar((S(k * 40 + i * 2) > 0 ? 1.25 : 0.7) * 0.1); }), ease.lin); x.mood(p, 'deadpan', { gaze: 'camera' }); await x.peak(420); await x.playAftermath(p, { own: true }); x.playClap(foe, p.root.position); await x.foeLaughs(500); x.mood(foe, 'bow', { gaze: 'camera' }); await x.wait(420); };
}
const BULB = new THREE.SphereGeometry(1, 10, 8);

export const BACKFIRES = { snowball: three(snowball), slipper: three(slipper), glove: three(glove), cake: three(cake), cracker: three(cracker), clown: three(clown), banana: three(banana), pizza: three(pizza), rocket: three(rocket) };
