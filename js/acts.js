// How the surprises picked on the map are played. w: the world. TRAP runs before the move, MOVE is the move, HIT is what a weapon does on arrival.
import * as THREE from 'three';
import * as G from './gadgets.js';
import { part } from './critters.js';
import { LAST } from './shared/data.js';
import { MAIN, VOLCANO, tilePos, heightOf, centreOf } from './shared/path.js';
import { play } from './sound.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); const PI = Math.PI; const S = Math.sin;
const quick = (t) => t * t; const lin = (t) => t; const back = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const near = (d) => Math.atan2(S(d), Math.cos(d)); const turnTo = (a, b, k) => a + near(b - a) * k;
const loud = (w, n) => { if (!w.skip) play(n); };
const partOf = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));
// Up the path, seen from a player.
const uphill = (w, p) => { const v = w.spot(Math.min(LAST - 1, p.pos + 1)).sub(w.spot(p.pos)).setY(0); return v.length() < 0.1 ? V(1, 0, 0) : v.normalize(); };
// A steep place on the other mountain, a little to the side so that the camera can see it.
export function wallFor(from) {
  const m = centreOf(from) === MAIN ? VOLCANO : MAIN; const a = Math.atan2(from.x - m.x, from.z - m.z) + 0.8; const aim = Math.min(from.y + 1, m.Y0 + m.H - 3.5); let best = null;
  for (let r = m.R0; r > m.R1; r -= 0.1) { const y = heightOf(m, r, a); const steep = (heightOf(m, r - 0.3, a) - heightOf(m, r + 0.3, a)) / 0.6; const score = Math.min(steep, 4) - Math.abs(y - aim) * 0.6; if (!best || score > best.score) best = { r, y, steep, score }; }
  return { a, tilt: PI / 2 - Math.atan(best.steep), p: V(m.x + S(a) * (best.r + 0.3), best.y - 0.2, m.z + Math.cos(a) * (best.r + 0.3)) };
}

