// Menus, connection to the server, and playing the events one after the other.
import { TILES, TRAPS, ITEMS, CHARS, LAST, MAX_PLAYERS, duration, describe } from './shared/data.js';
import { play as sfx, unlock, prefs, setPref } from './sound.js';
import { anim, setAnim, MODES } from './comedy/options.js';

const $ = (id) => document.getElementById(id);
const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v; else if (k === 'c') e.style.setProperty('--c', v); else if (k.startsWith('on')) e[k] = v; else if (k in e) e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return e;
};
const pick = (l) => l[Math.floor(Math.random() * l.length)];
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private mode */ } } };
let token = store.get('tr.token');
if (!token) { token = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); store.set('tr.token', token); }
const today = new Date(); const YEAR = today.getFullYear() + (today.getMonth() > 5 ? 1 : 0);

// A phone is a controller: only your own square, the dice and whom to hit. The mountain is on the television.
const PHONE = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
const PAD = PHONE && store.get('tr.full') !== '1'; if (PAD) { prefs.sound = prefs.music = false; document.body.classList.add('pad'); } // the television makes the sounds
const padFile = PAD ? await import('./pad.js') : null;
const gfx = PAD ? null : await import('./settings.js');
const world = PAD ? new padFile.Pad() : new (await import('./world.js')).World($('scene'), $('tags'));
let faces = {}; let icons = {}; let room = null; let mine = []; let state = null; let view = null; let char = store.get('tr.char');
let queue = []; let running = false; let ready = false; let tv = !PAD && store.get('tr.tv') === '1'; let site = location.origin;
if (!CHARS[char]) char = pick(Object.keys(CHARS));

// ------------------------------------------------------------ connection
const socket = io({ autoConnect: false });
const ask = (event, data = {}) => new Promise((resolve) => {
  if (!socket.connected) { toast('Δεν υπάρχει σύνδεση. Προσπαθώ ξανά…'); resolve({ ok: false }); return; }
  socket.timeout(8000).emit(event, { token, ...data }, (err, r) => {
    if (err) r = { ok: false, error: 'Ο server αργεί να απαντήσει' };
    if (!r.ok) { toast(r.error); sfx('bad'); }
    resolve(r);
  });
});
socket.on('connect', () => {
  const code = store.get('tr.room');
  if (!code || (invite && invite !== code)) return; // a fresh invitation wins over the old game
  socket.emit(tv ? 'watch' : 'resume', { token, code }, (r) => { if (r.ok) entered(r); else { store.set('tr.room', null); if (room) goHome(); } });
});
socket.on('look', (l) => gfx?.setLook(l)); // somebody moves the sliders of eikona.html
socket.on('disconnect', () => { if (room) toast('Χάθηκε η σύνδεση. Προσπαθώ ξανά…'); });
socket.on('room', (r) => {
  room = r;
  if (!r.playing && state) { queue = []; world.finishAll(); state = null; view = null; world.clear(); $('dialog').hidden = true; }
  render();
});
socket.on('game', (g) => { if (g.fresh) { queue = []; world.finishAll(); state = null; } queue.push(g); if (!running) run(); });

function entered(r) {
  mine = r.mine; store.set('tr.room', r.code); store.set('tr.tv', tv ? '1' : null); invite = null; document.body.classList.toggle('tv', tv);
  if (r.state) { queue = []; world.finishAll(); state = r.state; view = structuredClone(state); world.reset(state); }
  render(); afterState();
}
function goHome() {
  store.set('tr.room', null); store.set('tr.tv', null); tv = false; document.body.classList.remove('tv'); room = null; state = null; view = null; queue = []; mine = [];
  world.finishAll(); world.clear(); $('dialog').hidden = true; render();
}
async function leave() { await ask('leave'); goHome(); }

// ------------------------------------------------------------ small things
let toastTimer;
function toast(text, ms = 2600, pic = null) { const t = $('toast'); t.replaceChildren(...(pic ? [icon(pic)] : []), text); t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), ms); }
const player = (id) => view?.players.find((p) => p.id === id);
const colorOf = (p) => CHARS[p.char].color;
const isMine = (id) => mine.includes(id);
const face = (c) => h('img', { src: faces[c] || '', alt: '' });
const icon = (k) => h('img', { class: 'ic', src: icons[k] || '', alt: '' });
const isHost = () => room?.members.some((m) => m.host && isMine(m.id));

