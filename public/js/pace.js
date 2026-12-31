// Keeps the motion even on a slow device. Pictures that come now after one and now after two turns of the screen look jerky,
// even when there are many of them. So first a little fewer dots are drawn, and only if that is not enough every picture
// stays for exactly two turns of the screen (30 a second, but all alike). A device that keeps up never notices any of this.
const STEPS = [{ size: 1 }, { size: 0.9 }, { size: 0.8 }, { size: 1, steady: true }, { size: 0.8, steady: true }];
const LOOK = 60; // so many moving pictures are judged together
const DAY = 24 * 3600 * 1000; const KEY = 'tr.pace';

export class Pace {
  // store: where the step is remembered until tomorrow, so that the next game starts right at once.
  constructor(store = null, now = Date.now()) { this.store = store; this.now = now; this.step = 0; this.next = 0; this.clear(); this.name = null; }
  clear() { this.n = 0; this.late = 0; this.work = 0; this.bad = 0; }
  // Another quality or another window: judged anew.
  begin(name) {
    if (this.name === name) return; this.name = name; this.clear(); this.step = 0;
    try { const s = JSON.parse(this.store?.getItem(KEY)); if (s?.name === name && this.now - s.at < DAY && STEPS[s.step]) this.step = s.step; } catch { /* nothing remembered */ }
    this.next = this.step;
  }
  get size() { return STEPS[this.step].size; }
  get steady() { return !!STEPS[this.step].steady; }
  // One picture while something moves. gap: milliseconds since the last one, work: how long the processor needed for it.
  seen(gap, work) {
    if (gap > 250 || this.next !== this.step) return; // the window was hidden, or a change is waiting
    this.n++; this.work += work; if (gap > (this.steady ? 42 : 25)) this.late++; if (this.n < LOOK) return;
    const late = this.late / this.n; const busy = this.work / this.n > 12.5; this.n = this.late = this.work = 0; this.bad = late > 0.08 ? this.bad + 1 : 0; if (this.bad < 3) return; this.bad = 2;
    if (this.steady) { if (late > 0.2 && !busy && this.step === 3) this.next = 4; } else if (busy) { if (late > 0.2) this.next = 3; } else if (this.step < 2) this.next = late > 0.6 ? 2 : this.step + 1; else if (late > 0.3) this.next = 3; // fewer dots do not help a busy processor
  }
  // Changes happen while nothing moves, so that nobody sees them. True: something is different now.
  settle() { if (this.next === this.step) return false; this.step = this.next; this.clear(); try { this.store?.setItem(KEY, JSON.stringify({ name: this.name, step: this.step, at: this.now })); } catch { /* private window */ } return true; }
}
