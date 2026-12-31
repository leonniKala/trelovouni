// The seven heroes: rubber arms, big shoes and googly eyes. Everything moves by code, no animation files.
import * as THREE from 'three';
import { part, baked, RBOX, GLOW, GLOSS, PI, one, mouth, FEEL } from './cast/kit.js';
import { POSES, EXTRA } from './comedy/poses.js';
import { Face } from './comedy/face.js';
import granny from './cast/granny.js';
import grandpa from './cast/grandpa.js';
import octopus from './cast/octopus.js';
import baby from './cast/baby.js';
import sausage from './cast/sausage.js';
import robot from './cast/robot.js';
import dragon from './cast/dragon.js';
import { GAITS } from './gaits.js';
import { DANCES } from './dances.js';

// body(g): the parts that never move. live(body): the parts that do; returns a function called on every frame with (character, dt).
// eyes: where they sit. arm/leg: colour, height, distance. prop: held in the right hand.
const DEFS = { granny, grandpa, octopus, baby, sausage, robot, dragon }; for (const k of ['granny', 'grandpa', 'robot']) DEFS[k].lids = true; // real eyelids

// glove: shape of the right and the left hand. pose: how the arms rest, [forwards, sideways, elbow, forearm sideways].
const HIP = 0.5; const UPPER = 0.29; const FORE = 0.28; const REST = { r: [0, 0.28, 0.45, -0.1], l: [0, 0.28, 0.45, -0.1] };
const BEND = { run: 1.25, tiptoe: 0.9, panic: 0.6, fly: 0.5, sit: 0.4, teeter: 0.12, windup: 0.35, throw: 0.15, cheer: 0.3, scared: 0.9, squeeze: 0.5, smug: 1.1 };
// Fat cartoon gloves. The arm comes from above, the palm looks forwards; s: which side the thumb is on.
function hand(g, kind, s, c, y) {
  part(g, 'cyl', c, [0, y + 0.13, 0], [0.125, 0.07, 0.125]); part(g, 'ball', c, [0, y + 0.165, 0], [0.13, 0.05, 0.13]); part(g, 'ball', c, [0, y, 0], [0.165, 0.165, 0.145]);
  if (kind === 'mitt') { part(g, 'ball', c, [0, y - 0.09, 0.02], [0.18, 0.18, 0.15]); part(g, 'ball', c, [-s * 0.17, y - 0.02, 0.06], [0.075, 0.12, 0.08], [0, 0, -s * 0.5]); return; }
  if (kind === 'open') { for (let i = 0; i < 3; i++) part(g, 'ball', c, [(i - 1) * 0.1, y - 0.2 + Math.abs(i - 1) * 0.03, 0.01], [0.062, 0.14, 0.06], [0, 0, (i - 1) * 0.3]); part(g, 'ball', c, [-s * 0.19, y - 0.04, 0.05], [0.06, 0.12, 0.06], [0, 0, -s * 0.95]); return; }
  for (let i = 0; i < 4; i++) part(g, 'ball', c, [(i - 1.5) * 0.082, y - 0.07, 0.085], [0.055, 0.1, 0.1]); part(g, 'ball', c, [-s * 0.1, y + 0.03, 0.14], [0.105, 0.055, 0.06], [0, 0, s * 0.4]);
  if (kind === 'claw') for (let i = 0; i < 3; i++) part(g, 'cone', '#f3e6cf', [(i - 1) * 0.1, y - 0.15, 0.13], [0.03, 0.09, 0.03], [2.6, 0, 0]);
}

