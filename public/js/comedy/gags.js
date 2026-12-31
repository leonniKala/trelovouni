// The funny part. It always comes after the flight, on the tile where the victim came down: first the blow sends you away, then we laugh.
import * as THREE from 'three';
import * as P from '../props.js';
import { V, ease } from './director.js';
import { snowSuit, creamMask, Cheese, carrot, candle, pepperoni, olive, sneeze } from './stuff.js';
const { sin: S, cos: C, PI, abs, max, min, random } = Math;
const top = (p) => [0, (p.who.def.tag || 2.35) - 0.35, p.who.def.crawl ? 0.5 : 0];
let NOSE = null; const redNose = () => (NOSE ??= P.baked((g) => P.part(g, 'ball', '#e8202c', [0, 0, 0], [0.2, 0.2, 0.2]))).clone();
let LUMP = null; const lump = () => (LUMP ??= P.baked((g) => { P.part(g, 'ball', '#ff8f9a', [0, 0, 0], [0.24, 0.42, 0.24]); P.part(g, 'ball', '#e8505f', [0, 0.3, 0], [0.13, 0.14, 0.13]); })).clone();

// Snow all over: the hero stands there as a snowman, gets a carrot, and sneezes it all away. Put the suit on at the blow.
export const inSnow = (x, p, full = true) => snowSuit(x, p, { full, nose: false });
export async function snowman(x, p, suit) {
  const nose = carrot(); const { y, z } = p.who.def.eyes; x.mood(p, 'deadpan', { gaze: null }); await x.peak(260);
  if (x.v === 2) { x.mood(p, 'shake'); x.sfx('rattle'); await x.tween(460, (k) => { p.flip.rotation.y = S(k * 34) * 0.35; if (random() < 0.5) x.burst(x.on(p, 1), { n: 2, colors: ['#ffffff'], geo: 'ball', size: 0.09, speed: 3, life: 0.6 }); }); p.flip.rotation.y = 0; x.mood(p, 'deadpan'); }
  x.wear(p, nose, [0, y + 2, z + 0.16], 1.2); await x.tween(260, (k) => { nose.position.y = y - 0.24 + 2 * (1 - k); }, ease.in); x.sfx('pop'); x.boing(p, -4); await x.playLookAtCamera(p, 420); await sneeze(x, p);
  x.drop(suit); x.drop(nose); x.snow(x.eyes(p), 40);
}
// Cream in the face: tastes it, and it is rather good. Or a candle comes down as well, and is blown out.
export const inCream = (x, p) => { const g = creamMask(x, p); slide(x, g.children, 0.3); return g; };
// Whatever sticks to a face does not stay where it is: it creeps down, every piece at its own pace, and gets longer.
function slide(x, list, way, ms = 5200) { const from = list.map((o) => [o.position.y, o.scale.y, 0.45 + abs(S(o.position.x * 9 + o.position.y * 5)) * 0.9]); x.tween(ms, (k) => list.forEach((o, i) => { const [y, s, q] = from[i]; const c = min(1, k * (0.7 + q * 0.4)); o.position.y = y - way * q * c; o.scale.y = s * (1 + 0.3 * q * S(c * PI)); }), ease.lin); }
// A slap leaves a red cheek. It throbs for a while.
let CHEEK = null; export function sting(x, p) { const { y, z, gap } = p.who.def.eyes; const m = (CHEEK ??= P.baked((g) => P.part(g, 'ball', '#ff4d55', [0, 0, 0], [0.2, 0.17, 0.07]))).clone(); x.wear(p, m, [x.from * (gap + 0.2), y - 0.36, z + 0.02], 1, [0, x.from * 0.55, 0]); x.w.tween(4200, (k) => m.scale.setScalar(max(0.01, (1 + S(k * 70) * 0.16) * min(1, (1 - k) * 5))), ease.lin); }
export async function dessert(x, p, party = x.v === 2) {
  x.mood(p, 'deadpan', { gaze: 'camera' }); await x.peak(330);
  if (party) { const c = candle(); const [a, b, d] = top(p); x.wear(p, c, [a, b + 2.4, d], 1.4); await x.tween(300, (k) => { c.position.y = b + 2.4 * (1 - k); }, ease.in); x.sfx('plop'); x.boing(p, -4); await x.peak(260); x.sfx('clap', { vol: 0.6 }); x.mood(p, 'blow', { gaze: null }); x.sfx('blow'); await x.wait(420); x.puff(x.crown(p), 4); x.sfx('sigh'); return; }
  x.mood(p, 'taste', { gaze: null }); x.sfx('lick'); await x.wait(520); x.mood(p, 'yum'); x.sfx('ding'); await x.wait(420);
}
// The pizza sits on the head: pulls, the cheese gets longer and longer, and wins.
export function onHead(x, p, m, face) { const e = p.who.def.eyes; x.stick(p, m); if (face) { m.position.set(0, e.y - 0.1, e.z + 0.12); m.rotation.set(PI / 2, 0, 0); } else { m.position.copy(p.who.body.worldToLocal(x.crown(p))); m.rotation.set(0.12, 0, 0); slide(x, [-1, 1].map((s) => x.wear(p, pepperoni(), [s * e.gap, e.y, e.z + 0.17], 1)), 0.34, 3600); } }
export async function cheesy(x, p, m, face) {
  const e = p.who.def.eyes; const cheese = new Cheese(x, 5); const home = m.position.clone(); const far = (d) => (face ? V(0, 0, d) : V(0, d, d * 0.15)); const show = (low) => cheese.set(x.body(p, m.position.x, m.position.y, m.position.z), x.body(p, 0, home.y - low, home.z), 0.36);
  const pull = async (d, ms) => { x.mood(p, 'tug', { gaze: null }); x.sfx('rubber', { rate: 800 / ms }); await x.tween(ms, (k) => { m.position.copy(home).addScaledVector(far(d), k); show(face ? 0 : 0.35); }, ease.out); };
  await pull(face ? 2 : 1.7, 560); x.mood(p, 'relief', { gaze: 'camera' }); await x.peak(240); x.sfx('spring'); await x.w.tween(80, (k) => { m.position.copy(home).addScaledVector(far(face ? 2 : 1.7), 1 - k); }, ease.in); cheese.hide(); x.sfx('slap'); x.impact(x.eyes(p), { stop: 40 });
  p.who.flat = 0.6; const o = olive(); x.wear(p, o, [0, e.y + 0.5, e.z + 0.2], 1.1); await x.tween(420, (k) => { p.who.flat = 0.6 + 0.4 * k; o.position.set(0, e.y + 0.5 - k * 0.68, e.z + 0.2 + S(k * PI) * 0.15); o.rotation.z = k * 7; }, ease.out); x.mood(p, 'taste'); x.sfx('lick'); await x.wait(420);
}
// A thick coat of cheese that runs down to the feet. drips is made at the blow.
const DRIP = new THREE.SphereGeometry(1, 12, 8).scale(1, 0.5, 1); const MELT = new THREE.MeshStandardMaterial({ color: '#ffd35c', roughness: 0.35 });
export async function melted(x, p, m) {
  const e = p.who.def.eyes; const wrap = new THREE.Group(); x.wear(p, wrap, [0, 0, 0]); const drips = Array.from({ length: 12 }, (_, i) => { const q = (i / 12) * PI * 2; const d = new THREE.Mesh(DRIP, MELT); d.position.set(S(q) * 0.72, m.position.y, C(q) * 0.72 + m.position.z * 0.6); d.scale.setScalar(0.01); wrap.add(d); return [d, (0.7 + abs(S(i * 2.7)) * 0.9) * (q < 0.4 || q > 5.9 ? 0.3 : 1)]; });
  x.sfx('rubber', { rate: 0.8 }); x.mood(p, 'deadpan', { gaze: null }); await x.tween(560, (k) => { for (const [d, l] of drips) { d.scale.set(0.12, max(0.01, l * k), 0.09); d.position.y = m.position.y - l * k * 0.5; } }, ease.out); await x.playLookAtCamera(p, 300); const o = pepperoni(); x.wear(p, o, [0, e.y + 2.6, e.z + 0.3], 0.9); await x.tween(380, (k) => { o.position.y = e.y - 0.18 + 2.6 * (1 - k); o.rotation.z = k * 12; }, ease.in); x.sfx('plop'); x.boing(p, -4); await x.peak(330);
}
// A souvenir of the clown: a red nose, and it honks.
export async function honk(x, p) {
  const e = p.who.def.eyes; const n = redNose(); x.wear(p, n, [0, e.y - 0.2, e.z + 0.2], 0.01); x.sfx('pop'); await x.tween(200, (k) => n.scale.setScalar(max(0.01, k * 1.15)), ease.back); x.mood(p, 'inspect', { gaze: n }); await x.peak(330); x.mood(p, 'poke', { gaze: n });
  for (let i = 0; i < x.pick(1, 2, 3); i++) { x.sfx('horn', { rate: 1.6 - i * 0.2, vol: 0.6 }); x.boing(p, 4); await x.tween(260, (k) => n.scale.setScalar(1.15 * (1 - S(k * PI) * 0.45))); }
  await x.playLookAtCamera(p, 360);
}
// Kicks the slipper away. It has seen that before.
export async function kicked(x, p, m) {
  x.w.scene.attach(m); x.drop(m); x.add(m, x.side(p, 0.5, 0.15, 0.7), 0.95); m.rotation.set(0, 0.5, 0); x.playAngry(p); await x.peak(200); x.mood(p, 'boot', { gaze: m }); await x.wait(220); x.sfx('bump'); const a = m.position.clone(); await x.tween(460, (k) => { m.position.lerpVectors(a, x.crown(p), k); m.position.y += S(k * PI) * 2.8; m.rotation.x = k * 14; if (k > 0.5 && p.who.mood !== 'lookup') x.mood(p, 'lookup', { gaze: m }); }, ease.lin); x.sfx('slap'); x.impact(x.crown(p), { stop: 40 }); x.boing(p, -6); m.rotation.set(0, 0.4, 0); x.stick(p, m); await x.playLookAtCamera(p, 360);
}
// The slipper stands before the hero like a raised finger: no, no, no.
export async function scolded(x, p, m) {
  x.w.scene.attach(m); x.drop(m); const at = () => x.side(p, 1.5, 0.95, 0.1); x.add(m, at(), 0.75); m.rotation.set(1.3, 0, 0); x.mood(p, 'fear', { gaze: m }); x.sfx('tick'); await x.tween(760, (k) => { m.position.copy(at()); m.rotation.z = S(k * PI * 6) * 0.45; }, ease.lin); x.mood(p, 'nod', { gaze: m }); await x.wait(420); x.mood(p, 'shame', { gaze: null }); await x.vanish(m, 180);
}
// Soot, hair on end, a little cloud out of the mouth.
export async function sooty(x, p) {
  x.mood(p, 'dazed', { gaze: 'camera' }); x.playHatBounce(p); for (let i = 0; i < 2; i++) x.burst(x.on(p, 0.9), { n: 8, colors: ['#5b5460', '#77707e'], fade: true, size: 0.45, speed: 1.3, g: -0.4, life: 1.2 }); await x.peak(360); x.mood(p, 'blow', { gaze: null }); x.sfx('blow'); x.burst(x.eyes(p, 0.5).add(V(0, -0.25, 0)), { n: 7, colors: ['#5b5460', '#8d8798'], fade: true, size: 0.17, speed: 1.2, g: -1, life: 1 }); await x.wait(420);
  if (x.v === 1) { x.mood(p, 'dust', { gaze: 'camera' }); await x.wait(420); } else if (x.v === 2) await sneeze(x, p);
}
// Is everything still there? Pats itself down, and is very relieved.
export async function intact(x, p) { x.boing(p, 6); x.mood(p, 'search', { gaze: null }); x.playHatBounce(p); await x.wait(620); x.playRelief(p); await x.wait(420); }
// A bump grows on the head. Pushed back in, it grows again, bigger.
export async function bump(x, p) {
  const n = lump(); x.wear(p, n, top(p), 0.01); x.mood(p, 'lookup', { gaze: null }); x.sfx('stretch', { rate: 1.3 }); await x.tween(420, (k) => n.scale.setScalar(max(0.01, 0.9 * k)), ease.back); await x.peak(200); x.mood(p, 'hatgrip'); x.sfx('press', { rate: 1.4 }); await x.tween(200, (k) => n.scale.setScalar(max(0.01, 0.9 * (1 - k)))); x.mood(p, 'smile', { gaze: 'camera' }); await x.peak(330); x.sfx('boing', { vol: 0.6 }); x.boing(p, 5); x.mood(p, 'surprise', { gaze: 'camera' }); await x.tween(260, (k) => n.scale.setScalar(max(0.01, 1.5 * k)), ease.back); await x.peak(260);
}
// Meant to do exactly that.
export async function casual(x, p) { x.mood(p, 'proud', { gaze: 'camera' }); await x.peak(420); x.mood(p, 'dust'); await x.wait(420); x.mood(p, 'bow', { gaze: null }); x.sfx('tada', { vol: 0.4 }); await x.wait(420); x.playHatBounce(p); x.sfx('fart', { vol: 0.5 }); x.puff(p.root.position, 5); await x.playLookAtCamera(p, 330); }
// The goat has left something behind: the voice.
export async function bleat(x, p) { x.mood(p, 'rub', { gaze: null }); await x.wait(420); x.mood(p, 'angry', { gaze: 'camera' }); await x.peak(200); x.sfx('goat', { rate: 1.35, vol: 0.8 }); x.boing(p, 5); x.mood(p, 'surprise', { gaze: 'camera' }); await x.peak(360); x.mood(p, 'hush', { gaze: 'camera' }); await x.wait(420); if (x.v === 1) { x.sfx('goat', { rate: 1.6, vol: 0.5 }); x.boing(p, 4); await x.peak(300); } }
// So much sleep around, and suddenly so tired.
export async function nap(x, p) { x.mood(p, 'yawn', { gaze: null }); x.sfx('yawn'); await x.wait(700); x.mood(p, 'sat'); x.sfx('snore', { vol: 0.6 }); await x.tween(620, (k) => { p.flip.rotation.z = min(1, k * 2) * 0.3 + S(k * 9) * 0.04; }); p.flip.rotation.z = 0; x.sfx('pop'); x.boing(p, 6); x.mood(p, 'surprise', { gaze: 'camera' }); await x.peak(330); }