// ------------------------------------------------------------ home and lobby
function charGrid(selected, taken, onPick) {
  return Object.entries(CHARS).map(([k, c]) => h('button', { class: 'char', type: 'button', c: c.color, role: 'radio', 'aria-checked': String(k === selected), 'aria-label': c.name, title: c.name, disabled: taken.has(k), onclick: () => { sfx('pop'); onPick(k); } }, face(k)));
}
function renderHome() {
  $('chars').replaceChildren(...charGrid(char, new Set(), (k) => { char = k; store.set('tr.char', k); renderHome(); }));
  $('charLine').textContent = `${CHARS[char].name}. ${CHARS[char].line}`;
}
function myName() {
  const n = $('name').value.trim();
  if (!n) { toast('Γράψε πρώτα το όνομά σου!'); $('name').focus(); return null; }
  store.set('tr.name', n); return n;
}
$('name').value = store.get('tr.name') || '';
let invite = new URLSearchParams(location.search).get('room')?.trim().slice(0, 4).toUpperCase() || null;
if (invite) { $('code').value = invite; document.body.classList.add('invited'); }
const arrived = (r) => { if (!r.ok) return; history.replaceState(null, '', '/'); document.body.classList.remove('invited'); entered(r); };
$('create').onclick = async () => { const name = myName(); if (name) arrived(await ask('create', { name, char })); };
$('solo').onclick = async () => {
  const name = myName(); if (!name) return;
  $('solo').disabled = true; const r = await ask('create', { name, char });
  if (r.ok) { arrived(r); await ask('bot'); await ask('start'); }
  $('solo').disabled = false;
};
$('joinForm').onsubmit = async (e) => { e.preventDefault(); const name = myName(); if (name) arrived(await ask('join', { code: $('code').value, name, char })); };
$('tvBtn').onclick = async () => { const r = await ask('watch', { code: $('code').value.trim() || undefined }); if (r.ok) { tv = true; arrived(r); } };
$('copy').onclick = async () => {
  const link = `${site}/?room=${room.code}`;
  try { await navigator.clipboard.writeText(link); toast('Ο σύνδεσμος αντιγράφηκε. Στείλ’ τον στους φίλους σου!'); } catch { toast(link, 9000); }
};
$('addBot').onclick = () => ask('bot');
$('start').onclick = () => ask('start');
$('leaveLobby').onclick = leave;
const changeMode = () => { store.set('tr.full', PAD ? '1' : null); location.reload(); };
$('modeBtn').hidden = !PHONE; $('modeBtn').textContent = PAD ? 'Δεν έχω τηλεόραση, δείξε εδώ το βουνό' : 'Κάνε το κινητό χειριστήριο'; $('modeBtn').onclick = changeMode;
$('addSeat').onclick = () => {
  const taken = new Set(room.members.map((m) => m.char)); let c = Object.keys(CHARS).find((k) => !taken.has(k));
  const input = h('input', { maxLength: 16, placeholder: 'Όνομα παίκτη', 'aria-label': 'Όνομα παίκτη' }); const grid = h('div', { class: 'chars' });
  const draw = () => grid.replaceChildren(...charGrid(c, taken, (k) => { c = k; draw(); })); draw();
  dialog('Νέος παίκτης', h('form', { class: 'help', onsubmit: async (e) => { e.preventDefault(); const r = await ask('seat', { name: input.value, char: c }); if (r.ok) { mine.push(r.id); closeDialog(); render(); } } }, input, grid, h('button', { class: 'btn go' }, 'Μπαίνει!')));
  input.focus();
};
function pickChar(m) {
  const taken = new Set(room.members.filter((x) => x !== m && !x.bot && !isMine(x.id)).map((x) => x.char));
  dialog(`Χαρακτήρας για: ${m.name}`, h('div', { class: 'chars' }, charGrid(m.char, taken, async (k) => { const r = await ask('char', { id: m.id, char: k }); if (r.ok) closeDialog(); })));
}
function renderLobby() {
  const host = isHost(); $('roomCode').textContent = room.code;
  $('address').textContent = `Από κινητό: ${site.replace(/^https?:\/\//, '')}`;
  $('members').replaceChildren(...room.members.map((m) => h('li', { class: m.online ? '' : 'off', c: CHARS[m.char].color }, face(m.char),
    h('span', { class: 'grow' }, m.name, h('small', {}, (m.host ? 'Αρχηγός · ' : '') + CHARS[m.char].name)),
    (isMine(m.id) || (m.bot && host)) && h('button', { onclick: () => pickChar(m) }, 'Αλλαγή'),
    (host || isMine(m.id)) && !m.host && h('button', { 'aria-label': `Βγάλε: ${m.name}`, onclick: () => ask('remove', { id: m.id }) }, '×'))));
  const full = room.members.length >= MAX_PLAYERS;
  $('addSeat').disabled = full; $('addSeat').hidden = tv; $('addBot').disabled = full; $('addBot').hidden = !host;
  $('start').hidden = !host; $('start').disabled = room.members.length < 2; $('waitHost').hidden = host;
  $('waitHost').textContent = room.members.length ? 'Ξεκινάει ο αρχηγός του δωματίου.' : 'Μπείτε από τα κινητά σας με τον κωδικό!';
}
function render() {
  if (!ready) return;
  const inGame = !!(room && state);
  $('home').hidden = !!room; $('lobby').hidden = !room || room.playing; $('hud').hidden = !inGame;
  if (!room) renderHome(); else if (!room.playing) renderLobby();
  if (inGame) renderPlayers();
}

