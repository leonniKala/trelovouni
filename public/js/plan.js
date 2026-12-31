// The map: what hides under which tile. Saved on the server a moment after every change.
import { World } from './world.js';
import { ZONES } from './scenery.js';
import { LAST, TRAPS, ITEMS, STEPS, MAX_LOSS, stepsOf, count, describe } from './shared/data.js';
import { tilePos, inTunnel } from './shared/path.js';
import { IDEAS, REAL_TRAPS, cleanPlan, emptyPlan, dealtPlan, planText } from './shared/plan.js';
import { MODELS, VIEW } from './ideas.js';
import { Preview, victim } from './preview.js';
import { unlock, prefs } from './sound.js';

const $ = (id) => document.getElementById(id);
const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k in e) e[k] = v; else e.setAttribute(k, v); } e.append(...kids.filter((x) => x !== null && x !== false && x !== undefined)); return e; };
const INFO = {
  quiet: { name: 'Ήσυχο', text: 'Δεν γίνεται τίποτα. Σβήνει ό,τι είχε το τετράγωνο.' }, random: { name: 'Τυχαία έκπληξη', text: 'Κάτι διαφορετικό σε κάθε παιχνίδι.' },
  ...Object.fromEntries(REAL_TRAPS.map((k) => [k, { name: TRAPS[k].name, text: TRAPS[k].info }])), ...Object.fromEntries(Object.entries(ITEMS).map(([k, t]) => [k, t])), ...IDEAS,
};
let plan = emptyPlan(); let icons = {}; let brush = 'glove'; let undo = null; let editable = true; let timer; let edits = 0;