export const TRAP = {
  // Asleep, awake, and in a very bad mood.
  async bear(w, e, pawn, d) {
    loud(w, 'snore'); await w.wait(1250); const asleep = [...d.children]; const b = G.angryBear(); const { arm } = b.userData; const s = e.bad ? 1 : -1; b.name = 'awake'; arm.rotation.y = 0.5; b.scale.setScalar(0.01); asleep.forEach((o) => { o.visible = false; }); d.add(b); w.puff(d.getWorldPosition(V()), 10); // mirrored when the slap goes the other way
    loud(w, 'roar'); w.shake = 0.4; w.mood(pawn, 'scared'); await w.tween(320, (k) => { const q = Math.max(0.01, k * 1.05); b.scale.set(q * s, q, q); }, back); await w.tween(900, (k) => { b.rotation.z = S(k * 16) * 0.05; });
    await w.tween(480, (k) => { arm.rotation.y = 0.5 + k * 1.3; b.rotation.y = s * k * 0.45; }); await w.wait(220); loud(w, 'whoosh'); await w.tween(110, (k) => { arm.rotation.y = 1.8 - k * 2.1; b.rotation.y = s * (0.45 - k * 0.5); }, quick);
    loud(w, 'slap'); w.shake = 0.5; w.burst(w.at(e.p, 1.3), { n: 18, colors: ['#ffe066', '#ffffff'], glow: true, geo: 'ball', size: 0.14, speed: 6 }); w.tween(260, (k) => { arm.rotation.y = -0.3 - k * 1; b.rotation.y = s * (-0.05 - k * 0.4); });
  },
  // Sniffs, breathes in too deeply.
  async elephant(w, e, pawn, d) {
    const u = d.userData; loud(w, 'sniff'); await w.tween(1000, (k) => { u.trunk(0.45 + k * 0.55, -1, k * 14); u.head.rotation.z = S(k * 14) * 0.08; }); u.head.rotation.z = 0;
    const a = pawn.root.position.clone(); w.mood(pawn, 'fly'); loud(w, 'whoosh'); await w.tween(620, (k) => { u.trunk(1); pawn.root.position.lerpVectors(a, u.tip(), k); pawn.size = 1 - k * 0.93; w.tumble(pawn, k * 7); }, quick); pawn.size = 0.01; w.tumble(pawn, 0);
    loud(w, 'pop'); await w.tween(650, (k) => { u.trunk(1 - k * 0.6, 1 - k); u.cheeks(k * 0.35); });
    for (let i = 0; i < 3; i++) { loud(w, 'sniff'); await w.tween(480, (k) => { u.trunk(0.4 + S(k * PI) * 0.3); u.cheeks(0.35 + (i + k) * 0.22); u.head.rotation.x = -0.18 * (i + S(k * PI / 2)); }); }
  },
  // "What a nice little cave."
  async cannon(w, e, pawn, d) {
    const u = d.userData; const a = pawn.root.position.clone(); w.mood(pawn, 'tiptoe'); const r0 = pawn.root.rotation.y; await w.tween(500, (k) => { pawn.root.rotation.y = turnTo(r0, tilePos(pawn.pos).rot + PI, k); });
    await w.tween(650, (k) => { pawn.root.position.lerpVectors(a, u.mouth(0.9).add(V(0, -0.5, 0)), k); pawn.root.position.y += S(k * PI) * 0.5; pawn.size = 1 - partOf(k, 0.45, 1) * 0.98; }); loud(w, 'pop');
    const goal = Math.atan2(...((q) => [q.p.x - a.x, q.p.z - a.z])(wallFor(a))) - tilePos(pawn.pos).rot; const y0 = d.rotation.y; loud(w, 'tick'); await w.tween(750, (k) => { u.barrel.rotation.x = -1.05 * k; d.rotation.y = turnTo(y0, goal, k); });
    w.mood(pawn, 'scared'); loud(w, 'pop'); const peek = () => pawn.root.position.copy(u.mouth(0.85)); await w.tween(260, (k) => { peek(); pawn.size = 0.02 + k * 0.6; pawn.root.rotation.y = d.rotation.y + tilePos(pawn.pos).rot; }, back); 
    for (let i = 0; i < 4; i++) { loud(w, 'tick'); w.burst(u.fuse(), { n: 5, colors: ['#ffe066', '#ff9d2e'], glow: true, geo: 'ball', size: 0.08, speed: 2.4 }); await w.tween(330, (k) => { u.barrel.scale.set(1 + i * 0.05 * S(k * PI), 1 + i * 0.05 * S(k * PI), 1 - i * 0.05 * S(k * PI)); peek(); }); }
  },
  // "What a nice little bench."
  async seesaw(w, e, pawn, d) {
    const u = d.userData; const a = pawn.root.position.clone(); const s0 = u.seat(-1); const r0 = pawn.root.rotation.y; w.mood(pawn, 'idle'); await w.tween(480, (k) => { pawn.root.position.lerpVectors(a, s0, k); pawn.root.position.y += S(k * PI) * 0.9; pawn.root.rotation.y = turnTo(r0, tilePos(pawn.pos).rot, k); });
    w.mood(pawn, 'sit'); loud(w, 'step'); pawn.who.boing(-5); await w.wait(900);
    const { seal } = u; u.tilt(-0.3); u.sit(); u.tilt(0.3); const x = seal.position.x; const top = d.worldToLocal(u.seat(1)); seal.visible = true; loud(w, 'slip'); w.mood(pawn, 'scared'); 
    await w.tween(850, (k) => { seal.position.set(x, top.y + 9 * (1 - k), 0); seal.rotation.z = S(k * 9) * 0.3 * (1 - k); u.flap(S(k * 50) * 0.9); }, quick); seal.rotation.z = 0;
    loud(w, 'bang'); w.shake = 0.5; w.puff(u.seat(1), 10); await w.tween(90, (k) => { u.tilt(0.3 - k * 0.6); u.sit(); pawn.root.position.copy(u.seat(-1)); }, lin);
  },
  // Nobody asked for a taxi.
  async ostrich(w, e, pawn, d) {
    const u = d.userData; loud(w, 'taxi'); await w.tween(900, (k) => { u.neck.rotation.x = S(k * PI) * 0.75; u.neck.rotation.z = S(k * 11) * 0.15; d.position.y = 0.09 + Math.abs(S(k * PI * 3)) * 0.12; }); u.neck.rotation.set(0, 0, 0);
    const y0 = d.rotation.y; const goal = e.bad ? -PI / 2 : PI / 2; const a = pawn.root.position.clone(); const r0 = pawn.root.rotation.y; w.mood(pawn, 'scared'); loud(w, 'boing');
    await w.tween(560, (k) => { d.rotation.y = turnTo(y0, goal, k); pawn.root.position.lerpVectors(a, u.back(), k); pawn.root.position.y += S(k * PI) * 1.5; pawn.root.rotation.y = turnTo(r0, tilePos(pawn.pos).rot + goal, k); }); w.mood(pawn, 'sit'); await w.tween(700, (k) => { u.neck.rotation.x = S(k * 20) * 0.1; });
  },
};

