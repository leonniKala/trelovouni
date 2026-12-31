// Rooms with a 4-letter code. A "device" is one browser; it may hold several players (kids on the same tablet).
import crypto from 'node:crypto';
import { Game, GameError } from './game.js';
import { CHARS, MAX_PLAYERS, duration } from '../public/js/shared/data.js';

const LETTERS = 'ABCDEFGHKMNPRSTXYZ';
const BOT_NAMES = ['Ρομπότ Τάκης', 'Ρομπότ Σούλα', 'Ρομπότ Μπάμπης', 'Ρομπότ Κική', 'Ρομπότ Λάκης', 'Ρομπότ Φρόσω', 'Ρομπότ Μήτσος'];
const uid = () => crypto.randomBytes(6).toString('hex');

export class Rooms {
  // send(room, event, data) delivers to every browser in the room. speed < 1 makes tests fast.
  // setup() may give a layout made by hand and other distances: { board, steps }.
  constructor({ send, speed = 1, idleMs = 30 * 60e3, setup = () => ({}) }) {
    this.setup = setup;
    this.map = new Map();
    this.send = send;
    this.speed = speed;
    this.idleMs = idleMs;
    this.sweeper = setInterval(() => this.sweep(), 60e3);
    this.sweeper.unref();
  }

  get(code) {
    const room = this.map.get(String(code || '').trim().toUpperCase());
    if (!room) throw new GameError('Δεν υπάρχει δωμάτιο με αυτόν τον κωδικό');
    return room;
  }
  create(token) {
    if (this.map.size >= 300) throw new GameError('Γεμίσαμε! Δοκίμασε σε λίγο.');
    let code;
    do code = Array.from({ length: 4 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join(''); while (this.map.has(code));
    const room = { code, host: token, devices: new Map(), left: new Set(), members: [], game: null, timer: null, busyUntil: 0, touched: Date.now() };
    this.map.set(code, room);
    return room;
  }
  sweep() {
    for (const room of this.map.values()) {
      const online = [...room.devices.values()].some((n) => n > 0);
      if (online) room.touched = Date.now();
      else if (Date.now() - room.touched > this.idleMs) { clearTimeout(room.timer); this.map.delete(room.code); }
    }
  }

  // ------------------------------------------------------------ lobby
  info(room) {
    return {
      code: room.code, playing: !!room.game,
      members: room.members.map((m) => ({ id: m.id, name: m.name, char: m.char, bot: m.bot, host: !m.bot && m.token === room.host, online: m.bot || this.online(room, m.token) })),
    };
  }
  online(room, token) { return (room.devices.get(token) || 0) > 0; }
  isHost(room, token) { if (room.host !== token) throw new GameError('Μόνο ο αρχηγός του δωματίου μπορεί'); }
  lobbyOnly(room) { if (room.game) throw new GameError('Το παιχνίδι έχει ήδη αρχίσει'); }
  freeChar(room, wanted) {
    const taken = new Set(room.members.map((m) => m.char));
    if (Object.hasOwn(CHARS, String(wanted)) && !taken.has(wanted)) return wanted;
    const free = Object.keys(CHARS).filter((c) => !taken.has(c));
    return free[crypto.randomInt(free.length)];
  }
  addMember(room, { token = null, name, char, bot = false }) {
    this.lobbyOnly(room);
    if (room.members.length >= MAX_PLAYERS) throw new GameError(`Μέχρι ${MAX_PLAYERS} παίκτες`);
    let clean = String(name || '').replace(/[\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (bot) clean = BOT_NAMES.find((n) => !room.members.some((m) => m.name === n));
    if (!clean) throw new GameError('Γράψε ένα όνομα');
    if (room.members.some((m) => m.name.toLowerCase() === clean.toLowerCase())) throw new GameError('Αυτό το όνομα υπάρχει ήδη στο δωμάτιο');
    const m = { id: uid(), token, name: clean, char: this.freeChar(room, char), bot };
    room.members.push(m);
    return m;
  }
  removeMember(room, id, token) {
    this.lobbyOnly(room);
    const m = room.members.find((x) => x.id === id);
    if (!m) return;
    if (m.token !== token) this.isHost(room, token);
    room.members = room.members.filter((x) => x !== m);
    this.fixHost(room);
  }
  setChar(room, id, token, char) {
    this.lobbyOnly(room);
    const m = room.members.find((x) => x.id === id);
    if (!m || (m.token !== token && !(m.bot && room.host === token))) throw new GameError('Δεν είναι δικός σου παίκτης');
    if (!Object.hasOwn(CHARS, String(char))) throw new GameError('Άγνωστος χαρακτήρας');
    // As many characters as seats: robots and players of the same device swap.
    const other = room.members.find((x) => x !== m && x.char === char);
    if (other && !other.bot && other.token !== token) throw new GameError('Τον πήρε άλλος!');
    if (other) other.char = m.char;
    m.char = char;
  }
  fixHost(room) {
    const humans = room.members.filter((m) => !m.bot);
    if (humans.some((m) => m.token === room.host) && this.online(room, room.host)) return;
    const next = humans.find((m) => this.online(room, m.token));
    if (next) room.host = next.token;
  }
  connect(room, token) {
    room.left.delete(token);
    room.devices.set(token, (room.devices.get(token) || 0) + 1);
    room.touched = Date.now();
    this.fixHost(room);
    if (room.game) this.schedule(room);
  }
  // left: the player pressed the exit. Otherwise the screen of the phone may only have gone dark, so there is time to come back.
  disconnect(room, token, left = false) {
    if (left) room.left.add(token);
    room.devices.set(token, Math.max(0, (room.devices.get(token) || 0) - 1));
    room.touched = Date.now();
    this.fixHost(room);
    if (room.game) this.schedule(room);
  }

  // ------------------------------------------------------------ game
  start(room, token) {
    this.isHost(room, token);
    if (room.game && room.game.phase !== 'end') throw new GameError('Το παιχνίδι έχει ήδη αρχίσει');
    if (room.members.length < 2) throw new GameError('Χρειάζονται τουλάχιστον 2 παίκτες. Βάλε ένα ρομπότ!');
    // The order is drawn every time, because the first seat has a small disadvantage.
    const seats = [...room.members];
    for (let i = seats.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [seats[i], seats[j]] = [seats[j], seats[i]]; }
    room.game = new Game(seats, this.setup());
    room.busyUntil = Date.now();
    this.publish(room, room.game.start(), true);
  }
  toLobby(room, token) {
    this.isHost(room, token);
    clearTimeout(room.timer);
    room.game = null;
  }
  own(room, token, pid) {
    if (!room.game) throw new GameError('Δεν παίζεται παιχνίδι');
    if (!room.members.some((m) => m.id === pid && !m.bot && m.token === token)) throw new GameError('Δεν είναι δικός σου παίκτης');
  }
  act(room, token, pid, action) {
    this.own(room, token, pid);
    this.publish(room, room.game.act(pid, action));
  }

  publish(room, events, fresh = false) {
    const total = events.reduce((s, e) => s + duration(e, room.game.players.find((p) => p.id === e.p)?.char), 0) * this.speed;
    room.busyUntil = Math.max(Date.now(), room.busyUntil) + total;
    room.touched = Date.now();
    this.send(room, 'game', { events, state: room.game.state(), fresh });
    this.schedule(room);
  }

  // Decides who moves next without a click: robots, missing players, sleepy players.
  schedule(room) {
    clearTimeout(room.timer);
    const g = room.game;
    if (!g || g.phase === 'end') return;
    // Nobody is watching: wait instead of letting robots finish the game alone.
    if (![...room.devices.values()].some((n) => n > 0)) return;
    const after = (ms, fn) => {
      room.timer = setTimeout(() => {
        if (room.game !== g) return;
        try { fn(); } catch (e) { console.error(e); }
      }, Math.max(0, room.busyUntil - Date.now()) + ms * this.speed);
      room.timer.unref?.();
    };
    const m = room.members.find((x) => x.id === g.current.id);
    const wait = m.bot ? 900 : this.online(room, m.token) ? 90e3 : room.left.has(m.token) ? 3000 : 30e3;
    after(wait, () => this.publish(room, g.act(m.id, g.botAction())));
  }
}
