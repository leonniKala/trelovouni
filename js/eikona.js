// The page with the sliders: the real mountain, and everything about the picture that can be changed while looking at it.
import { World } from './world.js';
import { choose, setLook, lookTime } from './settings.js';
import { zoneOf, ZONES } from './scenery.js';
import { LOOK_GROUPS, LOOK_TIMES, cleanLook } from './shared/look.js';

const $ = (id) => document.getElementById(id); const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const NAMES = { day: 'Μέρα', sunset: 'Ηλιοβασίλεμα', night: 'Νύχτα' };
const SPOTS = [[5, 'Αρχή'], [19, 'Πάγος'], [26, 'Γέφυρα'], [30, 'Ζούγκλα'], [45, 'Παγογέφυρα'], [56, 'Κορυφή'], ['all', 'Όλο το βουνό']];
let look = cleanLook(null); let editable = true; let edits = 0; let timer; let spot = 30; let time = 'auto'; let world; const rows = {};

// Which of the three sets the sliders show now.
const now = () => (time !== 'auto' ? time : spot === 'all' ? 'sunset' : lookTime(ZONES.indexOf(zoneOf(spot))));
const say = (t) => { $('saved').textContent = t; };
function save() {
  setLook(look); if (!editable) { say('Εδώ μόνο δοκιμάζεις. Αποθηκεύεται από τον υπολογιστή που έχει το παιχνίδι.'); return; } edits++; const mine = edits; say('Αποθηκεύω…'); clearTimeout(timer);
  timer = setTimeout(async () => { let ok = false; try { ok = (await fetch('/api/look', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(look) })).ok; } catch { /* no connection */ } if (mine === edits) say(ok ? 'Αποθηκεύτηκε. Ισχύει ήδη και στο παιχνίδι.' : 'Δεν αποθηκεύτηκε. Δες αν τρέχει το παιχνίδι και ξανακούνησε ένα slider.'); }, 350);
}
function draw() {
  const set = look[now()]; for (const k in rows) { const v = set[k] || 0; rows[k].input.value = v; rows[k].out.textContent = v > 0 ? `+${v}` : v; rows[k].row.classList.toggle('set', !!v); }
  document.querySelectorAll('#spots button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === String(spot))); document.querySelectorAll('#times button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === now()));
}
function change(k, v) { for (const t of $('both').checked ? LOOK_TIMES : [now()]) { if (v) look[t][k] = v; else delete look[t][k]; } draw(); save(); }
function go(where, hour = 'auto') {
  spot = where; time = hour; choose({ time }, false); const c = world.cam; c.userAz = c.userEl = 0; c.zoom = 1;
  world.reset({ players: [{ id: 'a', name: '', char: 'grandpa', pos: where === 'all' ? 3 : where, status: {} }], turn: 'a', bananas: [], mystery: Array.from({ length: 29 }, (_, i) => i * 2 + 2) }); if (where === 'all') c.mode = 'all'; for (let i = 0; i < 40; i++) world.moveCamera(0.4, 3); draw();
}
// The mountain stands in the middle of what the sliders leave free.
function fit() { const p = $('tune'); const side = !p.classList.contains('away') && innerWidth > 760 ? p.offsetWidth : 0; if (side) world.camera.setViewOffset(innerWidth, innerHeight, side / 2, 0, innerWidth, innerHeight); else world.camera.clearViewOffset(); }
function panel(on) { $('tune').classList.toggle('away', !on); $('show').hidden = on; fit(); }

LOOK_GROUPS.forEach((g, i) => $('sliders').append(el('details', { open: i < 2 }, el('summary', { textContent: g.name }), ...Object.entries(g.items).map(([k, [name, left, right, least = -100]]) => {
  const input = el('input', { type: 'range', min: least, max: 100, step: 1, value: 0, title: 'Διπλό κλικ: πίσω στο 0' }); input.setAttribute('aria-label', name); const out = el('output'); const row = el('label', { className: 'sl' }, el('span', { textContent: name }), out, input, el('small', { textContent: left }), el('small', { textContent: right }));
  input.oninput = () => change(k, +input.value); input.ondblclick = () => change(k, 0); rows[k] = { input, out, row }; return row;
}))));
for (const [k, name] of SPOTS) { const b = el('button', { textContent: name, onclick: () => go(k) }); b.dataset.k = k; $('spots').append(b); }
for (const k of LOOK_TIMES) { const b = el('button', { textContent: NAMES[k], onclick: () => { time = k; choose({ time }, false); draw(); } }); b.dataset.k = k; $('times').append(b); }
$('note').oninput = () => { look.note = $('note').value; save(); };
$('hide').onclick = () => panel(false); $('show').onclick = () => panel(true);
const old = (on) => setLook(on ? cleanLook(null) : look); const B = $('before'); B.onpointerdown = (e) => { B.setPointerCapture(e.pointerId); old(true); }; B.onpointerup = B.onpointercancel = () => old(false); B.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') old(true); }; B.onkeyup = B.onblur = () => old(false);
let sure = 0; $('zero').onclick = () => { if (Date.now() - sure > 4000) { sure = Date.now(); say('Πάτα το ξανά για να γυρίσουν όλα τα sliders στο 0.'); return; } sure = 0; look = { ...cleanLook(null), note: look.note }; draw(); save(); };
$('photo').onclick = () => {
  const w = innerWidth; const h = innerHeight; const c = document.createElement('canvas'); const k = Math.min(1, 1920 / w); c.width = Math.round(w * k); c.height = Math.round(h * k);
  world.camera.clearViewOffset(); world.tick(); c.getContext('2d').drawImage($('scene'), 0, 0, c.width, c.height); fit(); // the picture is gone after this moment, so it is copied at once
  c.toBlob(async (blob) => { say('Αποθηκεύω τη φωτογραφία…'); try { const r = await (await fetch(`/api/look/photo?spot=${spot}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob })).json(); say(r.ok ? `Η φωτογραφία είναι στον φάκελο photos\\i-eikona-mou: ${r.name}` : r.error || 'Η φωτογραφία δεν αποθηκεύτηκε.'); } catch { say('Η φωτογραφία δεν αποθηκεύτηκε. Δες αν τρέχει το παιχνίδι.'); } }, 'image/jpeg', 0.92);
};
try {
  const r = await (await fetch('/api/look')).json(); look = cleanLook(r.look); editable = r.editable; $('note').value = look.note; setLook(look);
  world = new World($('scene'), $('tags')); window.__world = world; await world.load((k) => { $('loadBar').style.width = k * 100 + '%'; }); go(30); fit(); addEventListener('resize', fit); $('loading').hidden = true; say(editable ? 'Κούνα ένα slider. Αποθηκεύεται μόνο του.' : 'Εδώ μόνο δοκιμάζεις.'); $('photo').disabled = !editable;
} catch (e) { console.error(e); $('loadText').textContent = 'Κάτι δεν φόρτωσε. Κάνε ανανέωση στη σελίδα.'; }
