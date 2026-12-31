// The test page of the comedy scenes. It plays a small game of its own on the real mountain; no room and no server know about it.
import { Preview } from './preview.js';
import { CHARS, ITEMS, TRAPS } from './shared/data.js';
import { WEAPONS } from './comedy/weapons.js';
import { TRAPS as SCENES } from './comedy/traps.js';
import { anim, setAnim, MODES } from './comedy/options.js';
import { unlock, prefs, setPref, nextSong, quiet, joy } from './sound.js';

const $ = (id) => document.getElementById(id); const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); e.append(...kids); return e; };
const kinds = [...Object.keys(WEAPONS), ...Object.keys(SCENES)]; const nameOf = (k) => (ITEMS[k] || TRAPS[k]).name; const AREAS = { 6: 'Παγωμένο βουνό, χαμηλά', 16: 'Τούνελ με ζαχαρωτά', 22: 'Γέφυρα', 30: 'Ζούγκλα, χαμηλά', 34: 'Τούνελ της ζούγκλας', 40: 'Ζούγκλα, ψηλά', 50: 'Κρυστάλλινη γέφυρα', 55: 'Κορυφή, νύχτα' };
const s = { kind: 'banana', good: true, variant: 0, tile: 30, char: 'granny', foe: 'sausage', gap: 3, more: new Set(['baby', 'robot']), rate: 1, az: 0, el: 0, zoom: 1 }; const redraw = [];
prefs.music = false; const view = new Preview($('scene'), $('tags')); let slow = false; let paused = false; let runs = 0;
const speed = () => { if (view.world) view.world.rate = paused ? 0 : slow ? 0.25 : s.rate; };
const look = () => { const c = view.world?.cam; if (c) { c.userAz = s.az; c.userEl = s.el; c.zoom = s.zoom; c.idle = -1e9; } };
const say = (t) => { $('now').textContent = t; };
async function play() {
  unlock(); const n = ++runs; if (paused) { paused = false; $('pause').setAttribute('aria-pressed', false); } const w = !!WEAPONS[s.kind]; const text = `${nameOf(s.kind)}, ${s.good ? (w ? 'επιτυχημένη επίθεση' : 'σε πάει μπροστά') : w ? 'επιστροφή όπλου' : 'σε πάει πίσω'}, παραλλαγή ${s.variant + 1} από 3`; say(text); view.world.rate = 1; const t = performance.now();
  const more = [...s.more].filter((c) => c !== s.char && c !== s.foe).slice(0, 4); const job = view.play(s.kind, s.good, s.tile, {}, { char: s.char, foe: s.foe, more, variant: s.variant, foeAt: Math.min(58, s.tile + s.gap), quiet: true }); setTimeout(() => { if (n === runs) { speed(); look(); } }, 60);
  const game = await job; if (game && n === runs) say(`${text}. Κράτησε ${((performance.now() - t) / 1000).toFixed(1)} δευτερόλεπτα.`);
}
const set = (o) => { Object.assign(s, o); redraw.forEach((f) => f()); };
const select = (label, key, list, change) => { const q = h('select', { onchange: () => { set({ [key]: typeof s[key] === 'number' ? +q.value : q.value }); change?.(); } }, ...Object.entries(list).map(([value, text]) => h('option', { value }, text))); redraw.push(() => { q.value = s[key]; }); return h('label', {}, label, q); };
const slide = (label, key, min, max, step, change) => { const q = h('input', { type: 'range', min, max, step, oninput: () => { s[key] = +q.value; change(); } }); redraw.push(() => { q.value = s[key]; }); return h('label', {}, label, q); };
const chars = Object.fromEntries(Object.entries(CHARS).map(([k, c]) => [k, c.name]));
function fields() {
  const crowd = h('div', { className: 'crowd' }, ...Object.entries(chars).map(([k, name]) => { const q = h('input', { type: 'checkbox', onchange: () => { if (q.checked) s.more.add(k); else s.more.delete(k); } }); redraw.push(() => { q.checked = s.more.has(k); q.disabled = k === s.char || k === s.foe; }); return h('label', {}, q, name); }));
  const mode = h('select', { onchange: () => setAnim('mode', mode.value) }, ...Object.entries(MODES).map(([value, t]) => h('option', { value, selected: anim.mode === value }, t))); const shake = h('input', { type: 'checkbox', checked: anim.shake, onchange: () => setAnim('shake', shake.checked) }); const funny = h('input', { type: 'checkbox', checked: anim.funny, onchange: () => setAnim('funny', funny.checked) }); const laughs = h('input', { type: 'checkbox', checked: anim.laughs, onchange: () => setAnim('laughs', laughs.checked) });
  $('fields').append(h('div', { style: 'display:flex;flex-direction:column;gap:8px' }, select('Όπλο, παγίδα', 'kind', Object.fromEntries(kinds.map((k) => [k, nameOf(k)]))), select('Παραλλαγή', 'variant', { 0: 'Πρώτη', 1: 'Δεύτερη', 2: 'Τρίτη' }), select('Ποιος', 'char', chars), select('Αντίπαλος', 'foe', chars), select('Σημείο', 'tile', AREAS), select('Αντίπαλος σε', 'gap', { 1: '1 θέση', 3: '3 θέσεις', 5: '5 θέσεις', 12: '12 θέσεις', '-4': '4 πίσω' }),
    h('h2', {}, 'Θεατές'), crowd, h('h2', {}, 'Κάμερα και ταχύτητα'), slide('Γωνία', 'az', -1.2, 1.2, 0.05, look), slide('Ύψος', 'el', -0.2, 0.9, 0.05, look), slide('Απόσταση', 'zoom', 0.5, 1.8, 0.05, look), slide('Ταχύτητα', 'rate', 0.25, 2, 0.05, speed),
    h('h2', {}, 'Ρυθμίσεις'), h('label', {}, 'Κινήσεις', mode), h('div', { className: 'crowd' }, h('label', {}, shake, 'Κούνημα κάμερας'), h('label', {}, funny, 'Κωμικοί ήχοι'), h('label', {}, laughs, 'Γέλια χαρακτήρων'))));
  redraw.forEach((f) => f());
}
// The picture stands in the middle of what the buttons leave free.
function fit() { const w = view.world; w.resize(); const open = !$('lab').classList.contains('away'); if (open) w.camera.setViewOffset(innerWidth, innerHeight, $('lab').offsetWidth / 2, 0, innerWidth, innerHeight); else w.camera.clearViewOffset(); }
const press = (id, on) => $(id).setAttribute('aria-pressed', on);
$('play').onclick = play; $('again').onclick = play; $('good').onclick = () => { set({ good: true }); play(); }; $('back').onclick = () => { set({ good: false }); play(); };
$('slow').onclick = () => { slow = !slow; press('slow', slow); speed(); }; $('pause').onclick = () => { paused = !paused; press('pause', paused); speed(); };
$('next').onclick = () => { set({ variant: (s.variant + 1) % 3 }); play(); };
$('any').onclick = () => { const pick = (l) => l[Math.floor(Math.random() * l.length)]; const [char, foe] = Object.keys(CHARS).sort(() => Math.random() - 0.5); set({ kind: pick(kinds), good: Math.random() < 0.5, variant: Math.floor(Math.random() * 3), char, foe, tile: +pick(Object.keys(AREAS)) }); play(); };
$('reset').onclick = async () => { runs++; if (view.world.party) view.world.reset((await import('./preview.js')).rehearse(s.kind, true, s.tile, {}, {}).before); quiet(); slow = paused = false; press('slow', false); press('pause', false); await view.stop(); set({ rate: 1, az: 0, el: 0, zoom: 1 }); view.world.skip = false; view.world.director.clear(); speed(); look(); say('Όλα στη θέση τους.'); };
// Listening: the songs one after the other, and the party of the winner. The setting of the game itself stays as it is.
$('song').onclick = () => { const kept = localStorage.getItem('tr.music'); unlock(); setPref('music', true); if (kept === null) localStorage.removeItem('tr.music'); else localStorage.setItem('tr.music', kept); say(`Παίζει: ${nextSong()}`); };
let heard = -1; $('ha').onclick = () => { const all = Object.entries(chars); heard = (heard + 1) % all.length; unlock(); joy(all[heard][0]); say(anim.laughs ? `Γελάει: ${all[heard][1]}` : 'Τα γέλια είναι κλειστά στις Ρυθμίσεις, πιο κάτω.'); };
$('win').onclick = async () => { runs++; const kept = localStorage.getItem('tr.music'); unlock(); await view.stop(); const w = view.world; w.skip = false; setPref('music', true); if (kept === null) localStorage.removeItem('tr.music'); else localStorage.setItem('tr.music', kept); const { before } = (await import('./preview.js')).rehearse(s.kind, true, s.tile, {}, { char: s.char, foe: s.foe, more: [...s.more].filter((c) => c !== s.char && c !== s.foe).slice(0, 4) }); before.players[0].pos = 60; w.reset(before); w.podium(before.players.map((p) => p.id)); say('Γιορτή νίκης. Για να σταματήσει, πάτα ΕΠΑΝΑΦΟΡΑ ή άλλη σκηνή.'); };
$('hide').onclick = () => { $('lab').classList.add('away'); $('show').hidden = false; fit(); }; $('show').onclick = () => { $('lab').classList.remove('away'); $('show').hidden = true; fit(); };

const { editable } = await fetch('/api/plan').then((r) => r.json()).catch(() => ({}));
if (!editable) { $('lab').remove(); $('loadText').textContent = 'Η σελίδα δοκιμών ανοίγει μόνο στον υπολογιστή που φτιάχνει το παιχνίδι.'; document.querySelector('.loadbar').remove(); } else {
  if (s.kind) fields(); await view.open((k) => { $('loadBar').style.width = `${Math.round(k * 100)}%`; }); $('loading').hidden = true; window.lab = { view, s, play }; addEventListener('resize', fit); fit(); say('Διάλεξε και πάτα ΑΝΑΠΑΡΑΓΩΓΗ.'); view.world.reset((await import('./preview.js')).rehearse(s.kind, true, s.tile, {}, { more: [...s.more], foeAt: s.tile + s.gap }).before);
}