export const MOVE = {
  // Spinning like a top; behind him the bear goes back to bed.
  async slap(w, e, pawn, to) {
    const { deco } = w.tiles[pawn.pos]; const b = deco.children.find((o) => o.name === 'awake'); w.mood(pawn, 'fly'); w.wait(1300).then(() => { if (!b) return; w.puff(deco.getWorldPosition(V()), 10); deco.remove(b); deco.children.forEach((o) => { o.visible = true; }); loud(w, 'snore'); });
    const r = pawn.root.rotation.y; const turn = e.path.at(-1) < pawn.pos ? -1 : 1; await w.travel(pawn.root, pawn.root.position.clone(), to, 1800, 2.4, (k) => { pawn.root.rotation.y = r + turn * k * PI * 12; pawn.flip.rotation.z = turn * -0.7 * S(k * PI); }); pawn.flip.rotation.z = 0; await w.pancake(pawn);
  },
  async sneeze(w, e, pawn, to) {
    const d = w.tiles[pawn.pos].deco; const u = d.userData; const y0 = d.rotation.y; const goal = e.path.at(-1) < pawn.pos ? -PI / 2 : PI / 2; await w.tween(330, (k) => { d.rotation.y = turnTo(y0, goal, k); u.trunk(0.4 + k * 0.6); u.head.rotation.x = -0.55 - k * 0.15; });
    loud(w, 'sneeze'); w.shake = 0.6; await w.tween(110, (k) => { u.head.rotation.x = -0.7 + k * 1.1; u.trunk(1, k); u.cheeks(1 - k); }); const tip = u.tip(); w.burst(tip, { n: 46, colors: ['#9be8ff', '#d9f8ff', '#b9f07a'], geo: 'ball', size: 0.15, speed: 8, life: 1.3 });
    pawn.size = 1; w.mood(pawn, 'fly'); loud(w, 'whoosh'); w.tween(1100, (k) => { u.head.rotation.x = 0.4 * (1 - k); u.trunk(1 - k * 0.6, -1, k * 20 * (1 - k)); });
    await w.travel(pawn.root, tip, to, 1750, 4, (k) => { w.tumble(pawn, k * PI * 6); if (Math.random() < 0.4) w.burst(pawn.root.position.clone().add(V(0, 0.8, 0)), { n: 1, colors: ['#9be8ff', '#b9f07a'], geo: 'ball', size: 0.13, speed: 1, life: 0.8 }); }); w.tumble(pawn, 0); await w.pancake(pawn);
  },
  // Into the other mountain, a moment to think about it, and off again.
  async cannon(w, e, pawn, to) {
    const { deco } = w.tiles[pawn.pos]; const u = deco.userData; const m = u.mouth(); const wall = wallFor(pawn.root.position); loud(w, 'bang'); w.shake = 0.8; w.burst(m, { n: 36, colors: ['#ffe066', '#ff9d2e', '#ff5b6b'], glow: true, geo: 'ball', size: 0.2, speed: 8 }); w.puff(m, 18); const z = u.barrel.position.z; w.tween(650, (k) => { u.barrel.position.z = z - S(k * PI) * 0.4; u.barrel.scale.setScalar(1 + S(k * PI) * 0.12); });
    pawn.size = 1; w.mood(pawn, 'fly'); await w.travel(pawn.root, m, wall.p, 1700, 2.5, (k) => w.tumble(pawn, k * PI * 6)); w.tumble(pawn, 0);
    const hole = G.dent(); hole.rotation.order = 'YXZ'; hole.rotation.set(-wall.tilt, wall.a, 0); hole.position.copy(wall.p); w.scene.add(hole); loud(w, 'splat'); w.shake = 0.5; w.burst(wall.p.clone().add(V(S(wall.a) * 0.6, 0.8, Math.cos(wall.a) * 0.6)), { n: 26, colors: ['#ffffff', '#8b84a8'], size: 0.2, speed: 4 });
    pawn.root.rotation.y = wall.a + PI; pawn.flip.rotation.x = wall.tilt; pawn.flip.scale.z = 0.3; w.mood(pawn, 'squeeze'); await w.wait(950);
    loud(w, 'pop'); pawn.flip.scale.z = 1; pawn.flip.rotation.x = 0; pawn.who.boing(9); w.mood(pawn, 'fly'); w.wait(2600).then(() => w.tween(400, (k) => hole.scale.setScalar(Math.max(0.01, 1 - k)))).then(() => w.scene.remove(hole));
    await w.travel(pawn.root, wall.p.clone(), to, 1400, 2, (k) => w.tumble(pawn, -k * PI * 4)); w.tumble(pawn, 0); await w.pancake(pawn);
  },
  async seesaw(w, e, pawn, to) {
    const { deco } = w.tiles[pawn.pos]; const u = deco.userData; w.mood(pawn, 'fly'); loud(w, 'boing'); w.wait(300).then(() => { loud(w, 'seal'); return w.tween(1700, (k) => { u.flap(-0.2 + Math.abs(S(k * 30)) * 1.1); u.seal.rotation.z = S(k * 15) * 0.12; }); });
    await w.travel(pawn.root, pawn.root.position.clone(), to, 2000, 7.5, (k) => w.tumble(pawn, k * PI * 6)); w.tumble(pawn, 0); await w.pancake(pawn);
  },
  // Runs, forgets that there is somebody on its back, and hides its head.
  async ostrich(w, e, pawn, to) {
    const { deco } = w.tiles[pawn.pos]; const ride = G.ostrich(); const u = ride.userData; ride.position.copy(deco.getWorldPosition(V())); ride.scale.copy(deco.scale); ride.rotation.y = tilePos(pawn.pos).rot + deco.rotation.y; deco.visible = false; w.scene.add(ride); w.mood(pawn, 'sit'); loud(w, 'taxi'); let t = 0;
    const hold = () => { ride.updateMatrixWorld(true); pawn.root.position.copy(u.back()); pawn.root.rotation.y = ride.rotation.y; };
    for (const [n, i] of e.path.slice(0, Math.max(0, e.path.length - 3)).entries()) { const a = ride.position.clone(); const b = w.spot(i); const r = ride.rotation.y; const face = Math.atan2(b.x - a.x, b.z - a.z); await w.tween(230, (k) => { ride.position.lerpVectors(a, b, k); ride.rotation.y = turnTo(r, face, Math.min(1, k * 2)); u.run(t + k * PI); hold(); }, lin); t += PI; loud(w, 'step'); if (n % 2) w.puff(ride.position, 3); }
    u.stand(); loud(w, 'splat'); await w.tween(190, (k) => { u.neck.rotation.x = 2.75 * k; u.body.rotation.x = 0.3 * k; hold(); }, quick); w.puff(ride.position.clone().add(V(S(ride.rotation.y), 0, Math.cos(ride.rotation.y))), 12); w.shake = 0.3; 
    w.wait(1500).then(() => { loud(w, 'pop'); return w.tween(350, (k) => { u.neck.rotation.x = 2.75 * (1 - k); u.body.rotation.x = 0.3 * (1 - k); }, back); }).then(() => w.wait(700)).then(() => { w.puff(ride.position.clone().add(V(0, 0.8, 0)), 12); w.scene.remove(ride); });
    w.mood(pawn, 'fly'); loud(w, 'whoosh'); await w.travel(pawn.root, pawn.root.position.clone(), to, 1250, 2.6, (k) => w.tumble(pawn, k * PI * 4)); w.tumble(pawn, 0); await w.pancake(pawn);
  },
};

