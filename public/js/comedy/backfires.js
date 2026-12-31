// WeaponBackfireController: the weapon comes back, and everybody sees why: it is caught and thrown back, kicked back, or turns round in the air.
// The order: sly throw, the thrower celebrates without looking, the other one sends it back, the blow from the side that explains the way (x.from), the flight at once, and then the joke (gags.js).
import * as THREE from 'three';
import * as P from '../props.js';
import * as G from '../gadgets.js';
import { V, ease } from './director.js';
import { pressBall, trail, dodge, shamed, olive, pepperoni, FLAKES } from './stuff.js';
import { CREAM, blast, sparks, sprout, ride, puncher, butt } from './weapons.js';
import * as J from './gags.js';
const { sin: S, cos: C, PI, abs, random } = Math; const three = (f) => [f, f, f];
const sideOf = (x) => Math.sign(x.foe.pos - x.p.pos) || 1;

// It arrives, and the other one simply catches it. The thrower has already turned to the camera and celebrates: that is why nobody warns it.
async function caught(x, m, spin, { high = 2, mood = 'sly' } = {}) { const { p, foe } = x; await x.cross(m, foe, { ms: 720, high, to: () => x.hands(foe), spin }); x.sfx('pop'); x.boing(foe, -5); proud(x); x.mood(foe, mood, { gaze: m }); }
const proud = (x) => { x.turn(x.p, 0, 200); x.playPrematureCelebration(x.p); };
// The other one throws it back.
async function hurl(x, m, up = 0) { const { p, foe } = x; x.mood(foe, 'coil', { gaze: p }); x.sfx('stretch', { rate: 0.8 }); const a = m.position.clone(); await x.tween(260, (k) => { m.position.lerpVectors(a, x.body(foe, -0.7, 2 + up, -0.6), k); foe.who.flat = 1 - 0.14 * k; }); foe.who.flat = 1; x.mood(foe, 'hurl', { gaze: null }); x.sfx('whoosh'); x.boing(foe, 5); if (!x.calm) foe.who.whip(sideOf(x) * 6, 4); }
// Where it turns round when it had to fly over the head: in the air like a boomerang, or straight down in front of the feet.
const turnAt = (x) => x.side(x.p, x.from * 2.6, 3.1); const above = (x, s = 1.5, front = 0.2) => x.side(x.p, x.from * s, 3.6, front);
const wow = async (x) => { x.mood(x.p, 'realize', { gaze: 'camera' }); await x.peak(300); };

// Caught, made much bigger with fresh snow, and thrown back. Over the head it lands higher up on the path and rolls down again.
async function snowball(x) {
  const { p, foe } = x; const m = await pressBall(x); await x.swing(m, { ms: 260 }); const spin = (k) => { m.rotation.x = k * 12; trail(x, m); }; await caught(x, m, spin); const size = x.pick(2.6, 2.2, 1.9); await x.peak(180);
  x.mood(foe, 'knead', { gaze: m }); x.sfx('crunch'); await x.tween(640, (k) => { const q = abs(S(k * PI * 3)); const s = 0.95 + (size - 0.95) * k; m.scale.set(s * (1 + q * 0.1), s * (1 - q * 0.12), s); m.position.copy(x.body(foe, 0, 1.15 + k * (0.9 + size * 0.45), 0.85 * (1 - k * 0.6))); m.rotation.y = k * 5; if (random() < 0.5) x.burst(m.position, FLAKES); }); x.sfx('crunch', { rate: 0.8 }); m.scale.setScalar(size); await hurl(x, m, size * 0.45);
  await x.sendBack(m, () => x.cheek(p, 0.9), { high: 2.4, spin: (k) => { m.rotation.z = x.away * k * -9; trail(x, m); }, over: x.side(p, x.from * 3.4, size * 0.3), last: 560, landed: () => { x.sfx('bump'); x.sfx('roll'); x.puff(m.position, 10); x.shake(0.08); } });
  x.drop(m); x.sfx('splat'); x.sfx('bang', { vol: 0.4 }); x.blow(p, { n: 30, colors: ['#ffffff', '#dfe8ff'], size: 2.2, stop: 75, press: 0.8, knock: 1.2 }); x.pieces(p, { n: 10, size: 0.21 }); x.snow(x.on(p, 0.8), 60); x.puff(x.home(p), 14); const suit = J.inSnow(x, p);
  return (to) => shamed(x, to, { land: x.pick('pancake', 'roll', 'bottom'), high: 2, flips: x.pick(1, 2, -1), gag: () => J.snowman(x, p, suit) });
}