// ------------------------------------------------------------ dialogs
// side: the card stands at the edge and the mountain stays free
function dialog(title, body, { closable = true, pic = null, side = false } = {}) {
  const d = $('dialog'); d.hidden = false; d.classList.toggle('side', side);
  d.replaceChildren(h('div', { class: 'panel card', role: 'dialog', 'aria-label': title }, h('h2', { class: 'ribbon' }, title), h('div', { class: 'in' }, pic && icons[pic] && h('img', { class: 'ic medal', src: icons[pic], alt: '' }), body, closable && h('button', { class: 'link', onclick: closeDialog }, 'Κλείσιμο'))));
  d.onclick = (e) => { if (e.target === d && closable) closeDialog(); };
}
let endCard = null; // [state, function]: another card over the final one gives its place back when it closes
function closeDialog() { const d = $('dialog'); d.hidden = true; if (endCard && endCard[0] === state && !d.classList.contains('side')) endCard[1](); }
// Quality of the picture and time of the day. Everybody chooses for their own screen.
function graphics() {
  const { QUALITY, TIMES, chosen, choose } = gfx; const list = (key, label, all) => h('label', { class: 'sw' }, label, h('select', { onchange: (e) => choose({ [key]: e.target.value }) }, Object.entries(all).map(([k, name]) => h('option', { value: k, selected: chosen[key] === k }, name)))); const names = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.name]));
  return h('div', { class: 'help' }, h('h2', {}, 'Γραφικά'), list('quality', 'Ποιότητα', { auto: 'Αυτόματα', ...names(QUALITY) }), list('time', 'Ώρα', { auto: 'Αλλάζει όσο ανεβαίνετε', ...names(TIMES) }));
}
let maker = false; if (!PAD) fetch('/api/plan').then((r) => r.json()).then((r) => { maker = !!r.editable; }).catch(() => {}); // only on the computer of whoever makes the game
$('menuBtn').onclick = () => {
  const sw = (k, label) => h('label', { class: 'sw' }, label, h('input', { type: 'checkbox', checked: prefs[k], onchange: (e) => setPref(k, e.target.checked) }));
  dialog('Ρυθμίσεις', h('div', { class: 'help' }, !PAD && sw('sound', 'Ήχοι'), !PAD && sw('music', 'Μουσική'), h('p', {}, `Κωδικός δωματίου: ${room.code}`),
    !PAD && motion(), !PAD && graphics(), !PAD && maker && h('button', { class: 'btn alt', onclick: () => open('/dokimes.html', '_blank') }, 'Δοκιμή των σκηνών'), !PAD && h('button', { class: 'btn alt', onclick: () => open('/eikona.html', '_blank') }, 'Φτιάξε την εικόνα με sliders'), h('button', { class: 'btn alt', onclick: help }, 'Πώς παίζεται'),
    PHONE && h('button', { class: 'btn alt', onclick: changeMode }, PAD ? 'Δείξε εδώ το βουνό' : 'Κάνε το κινητό χειριστήριο'),
    isHost() && h('button', { class: 'btn alt', onclick: () => { closeDialog(); ask('lobby'); } }, 'Τέλος παιχνιδιού για όλους'),
    h('button', { class: 'btn alt', onclick: () => { closeDialog(); leave(); } }, tv ? 'Έξοδος' : 'Βγες (παίζει ρομπότ στη θέση σου)')));
};
function help() {
  dialog('Πώς παίζεται', h('div', { class: 'help' }, h('ul', { class: 'help' }, [
    'Κερδίζει όποιος φτάσει πρώτος στην κορυφή.',
    'Στα τετράγωνα με το ερωτηματικό κρύβεται παγίδα ή όπλο. Πετάγεται από το βουνό μόλις πατήσεις.',
    'Ο δρόμος περνάει από δύο βουνά, δύο κρεμαστές γέφυρες και δύο τούνελ.',
    'Ρίχνεις δύο ζάρια και προχωράς όσο δείχνουν μαζί.',
    'Αν σταθείς σε τετράγωνο με όπλο, το χρησιμοποιείς εκείνη τη στιγμή ή καθόλου.',
    'Τις μισές φορές, το όπλο γυρίζει πάνω σου!',
    'Μία στις τέσσερις φορές, η παγίδα σού βγαίνει σε καλό. Ο καταπέλτης, τις μισές.',
    'Τίποτα δεν σε πάει πάνω από 12 θέσεις πίσω.',
    PAD ? 'Το βουνό φαίνεται στην τηλεόραση. Το κινητό είναι το χειριστήριό σου.' : 'Πάτα ένα τετράγωνο για να δεις τι κάνει.',
  ].map((t) => h('li', {}, t))), h('h2', {}, 'Όπλα'), h('ul', { class: 'help' }, Object.entries(ITEMS).map(([k, t]) => h('li', { class: 'pic' }, icon(k), h('span', {}, `${t.name}. ${describe(k, state?.steps)}`)))),
  h('h2', {}, 'Παγίδες'), h('ul', { class: 'help' }, Object.entries(TRAPS).filter(([k]) => icons[k]).map(([k, t]) => h('li', { class: 'pic' }, icon(k), h('span', {}, `${t.name}. ${describe(k, state?.steps)}`))))));
}
// How the comedy scenes are played on this screen.
function motion() {
  return h('div', { class: 'help' }, h('h2', {}, 'Αστείες σκηνές'), h('label', { class: 'sw' }, 'Κινήσεις', h('select', { onchange: (e) => setAnim('mode', e.target.value) }, Object.entries(MODES).map(([k, name]) => h('option', { value: k, selected: anim.mode === k }, name)))),
    [['shake', 'Κούνημα κάμερας'], ['funny', 'Κωμικοί ήχοι'], ['laughs', 'Γέλια χαρακτήρων']].map(([k, label]) => h('label', { class: 'sw' }, label, h('input', { type: 'checkbox', checked: anim[k], onchange: (e) => setAnim(k, e.target.checked) }))));
}
$('camBtn').onclick = () => setOverview(world.cam.mode !== 'all');
function setOverview(on) { world.cam.mode = on ? 'all' : 'follow'; world.cam.userAz = world.cam.userEl = 0; world.cam.zoom = 1; $('camBtn').classList.toggle('on', on); }