export class Character {
  constructor(kind) {
    const d = DEFS[kind]; this.def = d; this.press = 0; this.loose = false; this.sway = { x: 0, z: 0, vx: 0, vz: 0, a: 0, va: 0, v: new THREE.Vector3() }; this.gait = GAITS[kind]; this.dance = DANCES[kind]; this.beat = null; this.step = null; this.mood = 'idle'; this.t = Math.random() * 9; this.sq = 0; this.sv = 0; this.eye = 1; this.last = new THREE.Vector3(); this.pv = [0, 0]; this.po = [0, 0]; this.blink = 2;
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.body.add(baked((g) => d.body(g)));
    this.since = 0; this.was = 'idle'; this.dir = 1; this.gaze = null; this.tricks = []; this.pin = 1; this.look2 = [0, 0]; mouth.made = []; this.live = d.live?.(this.body); for (const q of mouth.made) q.userData.who = this; mouth.made = null; this.parts = this.body.userData.parts || {}; this.arms = []; this.legs = []; this.eyes = [];
    for (const s of [-1, 1]) {
      for (let n = 0; n < (d.arm.n || 1); n++) {
        const a = new THREE.Group(); a.position.set(s * d.arm.x, d.arm.y - n * 0.24, (d.arm.z || 0) - n * 0.12); a.userData = { s, n }; const w = d.arm.w || 0.11; const fore = new THREE.Group(); fore.position.y = -UPPER; const c = d.arm.c;
        a.add(baked((g) => { part(g, 'cyl', c, [0, -UPPER / 2, 0], [w, UPPER, w]); part(g, 'ball', c, [0, 0, 0], [w * 1.3, w * 1.3, w * 1.3]); part(g, 'ball', c, [0, -UPPER, 0], [w * 1.02, w * 1.02, w * 1.02]); if (d.arm.ring) part(g, 'cyl', d.arm.ring, [0, -UPPER * 0.55, 0], [w * 1.25, 0.07, w * 1.25]); }), fore);
        fore.add(baked((g) => { part(g, 'cyl', c, [0, -FORE / 2, 0], [w * 0.94, FORE, w * 0.94]); hand(g, (d.glove || ['fist', 'fist'])[s < 0 ? 0 : 1], s, d.hands?.[s < 0 ? 0 : 1] || '#fbf8fb', -FORE - 0.08); })); a.userData.fore = fore;
        if (s === -1 && !n) { const p = baked((g) => d.prop(g)); p.position.set(0, -FORE - 0.1, 0.06); fore.add(p); this.prop = p; }
        this.body.add(a); this.arms.push(a);
      }
      const l = new THREE.Group(); l.position.set(s * d.leg.x, d.leg.y ?? HIP, d.leg.z || 0); l.userData = { s }; l.visible = !d.wheel;
      l.add(baked((g) => part(g, 'cyl', d.leg.c, [0, -HIP / 2, 0], [d.leg.w || 0.13, HIP, d.leg.w || 0.13])));
      const shoe = baked((g) => { if (d.foot) return d.foot(g, HIP); part(g, 'ball', d.shoe, [0, -HIP + 0.19, 0.11], [0.235, 0.17, 0.34]); if (d.crawl) return null; part(g, 'cyl', d.sole || '#fbf8fb', [0, -HIP + 0.05, 0.11], [0.245, 0.1, 0.35]); part(g, 'ball', d.shoe, [0, -HIP + 0.3, -0.02], [0.17, 0.1, 0.18]); if (d.stitch) for (let i = 0; i < 15; i++) { const q = i * PI / 7.5; part(g, 'ball', d.stitch, [Math.sin(q) * 0.232, -HIP + 0.135, 0.11 + Math.cos(q) * 0.335], [0.014, 0.008, 0.014]); } return null; });
      l.add(shoe); this.root.add(l); this.legs.push(l);
      const e = new THREE.Group(); e.position.set(s * d.eyes.gap, d.eyes.y, d.eyes.z); const r = d.eyes.r;
      e.add(baked((g) => part(g, 'ball', '#ffffff', [0, 0, 0], [r, r * 1.12, r * 0.8]))); const pupil = baked((g) => { const q = r * (d.eyes.p || 0.6); if (d.eyes.iris) part(g, 'ball', d.eyes.iris, [0, 0, -r * 0.03], [q * 1.02, q * 1.08, r * 0.25], [0, 0, 0], GLOSS); part(g, 'ball', '#120d1a', [0, 0, 0], d.eyes.iris ? [q * 0.7, q * 0.74, r * 0.27] : [q, q * 1.06, r * 0.27], [0, 0, 0], GLOSS); part(g, 'ball', '#ffffff', [q * 0.3, q * 0.42, r * 0.22], [q * 0.27, q * 0.27, r * 0.09], [0, 0, 0], GLOW); part(g, 'ball', '#ffffff', [-q * 0.3, -q * 0.34, r * 0.23], [q * 0.12, q * 0.12, r * 0.06], [0, 0, 0], GLOW); }); pupil.position.z = r * 0.7; e.add(pupil); e.userData = { pupil, r }; this.body.add(e); this.eyes.push(e);
    }
    if (d.wheel) {
      const w = (this.wheel = new THREE.Group()); w.position.y = d.wheel; this.root.add(w); const side = [0, PI / 2, 0];
      this.tyre = baked((g) => { part(g, new THREE.TorusGeometry(d.wheel - 0.2, 0.18, 12, 30), '#2c2432', [0, 0, 0], [1, 1, 1.35], side); for (let i = 0; i < 11; i++) { const q = i * PI / 5.5; part(g, RBOX, '#403547', [0, Math.cos(q) * d.wheel * 0.95, Math.sin(q) * d.wheel * 0.95], [0.42, 0.1, 0.17], [q, 0, 0]); } });
      w.add(this.tyre, baked((g) => { part(g, new THREE.TorusGeometry(d.wheel - 0.24, 0.05, 8, 22), '#ff8a3d', [0, 0, 0], one, side); part(g, 'ball', '#ffd23f', [0, 0, 0], [0.22, 0.1, 0.1]); for (let i = 0; i < 5; i++) part(g, 'cyl', '#dfe6ee', [0, 0, 0], [0.025, (d.wheel - 0.24) * 2, 0.025], [i * PI / 5, 0, 0]); }));
    }
  }
  boing(v = -5) { this.sv += v; } // a jelly wobble
  // A knock: the head goes first, the arms come after it. roll: sideways, lean: forwards.
  whip(roll, lean = 0) { this.sway.vz += roll; this.sway.vx += lean; }
  // Springs for the body and the arms. In a scene (loose) they also feel every start and stop.
  swing(dt) {
    const q = this.sway; const h = Math.min(dt, 0.03); let ax = 0; let az = 0; const w = this.root.getWorldPosition(P);
    if (this.loose && dt > 0.002) { L.copy(w).sub(this.last).divideScalar(dt); P2.copy(L).sub(q.v).divideScalar(dt).clampLength(0, 70); q.v.copy(L); P2.applyQuaternion(this.root.getWorldQuaternion(Q1).invert()); az = P2.x * 0.45; ax = -P2.z * 0.45; } else if (!this.loose) q.v.set(0, 0, 0);
    const c = THREE.MathUtils.clamp; q.vx += (ax - q.x * 125 - q.vx * 8.5) * h; q.vz += (az - q.z * 125 - q.vz * 8.5) * h; q.x = c(q.x + q.vx * h, -0.7, 0.7); q.z = c(q.z + q.vz * h, -0.7, 0.7); q.va += (-q.a * 62 - q.va * 5.5 - q.vz * 9) * h; q.a = c(q.a + q.va * h, -0.9, 0.9);
  }
  // Moves one accessory for a while on top of everything else: fn(k, part), k runs 0..1. The part goes back by itself.
  trick(name, ms, fn) { const o = name === 'prop' ? this.prop : name === 'body' ? this.body : this.parts[name]; if (!o) return; this.undo(o); this.tricks = this.tricks.filter((q) => q.o !== o); this.tricks.push({ o, fn, t: 0, len: ms / 1000, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(), on: false }); }
  // Also when a trick is cut off by the next one: its part must not stay in the air.
  undo(only) { for (const k of this.tricks) if (k.on && (!only || k.o === only)) { k.o.position.copy(k.p); k.o.quaternion.copy(k.q); k.o.scale.copy(k.s); k.on = false; } }