// A slipper is a boomerang: past the target, round, and home again.
async function slipper(x) {
  const { p, foe } = x; const s = sideOf(x); const m = P.slipper(); await x.show(m, { size: 0.95, mood: 'strict', rot: [0.4, 0.4, 0], ms: 340 }); await x.swing(m, { ms: 240 }); const spin = (k) => m.rotation.set(0.2, k * 26, 0.25); let low = false;
  await x.cross(m, foe, { ms: 760, high: 1.4, to: x.side(foe, s * 2.6, 2.4, -0.2), spin: (k) => { spin(k); if (k > 0.5 && !low) { low = true; dodge(x, foe, x.pick('duck', 'jump', 'duck'), 320); } } }); proud(x); x.shot(foe, { dist: 9.5, fast: 7 }); x.look(foe, m); x.sfx('whoosh', { rate: 0.8 });
  const loop = new THREE.CubicBezierCurve3(m.position.clone(), x.side(foe, s * 5.4, 3, -0.2), x.side(foe, s * 5, 3, 1.9), x.side(foe, s * 1.2, 2.7, 1.1)); await x.tween(560, (k) => { loop.getPoint(k, m.position); spin(1 + k); }, ease.lin);
  await x.sendBack(m, () => x.cheek(p), { high: 1, spin, over: turnAt(x) }); x.sfx('slap'); x.sfx('bang', { vol: 0.3 }); x.blow(p, { size: 1.6, stop: 95, press: 0.9, knock: 1.4 }); J.sting(x, p); m.visible = false;
  return (to) => shamed(x, to, { land: x.pick('belly', 'bottom', 'pancake'), high: 1.8, flips: 1, ms: 850, crown: m, gag: () => (x.v === 1 ? J.scolded(x, p, m) : J.kicked(x, p, m)) });
}

// The present is kicked back, unopened.
async function glove(x) {
  const { p, foe } = x; const s = sideOf(x); const h = x.from; const box = P.gift('#1f6fe0'); const punch = puncher(x); x.shot(p, { dist: 6.6 }); x.audience.watch(p.root); x.mood(p, 'offer', { gaze: foe }); x.sfx('innocent'); x.add(box, x.hands(p), 0.35); await x.tween(300, () => box.position.copy(x.hands(p)));
  await x.cross(box, foe, { ms: 650, high: 2.6, to: x.side(foe, -s * 1.35, 0, 0.25), spin: (k) => { box.scale.setScalar(0.35 + k * 0.6); box.rotation.y = k * 6; } }); box.rotation.y = 0; x.sfx('ding'); proud(x); x.shot(foe, { dist: 6.6 }); x.turn(foe, -s * 0.7, 160); x.mood(foe, x.pick('peek', 'inspect', 'shrug'), { gaze: box }); await x.wait(380); x.mood(foe, 'boot', { gaze: box }); await x.wait(220); x.sfx('bump'); x.puff(box.position, 5);
  await x.sendBack(box, () => x.side(p, h * 1.5, 0, 0.2), { high: 3, spin: (k) => { box.rotation.set(0, k * PI * 2, k * PI * 4); }, over: above(x), last: 240 }); box.rotation.set(0, 0, 0); x.sfx('bump'); x.puff(box.position, 6); x.party?.cut?.(); x.mood(p, 'realize', { gaze: box }); await x.peak(180); await punch(box, p);
  return (to) => shamed(x, to, { land: x.pick('pancake', 'belly', 'head'), turn: x.pick(3, 0, 2), flips: x.pick(0, 2, 1), high: 2.4, gag: async () => { await wow(x); await x.pick(J.bump, J.intact, J.casual)(x, p); } });
}