// ------------------------------------------------------------ hud
const STATUS = { frozen: ['ice', 'Παγάκι'], hug: ['yeti', 'Χάνει μία σειρά'], cake: ['cake', 'Δεν βλέπει: ένα ζάρι'] };
function renderPlayers() {
  $('players').replaceChildren(...view.players.filter((p) => !PAD || isMine(p.id)).map((p) => {
    const m = room.members.find((x) => x.id === p.id); const st = Object.keys(p.status);
    return h('button', { type: 'button', onclick: () => showPlayer(p.id), class: `pl${p.id === view.turn ? ' turn' : ''}${m && !m.online ? ' away' : ''}`, c: colorOf(p), id: 'pl-' + p.id, title: st.map((s) => STATUS[s][1]).join('\n') }, face(p.char), h('div', { class: 'nm' }, p.name),
      h('div', { class: 'mo' }, h('span', { class: 'v' }, PAD ? `${p.pos} από ${LAST}` : String(p.pos)), h('span', { class: 'st' }, st.map((s) => icon(STATUS[s][0])))),
      h('div', { class: 'climb' }, h('i', { style: `width:${(p.pos / LAST) * 100}%` })));
  }));
}
// While something happens the dock is empty; a phone says where to look.
const look = (text) => { const p = player(view.turn); return h('div', { class: 'look', c: colorOf(p) }, face(p.char), h('b', {}, text || (isMine(p.id) ? p.name : `Παίζει: ${p.name}`)), h('span', {}, 'Κοίτα την τηλεόραση!')); };
const rest = () => $('dock').replaceChildren(...(PAD && view ? [look()] : []));
const act = (action) => { const p = state.turn; rest(); world.mark([]); unlock(); return ask('act', { p, action }).then((r) => { if (!r.ok && !running) renderDock(); }); };