export const HIT = {
  // Music, silence, clown.
  async clown(w, e, hit, m) {
    const up = uphill(w, hit); const g = hit.root.position.clone().addScaledVector(up, 1.75); const box = G.clownBox(); const u = box.userData; box.position.copy(g); box.rotation.y = Math.atan2(-up.x, -up.z); box.scale.setScalar(1.1); w.scene.add(box); m.visible = false; m.position.copy(hit.root.position).add(V(0, 1, 0));
    loud(w, 'step'); w.mood(hit, 'idle'); hit.root.rotation.y = Math.atan2(up.x, up.z); w.puff(g, 6);
    loud(w, 'crank'); await w.tween(1700, (k) => { u.crank.rotation.x = k * 22; box.rotation.z = S(k * 44) * 0.05 * k; box.scale.set(1.1, 1.1 + S(k * 44) * 0.07 * k, 1.1); }, lin); box.rotation.z = 0; await w.wait(350);
    loud(w, 'boing'); w.mood(hit, 'scared'); await w.tween(200, (k) => { u.open(k); u.out(k * 1.7); }, back); w.burst(g.clone().add(V(0, 1, 0)), { n: 18, colors: ['#ffe066', '#ff9ff0', '#6fe3ff'], speed: 5, geo: 'flat', size: 0.14 }); await w.tween(450, (k) => u.lean(S(k * 20) * 0.25 * (1 - k)));
    loud(w, 'lick'); await w.tween(620, (k) => { u.lean(0.85 * Math.min(1, k * 4) - S(k * PI) * 0.12); u.out(1.45); u.tongue(S(k * PI) * 1.5); if (k > 0.4 && k < 0.6) hit.who.flat = 1.12; }); hit.who.flat = 1; hit.who.boing(4);
    await w.tween(260, (k) => { u.lean(0.85 - k * 1.25); u.tongue(0); }); loud(w, 'whoosh'); await w.tween(110, (k) => { u.lean(-0.4 + k * 1.6); u.out(1.45 + k * 0.3); }, quick); w.shake = 0.5;
    w.tween(1100, (k) => { u.lean((1.2 + S(k * 26) * 0.5) * (1 - k)); }).then(() => { w.puff(g, 10); w.scene.remove(box); });
  },
  // The cheese holds on to the ground, the victim pulls the other way.
  async pizza(w, e, hit, m) {
    const { eyes } = hit.who.def; const up = uphill(w, hit); const a = hit.root.position.clone(); w.unmask(hit); const pie = (hit.pie = G.pizza(false)); pie.scale.setScalar(0.85); pie.rotation.x = PI / 2; pie.position.set(0, eyes.y - 0.08, eyes.z + 0.24); hit.who.body.add(pie); m.visible = false;
    loud(w, 'splat'); w.burst(a.clone().add(V(0, 1.1, 0)), { n: 20, colors: ['#ffd35c', '#d8382f', '#2f8f46'], speed: 4, geo: 'ball', size: 0.13 }); hit.who.boing(-7); w.mood(hit, 'panic'); hit.root.rotation.y = Math.atan2(-up.x, -up.z); 
    const glue = a.clone().addScaledVector(up, -1.35); const cheese = new THREE.Group(); w.scene.add(cheese); part(cheese, 'ball', '#ffd35c', glue.toArray(), [0.45, 0.07, 0.4]); const strings = [-0.2, 0, 0.2].map(() => part(cheese, 'cyl', '#ffd35c', [0, 0, 0], [0.05, 1, 0.05])); const side = V(-up.z, 0, up.x); const y = V(0, 1, 0);
    const pull = () => strings.forEach((s, i) => { const o = (i - 1) * 0.2; const p = hit.root.position.clone().add(V(0, 1.05 - i * 0.12, 0)).addScaledVector(up, -0.35).addScaledVector(side, o); const q = glue.clone().addScaledVector(side, o * 0.7); const d = p.clone().sub(q); const l = Math.max(0.1, d.length()); s.position.copy(p).add(q).multiplyScalar(0.5); s.scale.set(0.13 / l, l, 0.13 / l); s.quaternion.setFromUnitVectors(y, d.normalize()); });
    loud(w, 'creak'); await w.tween(1500, (k) => { hit.root.position.copy(a).addScaledVector(up, k * 1.25 + S(k * 40) * 0.05); pull(); }, (t) => 1 - (1 - t) ** 2);
    loud(w, 'boing'); await w.tween(130, (k) => { hit.root.position.copy(a).addScaledVector(up, 1.25 * (1 - k)); pull(); }, quick); w.scene.remove(cheese); m.position.copy(a).add(V(0, 1, 0)); w.shake = 0.35;
  },
};
