// The phone as a controller. The mountain is on the television, so here nothing is drawn: this only keeps the same time as the television.
// It has the methods of World that main.js calls outside the events, and loads no three.js at all.
// Its pictures are files made by tools/phone-pictures.mjs: run that again when a character, a trap or a weapon looks different.
import { CHARS, ITEMS, TRAPS } from './shared/data.js';

const files = (dir, keys) => Object.fromEntries(keys.map((k) => [k, `/img/${dir}/${k}.webp`]));
export const FACES = files('faces', Object.keys(CHARS));
export const THINGS = files('things', [...Object.keys(ITEMS), ...Object.keys(TRAPS).filter((k) => k !== 'plain' && k !== 'mystery')]);

export class Pad {
  constructor() { this.cam = {}; this.skip = false; this.rate = 1; this.waits = new Set(); }
  async load(progress) { progress(1); }
  wait(ms) {
    if (this.skip) return Promise.resolve();
    return new Promise((resolve) => { const w = { resolve }; w.timer = setTimeout(() => { this.waits.delete(w); resolve(); }, ms / this.rate); this.waits.add(w); });
  }
  finishAll() { for (const w of [...this.waits]) { clearTimeout(w.timer); this.waits.delete(w); w.resolve(); } }
  podium() { return this.wait(3750); }
  clear() {} reset() {} sync() {} mark() {}
}