function renderDock() {
  const d = $('dock'); world.mark([]); world.onTile = showTile;
  if (!state || state.phase === 'end') { d.replaceChildren(); return; }
  const p = state.players.find((x) => x.id === state.turn); const armed = state.phase === 'weapon'; const t = ITEMS[state.weapon];
  if (PAD && !isMine(p.id)) { d.replaceChildren(look(armed ? `Σημαδεύει: ${p.name}…` : '')); return; }
  if (!isMine(p.id)) { d.replaceChildren(h('div', { class: 'who' }, armed ? `Σημαδεύει: ${p.name}…` : `Παίζει: ${p.name}`)); return; }
  if (armed) {
    const go = (action) => { sfx('click'); act(action); }; // not using it is a choice like the others, as big as they are
    const pass = h('button', { class: 'pass', onclick: () => go({ type: 'pass' }) }, h('span', { class: 'no' }, icon(state.weapon)), h('b', {}, 'Δεν το χρησιμοποιώ'), h('small', {}, 'χωρίς ρίσκο'));
    d.replaceChildren(h('div', { class: 'arm panel card' }, h('div', { class: 'top' }, icon(state.weapon), h('h2', {}, t.name), h('p', {}, describe(state.weapon, state.steps))),
      t.target ? h('div', { class: 'aim' }, state.players.filter((q) => q.id !== p.id).sort((a, b) => b.pos - a.pos).map((q) => h('button', { c: colorOf(q), onclick: () => go({ type: 'use', target: q.id }) }, face(q.char), h('b', {}, q.name), h('small', {}, `στο ${q.pos}`))), pass) : h('div', { class: 'aim' }, h('button', { c: colorOf(p), class: 'btn go use', onclick: () => go({ type: 'use' }) }, 'Πάμε!'), pass),
      h('div', { class: 'risk' }, h('span', {}, 'Μισές μισές: μπορεί να γυρίσει πάνω σου'))));
    return;
  }
  const s = p.status; const text = s.frozen ? 'Σπάσε τον πάγο!' : s.cake ? 'Ρίξε στα τυφλά' : 'Ρίξε τα ζάρια'; const plain = !s.frozen && !s.cake; // the picture already says it
  d.replaceChildren(...(mine.length > 1 || PAD ? [h('div', { class: 'who' }, mine.length > 1 ? `Σειρά: ${p.name}!` : 'Η σειρά σου!')] : []), h('button', { class: `btn go pulse roll${plain ? '' : ' words'}`, 'aria-label': text, onclick: () => { sfx('click'); act({ type: 'roll' }); } }, plain ? null : h('span', {}, text)));
}
function showPlayer(id) {
  const p = player(id); if (!p) return; const st = Object.keys(p.status);
  dialog(p.name, h('div', { class: 'help' }, h('img', { class: 'medal', c: colorOf(p), src: faces[p.char] || '', alt: '' }), h('p', { class: 'line' }, `Τετράγωνο ${p.pos} από ${LAST}`), h('div', { class: 'trail' }, h('i', { style: `width:${(p.pos / LAST) * 100}%` })), st.map((s) => h('p', { class: 'pic' }, icon(STATUS[s][0]), h('span', {}, STATUS[s][1])))));
}
function showTile(i) { if (!state) return; const kind = state.mystery.includes(i) ? 'mystery' : 'plain'; const t = i === LAST ? TILES[i] : TRAPS[kind]; dialog(`${t.name} (${i})`, h('p', { class: 'help' }, i === 0 ? 'Από εδώ ξεκινάτε όλοι.' : t.info), { pic: i === LAST ? null : kind }); }
addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && $('dialog').hidden && !/INPUT|BUTTON/.test(e.target.tagName)) $('dock').querySelector('.btn.go')?.click(); });