// It looks delicious. But revenge is sweeter.
async function cake(x) {
  const { p, foe } = x; const m = P.cake(); await x.show(m, { size: 0.95, over: false, mood: 'offer', ms: 340 }); x.sfx('choir', { vol: 0.6 }); await x.swing(m, { ms: 260 }); m.scale.setScalar(0.95); const spin = (k) => { m.rotation.y = k * 12; }; await caught(x, m, spin, { mood: 'yum' }); await x.tween(420, () => m.position.copy(x.hands(foe))); x.mood(foe, 'sly', { gaze: p }); await x.peak(220); await hurl(x, m); await x.sendBack(m, () => x.cheek(p), { high: x.pick(1.7, 2.6, 2.2), spin, over: turnAt(x) });
  x.drop(m); x.sfx('splat'); x.blow(p, { n: 26, colors: ['#fff3f7', '#ff9fc4', '#d9101f'], size: 1.7, stop: 55, press: 0.5 }); x.pieces(p, { n: 7, colors: ['#fff3f7', '#ff9fc4', '#e9b872'], size: 0.13 }); x.burst(x.cheek(p), CREAM); J.inCream(x, p);
  return (to) => shamed(x, to, { land: x.pick('bottom', 'pancake', 'roll'), high: 2, flips: 1, gag: () => J.dessert(x, p, x.v !== 1) });
}

// Like a hot potato: caught, and sent back with thanks.
async function cracker(x) {
  const { p, foe } = x; const h = x.from; const m = P.cracker(); await x.show(m, { size: 1.1, mood: 'sly', ms: 340 }); await x.swing(m, { ms: 260 }); const spin = (k) => { m.rotation.x = k * 12; sparks(x, m); };
  await x.cross(m, foe, { ms: 700, high: 2.4, to: () => x.hands(foe), spin }); m.rotation.set(0, 0, 0.1); x.sfx('pop'); proud(x); x.boing(foe, -4); x.playSurprise(foe, m); x.sfx('fuse'); await x.tween(280, () => { m.position.copy(x.hands(foe)); sparks(x, m); }); await hurl(x, m);
  await x.sendBack(m, () => x.side(p, h * 0.9, 0.42, 0.25), { high: 2.6, spin, over: above(x, 0.9, 0.25), last: 240 }); m.rotation.set(0, 0, 0.15); x.sfx('plop'); x.party?.cut?.(); x.mood(p, 'deadpan', { gaze: m }); x.sfx('fuse'); await x.tween(360, () => sparks(x, m)); const at = m.position.clone(); x.drop(m); blast(x, at, p);
  return (to) => shamed(x, to, { land: x.pick('pancake', 'head', 'bottom'), high: 3, flips: 2, smoke: true, gag: () => J.sooty(x, p) });
}

