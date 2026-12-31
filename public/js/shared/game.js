// The rules. No network and no timers: every call returns the list of events that happened.
import { dealBoard, stepsOf, LAST, ITEMS, BACKFIRE, FREE_ROLL, luckOf, MAX_LOSS } from './data.js';

export class GameError extends Error {}
const cap = (i) => Math.max(0, Math.min(LAST - 1, i));
const MODE = { elephant: 'sneeze' };
const range = (from, to) => { const out = []; for (let i = from; i !== to;) { i += Math.sign(to - from); out.push(i); } return out; };

export class Game {
  constructor(players, { rng = Math.random, board = dealBoard(rng), steps = {} } = {}) {
    this.steps = steps; this.shown = {}; this.count = 0;
    this.rng = rng; this.board = board; this.mystery = board.flatMap((t, i) => (t.type === 'plain' || t.type === 'summit' ? [] : [i]));
    this.players = players.map((p) => ({ id: p.id, name: p.name, char: p.char, bot: !!p.bot, pos: 0, status: {}, stats: { thrown: 0, hit: 0, self: 0, yeti: 0, fall: 0 } }));
    this.turn = 0; this.phase = 'roll';
    this.dice = null; this.weapon = null; this.bananas = {}; this.floor = 0; this.ranking = null; this.events = [];
  }

  // ------------------------------------------------------------ helpers
  get current() { return this.players[this.turn]; }
  ev(t, data = {}) { const e = { t, ...data }; this.events.push(e); return e; }
  // Every trap, weapon and slip gets a number and the variant of its animation, so that all screens show the same one, and never the same twice in a row.
  // It has nothing to do with the luck of the game: it does not touch this.rng.
  show(t, key, data) { const last = this.shown[key] ?? Math.floor(Math.random() * 3); const v = (last + 1 + Math.floor(Math.random() * 2)) % 3; this.shown[key] = v; return this.ev(t, { id: ++this.count, v, ...data }); }
  // by: this move, slip or status is part of the comedy scene before it, so it needs no time of its own (duration in data.js).
  flush() {
    const all = this.events; this.events = []; let s = null;
    for (const e of all) { if ((e.t === 'trap' || e.t === 'item' || (e.t === 'slip' && !(s?.own && s.p === e.p))) && e.dest !== undefined) s = { p: e.hit ?? e.p, by: e.t === 'slip' ? 'slip' : e.kind + (e.backfire ? '!' : ''), own: e.kind === 'banana' }; else if (s && s.p === e.p && e.t === 'move') { e.by = s.by; s = null; } else if (s && s.p === e.p && (e.t === 'status' || e.t === 'slip')) e.by = s.by; }
    return all;
  }
  die() { return 1 + Math.floor(this.rng() * 6); }
  // How far this one sends you, `side` is back or ahead.
  far(kind, side) { const [a, b] = stepsOf(kind, this.steps)[side]; return a === b ? a : a + Math.floor(this.rng() * (b - a + 1)); }
  pick(list) { return list[Math.floor(this.rng() * list.length)]; }
  player(id) { return this.players.find((p) => p.id === id); }
  others(p) { return this.players.filter((q) => q !== p); }
  state() {
    return {
      players: this.players.map((p) => ({ ...p, status: { ...p.status }, stats: { ...p.stats } })),
      turn: this.current.id, phase: this.phase, steps: this.steps, dice: this.dice, weapon: this.weapon,
      mystery: this.mystery, bananas: Object.keys(this.bananas).map(Number), ranking: this.ranking,
    };
  }
  note(p, icon, text) { this.ev('note', { p: p.id, icon, text }); }
  set(p, status, n) { if (n) p.status[status] = n; else delete p.status[status]; this.ev('status', { p: p.id, status, on: !!n }); }