// ------------------------------------------------------------ playing the events
async function run() {
  running = true;
  while (queue.length) {
    const g = queue.shift();
    if (g.fresh || !state) { state = g.state; view = structuredClone(g.state); world.reset(view); world.skip = document.hidden; $('dialog').hidden = true; setOverview(false); render(); }
    rest(); world.mark([]);
    if (g.events.length && world.cam.mode === 'all') setOverview(false);
    const behind = queue.reduce((s, q) => s + q.events.reduce((a, e) => a + duration(e, player(e.p)?.char), 0), 0); world.rate = behind > 45000 ? 2.5 : behind > 20000 ? 1.4 : 1;
    for (const e of g.events) { if (document.hidden) world.skip = true; try { await (PAD ? follow(e) : show(e)); } catch (err) { console.error(err); } if (!view) break; }
    world.skip = document.hidden;
    if (!view) continue; // the room closed meanwhile
    state = g.state; view = structuredClone(state); world.sync(state); render();
  }
  running = false; world.rate = 1; world.skip = document.hidden; afterState();
}
document.addEventListener('visibilitychange', () => { world.skip = document.hidden; if (document.hidden) world.finishAll(); });
function afterState() { if (!state) return; renderDock(); if (PAD && state.phase !== 'end' && isMine(state.turn) && navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.([90, 60, 90]); } catch { /* not allowed */ } if (state.phase === 'end' && $('dialog').hidden) showEnd(); }

async function show(e) {
  const p = player(e.p);
  switch (e.t) {
    case 'turn':
      view.turn = e.p; world.conceal(); world.cam.focus = e.p; renderPlayers();
      if (isMine(e.p) && !world.skip) { toast(mine.length > 1 ? `Παίζει: ${p.name}!` : 'Η σειρά σου!', 1300); sfx('pop'); }
      await world.wait(650); break;
    case 'dice': await world.dice(e, () => { if (e.steps) world.mark([e.to]); }); if (!e.steps) world.hideDice(); break;
    case 'move': p.pos = e.path.at(-1); await world.move(e); if (e.mode === 'walk') { world.hideDice(); world.mark([]); } renderPlayers(); break;
    case 'slip': await world.slip(e); break;
    case 'trap': await world.reveal(e.p, e.kind); if (!world.skip) toast(`${p.name}: ${TRAPS[e.kind].name}`, 2000, e.kind); await world.trap(e); await world.wait(['eagle', 'spring', 'bear', 'elephant', 'cannon', 'seesaw', 'ostrich'].includes(e.kind) ? 0 : 600); break;
    case 'found': await world.reveal(e.p); if (!world.skip) toast(`${p.name}: ${ITEMS[e.kind].name}!`, 2000, e.kind); await world.found(e); break;
    case 'item': {
      const t = ITEMS[e.kind]; if (!world.skip) toast(`${p.name}: ${t.name}${e.target && e.target !== e.p ? ` → ${player(e.target).name}` : ''}!`, 2600, e.kind);
      await world.item(e); break;
    }
    case 'banana': await world.peel(e.tile); break;
    case 'status': { const own = world._director?.scene?.after; if (e.on) p.status[e.status] = 1; else delete p.status[e.status]; world.status(e); renderPlayers(); if (!own) await world.wait(600); break; }
    case 'note': if (!world.skip) toast(`${p.name}: ${e.text}`, 2200, e.icon); await world.wait(1400); break;
    default:
  }
}

