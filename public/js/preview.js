// Shows one trap or weapon on the real mountain, with the real rules and only the luck decided beforehand.
import { World } from './world.js';
import { Game } from './shared/game.js';
import { ITEMS, LAST } from './shared/data.js';


// A small game in which player a stands on the surprise. Returns the state before, all events, and the game after them.
// o: { char, foe, more: [chars], foeAt, variant } for the test page (dokimes.html).
export function rehearse(kind, good, tile, steps, o = {}) {
  const weapon = !!ITEMS[kind]; const board = Array.from({ length: LAST + 1 }, (_, i) => ({ type: i === LAST ? 'summit' : 'plain' })); board[tile] = weapon ? { type: 'weapon', item: kind } : { type: kind };
  let first = true; const luck = weapon === good ? 0.9 : 0; const rng = () => { if (!first) return Math.random(); first = false; return luck; };
  const g = new Game([{ id: 'a', name: 'Εσύ', char: o.char || 'granny' }, { id: 'b', name: 'Αντίπαλος', char: o.foe || 'sausage' }, ...(o.more || []).map((char, i) => ({ id: 'cdef'[i], name: `Θεατής ${i + 1}`, char }))], { board, steps, rng }); const [a, b] = g.players;
  a.pos = tile; g.players.slice(2).forEach((q, i) => { q.pos = Math.max(0, Math.min(LAST - 1, tile + [1, -1, 2, -2][i])); }); b.pos = o.foeAt !== undefined && kind !== 'bigball' ? o.foeAt : kind === 'banana' ? tile - 3 : kind === 'bigball' ? tile - 4 : tile + 5; g.start(); const before = g.state(); g.land(a);
  if (weapon) { g.use(a, kind, 'b'); if (kind === 'banana' && good) { g.turn = 1; g.floor = 0; g.walk(b, 3); } }
  const events = g.flush(); if (o.variant !== undefined) for (const e of events) if (e.v !== undefined) e.v = o.variant;
  return { before, events, game: g };
}
// The one it happened to.
export const victim = (kind, good) => (ITEMS[kind] && good && kind !== 'rocket' ? 'b' : 'a');

export class Preview {
  constructor(canvas, tags) { this.canvas = canvas; this.tags = tags; this.run = 0; this.busy = Promise.resolve(); }
  async open(progress) {
    this.loading ??= (async () => { const w = new World(this.canvas, this.tags); await w.load(progress); this.world = w; })(); await this.loading;
    this.world.resize(); this.world.clock.getDelta(); this.world.renderer.setAnimationLoop(() => this.world.tick());
  }
  async stop() { this.run++; if (!this.world) return; this.world.skip = true; this.world.finishAll(); await this.busy; }
  async close() { const n = this.run + 1; await this.stop(); if (this.world && this.run === n) { this.world.clear(); this.world.renderer.setAnimationLoop(null); } }
  // Resolves with the game after the show, or null when something else was asked for meanwhile.
  async play(kind, good, tile, steps, o) {
    await this.stop(); const n = this.run; const w = this.world; const { before, events, game } = rehearse(kind, good, tile, steps, o); w.skip = false; let done; this.busy = new Promise((r) => { done = r; });
    try {
      w.reset(before); w.cam.userAz = w.cam.userEl = 0; w.cam.zoom = 1; w.moveCamera(10, 0); w.moveCamera(10, 0); await w.wait(800);
      for (const e of events) { if (this.run !== n) return null; await this.show(e); }
      if (this.run !== n) return null; w.sync(game.state()); w.cam.focus = victim(kind, good); return game;
    } finally { done(); }
  }
  async show(e) {
    const w = this.world;
    switch (e.t) {
      case 'move': await w.move(e); break;
      case 'slip': await w.slip(e); break;
      case 'trap': await w.reveal(e.p, e.kind); await w.trap(e); break;
      case 'found': await w.reveal(e.p); await w.found(e); break;
      case 'item': await w.item(e);  break;
      case 'banana': await w.peel(e.tile); break;
      case 'status': { const own = w._director?.scene?.after; w.status(e); if (!own) await w.wait(1500); break; }
      default:
    }
  }
}
