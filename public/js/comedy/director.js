// AnimationDirector: runs one comedy scene at a time and cleans up behind it. The rules are decided long before: a scene only shows them.
// A scene (weapons.js, backfires.js, traps.js) is an async function of x. It plays everything up to the blow and returns `after(to)`, which throws the victim to the
// point `to` and shows the end. When the rules move nobody, `to` is the own tile.
import * as THREE from 'three';
import { LAST } from '../shared/data.js';
import { TOPS, STEP, tilePos, along, beside, flight, throwTime, fallTime } from '../shared/path.js';
import { play as sound, joy } from '../sound.js';
import { anim, pace } from './options.js';
import { Audience } from './audience.js';
import { HIT, OWN, IDLE, LAUGH } from './personal.js';
import { flying, SKID, spray, mark, pieces } from './weight.js';

const PI = Math.PI; const S = Math.sin; const C = Math.cos; const TOP = 0.27; const clamp = THREE.MathUtils.clamp;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const ease = { io: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2), out: (t) => 1 - (1 - t) ** 3, in: (t) => t * t, in3: (t) => t * t * t, back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, lin: (t) => t, spring: (t) => 1 - C(t * 14) * Math.exp(-t * 5) };
export const part = (k, a, b) => clamp((k - a) / (b - a), 0, 1);
export const near = (d) => Math.atan2(S(d), C(d));

export class Director {
  constructor(world) { this.w = world; this.actors = new Set(); this.audience = new Audience(this); this.timers = []; this.scene = null; this.emit = 0; }
  vec(x, y, z) { return V(x, y, z); }
  // Small things that happen later without anybody waiting for them.
  later(ms, fn) { if (!this.w.skip) this.timers.push({ t: ms / 1000, fn }); }
  sfx(name, o) { return this.w.skip ? null : sound(name, o); }
  voice(p, kind, vol = 0.7) { if (kind === 'laugh' && !anim.laughs) return null; return this.sfx(kind === 'laugh' ? LAUGH[p.char] : kind + p.char[0].toUpperCase() + p.char.slice(1), { vol, rate: 0.94 + Math.random() * 0.12 }); }
  // CharacterIdleController: while nothing happens everybody does something of their own, never two of them together.
  idle(dt) {
    const { w } = this; if (this.scene || w.skip || w.party || w.cam.mode !== 'follow') return; this.calmFor = (this.calmFor ?? 3) - dt; if (this.calmFor > 0) return; this.calmFor = 2.2 + Math.random() * 3.6;
    const list = [...w.pawns.values()].filter((p) => p.who.mood === 'idle' && !p.status.frozen && !p.status.hug && !p.who.step && p !== this.lastIdle); if (!list.length) return; const p = list[Math.floor(Math.random() * list.length)]; const all = IDLE[p.char]; const n = (p.idleNo = ((p.idleNo ?? Math.floor(Math.random() * all.length)) + 1) % all.length); const [mood, ms, extra] = all[n]; this.lastIdle = p; this.audience.act(p, mood, ms, null); extra?.(this, p);
  }
  tick(dt) {
    this.idle(dt);
    if (this.timers.length) { const due = []; this.timers = this.timers.filter((q) => { q.t -= dt; if (q.t > 0) return true; due.push(q.fn); return false; }); for (const f of due) f(); }
    // Sweat, tears of joy and little clouds of anger come from the faces themselves.
    this.emit -= dt; if (this.emit > 0) return; this.emit = 0.13; const { fx } = this.w;
    for (const p of this.w.pawns.values()) { const a = p.who.air; if (!a || (!a.sweat && !a.tears && !a.anger)) continue; if (p.root.position.distanceTo(this.w.cam.target) > 14) continue; const s = Math.random() < 0.5 ? -1 : 1; const { y, z, gap } = p.who.def.eyes;
      if (a.tears || a.sweat) { const at = p.who.body.localToWorld(L.set(s * (gap + 0.22), y + (a.sweat ? 0.25 : -0.05), z)); const v = p.who.body.localToWorld(M.set(s * (gap + 1.3), y + 1.1, z + 0.15)).sub(at).multiplyScalar(2.1); fx.drop(at, v, a.tears ? '#8fe0ff' : '#bfeaff', a.tears ? 0.065 : 0.055); }
      if (a.anger && Math.random() < 0.7) { const at = p.who.body.localToWorld(L.set(s * 0.4, y + 0.55, 0)); fx.burst(at, { n: 1, colors: ['#ffffff', '#ffd0c8'], fade: true, size: 0.13, speed: 0.8, g: -1.4, life: 0.6 }); } }
  }