const picture = (k) => (icons[k] ? h('img', { src: icons[k], alt: '' }) : h('span', { className: 'none' }, k === 'quiet' ? '–' : '?'));
function save() {
  if (!editable) return; edits++; clearTimeout(timer); $('saved').textContent = 'Αποθηκεύω…'; const mine = edits;
  timer = setTimeout(async () => {
    let ok = false; try { ok = (await fetch('/api/plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(plan) })).ok; } catch { /* no connection */ }
    if (mine === edits) $('saved').textContent = ok ? `Αποθηκεύτηκε. ${plan.on ? 'Ισχύει από το επόμενο παιχνίδι.' : 'Ο χάρτης δεν χρησιμοποιείται ακόμα στο παιχνίδι.'}` : 'Δεν αποθηκεύτηκε. Δες αν τρέχει το παιχνίδι και ξαναπροσπάθησε.';
  }, 400);
}
function change(tiles) { undo = plan.tiles; plan.tiles = tiles; plan.on = true; draw(); save(); }
function put(i) { const t = { ...plan.tiles }; if (brush === 'quiet' || t[i] === brush) delete t[i]; else t[i] = brush; change(t); }

// What it does in two words, for the tiles.
const short = (k) => { const { back, ahead } = stepsOf(k, plan.steps); return k === 'rocket' ? `${count(ahead)} μπροστά` : back ? `${count(back)} πίσω` : k === 'yeti' ? 'χάνει σειρά' : k === 'ice' ? 'παγάκι' : ''; };
const NO_STEPS = { yeti: 'Δεν πάει πίσω. Χάνει μία σειρά.', ice: 'Δεν πάει πίσω. Μένει παγωμένος.' };
// The numbers: two boxes for each direction. Only the changed ones are saved.
function stepsForm(k, about) {
  const box = h('div', { className: 'steps' }); const reset = h('button', { type: 'button', className: 'like', onclick: () => { delete plan.steps[k]; after(); } }, 'Όπως ήταν');
  const set = (side, n, value) => { const now = [...stepsOf(k, plan.steps)[side]]; const v = Math.round(Number(value)); if (value !== '' && Number.isFinite(v)) { now[n] = Math.max(1, Math.min(MAX_LOSS, v)); if (now[0] > now[1]) now[1 - n] = now[n]; plan.steps[k] = { ...plan.steps[k], [side]: now }; } after(); };
  const fields = []; const after = () => { plan.steps = cleanPlan(plan).steps; show(); drawTiles(); save(); };
  const show = () => { fields.forEach(([side, n, input]) => { input.value = stepsOf(k, plan.steps)[side][n]; }); about.textContent = describe(k, plan.steps); reset.hidden = !plan.steps[k]; };
  const label = { back: k === 'rocket' ? 'Πίσω, αν γυρίσει πάνω σου' : ITEMS[k] ? 'Πόσο πίσω τον πάει' : 'Πόσο πίσω σε πάει', ahead: k === 'rocket' ? 'Μπροστά' : k === 'catapult' ? 'Πόσο μπροστά, τις μισές φορές' : 'Μπροστά, αν έχεις τύχη' };
  if (NO_STEPS[k]) box.append(h('p', {}, NO_STEPS[k]));
  for (const side of ['back', 'ahead']) if (STEPS[k]?.[side]) { const [a, b] = [0, 1].map((n) => { const i = h('input', { type: 'number', min: 1, max: MAX_LOSS, inputMode: 'numeric', disabled: !editable, ariaLabel: `${label[side]}, ${n ? 'έως' : 'από'}`, onchange: () => set(side, n, i.value) }); fields.push([side, n, i]); return i; }); box.append(h('div', {}, h('span', {}, label[side]), h('span', { className: 'range' }, 'από', a, 'έως', b))); }
  if (fields.length) box.append(h('p', {}, `Για ακριβώς τόσα, βάλε τον ίδιο αριθμό και στα δύο. Μέχρι ${MAX_LOSS}.`), reset); show(); return box;
}
function drawPalette() {
  const info = INFO[brush]; const idea = !!IDEAS[brush]; const top = $('palette').scrollTop; const real = !!(ITEMS[brush] || STEPS[brush]); const about = h('p', {}, info.text);
  const row = (list) => h('div', { className: 'kinds' }, ...list.map((k) => h('button', { type: 'button', className: `kind${plan.likes.includes(k) ? ' liked' : ''}`, title: INFO[k].name, ariaLabel: INFO[k].name, ariaPressed: String(k === brush), onclick: () => { brush = k; drawPalette(); } }, picture(k))));
  const liked = plan.likes.includes(brush); const ideas = Object.keys(IDEAS);
  $('palette').replaceChildren(
    h('div', { id: 'picked' }, picture(brush), h('strong', {}, info.name), about, real && stepsForm(brush, about), real && h('button', { type: 'button', className: 'btn go see', onclick: () => openShow(brush) }, 'Δες την κίνηση'), idea && h('p', {}, 'Δεν έχει φτιαχτεί ακόμα. Μέχρι τότε παίζει μια τυχαία έκπληξη στη θέση της.'),
      idea && h('button', { type: 'button', className: 'like', ariaPressed: String(liked), disabled: !editable, onclick: () => { plan.likes = liked ? plan.likes.filter((k) => k !== brush) : [...plan.likes, brush]; drawPalette(); save(); } }, liked ? 'Το θέλω!' : 'Το θέλω στο παιχνίδι')),
    h('h2', {}, 'Γενικά'), row(['quiet', 'random']), h('h2', {}, 'Παγίδες'), row(REAL_TRAPS), h('h2', {}, 'Όπλα'), row(Object.keys(ITEMS)),
    h('h2', {}, 'Νέες ιδέες για παγίδες'), row(ideas.filter((k) => IDEAS[k].trap)), h('h2', {}, 'Νέες ιδέες για όπλα'), row(ideas.filter((k) => !IDEAS[k].trap)));
  $('palette').scrollTop = top;
}
function drawTiles() {
  $('lands').replaceChildren(...ZONES.map((z, n) => {
    const end = ZONES[n + 1]?.from ?? LAST; const box = h('div', { className: 'tiles' });
    for (let i = Math.max(1, z.from); i < end; i++) {
      const k = plan.tiles[i]; const place = inTunnel(i) ? 'τούνελ' : tilePos(i).kind === 'bridge' ? 'γέφυρα' : '';
      box.append(h('button', { type: 'button', className: `tile${k ? ' full' : ''}`, disabled: !editable, title: k ? INFO[k].name : 'Ήσυχο', ariaLabel: `Τετράγωνο ${i}: ${k ? INFO[k].name : 'Ήσυχο'}${ITEMS[k] || STEPS[k] ? `, ${short(k)}` : ''}`, onclick: () => put(i) }, h('b', {}, String(i)), place && h('small', {}, place), k && (k === 'random' ? h('span', { className: 'q' }, '?') : picture(k)), k && k !== 'random' && h('i', {}, IDEAS[k] ? 'νέα ιδέα' : short(k))));
    }
    const s = h('section', { className: 'land' }, h('h2', {}, z.name), box); for (const [a, b] of [['--snow', z.snow], ['--plain', z.plain], ['--mystery', z.mystery], ['--dark', z.ink]]) s.style.setProperty(a, b); return s;
  }));
}
function draw() { $('on').checked = plan.on; $('undo').disabled = !undo; drawPalette(); drawTiles(); }

$('on').onchange = (e) => { plan.on = e.target.checked; save(); };
$('deal').onclick = () => change(dealtPlan());
$('clear').onclick = () => change({});
$('undo').onclick = () => { if (undo) change(undo); };
$('file').onclick = () => {
  const url = URL.createObjectURL(new Blob(['\ufeff', planText(plan)], { type: 'text/plain;charset=utf-8' })); const a = h('a', { href: url, download: 'trelovouni-epiloges.txt' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  $('saved').textContent = 'Το αρχείο trelovouni-epiloges.txt πήγε στις Λήψεις.';
};
$('copy').onclick = async () => {
  const text = planText(plan); let ok = true; try { await navigator.clipboard.writeText(text); } catch { const t = h('textarea', { value: text }); document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); }
  $('saved').textContent = ok ? 'Αντιγράφηκε. Κάνε επικόλληση στη συζήτησή μας.' : 'Δεν αντιγράφηκε. Δοκίμασε την αποθήκευση σε αρχείο.';
};
$('note').oninput = (e) => { plan.note = e.target.value; save(); };

// ------------------------------------------------------------ the animation, on the real mountain
let stage = null; let act = null; prefs.music = false; // only here, the setting of the game stays
const NAMES = (k) => (ITEMS[k] ? ['Πετυχαίνει', 'Γυρίζει πάνω σου'] : k === 'catapult' ? ['Πίσω', 'Μπροστά'] : ['Χωρίς τύχη', 'Με τύχη']);
async function openShow(k) {
  unlock(); $('show').hidden = false; document.body.style.overflow = 'hidden'; $('showName').textContent = INFO[k].name; $('showText').textContent = describe(k, plan.steps); $('showResult').textContent = 'Φορτώνει το βουνό…'; $('showBtns').replaceChildren(); act = k; stage ??= new Preview($('scene'), $('tags'));
  try { await stage.open(() => {}); } catch (e) { console.error(e); $('showResult').textContent = 'Το βουνό δεν φόρτωσε. Κάνε ανανέωση στη σελίδα.'; return; }
  if (act === k) playShow(k, !!ITEMS[k]);
}
async function playShow(k, good) {
  const [one, two] = NAMES(k); const first = !!ITEMS[k]; $('showBtns').replaceChildren(...[[one, first], [two, !first]].map(([t, g]) => h('button', { type: 'button', className: 'btn', ariaPressed: String(g === good), onclick: () => playShow(k, g) }, t)));
  const spots = Object.keys(plan.tiles).filter((i) => plan.tiles[i] === k).map(Number).filter((i) => i > MAX_LOSS + 4 && i < LAST - MAX_LOSS); const tile = spots[0] || 30; $('showResult').textContent = `Στο τετράγωνο ${tile}…`; $('showResult').className = '';
  let g; try { g = await stage.play(k, good, tile, plan.steps); } catch (e) { console.error(e); $('showResult').textContent = 'Κάτι στράβωσε στην κίνηση. Γράψε μου ποια ήταν.'; return; } if (!g || act !== k) return;
  const p = g.player(victim(k, good)); const from = p.id === 'a' || k === 'banana' ? tile : k === 'bigball' ? tile - 4 : tile + 5; const d = p.pos - from; const who = p.id === 'a' ? 'Εσύ' : 'Ο αντίπαλος';
  $('showResult').textContent = d ? `${who}: από το ${from} στο ${p.pos}. ${Math.abs(d)} ${d < 0 ? 'πίσω' : 'μπροστά'}!` : `${who}: ${{ yeti: 'χάνει μία σειρά.', ice: 'έγινε παγάκι.' }[k] || 'έμεινε στη θέση του.'}`; $('showResult').className = 'done';
}
$('showClose').onclick = () => { act = null; $('show').hidden = true; document.body.style.overflow = ''; stage?.close(); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('show').hidden) $('showClose').onclick(); });

draw();
try {
  const r = await (await fetch('/api/plan')).json(); if (!edits) { plan = cleanPlan(r.plan); $('note').value = plan.note; } editable = r.editable;
  if (!editable) { $('saved').textContent = 'Εδώ μόνο βλέπεις τον χάρτη. Αλλάζει από τον υπολογιστή που έχει το παιχνίδι.'; for (const k of ['on', 'deal', 'clear', 'note']) $(k).disabled = true; }
} catch { $('saved').textContent = 'Δεν φόρτωσε ο αποθηκευμένος χάρτης. Κάνε ανανέωση στη σελίδα.'; }
draw();
try { const w = Object.create(World.prototype); w.tickers = []; icons = Object.fromEntries(Object.entries(w.drawIcons(MODELS, VIEW)).map(([k, c]) => [k, c.toDataURL()])); draw(); } catch (e) { console.error(e); }