// The clown looks at the target, shakes its head and hops back by itself.
async function clown(x) {
  const { p, foe } = x; const s = sideOf(x); const h = x.from; const box = G.clownBox(); const u = box.userData; await x.show(box, { size: 0.55, over: false, mood: 'offer', ms: 340 }); await x.cross(box, foe, { ms: 700, high: 2.4, to: x.side(foe, -s * 1.5, 0, 0.1), spin: (k) => box.scale.setScalar(0.55 + k * 0.5) }); x.sfx('bump'); x.puff(box.position, 6); const r = x.view(foe) + s * 0.7; box.rotation.y = r; x.shot(x.side(foe, -s * 0.7, 0.3), { dist: 6.8 }); x.turn(foe, -s * 0.7, 160);
  proud(x); x.mood(foe, 'fear', { gaze: box }); x.sfx('pop'); await x.w.tween(160, (k) => { u.open(k); u.out(k * 1.35); }, ease.back); x.sfx('tick'); await x.tween(460, (k) => { box.rotation.y = r + S(k * PI * 4) * 0.35; u.lean(0.2); }); await x.tween(160, (k) => { u.out(1.35 * (1 - k)); u.lean(0.2 * (1 - k)); u.open(1 - k); }); x.sfx('hop'); x.sfx('boing'); x.puff(box.position, 6); const r1 = box.rotation.y; const r2 = x.view(p) - h * 0.9;
  await x.sendBack(box, () => x.side(p, h * 1.5, 0, 0.1), { high: 3, spin: (k) => { box.rotation.y = r1 + (r2 - r1) * k; }, over: above(x, 1.5, 0.1), last: 240 }); box.rotation.y = r2; x.sfx('bump'); x.puff(box.position, 6); x.party?.cut?.(); x.turn(p, h * 0.6, 120); x.mood(p, 'realize', { gaze: box }); await x.peak(200); await butt(x, box, p);
  return (to) => shamed(x, to, { land: x.pick('head', 'bottom', 'pancake'), high: 2.6, flips: x.pick(2, 1, -2), gag: () => J.honk(x, p) });
}

// The peel is kicked back, under the feet of the one who dances. The event of the slip that follows belongs to this scene (world.slip).
async function banana(x) {
  const { p, foe } = x; x.peel = true; const m = P.banana(); const s = sideOf(x); await x.show(m, { size: 1.1, mood: 'sly', ms: 340 }); await x.swing(m, { ms: 260 }); await x.cross(m, foe, { ms: 700, high: 2, to: x.side(foe, -s * 1.1, 0, 0.35), spin: (k) => { m.rotation.x = k * PI * 4; } }); m.rotation.set(0, 0, 0); m.scale.setScalar(1.3); x.sfx('squish'); proud(x); x.shot(foe, { dist: 6.6 }); x.mood(foe, 'boot', { gaze: m }); await x.wait(260); x.sfx('bump');
  await x.sendBack(m, () => x.side(p, x.from * 0.1, 0, 0.1), { high: 2, spin: (k) => { m.rotation.set(k * PI * 4, k * 5, 0); } }); m.rotation.set(0, 0, 0); x.party?.cut?.(); x.sfx('squish'); x.sfx('slip', { rate: 1.3 }); m.visible = false; x.stars(x.home(p), 8); x.boing(p, 8); x.jolt(p, -1.2); x.playHatBounce(p); x.voice(p, 'oh');
  return (to) => shamed(x, to, { land: x.pick('bottom', 'pancake', 'belly'), high: 2.2, flips: -1, crown: m, gag: async () => { await wow(x); if (x.v === 1) await J.casual(x, p); else await J.intact(x, p); x.mood(foe, 'bow', { gaze: 'camera' }); } });
}

// Twirled on a finger like a real pizza baker, and back it goes.
async function pizza(x) {
  const { p, foe } = x; const m = P.pizza(false); await x.show(m, { size: 0.85, mood: 'proud', rot: [0.25, 0, 0], ms: 340 }); await x.swing(m, { ms: 260 }); const spin = (k) => { m.rotation.set(0.2, k * 26, 0); }; await caught(x, m, spin, { mood: 'yum' }); x.sfx('sniff'); await x.tween(520, (k) => { m.position.copy(x.body(foe, -0.5, 1.15 + k * 1.5, 0.6)); m.rotation.set(-0.9 * k + 0.2 * (1 - k), k * 14, 0); }); x.mood(foe, 'sly', { gaze: p }); await hurl(x, m, 0.3); await x.sendBack(m, () => x.cheek(p), { high: 1.6, spin, over: turnAt(x) }); x.sfx('splat'); x.blow(p, { n: 24, colors: ['#ffd35c', '#d8382f', '#2f8f46'], size: 1.7, stop: 55, press: 0.45 }); x.pieces(p, { n: 5, make: (i) => (i % 2 ? olive() : pepperoni()) }); J.onHead(x, p, m, false);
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