  update(dt, now) {
    if (dt <= 0) return; const d = this.def; const m = this.mood; const t = (this.t += dt); const S = Math.sin; let fast = Math.min(1, dt * 14); this.undo(); if (m !== this.was) { this.was = m; this.since = 0; } this.since += dt; const act = (this.act = POSES[m]?.(this.since, this.dir) || null); const air = (this.air = act || EXTRA[m] || null); this.feel = act?.face || FEEL[m] || FEEL.idle; this.shape = act?.shape || null; this.licking = act?.tongue || 0; this.lidTo = act ? (act.joy ? 0.95 : act.lid ?? null) : null;
    let bob = 0; let lean = 0; let roll = 0; let twist = 0; let eye = 1; let armX = () => 0; let armZ = (s, n) => 0.28 + n * 0.35 + S(t * 2 + n) * 0.06; let leg = () => 0; let jx = 0; const bend = d.crawl ? 0.12 : BEND[m] ?? 0; const pose = d.pose || REST; let el = () => [bend, 0];
    if (act) { ({ lean = 0, roll = 0, twist = 0, bob = 0, eye = 1, leg = leg, el = el, jx = 0 } = act); armX = (s, n) => act.arm(s)[0] + n * 0.1; armZ = (s, n) => act.arm(s)[1] + n * 0.35; if (act.quick) fast = Math.min(1, dt * act.quick); } else switch (m) {
      case 'run': armX = (s, n) => S(t * 9 + (s > 0 ? PI : 0) + n) * 1.1; armZ = () => 0.45; leg = (s) => S(t * 9 + (s > 0 ? 0 : PI)) * 0.95; roll = S(t * 9) * d.waddle; lean = 0.12; break;
      case 'tiptoe': armZ = () => 1.35; armX = () => -0.4; leg = (s) => S(t * 5 + (s > 0 ? 0 : PI)) * 0.7; bob = Math.abs(S(t * 5)) * 0.15; lean = 0.25; eye = 1.25; break;
      case 'panic': armZ = (s, n) => 2.5 + S(t * 26 + s + n) * 0.45; leg = (s) => S(t * 30 + (s > 0 ? 0 : PI)) * 1.25; lean = 0.32; roll = S(t * 26) * 0.1; eye = 1.6; break;
      case 'fly': armZ = (s, n) => 1.7 + S(t * 19 + s * 2 + n) * 0.95; armX = (s) => S(t * 15 + s) * 0.7; leg = (s) => S(t * 17 + s * 2) * 1.1; eye = 1.5; break;
      case 'sit': armZ = (s, n) => 2.5 + S(t * 12 + s + n) * 0.3; leg = () => -1.45; bob = -0.32; lean = -0.2; eye = 1.45; break;
      case 'teeter': armZ = () => 1.5; armX = (s) => t * 15 * s; lean = S(t * 6) * 0.42; roll = S(t * 4.3) * 0.16; leg = (s) => (s > 0 ? -0.5 : 0); eye = 1.5; break;
      case 'windup': armX = (s, n) => (s < 0 && !n ? -t * 13 : 0.5); armZ = (s) => (s < 0 ? 0.25 : 1); lean = -0.24; twist = -0.35 + S(t * 13) * 0.08; leg = (s) => (s > 0 ? -0.9 : 0.1); break;
      case 'throw': armX = (s) => (s < 0 ? -1.75 : 0.9); lean = 0.45; twist = 0.4; leg = (s) => (s > 0 ? 0.3 : -0.7); break;
      case 'cheer': armZ = (s, n) => 2.65 + S(t * 9 + s + n) * 0.35; bob = Math.abs(S(t * 6)) * 0.45; roll = S(t * 6) * 0.14; leg = (s) => Math.abs(S(t * 6)) * 0.5 * s; twist = S(t * 1.6) * 0.7; break;
      case 'scared': armZ = () => 0.75; armX = () => -2.05; jx = S(t * 55) * 0.035; eye = 1.55; lean = -0.12; leg = (s) => S(t * 45) * 0.08 * s; break;
      case 'squeeze': armZ = (s) => 1.5 + S(t * 8 + s) * 0.35; leg = (s) => S(t * 8 + s) * 0.45; bob = 0.25; eye = 1.3 + S(t * 6) * 0.35; break;
      case 'smug': armZ = () => 0.85; armX = (s) => (s > 0 ? -0.3 : -1.1 + S(t * 3) * 0.2); twist = 0.3; roll = 0.08; break;
      default: { // rests in the pose of the character and waves now and then
        roll = S(t * 1.7) * 0.035; twist = S(t * 0.6) * 0.16; const P0 = (s) => (s < 0 ? pose.r : pose.l); const wave = t % 14 > 12.6; if (wave) roll = 0.12; const up = (s) => wave && s > 0; armX = (s) => (up(s) ? 0 : P0(s)[0] + S(t * 1.9 + s) * 0.04); armZ = (s) => (up(s) ? 2.3 : P0(s)[1] + S(t * 2) * 0.05); el = (s) => (up(s) ? [0, 0.3 + S(t * 11) * 0.4] : [P0(s)[2], P0(s)[3] + S(t * 2.3 + s) * 0.05]);
      }
    }
    if (d.crawl) {
      if (m === 'idle' || m === 'run' || m === 'tiptoe' || m === 'panic') {
        const f = { run: 11, tiptoe: 5, panic: 26 }[m]; lean = 0; leg = (s) => 1.35 + (f ? S(t * f + (s > 0 ? 0 : PI)) * 0.35 : 0); if (!f) { const wave = t % 9 > 7.4; armZ = (s) => (wave && s > 0 ? 2.2 + S(t * 11) * 0.35 : 0.1); }
        if (f) { armZ = () => 0.12; armX = (s) => S(t * f + (s > 0 ? PI : 0)) * 0.6; roll = S(t * f) * 0.1; twist = S(t * f) * 0.16; bob = Math.abs(S(t * f)) * 0.06; }
      } else { const g = leg; lean -= act ? 0.5 : 0.7; if (act) lean = Math.min(lean, -0.14); bob = Math.max(0, bob); leg = (s) => -1.4 + g(s) * 0.25; }
    }
    // Walking over the tiles: everybody has their own way.
    const g = m === 'run' && this.step ? this.gait.pose(this.step.k, this.step.i, t, this.step.last) : m === 'cheer' && this.beat !== null ? this.dance.pose(this.beat, t) : null; this.flap = g?.flap || 0; // the winner dances
    if (g) { ({ lean, roll, twist, leg, el } = g); bob = g.bob || 0; eye = g.eye || 1; armX = (s) => g.arm(s)[0]; armZ = (s, n) => g.arm(s)[1] + n * 0.35; fast = Math.min(1, dt * 22); }
    // Looks at somebody, or at whoever sits in front of the screen: the body turns a little, the pupils do the rest.
    let gx = act?.dart ? act.dart * 0.9 : 0; let gy = act?.up ? 0.9 : 0;
    if (this.gaze) { L.copy(this.gaze === 'camera' ? Character.camera : this.gaze.isVector3 ? this.gaze : this.gaze.getWorldPosition(L)); this.root.worldToLocal(L); const yaw = Math.atan2(L.x, L.z); const up = Math.atan2(L.y - d.eyes.y, Math.hypot(L.x, L.z)); const c1 = THREE.MathUtils.clamp; twist = twist * 0.4 + c1(yaw, -1.05, 1.05) * 0.75; lean -= c1(up, -0.6, 0.7) * 0.42; gx = c1(yaw * 1.3, -1, 1); gy = c1(up * 1.5, -1, 1); }
    // Jelly spring: scale up and down, keeping the volume.
    this.sv += (-this.sq * 190 - this.sv * 9) * Math.min(dt, 0.03); this.sq = THREE.MathUtils.clamp(this.sq + this.sv * Math.min(dt, 0.03), -0.6, 0.5);
    const y = (this.flat || 1) * (1 + this.sq + S(t * 2.6) * 0.018); const x = 1 / Math.sqrt(Math.max(0.12, y)); const pinch = m === 'squeeze' ? 0.72 + S(t * 8) * 0.14 : 1; const flat = this.press; this.root.scale.set(x * pinch * (1 - flat * 0.38), y * (2 - pinch) * (1 + flat * 0.12), x * (1 + flat * 0.16)); const sw = this.sway; const b0 = [sw.x, sw.z, sw.a]; this.swing(dt); // press: squeezed from the side by a blow
    const b = this.body; b.rotation.x -= b0[0]; b.rotation.z -= b0[1]; b.position.x = jx; b.position.y += (bob - b.position.y) * fast; b.rotation.x += (lean - b.rotation.x) * fast; b.rotation.z += (roll - b.rotation.z) * fast; b.rotation.y += (twist - b.rotation.y) * fast; b.rotation.x += sw.x; b.rotation.z += sw.z;
    const spin = m === 'teeter' || m === 'windup' || act?.spin;
    for (const a of this.arms) { const { s, n } = a.userData; const ax = armX(s, n); const az = s * armZ(s, n); if (spin) a.rotation.x = ax; else a.rotation.x += (((ax - a.rotation.x + PI) % (PI * 2) + PI * 2) % (PI * 2) - PI) * fast; a.rotation.z -= b0[2]; a.rotation.z += (az - a.rotation.z) * fast + sw.a; const { fore } = a.userData; const [bx, bz] = el(s); fore.rotation.x += (-bx - fore.rotation.x) * fast; fore.rotation.z += (s * bz - fore.rotation.z) * fast; }
    for (const l of this.legs) { l.rotation.x += (leg(l.userData.s) - l.rotation.x) * fast; l.rotation.z = sw.a * 0.35; l.position.y = (d.leg.y ?? HIP) + b.position.y * 0.9; }
    this.live?.(this, dt);
    // Whatever is held stays upright while nothing happens.
    if (d.upright) { const a = this.arms[0]; this.hold = (this.hold ?? 1) + ((g ? g.hold ?? 0.3 : m === 'idle' || m === 'smug' ? 1 : 0.3) - (this.hold ?? 1)) * fast; Q1.multiplyQuaternions(a.quaternion, a.userData.fore.quaternion).invert(); this.prop.quaternion.identity().slerp(Q1, this.hold);
      if (g?.spin !== undefined || this.spun) { this.spun = (this.spun || 0) + ((g?.spin || 0) - (this.spun || 0)) * fast; if (Math.abs(this.spun) < 0.01 && !g) this.spun = 0; const at = this.prop.position.set(0, -FORE - 0.1, 0.06); P.set(0, 0.34, 0.14).applyQuaternion(this.prop.quaternion); at.add(P); this.prop.quaternion.multiply(Q1.setFromAxisAngle(AXIS, this.spun)); at.sub(P.set(0, 0.34, 0.14).applyQuaternion(this.prop.quaternion)); } // the wheel turns around its middle
    }
    // Googly eyes: the pupils lag behind every movement.
    this.blink -= dt; if (this.blink < -0.13) this.blink = 1.5 + Math.random() * 3.5; this.eye += (eye - this.eye) * Math.min(1, dt * 10);
    const w = this.root.getWorldPosition(P); if (this.wheel) this.wheel.rotation.x += Math.min(1.2, Math.hypot(w.x - this.last.x, w.z - this.last.z) / 0.33 + (m === 'fly' || m === 'panic' ? dt * 18 : 0)); const vx = THREE.MathUtils.clamp((w.x - this.last.x) / dt, -12, 12); const vy = THREE.MathUtils.clamp((w.y - this.last.y) / dt, -12, 12); this.last.copy(w);
    const pull = [-vx * 6 + S(t * 0.9) * 26, -vy * 9 + S(t * 0.7 + 1) * 12]; const step = Math.min(dt, 0.03);
    for (const i of [0, 1]) { this.pv[i] += (pull[i] - this.po[i] * 90 - this.pv[i] * 5) * step; this.po[i] = THREE.MathUtils.clamp(this.po[i] + this.pv[i] * step, -1, 1); }
    for (const e of this.eyes) { const { pupil, r } = e.userData; const half = act && !d.lids && act.lid > -0.6 ? 1 - (act.lid + 0.6) * 0.52 : 1; e.scale.set(this.eye, this.blink < 0 && this.eye < 1.2 ? 0.12 : this.eye * half, this.eye); this.pin += ((air?.small || 1) - this.pin) * Math.min(1, dt * 14); pupil.scale.set(this.pin, this.pin, 1); const calm = (m === 'idle' || m === 'smug') && !this.gaze; const look = d.eyes.look; const free = this.gaze || act?.dart || act?.up; const ox = free ? gx * 0.36 : look ? Math.sign(e.position.x) * look[0] : calm ? 0.2 : 0; const oy = free ? gy * 0.36 : look ? look[1] : calm ? d.eyes.up ?? 0.1 : 0; const f = look ? 0.12 : 0.36; pupil.position.x += ((this.po[0] * f + ox) * r - pupil.position.x) * Math.min(1, dt * 22); pupil.position.y += ((this.po[1] * f + oy) * r - pupil.position.y) * Math.min(1, dt * 22); }
    if (act || this.face) (this.face ??= new Face(this)).update(act, dt, t);
    if (this.tricks.length) this.tricks = this.tricks.filter((q) => { q.t += dt; if (q.t >= q.len) return false; q.p.copy(q.o.position); q.q.copy(q.o.quaternion); q.s.copy(q.o.scale); q.on = true; q.fn(q.t / q.len, q.o, t); return true; });
  }
  // Everything back to normal at once.
  calm() { this.press = 0; this.loose = false; this.undo(); this.tricks.length = 0; this.gaze = null; this.dir = 1; this.mood = 'idle'; }
}
Character.camera = new THREE.Vector3(0, 0, 50);
const P = new THREE.Vector3(); const P2 = new THREE.Vector3(); const L = new THREE.Vector3(); const Q1 = new THREE.Quaternion(); const AXIS = new THREE.Vector3(0, 0, 1);