  // ------------------------------------------------------------ moving
  goto(p, to, mode, path = [to]) {
    p.stats.fall = Math.max(p.stats.fall, p.pos - to); const from = p.pos;
    p.pos = to; if (p === this.current) this.floor = Math.max(this.floor, to - MAX_LOSS); // counted from the highest place of this turn
    this.ev('move', { p: p.id, path, mode, from });
  }
  // Thrown by somebody or something. Never reaches the summit.
  shove(p, delta, mode = delta < 0 ? 'roll' : 'fly') {
    if (p.status.frozen) { this.set(p, 'frozen', 0); this.note(p, 'ice', 'ελευθερώθηκε από τον πάγο'); }
    const to = this.limit(p, cap(p.pos + delta));
    if (to !== p.pos) this.goto(p, to, mode, mode === 'roll' ? range(p.pos, to) : [to]);
  }
  // One turn may bring many troubles in a row, but together they never cost more than MAX_LOSS.
  limit(p, to) { return p === this.current ? Math.max(to, Math.min(p.pos, this.floor)) : to; }
  // Any of the distances this trap may choose, a quiet tile if there is one among them.
  away(p, kind, lucky) {
    const [a, b] = stepsOf(kind, this.steps)[lucky ? 'ahead' : 'back']; const all = []; for (let n = a; n <= b; n++) all.push(this.limit(p, cap(p.pos + (lucky ? n : -n))));
    const calm = all.filter((i) => this.board[i].type === 'plain'); return this.pick(calm.length ? calm : all);
  }
  slip(p) {
    delete this.bananas[p.pos];
    const from = p.pos; const e = this.show('slip', 'slip', { p: p.id, tile: p.pos, from });
    this.shove(p, -this.far('banana', 'back')); if (p.pos !== from) e.dest = p.pos;
  }
  // Returns false when the walk ended in some other way than by standing on a tile.
  walk(p, steps) {
    const path = [];
    const show = () => this.ev('move', { p: p.id, path, mode: 'walk' });
    while (path.length < steps) {
      path.push(++p.pos);
      if (p.pos === LAST) { show(); this.end(); return false; }
      if (this.bananas[p.pos]) { show(); this.slip(p); return false; }
    }
    show(); return true;
  }
  land(p, depth = 0) {
    const { type, item } = this.board[p.pos];
    if (type === 'plain' || depth > 5) return;
    const lucky = type !== 'weapon' && this.rng() < luckOf(type); let shown = null; const say = () => { shown = this.show('trap', type, { p: p.id, kind: type, bad: !lucky, from: p.pos }); }; const go = (mode) => { const from = p.pos; this.shove(p, lucky ? this.far(type, 'ahead') : -this.far(type, 'back'), mode); if (p.pos !== from) shown.dest = p.pos; };
    switch (type) {
      case 'weapon':
        this.ev('found', { p: p.id, kind: item });
        if (this.usable(p, item)) { this.phase = 'weapon'; this.weapon = item; } else this.note(p, item, 'δεν υπάρχει στόχος');
        return;
      case 'catapult': case 'goat': {
        say(); const n = this.far(type, lucky ? 'ahead' : 'back'); const from = p.pos; const to = this.limit(p, cap(p.pos + (lucky ? n : -n)));
        if (to === from) return; // the limit is used up, or there is nothing below
        shown.dest = to; this.goto(p, to, 'fly'); this.land(p, depth + 1); return;
      }
      case 'eagle': case 'spring': case 'seesaw': case 'cannon': case 'elephant': case 'ostrich': {
        say(); if (type === 'ostrich' && lucky && p.pos === LAST - 1) { shown.dest = LAST; this.goto(p, LAST, type); this.end(); return; } // the only lucky place left is the summit
        const to = (shown.dest = this.away(p, type, lucky));
        this.goto(p, to, MODE[type] || type, type === 'ostrich' && to !== p.pos ? range(p.pos, to) : [to]); return;
      }
      case 'yeti': say(); if (lucky) go(); else { p.stats.yeti++; this.set(p, 'hug', 1); } return;
      case 'ice': say(); if (lucky) go(); else this.set(p, 'frozen', 1); return;
      case 'bear': say(); go('slap'); return;
      case 'penguins': say(); go(); return;
      default:
    }
  }

  // ------------------------------------------------------------ turns
  start() { this.begin(); return this.flush(); }
  begin() {
    const p = this.current;
    this.phase = 'roll'; this.dice = null; this.weapon = null; this.floor = Math.max(0, p.pos - MAX_LOSS);
    this.ev('turn', { p: p.id });
    if (p.status.hug) { this.note(p, 'yeti', 'χάνει τη σειρά'); this.set(p, 'hug', 0); this.next(); }
  }
  next() {
    this.turn = (this.turn + 1) % this.players.length;
    this.begin();
  }
  end() {
    this.phase = 'end'; this.weapon = null;
    const award = (key, icon, title) => { const b = [...this.players].sort((x, y) => y.stats[key] - x.stats[key])[0]; return b.stats[key] ? { p: b.id, icon, title, n: b.stats[key] } : null; };
    this.ranking = {
      order: [...this.players].sort((a, b) => b.pos - a.pos || b.stats.thrown - a.stats.thrown).map((q) => ({ id: q.id, pos: q.pos })),
      awards: [award('thrown', 'cracker', 'Ο πιο ύπουλος'), award('hit', 'snowball', 'Αγαπημένος στόχος'), award('self', 'banana', 'Αυτογκόλ'), award('fall', 'eagle', 'Η μεγαλύτερη πτώση'), award('yeti', 'yeti', 'Κολλητός του Γέτι')].filter(Boolean),
    };
    this.ev('end', { p: this.ranking.order[0].id });
  }

