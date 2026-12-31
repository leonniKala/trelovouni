// SpectatorReactionController, MountainReactionController, EnvironmentReactionController: everybody who only watches. Nobody leaves the own tile, and nobody keeps the game waiting.
import * as THREE from 'three';
import { SEE, LAUGH } from './personal.js';
const rnd = (a, b) => a + Math.random() * (b - a); const V = new THREE.Vector3();
const LEVELS = { 1: ['smile', 'smile', 'watch'], 2: ['laugh', 'clap', 'point'], 3: ['biglaugh', 'biglaugh', 'point'] };

export class Audience {
  constructor(d) { this.d = d; this.busy = new Map(); }
  get w() { return this.d.w; }
  // Everybody who has no part in the scene. near: in the picture. far: only the small portrait reacts.
  others() { const { w, d } = this; const near = []; const far = []; for (const p of w.pawns.values()) { if (d.actors.has(p.id) || p.status.frozen || p.status.hug || w.party) continue; (p.root.position.distanceTo(w.cam.target) < 13 ? near : far).push(p); } return { near, far }; }
  side(pawn, at) { V.copy(at.isVector3 ? at : at.position || at.getWorldPosition(V)); pawn.who.root.worldToLocal(V); return V.x >= 0 ? 1 : -1; }
  act(pawn, mood, ms, at) {
    const { d } = this; if (d.actors.has(pawn.id)) return; const n = (pawn.turnOf = (pawn.turnOf || 0) + 1); const { who } = pawn; clearTimeout(pawn.back); who.mood = mood; who.gaze = at || null; if (at && at !== 'camera') who.dir = this.side(pawn, at); this.busy.set(pawn.id, pawn);
    d.later(ms, () => { if (pawn.turnOf !== n || d.actors.has(pawn.id)) return; this.busy.delete(pawn.id); if (who.mood !== mood) return; who.gaze = null; d.w.rest(pawn); });
  }
  // Heads turn towards the place, one after the other.
  watch(at, ms = 2600) { const { near, far } = this.others(); near.forEach((p) => this.d.later(rnd(100, 450), () => this.act(p, 'watch', ms, at))); this.faces(far, 'wow', 1300); }
  gasp(at) { const { near } = this.others(); near.forEach((p) => this.d.later(rnd(60, 300), () => { this.act(p, 'gasp', 1500, at); if (Math.random() < 0.5) this.d.voice(p, 'oh', 0.35); })); }
  // level 1 a smile, 2 laughing and clapping, 3 cannot stand any more. first: the one who was saved, laughs the loudest and longest.
  laugh(level, at, first = null) {
    const { near, far } = this.others(); let n = 0; near.forEach((p) => { const wait = rnd(100, 450); this.d.later(wait, () => { const own = SEE[p.char]; const mood = level > 1 && Math.random() < 0.45 ? own.mood : LEVELS[level][Math.floor(Math.random() * 3)]; if (level === 3 && Math.random() < 0.5) { this.act(p, 'hold', 650, at); this.d.later(600, () => this.act(p, mood, 2300, at)); } else this.act(p, mood, 900 + level * 600, at); own.play?.(this.d, p); if (level > 1 && n++ < 3) this.d.voice(p, 'laugh', first ? 0.3 : 0.5); }); });
    this.faces(far, level > 1 ? 'laugh' : 'wow', 1800 + level * 300); this.d.w.react = { kind: level === 3 ? 'big' : level === 2 ? 'laugh' : 'watch', t: 0, len: level === 3 ? 4 : 2.6, at }; if (level > 1) this.around(at, level);
  }
  // Pictures in the cards of the players (main.js listens).
  faces(list, face, ms) { list.forEach((p) => this.d.later(rnd(100, 450), () => this.d.w.onFace?.(p.id, face, ms))); }
  // One or two things nearby: a crocodile, a monkey, a parrot, a lantern ... They are signed up in world.friends by the scenery.
  around(at, level) {
    const { w } = this; const list = w.friends; if (!list?.length) return; const p = at.isVector3 ? at : at.position; const near = list.filter((f) => (f.at.isVector3 ? f.at : f.at.position).distanceTo(p) < (f.far || 12)); if (!near.length) return;
    const seen = new Set(); for (let i = 0; i < (level === 3 ? 2 : 1) && near.length; i++) { const f = near.splice(Math.floor(Math.random() * near.length), 1)[0]; if (seen.has(f.kind)) { i--; continue; } seen.add(f.kind); f.kick = 1; }
  }
  rest() { for (const p of this.busy.values()) if (!this.d.actors.has(p.id)) { p.turnOf++; p.who.gaze = null; this.w.rest(p); } this.busy.clear(); }
}
export { LAUGH };