// On a phone: wait as long as the television needs, then change the numbers.
async function follow(e) {
  if (e.t === 'turn') { view.turn = e.p; renderPlayers(); rest(); }
  await world.wait(duration(e, player(e.p)?.char)); const p = player(e.p); if (!p) return;
  if (e.t === 'move') p.pos = e.path.at(-1); else if (e.t === 'status') { if (e.on) p.status[e.status] = 1; else delete p.status[e.status]; } else return;
  renderPlayers();
}

async function showEnd() {
  const { order, awards } = state.ranking; const s = state; renderPlayers(); if (PAD) rest();
  if (!document.hidden) await world.podium(order.map((o) => o.id));
  if (state !== s) return;
  const row = (id) => s.players.find((p) => p.id === id);
  const card = () => dialog(`Καλή Χρονιά, ${row(order[0].id).name}!`, h('div', { class: 'help' }, h('p', { class: 'year' }, String(YEAR)), h('p', { class: 'line' }, 'Η κορυφή κατακτήθηκε!'),
    h('ul', { class: 'rank' }, order.map((o, i) => h('li', { c: colorOf(row(o.id)) }, h('b', { class: 'no' }, String(i + 1)), face(row(o.id).char), h('span', {}, row(o.id).name), o.pos === LAST ? 'Κορυφή!' : `στο ${o.pos}`))),
    h('ul', { class: 'help' }, awards.map((a) => h('li', { class: 'pic' }, icon(a.icon), h('span', {}, `${row(a.p).name}. ${a.title} (${a.n})`)))),
    h('div', { class: 'foot' }, isHost() ? h('button', { class: 'btn go', onclick: () => { closeDialog(); ask('start'); } }, 'Ξανά!') : h('p', { class: 'line' }, 'Ο αρχηγός μπορεί να ξεκινήσει νέο παιχνίδι.'),
    isHost() && h('button', { class: 'btn alt', onclick: () => { closeDialog(); ask('lobby'); } }, 'Αλλαγή παικτών'),
    h('button', { class: 'link', onclick: leave }, 'Έξοδος'))), { closable: false, side: true });
  endCard = [s, card]; card();
}

// ------------------------------------------------------------ go
// The phone stays awake during the game. Browsers allow it only on secure addresses (the internet, not the home network).
if (PAD) { const awake = () => { if (!document.hidden && state) navigator.wakeLock?.request('screen').catch(() => {}); }; addEventListener('click', awake, { capture: true }); document.addEventListener('visibilitychange', awake); }
addEventListener('pointerdown', unlock, { capture: true }); addEventListener('keydown', unlock, { capture: true });
(async () => {
  try {
    // On this computer "localhost" means nothing to a phone: show the address of the home network.
    if (/^(localhost|127\.)/.test(location.hostname)) fetch('/api/ping').then((r) => r.json()).then((r) => { if (r.lan) site = `http://${r.lan}`; render(); }).catch(() => {});
    await Promise.all([document.fonts.load('700 40px Comfortaa', 'Τρελοβούνι'), document.fonts.load('700 40px Comfortaa', 'abc 123')]).catch(() => {});
    if (gfx) try { gfx.setLook((await (await fetch('/api/look')).json()).look); } catch { /* the picture stays as it was made */ }
    await world.load((k) => { $('loadBar').style.width = k * 100 + '%'; });
    if (PAD) { faces = padFile.FACES; icons = padFile.THINGS; } else { faces = world.portraits(); world.onFace = (id, mood, ms) => { const img = $('pl-' + id)?.querySelector('img'); const c = view && player(id)?.char; if (!img || !faces[`${c}:${mood}`]) return; img.src = faces[`${c}:${mood}`]; clearTimeout(img.back); img.back = setTimeout(() => { img.src = faces[c]; }, ms); }; icons = Object.fromEntries(Object.entries(world.icons).map(([k, c]) => [k, c.toDataURL()])); }
  } catch (e) { console.error(e); $('loadText').textContent = 'Κάτι δεν φόρτωσε. Κάνε ανανέωση στη σελίδα.'; return; }
  ready = true; $('loading').hidden = true; render(); socket.connect();
})();
// For testing from the browser console: feed() plays events on this screen only.
window.__game = { world, feed(g) { queue.push(g); if (!running) run(); }, get state() { return state; }, get running() { return running; } };