  act(id, action) {
    const p = this.current;
    if (this.phase === 'end') throw new GameError('Το παιχνίδι τελείωσε');
    if (p.id !== id) throw new GameError('Δεν είναι η σειρά σου');
    if (action?.type === 'roll') {
      if (this.phase !== 'roll') throw new GameError('Έριξες ήδη');
      this.roll(p);
      if (this.phase === 'roll') this.next();
    } else if (action?.type === 'use' || action?.type === 'pass') {
      if (this.phase !== 'weapon') throw new GameError('Δεν έχεις όπλο');
      if (action.type === 'use') this.use(p, this.weapon, action.target); else this.note(p, this.weapon, 'δεν χρησιμοποίησε το όπλο');
      this.next();
    } else throw new GameError('Άγνωστη κίνηση');
    return this.flush();
  }
  // Rolls and walks the whole distance: there is nothing to choose.
  roll(p) {
    this.dice = p.status.cake ? [this.die()] : [this.die(), this.die()];
    const total = this.dice.reduce((a, b) => a + b, 0);
    const stuck = p.status.frozen && !this.dice.some((d) => d >= FREE_ROLL) && this.dice[0] !== this.dice[1];
    const steps = stuck ? 0 : total;
    this.ev('dice', { p: p.id, dice: this.dice, steps, to: Math.min(LAST, p.pos + steps) });
    if (stuck) { this.note(p, 'ice', 'μένει στον πάγο'); return; }
    if (p.status.frozen) this.set(p, 'frozen', 0);
    const standing = this.walk(p, steps);
    if (p.status.cake) this.set(p, 'cake', 0);
    if (standing) { this.floor = Math.max(0, p.pos - MAX_LOSS); this.land(p); }
  }

  // ------------------------------------------------------------ weapons: used on the spot, or not at all
  above(p) { return this.players.filter((q) => q.pos > p.pos).sort((a, b) => a.pos - b.pos).slice(0, 1); }
  below(p) { return this.others(p).filter((q) => q.pos <= p.pos && q.pos >= p.pos - 15 && q.pos > 0).sort((a, b) => b.pos - a.pos); }
  highest(p) { return this.others(p).sort((a, b) => b.pos - a.pos)[0]; }
  usable(p, kind) { return kind === 'penguin' ? this.above(p).length > 0 : kind === 'bigball' ? this.below(p).length > 0 : kind === 'slipper' ? this.highest(p).pos > 0 : true; }
  use(p, kind, targetId) {
    const aim = ITEMS[kind].target ? this.player(targetId) : kind === 'slipper' ? this.highest(p) : null;
    if (ITEMS[kind].target && (!aim || aim === p)) throw new GameError('Διάλεξε ποιον θα πετύχεις');
    const backfire = this.rng() < BACKFIRE; const t = backfire ? p : aim;
    let victims = t ? [t] : [];
    if (!backfire) {
      if (kind === 'penguin') victims = this.above(p);
      if (kind === 'bigball') victims = this.below(p);
      if (kind === 'cracker') victims = this.others(p).filter((q) => Math.abs(q.pos - t.pos) <= 3);
    }
    p.stats.thrown++; if (backfire) p.stats.self++;
    victims.forEach((q) => { if (q !== p) q.stats.hit++; });
    const main = kind === 'rocket' || kind === 'banana' ? p : t; const start = main?.pos; const shown = this.show('item', kind + (backfire ? '!' : ''), { p: p.id, kind, backfire, target: (aim ?? victims[0])?.id, at: (aim ?? victims[0])?.pos, victims: victims.map((q) => q.id), from: p.pos, to: backfire ? p.pos : kind === 'bigball' ? Math.max(0, p.pos - 15) : victims[0]?.pos ?? p.pos });
    const back = (q, mode) => this.shove(q, -this.far(kind, 'back'), mode);
    switch (kind) {
      case 'snowball': back(t); break;
      case 'cake': this.set(t, 'cake', 1); back(t); break;
      case 'glove': back(t, 'punch'); break;
      case 'slipper': back(t); break;
      case 'clown': case 'pizza': back(t, 'punch'); break;
      case 'cracker': case 'bigball': victims.forEach((q) => back(q)); break;
      case 'penguin': back(victims[0]); break;
      case 'banana': this.bananas[p.pos] = true; this.ev('banana', { tile: p.pos }); if (backfire) this.slip(p); break;
      case 'rocket': if (backfire) back(p, 'fly'); else this.shove(p, this.far(kind, 'ahead'), 'fly'); break;
      default:
    }
    if (main && main.pos !== start) shown.dest = main.pos; if (main) shown.hit = main.id; // where the victim really ends, and who it really was
  }

  // ------------------------------------------------------------ robots
  botAction() {
    if (this.phase !== 'weapon') return { type: 'roll' };
    const p = this.current; const lead = this.others(p).sort((a, b) => b.pos - a.pos)[0];
    if (this.rng() < 0.08) return { type: 'pass' };
    return { type: 'use', target: (this.rng() < 0.7 ? lead : this.pick(this.others(p))).id };
  }
}