  // ------------------------------------------------------------ a scene
  async begin(table, kind, e, set) {
    this.end(); const x = new Scene(this, e, set); this.scene = x; for (const p of [x.p, x.foe, x.hit]) if (p) this.cast(p);
    x.after = (await table[kind][x.v % table[kind].length](x)) || null; x.ready = true; return x;
  }
  cast(p) { if (this.actors.has(p.id)) return; this.actors.add(p.id); clearTimeout(p.back); p.turnOf = (p.turnOf || 0) + 1; p.who.gaze = null; p.who.loose = anim.mode !== 'calm'; p.skid = null; }
  // The move that belongs to the scene. Without one the victim lands where it stood.
  async finish(to) { const x = this.scene; if (!x) return; const f = x.after; x.after = null; if (f) await f(to || this.w.spot(x.hit.pos, x.hit)); if (x.lucky && !x.joyed && !x.dead) await x.playLucky(x.hit); }
  end() {
    const x = this.scene; this.scene = null; if (x) x.clean(); for (const id of this.actors) { const p = this.w.pawns.get(id); if (!p) continue; p.who.gaze = null; p.who.flat = 1; p.who.press = 0; p.who.loose = false; p.skid = null; p.who.dir = 1; this.w.applyStatus(p); this.w.rest(p); } this.actors.clear(); this.w.tempo = 1; this.w.hold = 0; this.w.shot = null;
  }
  // Everything back, now. Skipping, leaving, a new game.
  clear() { this.timers.length = 0; this.end(); this.audience.rest(); for (const p of this.w.pawns.values()) { p.who.calm(); this.w.rest(p); } this.w.react = null; this.w._fx?.clear(); }
}
const SHADE = new THREE.CircleGeometry(1, 32); const SHADEMAT = new THREE.MeshBasicMaterial({ color: '#1d1238', transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
const L = new THREE.Vector3(); const M = new THREE.Vector3();

export class Scene {
  constructor(d, e, set) { Object.assign(this, { v: 0, back: false }, set, { d, e, w: d.w, things: [], undo: [], after: null }); this.short = pace(); // away: which way the rules send the victim, 1 is right in the picture (up the path). from: the side from which the blow has to come, so that this makes sense.
    const { dest } = e; this.away = dest !== undefined && dest !== this.hit?.pos ? Math.sign(dest - this.hit.pos) : e.bad === false || (e.kind === 'rocket' && !this.back) ? 1 : -1; this.from = -this.away; this.brief = anim.mode === 'short'; this.calm = anim.mode === 'calm'; }
  get audience() { return this.d.audience; }
  // Who has a reason to laugh out loud: whoever hit somebody with a weapon or a peel, or got away from a trap (lucky).
  get lucky() { const { e } = this; return !this.back && (e.t === 'trap' ? e.bad === false : e.t === 'item' && e.kind === 'rocket'); }
  get winner() { const q = this.lucky ? this.hit : this.back || this.e.t === 'trap' ? null : this.e.t === 'item' ? this.p : this.layer; return q === this.hit && !this.lucky ? null : q; }
  playJoy(q, at = null) { if (this.joyed || !q || this.dead) return; this.joyed = true; if (this.d.actors.has(q.id)) this.mood(q, 'biglaugh', { gaze: null, dir: at ? this.dirTo(q, at) : 1 }); else this.audience.act(q, 'biglaugh', 2200, at?.root); if (!this.w.skip) joy(q.char); }
  // A trap that helped: surprised for a moment, then very pleased.
  async playLucky(p) { this.playSpectatorReaction(2, p); this.confetti(this.on(p, 1.2), 22); this.boing(p, -6); this.playJoy(p); await this.w.wait(1250); }
  // --- time. wait and tween get shorter in the short version, peak never does.
  wait(ms) { return this.w.wait(ms * this.short); }
  tween(ms, fn, curve) { return this.w.tween(ms * this.short, fn, curve); }
  peak(ms) { return this.w.wait(ms * (this.brief ? 0.62 : 0.78)); }
  later(ms, fn) { this.d.later(ms * this.short, fn); }
  sfx(name, o) { return this.d.sfx(name, o); }
  voice(p, kind, vol) { return this.d.voice(p, kind, vol); }
  pick(...list) { return list[this.v % list.length]; }
  // --- people
  mood(p, mood, { dir, gaze } = {}) { if (!p || this.dead) return; clearTimeout(p.back); p.who.mood = mood; if (mood === p.who.was) p.who.since = 0; if (gaze !== undefined) p.who.gaze = gaze?.root || gaze; if (dir) p.who.dir = dir; }
  look(p, at) { if (p) p.who.gaze = at?.root ? at.root : at || null; }
  dirTo(p, at) { const q = at.root ? at.root.position : at; const a = p.root.rotation.y; return (q.x - p.root.position.x) * C(a) - (q.z - p.root.position.z) * S(a) >= 0 ? 1 : -1; }
  view(p) { return tilePos(p.pos).view; }
  // Turns the body away from the camera by a (plus: to the right of the picture).
  turn(p, a, ms = 220) { const r = p.root.rotation.y; const to = this.view(p) + a; return this.tween(ms, (k) => { p.root.rotation.y = r + near(to - r) * k; }); }
  // Turns towards a point, but never so far that the face is lost.
  face(p, at, ms = 220, most = 1.05) { const q = at.root ? at.root.position : at.position || at; const a = near(Math.atan2(q.x - p.root.position.x, q.z - p.root.position.z) - this.view(p)); return this.turn(p, clamp(a, -most, most), ms); }
  boing(p, v = -6) { p.who.boing(v); }
  trick(p, name, ms, fn) { p.who.trick(name, ms * this.short, fn); }
  // --- places. side: s to the right of the picture along the path, up, and front towards the camera, all seen from the tile of p.
  side(p, s, up = 0, front = 0) {
    const [ox, oz] = p.offset; if (p.pos >= LAST) return V(ox + s, TOPS.main + TOP + up, 1.5 + oz + front); const q = along(clamp(p.pos, 0, LAST - 1), (ox + s) / STEP); return V(...beside(q, 0.42 + oz + front, TOP + up));
  }
  home(p) { return this.w.spot(p.pos, p); }
  on(p, h = 1) { return p.root.position.clone().add(V(0, h, 0)); }
  // A point of the body: units of the model, before it is made smaller.
  body(p, a, b, c) { p.root.updateMatrixWorld(true); return p.who.body.localToWorld(V(a, b, c)); }
  hands(p) { return this.body(p, 0, 1.15, 0.85); }
  eyes(p, front = 0.35) { const e = p.who.def.eyes; return this.body(p, 0, e.y, e.z + front); }
  // The side of the head where the blow lands. more: how far outside.
  cheek(p, more = 0.45) { return this.eyes(p, 0).add(this.side(p, this.from * more).sub(this.side(p, 0))); }
  // From here on the victim belongs to the tile where it came down.
  arrive(p) { if (p === this.hit && this.e.dest !== undefined) p.pos = this.e.dest; }
  crown(p) { return this.body(p, 0, (p.who.def.tag || 2.35) - 0.05, p.who.def.crawl ? 0.5 : 0); }
  // --- things. They all disappear when the scene ends.
  add(o, at, size = 1) { if (at) o.position.copy(at); o.scale.setScalar(size); if (this.dead) return o; this.w.scene.add(o); this.things.push(o); return o; }
  wear(p, o, at, size = 1, rot = [0, 0, 0]) { o.position.set(...at); o.rotation.set(...rot); o.scale.setScalar(size); if (this.dead) return o; p.who.body.add(o); this.things.push(o); return o; }
  // From the world onto the body, without a jump.
  stick(p, o) { if (this.dead) return o; p.root.updateMatrixWorld(true); p.who.body.attach(o); return o; }
  drop(o) { o.removeFromParent(); }
  async vanish(o, ms = 220) { const s = o.scale.clone(); await this.tween(ms, (k) => o.scale.copy(s).multiplyScalar(Math.max(0.001, 1 - k))); this.drop(o); }
  grow(o, size, ms = 260) { return this.tween(ms, (k) => o.scale.setScalar(Math.max(0.001, size * k)), ease.back); }
  clean() { this.dead = true; for (const f of this.undo) f(); for (const o of this.things) { o.removeFromParent(); this.w.free(o); } this.things.length = 0; this.undo.length = 0; }
  // --- effects
  burst(at, o) { this.w.fx.burst(at, o); }
  puff(at, n = 10) { this.w.puff(at, n); }
  stars(at, n = 10) { this.w.fx.burst(at, { n, colors: ['#ffd23f', '#fff0a0'], geo: 'star', size: 0.13, speed: 5, g: 7, life: 0.8 }); }
  confetti(at, n = 40) { this.w.fx.burst(at, { n, colors: ['#f2545b', '#ffd23f', '#4cc173', '#5ec8f2', '#f57fc0', '#a06af0'], geo: 'flat', size: 0.15, speed: 6.5, g: 4.5, life: 2, drag: 0.8, sway: 0.8 }); this.w.fx.burst(at, { n: Math.round(n / 4), colors: ['#ffd23f', '#f2545b', '#5ec8f2'], geo: 'streamer', size: 0.13, speed: 5, g: 4, life: 1.8, drag: 0.8 }); }
  snow(at, n = 26) { this.w.fx.burst(at, { n, colors: ['#ffffff', '#e4eeff'], geo: 'ball', size: 0.13, speed: 4.5, g: 7, life: 1 }); this.w.fx.burst(at, { n: Math.round(n / 3), colors: ['#ffffff'], fade: true, size: 0.26, speed: 2.4, g: 0.6, life: 0.8 }); }
  sign(p, shape, color) { this.w.fx.sign(shape, this.crown(p).add(V(0, 0.35, 0)), color); this.sfx(shape === 'ask' ? 'huh' : 'alert', { vol: 0.5 }); }
  streak(o, v) { if (!this.w.skip && Math.random() < 0.8) this.w.fx.line(o.position, v); }
  // --- the camera (CameraDirector lives in world.js: moveCamera follows world.shot)
  shot(on, { dist = 8.5, az = 0, el = 0.24, up = 0.85, cut = false, fast = 5, glide = false } = {}) { if (this.dead) return; if (this.calm) { cut = false; dist = Math.max(dist, 11); az *= 0.4; fast = Math.min(fast, 3); } else dist *= 0.87; const at = on.root ? on.root : on; this.w.shot = { on: at, dist, az, el, up, cut, fast, glide }; }
  // Two in one picture, if they stand close enough. Otherwise the first one alone.
  both(a, b, o = {}) { const p = a.root ? a.root.position : a; const q = b.root ? b.root.position : b.position || b; const d = p.distanceTo(q); if (d > 9) return this.shot(a, o); return this.shot(p.clone().lerp(q, 0.5), { ...o, dist: Math.max(o.dist || 8.5, 6.5 + d * 0.95) }); }
  close(a, b) { return a.root.position.distanceTo(b.root.position) <= 9; }
  shake(k = 0.12) { if (anim.shake && !this.calm) this.w.shake = Math.max(this.w.shake || 0, Math.min(0.15, k)); }
  hitstop(ms = 70) { if (!this.calm) { this.w.hold = ms / 1000; this.w.tempo = 0.02; } }
  slow(ms, to = 0.35) { if (!this.calm) { this.w.hold = ms / 1000; this.w.tempo = to; } }
  // The moment itself: a ring, stars, a short stop, a shake.
  impact(at, { n = 10, size = 1.1, colors, stop = 70 } = {}) { this.w.fx.ring(at, size); this.w.fx.burst(at, { n, colors: colors || ['#ffd23f', '#ffffff'], geo: colors ? 'ball' : 'star', size: 0.13, speed: 5.5, life: 0.8 }); this.shake(0.13); this.hitstop(stop); }

  // The blow itself. Nothing may wait after it: the scene returns, and the victim is already flying.
  // press: how much the head is squeezed, knock: how hard it is thrown to the side. The stop holds the picture just then.
  blow(p, { press = 0.6, knock = 1, ...o } = {}) { this.party?.cut?.(); this.jolt(p, knock, press); this.impact(this.cheek(p, 0.3), { stop: 40, size: 1.4, ...o }); this.boing(p, 9); this.voice(p, 'oh'); this.playHatBounce(p); }
  jolt(p, knock = 1, press = 0) { if (this.calm || this.w.skip) return; const { who } = p; who.whip(-this.away * 9 * knock, -2.5 * knock); if (press) { who.press = press; this.w.tween(260, (k) => { who.press = press * (1 - ease.out(k)) * C(k * 9); }, ease.lin).then(() => { who.press = 0; }); } }
  pieces(p, o) { pieces(this, p, { up: 1.2, s: this.away * 1.2, ...o }); }
  // Wind that reaches everybody around: they lean, hats jump, snow or leaves fly.
  gust(at, s, reach = 9) { if (this.w.skip) return; for (const q of this.w.pawns.values()) { const d = q.root.position.distanceTo(at); if (d > reach || q.status.frozen) continue; const k = 1 - d / reach; if (!this.calm) q.who.whip(-s * 9 * k, -4 * k); if (q !== this.hit) { this.playHatBounce(q); this.boing(q, 4 * k); } } }

  // ------------------------------------------------------------ what everybody can do (used by all scenes)
  playSurprise(p, at) { this.mood(p, 'surprise', { gaze: at }); this.boing(p, 5); this.sign(p, 'bang', '#ff5a4a'); this.voice(p, 'oh'); }
  playPanic(p, at) { this.mood(p, 'scram', { gaze: at }); this.sfx('scurry'); }
  playAngry(p) { this.mood(p, 'angry', { gaze: null }); this.sfx('grumble'); }
  playRelief(p) { this.mood(p, 'relief', { gaze: null }); this.sfx('phew'); }
  playSquash(p, k = 0.35, ms = 160) { return this.tween(ms, (q) => { p.who.flat = 1 - k * q; }, ease.out); }
  async playStretch(p, k = 0.35, ms = 160) { await this.tween(ms, (q) => { p.who.flat = 1 + S(q * PI) * k; }); p.who.flat = 1; }
  playHatBounce(p) { const name = { grandpa: 'cap', granny: 'bun', octopus: 'cap', robot: 'lid', sausage: 'low', dragon: 'hat', baby: 'curl' }[p.char]; this.trick(p, name, 700, (k, o) => { o.position.y += S(k * PI) * 0.9; o.rotation.z += S(k * PI * 3) * 0.25; }); }
  playCameraShake(k) { this.shake(k); }
  playLaugh(p, at) { this.mood(p, 'laugh', { gaze: at, dir: at ? this.dirTo(p, at) : 1 }); this.voice(p, 'laugh', 0.8); }
  playBigLaugh(p, at) { this.mood(p, 'biglaugh', { gaze: null, dir: at ? this.dirTo(p, at) : 1 }); this.voice(p, 'laugh', 1); }
  playClap(p, at, slow = false) { this.mood(p, slow ? 'slowclap' : 'clap', { gaze: at, dir: at ? this.dirTo(p, at) : 1 }); this.sfx(slow ? 'slowclap' : 'clap'); }
  playEmbarrassed(p) { this.mood(p, 'shame', { gaze: null }); this.sfx('sigh'); }
  playPrematureCelebration(p) { this.mood(p, this.pick('victory', 'flex', 'boogie'), { gaze: null }); this.party = this.sfx('triumph'); }
  // The smile dies: the music stops in the middle, silence, a look at whoever is watching.
  async playSuddenRealization(p, at) { this.party?.cut?.(); this.mood(p, 'realize', { gaze: at || null }); await this.peak(420 * this.short); this.sign(p, 'bang', '#ff5a4a'); await this.playLookAtCamera(p, 420); }
  async playLookAtCamera(p, ms = 450) { this.look(p, 'camera'); await this.peak(ms * (this.brief ? 0.8 : 1)); }
  playSpectatorReaction(level, at, first) { this.audience.laugh(level, at?.root ? at.root : at, first); }
  playMountainLaugh(at, big = false) { this.w.react = { kind: big ? 'big' : 'laugh', t: 0, len: big ? 4 : 2.6, at: at.root || at, foe: this.foe?.root }; this.later(500, () => this.sfx('hoho', { vol: big ? 0.8 : 0.5 })); }
  playIdleAnimation(p) { this.w.rest(p); }
  // Out of the blow into the air. Returns when it touches the ground.
  async playLaunch(p, to, { ms = 1050, high = 3, flips = 1, mood = 'fly', turn = 0, wave = false, dist = 11, whistle = true, trail = true, smoke = false, lean = 0.7, land = null } = {}) {
    const from = p.root.position.clone(); const far = from.distanceTo(to); if (this.calm) { flips = 0; turn = 0; high *= 0.6; } const way = flight(from, to); ms = fallTime(ms, way); high *= clamp(0.85 + way / 70, 0.85, 1.5); dist += clamp((way - 12) * 0.12, 0, 4); this.mood(p, mood, { gaze: null }); const r0 = p.root.rotation.y; const v0 = this.view(p); const goal = far > 0.3 ? clamp(near(Math.atan2(to.x - from.x, to.z - from.z) - v0), -0.9, 0.9) : 0; this.arrive(p); const skid = land && !this.w.skip ? SKID[land] * (far > 1.5 ? 1 : 0.4) : 0; p.skid = null; if (skid) { p.skid = { s: -this.away * skid, to: to.clone() }; to = this.side(p, p.skid.s); } const v1 = this.view(p); const z0 = p.flip.rotation.z; // the head goes first, away from the blow
    if (whistle) this.sfx('whistleUp', { rate: 1100 / ms }); this.shot(p, { dist, el: 0.2, fast: 7, glide: true }); let last = from.clone(); let fell = false; const v = V();
    await this.w.travel(p.root, from, to, ms * Math.max(0.8, this.short), high, (k) => {
      this.w.tumble(p, flips * Math.min(1, k / 0.94) * PI * 2); p.root.rotation.y = r0 + near(v0 + near(v1 - v0) * k + goal - r0) * Math.min(1, k * 4) + turn * k * PI * 2; p.flip.rotation.z = z0 * (1 - k) - this.away * lean * S(Math.min(1, k * 1.15) * PI); if (smoke && !this.w.skip && Math.random() < 0.5) this.w.fx.burst(p.root.position.clone().add(V(0, 0.8, 0)), { n: 1, colors: ['#5b5460', '#8d8798'], fade: true, size: 0.4, speed: 0.6, g: -0.3, life: 1 }); p.who.flat = 1 + (k < 0.2 ? S(k * 5 * PI) * 0.35 : k > 0.66 ? part(k, 0.66, 1) * 0.2 : 0);
      v.copy(p.root.position).sub(last); last.copy(p.root.position); if (trail && !this.w.skip && v.lengthSq() > 0.002) { L.copy(p.root.position).y += 0.8; if (Math.random() < 0.5) this.w.fx.line(L, v, '#ffffff', 1.1); }
      if (wave && k > 0.42 && k < 0.62) { if (p.who.mood !== 'goodbye') { this.mood(p, 'goodbye', { gaze: 'camera' }); this.slow(380, 0.3); } } else if (wave && k >= 0.62 && p.who.mood === 'goodbye') this.mood(p, 'fly', { gaze: null });
      if (!fell && whistle && k > 0.6) { fell = true; this.sfx('whistleDown', { rate: 1100 / ms }); }
    }, flying); this.w.tumble(p, 0); p.flip.rotation.z = 0; p.who.flat = 1; p.root.rotation.y = v1 + goal * 0.4;
  }
  // The ways to come down.
  async playLanding(p, how = 'pancake') {
    if (!this.lucky && p === this.hit) { const q = this.winner; if (q) this.d.later(120, () => this.playJoy(q, p)); }
    const at = p.root.position.clone(); const { w } = this; w.thump = at.clone(); this.shot(p, { dist: 7.2, el: 0.24, fast: 7 });
    // Nobody stops at once: it slides on to the middle of the tile, with snow or grass flying. at: the ground under it now.
    const skid = p.skid; p.skid = null; let slid = null; if (skid) { let next = 0; const ms = 260 + Math.abs(skid.s) * 270; const roll = how === 'roll'; spray(this, p, at, 12); if (!roll) mark(this, p, skid.s); slid = w.tween(ms, (k) => { at.copy(this.side(p, skid.s * (1 - k))); if (k === 1) at.copy(skid.to); p.root.position.x = at.x; p.root.position.z = at.z; if (how === 'pancake' || how === 'belly' || how === 'proud') p.root.position.y = at.y; if (k > next && k < 0.8) { next = k + 0.16; spray(this, p, at, 4); } }, ease.out); if (!this.calm) p.who.whip(-this.away * 4, 3); } this.audience.d.w.react && (this.w.react.at = p.root);
    if (this.calm && how !== 'sit') how = 'pancake';
    if (how === 'pancake') {
      this.sfx('splat'); this.impact(this.on(p, 0.2), { stop: 60 }); this.puff(at, 12); this.mood(p, 'dazed', { gaze: 'camera' }); await this.w.tween(80, (k) => { p.who.flat = 1 - k * 0.84; }); await this.peak(300); this.sfx('stretch'); await this.w.tween(110, (k) => { p.who.flat = 0.16 + k * 1.1; }); this.boing(p, 7); this.playHatBounce(p); await this.w.tween(120, (k) => { p.who.flat = 1.26 - k * 0.26; });
    } else if (how === 'bottom') { // on the behind, twice
      this.mood(p, 'sat', { gaze: 'camera' }); for (const h of [0.75, 0.32, 0]) { this.sfx(h > 0.5 ? 'bump' : 'pop', { rate: 1.4 - h * 0.5 }); if (h > 0.5) this.impact(this.on(p, 0.1)); this.puff(at, 6); this.boing(p, -7); this.playHatBounce(p); if (h) await this.w.tween(220 + h * 160, (k) => { p.root.position.y = at.y + S(k * PI) * h; }, ease.lin); } p.root.position.copy(at); await this.peak(330);
    } else if (how === 'head') { // stands on the head, thinks about it, falls over
      this.sfx('plop'); this.impact(this.on(p, 0.2)); this.puff(at, 14); this.mood(p, 'fly', { gaze: null }); await this.w.tween(620, (k) => { w.tumble(p, PI + S(k * 20) * 0.16 * (1 - k * 0.5)); p.root.position.y = at.y - 0.28; }, ease.lin); this.sfx('pop'); await this.w.tween(300, (k) => { w.tumble(p, PI + k * PI); p.root.position.y = at.y - 0.28 * (1 - k) + S(k * PI) * 0.7; }, ease.in); w.tumble(p, 0); p.root.position.copy(at); this.boing(p, -7); this.puff(at, 6);
    } else if (how === 'roll') { // like a ball, on the spot
      this.sfx('bump'); this.puff(at, 10); this.shake(0.1); this.mood(p, 'fly', { gaze: null }); await this.w.tween(620, (k) => { w.tumble(p, k * PI * 4); p.root.position.y = at.y + Math.abs(S(k * PI * 3)) * 0.45 * (1 - k); }, ease.out); w.tumble(p, 0); this.sfx('bump', { rate: 1.3 }); this.boing(p, -7);
    } else if (how === 'belly') { // flat on the front, only the head comes up
      this.sfx('slap'); this.impact(this.on(p, 0.2)); this.puff(at, 14); this.mood(p, 'dazed', { gaze: null }); await this.w.tween(90, (k) => { w.tumble(p, k * 1.45); }); this.boing(p, -5); await this.peak(420); this.sfx('pop'); await this.w.tween(230, (k) => { w.tumble(p, 1.45 * (1 - k)); p.root.position.y = at.y + S(k * PI) * 0.4; }); w.tumble(p, 0); p.root.position.copy(at); this.boing(p, -5);
    } else if (how === 'proud') { // perfect. Then the balance goes.
      this.sfx('plop'); this.puff(at, 8); this.mood(p, 'victory', { gaze: 'camera' }); this.boing(p, -7); await this.peak(430); this.mood(p, 'windmill', { gaze: null }); this.sfx('wobble'); await this.w.tween(420, (k) => { p.flip.rotation.z = S(k * 9) * 0.25; }); p.flip.rotation.z = 0; this.sfx('bump'); this.mood(p, 'sat', { gaze: 'camera' }); this.boing(p, -8); this.puff(at, 10); this.shake(0.1); await this.peak(380);
    } else { this.sfx('plop'); this.puff(at, 7); this.boing(p, -7); this.mood(p, 'dazed'); await this.peak(200); }
    await slid; p.root.position.copy(at); p.who.flat = 1; w.tumble(p, 0); p.flip.rotation.z = 0;
  }
  // The end of every scene: how this hero takes it, while the others laugh.
  async playAftermath(p, { own = false, level = 2, only = null, most = 9 } = {}) {
    if (this.lucky) return this.playLucky(p);
    const how = (own ? OWN : HIT)[p.char]; this.playSpectatorReaction(own ? 3 : level, p, own ? this.foe : null); if (own) this.playMountainLaugh(p, true); how.play(this.d, p); const list = only || how.moods; const n = this.brief ? 1 : Math.min(most, list.length);
    for (const [mood, ms] of list.slice(0, n)) { if (mood === 'angry') this.playAngry(p); else if (mood === 'shame') this.playEmbarrassed(p); else this.mood(p, mood, { gaze: null }); await this.wait(ms); }
  }
  // Launch, landing, joke, end: what most scenes need after the blow. gag: the funny part (gags.js), on the new tile.
  async fall(p, to, { own = this.back, land = 'pancake', only, level, crown, gag, ...how } = {}) { await this.playLaunch(p, to, { ...how, land }); await this.playLanding(p, land); if (crown) await this.onHead(p, crown); if (gag) { this.turn(p, 0, 200); this.shot(p, { dist: 6 }); this.audience.laugh(1, p.root); await gag(); } await this.playAftermath(p, { own, only, level, most: gag ? 1 : 9 }); }
  // The guilty thing comes down last, exactly on the head.
  async onHead(p, o, { size = o.scale.x, rot = [0, 0, 0], drop = 2.2 } = {}) { if (this.dead) return; o.visible = true; const a = this.crown(p); this.w.scene.add(o); await this.tween(230, (k) => { o.position.copy(a); o.position.y += drop * (1 - k); o.scale.setScalar(size); o.rotation.set(rot[0], k * 6, rot[2]); }, ease.in); o.rotation.set(...rot); this.stick(p, o); this.sfx('plop'); this.boing(p, -5); if (!this.things.includes(o)) this.things.push(o); this.look(p, this.crown(p).add(V(0, 1.5, 0))); await this.peak(300); this.look(p, null); }
  // The one who was meant and got away: relief first, then it laughs until it cries.
  async foeLaughs(ms = 900) { const { foe } = this; if (!foe || this.brief) return; this.shot(foe, { dist: 5.6, cut: !this.close(foe, this.hit) }); this.playBigLaugh(foe, this.hit.root.position); await this.wait(ms); }

  // ------------------------------------------------------------ throwing
  // Shows what it has in store: held over the head or between the hands.
  async show(m, { size = 1, over = true, ms = 420, mood = 'sly', rot = [0, 0, 0] } = {}) { const { p, foe } = this; this.shot(p, { dist: 6.6 }); this.audience.watch(p.root); if (foe) this.face(p, foe, 260, 0.75); this.mood(p, mood, { gaze: foe }); this.add(m, null, 0.01); m.rotation.set(...rot); this.sfx('glint'); const at = () => (over ? this.on(p, 2.15) : this.hands(p)); await this.tween(ms, (k) => { m.position.copy(at()); m.position.y += Math.abs(S(k * PI * 2)) * 0.12; m.scale.setScalar(Math.max(0.01, size * Math.min(1, k * 3))); }); return m; }
  // Leans back, much too far, and lets go.
  async swing(m, { ms = 330, over = true } = {}) { const { p } = this; this.mood(p, 'coil', { gaze: this.foe }); this.sfx('stretch', { rate: 0.7 }); const s = this.foe ? Math.sign(this.foe.pos - p.pos) || 1 : 1; const go = (a) => p.root.position.copy(this.side(p, s * a)); const big = this.calm ? 0.4 : 1;
    await this.tween(ms + 150, (k) => { go(-0.34 * big * k); p.flip.rotation.z = s * 0.2 * big * k; p.who.flat = 1 - 0.16 * k; m.position.copy(this.body(p, -0.75, 1.9 + k * 0.3, -0.5 - k * 0.5)); }); await this.peak(90); this.mood(p, 'hurl', { gaze: null }); this.sfx('whoosh'); this.boing(p, 5); if (!this.calm) p.who.whip(-s * 7, 5); m.position.copy(this.body(p, -0.4, 2, 0.9));
    // The whole weight goes after the throw: a step too far, a wobble, and back.
    this.w.tween(480, (k) => { const a = k < 0.3 ? -0.34 + 0.76 * ease.out(k / 0.3) : 0.42 * (1 - ease.io((k - 0.3) / 0.7)); go(a * big); p.flip.rotation.z = -s * big * (k < 0.3 ? -0.2 + 0.5 * (k / 0.3) : 0.3 * (1 - part(k, 0.3, 1)) * C(part(k, 0.3, 1) * 7)); p.who.flat = 0.84 + 0.16 * Math.min(1, k * 5) + S(Math.min(1, k * 3) * PI) * 0.12; }, ease.lin).then(() => { p.root.position.copy(this.home(p)); p.flip.rotation.z = 0; p.who.flat = 1; }); }
  // The party that comes too early.
  async celebrate(ms = 650) { const { p, foe } = this; this.shot(p, { dist: 6.4, cut: !!foe && !this.close(p, foe), fast: 8 }); this.turn(p, 0, 160); this.playPrematureCelebration(p); await this.wait(ms); }
  // A round shadow that grows on the ground.
  shadow(at, size = 1.6) { const m = new THREE.Mesh(SHADE, SHADEMAT); m.rotation.x = -PI / 2; this.add(m, at.clone().add(V(0, 0.05, 0)), 0.01); m.userData.size = size; return m; }

  // The thing flies to somebody. Close: in one picture. Far away: it leaves the picture here and comes into the picture there.
  async cross(o, who, { ms = 850, high = 2, spin, to = null, wait = 0 } = {}) {
    // ms belongs to a throw over about three tiles; the real time follows from the way.
    const from = o.position.clone(); const goal = () => to ? (typeof to === 'function' ? to() : to) : this.on(who, 1); const d = from.distanceTo(goal()); const way = flight(from, goal()); ms *= throwTime(way) / throwTime(12); const s = Math.sign(who.pos - this.p.pos) || 1; let last = from.clone(); const v = V();
    const fly = (k) => { spin?.(k); v.copy(o.position).sub(last); last.copy(o.position); if (v.lengthSq() > 0.004) this.streak(o, v); };
    if (d < 11) { this.both(this.p, who); this.look(who, o); await this.w.travel(o, from, goal(), ms * this.short, high, fly); return s; }
    if (!this.calm) { // far away: the camera flies along, all the way round
      const wide = clamp(9 + way * 0.09, 9, 15); let close = false; this.shot(o, { dist: wide, el: 0.26, fast: 8, glide: true }); this.look(who, o); high = Math.max(high, 2 + way * 0.07);
      await this.w.travel(o, from, goal(), throwTime(way) * (this.brief ? 0.7 : 1), high, (k) => { fly(k); if (!close && k > 0.72) { close = true; this.shot(o, { dist: 8.6, fast: 8, glide: true }); } }); if (wait) await this.wait(wait); this.shot(who, { dist: 8, fast: 6 }); return s;
    }
    const out = from.clone().add(this.side(this.p, s * 4).sub(this.home(this.p))).add(V(0, 2.4, 0)); this.shot(o, { dist: 10, fast: 9 }); await this.tween(ms * 0.42, (k) => { o.position.lerpVectors(from, out, k); fly(k * 0.42); }, ease.out);
    const come = this.side(who, -s * 4.5, 3); o.position.copy(come); last.copy(come); this.shot(who, { dist: 8.6, cut: true }); this.look(who, o); if (wait) await this.wait(wait); await this.tween(ms * 0.62, (k) => { o.position.lerpVectors(come, goal(), k); o.position.y += S(k * PI) * high * 0.35; fly(0.42 + k * 0.58); }, ease.lin); return s;
  }
  // A throw that hits from the side x.from. When the thrower stands on the other side it goes over the head, turns round and comes back like a boomerang.
  async strike(o, who, { ms = 760, high = 2, spin, pass, last = 270 } = {}) {
    const h = this.from; const { p } = this; const goal = () => this.cheek(who); const n = p.pos - who.pos; if (Math.sign(n) === h && (Math.abs(n) <= 6 || p.root.position.distanceTo(who.root.position) >= 11)) { await this.cross(o, who, { ms, high, spin, to: goal }); return; }
    let told = false; await this.cross(o, who, { ms, high: Math.max(high, 2) + 0.8, to: this.side(who, h * 3.2, 2.5), spin: (k) => { spin?.(k * 0.7); if (k > 0.5 && !told) { told = true; pass?.(); } } });
    this.shot(who, { dist: 7.8, fast: 8 }); this.look(who, o); this.sfx('whoosh', { rate: 1.3 }); const a = o.position.clone(); let old = a.clone(); const v = V(); const out = this.side(who, h * 0.5).sub(this.side(who, 0)); await this.tween(last, (k) => { o.position.lerpVectors(a, goal(), k * k).addScaledVector(out, S(k * PI)); spin?.(0.7 + k * 0.3); v.copy(o.position).sub(old); old.copy(o.position); if (v.lengthSq() > 0.004) this.streak(o, v); }, ease.lin);
  }
  // The weapon goes back to the one who threw it: one flight that everybody can follow, all the way from the other one.
  // The blow has to come from x.from. When the other stands on the wrong side, it flies on over the head to the point over, and from there it comes back (last: how long that takes).
  async sendBack(o, to, { ms = 700, high = 2, spin, over = null, last = 300, landed = null } = {}) {
    const { p, foe } = this; const wrong = !!over && (Math.sign(foe.pos - p.pos) || 1) !== this.from; const end = wrong ? over : to(); const from = o.position.clone(); const way = flight(from, end); const far = !this.close(p, foe); let old = from.clone(); const v = V(); let close = false; let seen = false;
    const fly = (k) => { spin?.(k); v.copy(o.position).sub(old); old.copy(o.position); if (v.lengthSq() > 0.004) this.streak(o, v); }; const see = () => { if (seen) return; seen = true; this.party?.cut?.(); this.mood(p, 'realize', { gaze: o }); };
    if (far) { this.shot(o, { dist: clamp(9 + way * 0.09, 9, 15), el: 0.26, fast: 8, glide: true }); high = Math.max(high, 2 + way * 0.07); } else this.both(p, foe);
    await this.w.travel(o, from, end, far ? throwTime(way) * (this.brief ? 0.7 : 1) : ms * throwTime(way) / throwTime(12) * this.short, high, (k) => { fly(k * (wrong ? 0.75 : 1)); if (!close && k > 0.66) { close = true; this.shot(p, { dist: 7.8, fast: 8 }); } if (!wrong && k > 0.8) see(); });
    if (!wrong) return; landed?.(); const a = o.position.clone(); await this.tween(last, (k) => { o.position.lerpVectors(a, to(), k * k); fly(0.75 + k * 0.25); if (k > 0.3) see(); }, ease.lin);
  }
  // The same thing a moment later at the one who threw it: comes into the picture from s, high or low.
  async comeBack(o, { s = 1, from = 5, up = 2.6, ms = 520, high = 0.4, front = 0, spin, to = null, curve = ease.in } = {}) {
    const more = clamp(throwTime(this.foe ? flight(this.home(this.foe), this.home(this.p)) : 12) / throwTime(12), 0.8, 1.7); ms *= more; from *= clamp(more, 1, 1.4); // the farther it was thrown, the longer it takes to come back
    const a = this.side(this.p, s * from, up, front); o.position.copy(a); let last = a.clone(); const v = V(); await this.tween(ms, (k) => { const g = to ? to() : this.on(this.p, 1); o.position.lerpVectors(a, g, k); o.position.y += S(k * PI) * high; spin?.(k); v.copy(o.position).sub(last); last.copy(o.position); if (v.lengthSq() > 0.004) this.streak(o, v); }, curve);
  }
}
