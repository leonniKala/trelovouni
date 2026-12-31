// New Year's Eve around the mountain: terrain, village, trees, crystals, snowfall.
import * as THREE from 'three';
import * as A from './alpine.js';
import { MAIN, VOLCANO, TOPS, LEGS, TUNNELS, STEP, heightOf, groundAt, pathGap, tilePos, along, beside } from './shared/path.js';
import { TRAIL, NIGHT } from './lanterns.js';
import { palm, fern, monstera, flower, tuft, moss, vine, bamboo, idol, buildWild, EYE, LID, TOOTH, pupilOf, PALM_LOOKS } from './jungle.js';
import { noise, buildSky, halo, smoke, water, SUN } from './looks.js';
import { land } from './surfaces.js';
import { built } from './settings.js';
import { nature } from './comedy/nature.js';
import { buildVillage, away, RAIL } from './village.js';
import { part, WOOD, PANE, METAL, SHADED, DRIFTS, WHITE, GLOW, lump, tube } from './alpine.js';

let seed = 77;
const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rnd = (a, b) => a + rand() * (b - a);
const at = (r, a, y = 0, m = MAIN) => new THREE.Vector3(m.x + Math.sin(a) * r, y, m.z + Math.cos(a) * r);
const own = (k) => ({ vertexColors: true, userData: { kind: k, tint: true } });

// Five lands along the path. plain / mystery: colours of the tiles, ink: of their numbers.
const INK = '#291638';
export const ZONES = [
  { from: 0, name: 'Δάσος των Ύποπτων Μανιταριών', rock: '#8a6a58', snow: '#6da43e', plain: '#f3e3b4', mystery: '#86cf62', ink: INK, arch: ['#8a5a34', '#c98f55'], lid: '#7d5a40', nose: '#e0705a' },
  { from: 12, name: 'Ζαχαρένια Χαράδρα', rock: '#8a7078', snow: '#f7faff', plain: '#ffbad0', mystery: '#ff78ab', ink: INK, arch: ['#e5333f', '#ffffff'], lid: '#2f7fc4', nose: '#e08fd0' },
  { from: 24, name: 'Ζούγκλα που Γουργουρίζει', rock: '#8a5232', snow: '#6da43e', plain: '#ffda91', mystery: '#f5a33b', ink: INK, arch: ['#6b4326', '#e0b46c'], lid: '#6e402b', nose: '#d0573c' },
  { from: 44, name: 'Παγωμένα Δόντια', rock: '#439fe0', snow: '#f7faff', plain: '#c1efff', mystery: '#65d1f2', ink: INK, arch: ['#8fe3f7', '#ffffff'], lid: '#2f86cf', nose: '#cf95e6' },
  { from: 53, name: 'Κορυφή της Τρέλας', rock: '#6d5fd0', snow: '#f7faff', plain: '#f4deff', mystery: '#a66ae8', ink: INK, arch: ['#ffd23f', '#6a47b0'], lid: '#5a3fa8', nose: '#a970f2' },
];
export const zoneOf = (i) => ZONES.filter((z) => i >= z.from).at(-1);
// Which land a place belongs to: the walls between the second and the last turn are ice, only the very top is violet.
const landAt = (m, y, r = 9) => (m === VOLCANO ? 2 : y < tilePos(12).y - 0.1 ? 0 : y < tilePos(23).y + 0.5 ? 1 : y > tilePos(53).y + 0.25 && r < 4.7 ? 4 : 3);

// The lagoon around the volcano: 0 on dry land, below it in the water.
const SHORE = (a) => 27 + noise(Math.cos(a) * 2 + 9, Math.sin(a) * 2 + 9) * 7;
export function floor(x, z) { const dx = x - VOLCANO.x; const dz = z - VOLCANO.z; return -1.7 * (1 - THREE.MathUtils.smoothstep(Math.hypot(dx, dz) - SHORE(Math.atan2(dx, dz)), -3.5, 0)); }
const smooth = THREE.MathUtils.smoothstep;
// Walls stand in round folds like organ pipes. 1: the front of a fold, 0: the groove between two.
const fold = (r, a, y) => Math.abs(Math.sin(a * 11 + noise(Math.cos(a) * 4 + 9, Math.sin(a) * 4 + 9, y * 0.22) * 2.6)) ** 0.7;

// Ice breaks in flat faces with sharp edges.
const ICE = tilePos(23).y + 0.5; const facet = (a, y) => { const t = (a / Math.PI) * 9 + noise(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9, y * 0.16) * 2; const f = t - Math.floor(t); const s = 0.3 + 0.4 * noise(Math.floor(t), 3); return f < s ? f / s : (1 - f) / (1 - s); };
// The ground as it is drawn: rough where nobody walks, never higher than the path. Also returns how far the path is.
const DECKS = []; for (const l of [LEGS[1], LEGS[3]]) for (let d = -0.6; d < l.length + 0.6; d += 0.3) DECKS.push(l.at(d));
function ground(m, r, a) {
  const p = at(r, a, heightOf(m, r, a), m); const gap = pathGap(p); p.fold = 1;
  if (r < m.R0 + 1.5 && r > (m === MAIN ? 2 : 0)) { const wall = smooth(gap, 1.8, 3) * smooth(p.y, 0.05, 1.3); const icy = m === MAIN ? smooth(p.y, ICE + 0.2, ICE + 1) : 0; p.fold = 1 - (1 - (icy ? fold(r, a, p.y) * (1 - icy) + facet(a, p.y) * icy : fold(r, a, p.y))) * wall; p.y -= wall * ((1 - p.fold) * 1.5 + noise(Math.cos(a) * 9 + 20, Math.sin(a) * 9 + 20, r * 0.8) * 0.7); }
  for (const q of DECKS) if (p.y > q.y - 0.25 && p.y < q.y + 1.6 && (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < 3.2) p.y = q.y - 0.25;
  const facing = m === VOLCANO && Math.cos(a - Math.atan2(-VOLCANO.x, -VOLCANO.z)) > 0.6; if (p.y < 0.6) p.y += m === MAIN ? floor(p.x, p.z) * smooth(r, 18.1, 20) : -1.9 * (facing ? smooth(r, 12, 13.4) : smooth(r, 14.4, 17.6));
  p.gap = gap; return p;
}
// A place on the tall cliff above one turn of a ledge. k: 0 at its foot, 1 at its top.
function cliff(turn, k, m = MAIN) {
  const rad = (t) => m.R0 + (m.R1 - m.R0) * (t / m.TURN); const foot = rad(turn) - m.LEDGE; const top = rad(turn + Math.PI * 2) + m.LEDGE; const a = m.START + turn; const r = foot + (top - foot) * k;
  return { r, a, p: at(r, a, heightOf(m, r, a), m) };
}

// Draws one baked model many times. The crowd is cut in pieces by place, so that what is behind the camera costs nothing.
function scatter(scene, model, spots, shadow = true) {
  const groups = new Map(); for (const s of spots) { const k = spots.length < 30 ? 0 : Math.floor((s.p.x + 16) / 105) * 100 + Math.floor(s.p.z / 105); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
  for (const list of groups.values()) model.children.forEach((c) => {
    const m = new THREE.InstancedMesh(c.geometry, c.material, list.length); const d = new THREE.Object3D(); d.rotation.order = 'YXZ';
    list.forEach(({ p, s = 1, turn = 0, tilt = 0, flat = 1 }, i) => { d.position.copy(p); d.scale.set(s, s * flat, s); d.rotation.set(tilt, turn, 0); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.castShadow = shadow && c.castShadow; m.receiveShadow = c.receiveShadow; m.computeBoundingSphere(); scene.add(m); if (list[0].p.y > -0.7 && list.some((q) => Math.hypot(q.p.x, q.p.z) < 40)) (scene.userData.plants ??= []).push({ m, list });
  });
}
// Every model of a list gets its share of the places.
const share = (scene, models, spots, shadow) => models.forEach((make, k) => { const l = spots.filter((_, i) => i % models.length === k); if (l.length) scatter(scene, make(), l, shadow); });

// Main tone of every corner: how it is painted (rock, ice, snow, grass) is decided by aKind.
const hex = (l) => l.map((q) => new THREE.Color(q)); const SNOW = new THREE.Color(WHITE); const SHADE = new THREE.Color('#cfdcf4');
const ROCKS = [hex(['#54382e', '#8a6452', '#b08a72']), hex(['#4a3a4c', '#86697a', '#b698ac']), hex(['#4e2a1c', '#905437', '#bd8051'])]; const ICES = { 3: hex(['#2874bb', '#439fe0', '#75d5f5', '#ddf7ff']), 4: hex(['#3b3aa6', '#6a5fd6', '#9c96f2', '#e6e0ff']) }; const GRASS = hex(['#285b37', '#45843a', '#72ad42', '#a5cc55']); const BED = new THREE.Color('#8a8378');
const kindOf = (k) => (k > 2 ? 0 : 3);
function terrain(scene, mountain, NA, NR, RM, drop) {
  const pos = []; const gaps = []; const folds = []; const index = [];
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) { const r = (j / NR) * RM; const p = ground(mountain, r, (i / NA) * Math.PI * 2); pos.push(p.x, p.y - (r > RM - 1 ? 0.25 : drop), p.z); gaps.push(p.gap); folds.push(p.fold); }
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const k = j * (NA + 1) + i; index.push(k, k + NA + 1, k + 1, k + 1, k + NA + 1, k + NA + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= NR; j++) { const a = j * (NA + 1); const b = a + NA; const v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } // no seam where the circle closes
  const col = []; const kinds = []; const c = new THREE.Color(); const one = new THREE.Color();
  for (let i = 0; i < n.count; i++) {
    const [x, y, z] = [pos[i * 3] - mountain.x, pos[i * 3 + 1], pos[i * 3 + 2] - mountain.z]; const r = Math.hypot(x, z); const a = Math.atan2(x, z); const wave = gaps[i] > 1.6 ? (noise(Math.cos(a) * 7 + 9, Math.sin(a) * 7 + 9) - 0.5) * 1.1 : 0;
    const steep = r < mountain.R0 + 1 && r > 2 ? Math.abs(heightOf(mountain, r + 0.25, a) - heightOf(mountain, r - 0.25, a)) * 2 : 0; const flat = smooth(n.getY(i), 0.56, 0.8) * (1 - smooth(steep, 1, 1.7)); const f = folds[i]; const patch = noise(Math.cos(a) * 5 + 20, Math.sin(a) * 5 + 20, y * 0.35); const w = [0, 0, 0, 0]; c.setRGB(0, 0, 0);
    for (const o of [-0.42, -0.14, 0.14, 0.42]) {
      const k = landAt(mountain, y + wave + o, r); const lush = k === 0 || k === 2;
      if (k > 2) { const [deep, mid, lite, pale] = ICES[k]; one.copy(deep).lerp(mid, smooth(f, 0.05, 0.5)).lerp(lite, smooth(f, 0.5, 1) * (0.35 + patch * 0.75)).lerp(pale, smooth(n.getY(i), 0.28, 0.62) * 0.65); w[0] += (1 - flat) / 4; } else { const [deep, mid, lite] = ROCKS[k]; one.copy(deep).lerp(mid, smooth(f, 0.02, 0.5)).lerp(lite, smooth(f, 0.55, 1) * (0.2 + patch * 0.8)); w[3] += (k === 2 ? 0.2 + (1 - f) * 0.75 : k === 0 ? 0.08 + (1 - f) * 0.4 : 0) / 4; }
      w[lush ? 2 : 1] += flat / 4; c.r += one.r / 4; c.g += one.g / 4; c.b += one.b / 4;
    }
    if (r > mountain.R0 + 1 && mountain === MAIN) { const k = Math.min(1, ((r - mountain.R0 - 1) / 1.6) * (0.6 + patch * 0.8)); w[1] = Math.max(w[1], k); w[2] *= 1 - k; } // plain snow around the foot
    const sunk = y < 0.4 && mountain === MAIN ? smooth(-floor(pos[i * 3], pos[i * 3 + 2]), 0.34, 0.8) : smooth(-y, 0.25, 0.6); if (sunk) { c.lerp(BED, sunk); for (let q = 0; q < 4; q++) w[q] *= 1 - sunk; } col.push(c.r, c.g, c.b); kinds.push(...w);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kinds, 4));
  const m = new THREE.Mesh(g, land({ fixed: true, coat: mountain === MAIN })); m.receiveShadow = true; m.castShadow = true; scene.add(m);
}
// Thick snow and moss on both edges of the path. On the outside it hangs down the wall in drops. Returns the places where it hangs lowest.
function caps(scene) {
  const pos = []; const col = []; const kind = []; const idx = []; const J = 11; const c = new THREE.Color(); const drops = [];
  for (const leg of LEGS) {
    if (leg.kind !== 'ledge') continue; const N = Math.ceil(leg.length / 0.13);
    for (const side of [1, -1]) {
      const start = pos.length / 3;
      for (let i = 0; i <= N; i++) {
        const d = (i / N) * leg.length; const p = leg.at(d); const m = leg === LEGS[2] ? VOLCANO : MAIN; const tile = leg.from + d / STEP + (noise(d * 1.3, side) - 0.5) * 0.8; const z = ZONES.indexOf(zoneOf(Math.max(0, tile))); const lush = z === 0 || z === 2; const end = smooth(Math.min(d, leg.length - d), 0, 1.4);
        const lobe = (0.5 + 0.5 * Math.sin(d * 1.9 + noise(d * 0.45, 7) * 6)) ** 0.8; const fringe = 0.5 + 0.5 * Math.sin(d * 7.3 + noise(d, 3) * 5); const long = side > 0 ? 0.26 + lobe * (lush ? 0.5 : 0.62) * (0.3 + noise(d * 0.7, 3)) + fringe * (lush ? 0.2 : 0.06) : 0.1 + noise(d * 0.8, 5) * 0.16; const from = side > 0 ? 1.16 : 1.13; const puffy = 0.8 + noise(d * 1.1, 21) * 0.5;
        for (let j = 0; j <= J; j++) {
          const q = 1 - (1 - j / J) ** 1.5; const w = side * (from + q * (1.55 - from + long)); const r = Math.max(0.1, p.r + w); const h = heightOf(m, r, p.a); const slope = (heightOf(m, r + 0.05, p.a) - heightOf(m, r - 0.05, p.a)) / 0.1; const len = Math.hypot(slope, 1);
          const fat = j === J ? -0.45 : (0.05 + smooth(q, 0, 0.32) * (side > 0 ? 0.25 * puffy : 0.2 + noise(d * 0.9, 11) * 0.24) * Math.sqrt(1 - q ** 5)) * (0.15 + end * 0.85); const v = at(r - (slope / len) * fat, p.a, h + fat / len, m); pos.push(v.x, v.y, v.z);
          const under = smooth(q, 0.45, 1); if (lush) c.copy(GRASS[2]).lerp(GRASS[3], (1 - under) * 0.45 * noise(d * 0.8, 31)).lerp(GRASS[0], under * 0.75); else c.copy(SNOW).lerp(SHADE, under * 0.7); col.push(c.r, c.g, c.b); kind.push(0, lush ? 0 : 1, lush ? 1 : 0, 0);
          if (side > 0 && j === J - 2 && i % 2 === 0) drops.push({ p: v, z, lobe, a: p.a, d, end });
          if (i < N && j < J) { const k = start + i * (J + 1) + j; if (side > 0) idx.push(k, k + 1, k + J + 1, k + 1, k + J + 2, k + J + 1); else idx.push(k, k + J + 1, k + 1, k + 1, k + J + 1, k + J + 2); }
        }
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, land({ side: THREE.DoubleSide })); m.receiveShadow = m.castShadow = true; scene.add(m); return drops;
}
// Dark earth under the tiles: every tile rests in its own soft shade.
function bed(scene) {
  const pos = []; const col = []; const idx = []; const tint = hex(['#4a4a28', '#7f86ac', '#4a3a1e', '#7f86ac', '#6f6aa6']);
  for (const leg of LEGS) { if (leg.kind !== 'ledge') continue; const N = Math.ceil(leg.length / 0.3); const s = pos.length / 3; for (let i = 0; i <= N; i++) { const d = (i / N) * leg.length; const z = ZONES.indexOf(zoneOf(Math.max(0, leg.from + d / STEP))); [-1.22, 0, 1.22].forEach((w, j) => { pos.push(...beside(leg.at(d), w, 0.055)); const c = tint[z]; col.push(c.r, c.g, c.b); if (i < N && j < 2) { const k = s + i * 3 + j; idx.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } }); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m);
}

// The mountain is alive: eyes that follow whoever plays, heavy lids, brows with a will of their own, and a mouth that laughs when it lets something out.
const BROW = lump(3, { n: 30, m: 16, bumps: 0.1, flat: 1 });
function face(world, turn, look, m = MAIN) {
  const { p, a } = cliff(turn, 0.5, m); const g = new THREE.Group(); g.position.copy(p); g.rotation.order = 'YXZ'; g.rotation.set(-0.3, a, 0); world.scene.add(g); const land_ = ZONES[landAt(m, p.y)]; const { lid } = land_; const still = new THREE.Group(); const baked = (fn) => { const q = new THREE.Group(); fn(q); return A.bake(q); };
  const eyes = [-1, 1].map((s) => {
    const e = new THREE.Group(); e.position.set(s * 0.98, 0.95, 0.35); g.add(e); part(still, EYE, '#fffaf4', [s * 0.98, 0.95, 0.35], [0.86, 0.88, 0.56], [0, 0, 0], own('wet')); part(still, EYE, new THREE.Color(lid).multiplyScalar(0.62).getStyle(), [s * 0.98, 0.93, 0.18], [0.98, 1, 0.5], [0, 0, 0], SHADED);
    const pupil = pupilOf(0.35); pupil.position.z = 0.5; e.add(pupil); const l = baked((q) => part(q, LID, lid, [0, 0, 0], [0.95, 0.97, 0.68], [0, 0, 0], SHADED)); e.add(l);
    const brow = new THREE.Group(); brow.position.set(s * 1.08, 2.08, 0.6); brow.add(baked((q) => { part(q, BROW, m === VOLCANO ? '#fff4e2' : WHITE, [0, 0, 0], [0.92, 0.25, 0.32], [0, 0, 0], DRIFTS); part(q, BROW, m === VOLCANO ? '#fff4e2' : WHITE, [s * 0.4, -0.07, 0.02], [0.5, 0.2, 0.28], [0, 0, -s * 0.35], DRIFTS); })); g.add(brow); return { pupil, l, brow, s };
  });
  part(still, EYE, land_.nose, [0, 0.12, 0.82], [0.54, 0.48, 0.55], [0, 0, 0], SHADED); g.add(A.bake(still));
  const mouth = new THREE.Group(); mouth.position.set(0, -1.15, 0.35); g.add(mouth); mouth.add(baked((q) => { const dark = new THREE.Color(lid).multiplyScalar(0.7).getStyle(); part(q, new THREE.TorusGeometry(1, 0.1, 12, 44), dark, [0, 0, 0.16], [1.27, 0.68, 1.2], [0, 0, 0]); part(q, EYE, '#260a18', [0, 0, 0], [1.28, 0.68, 0.34], [0, 0, 0], SHADED); part(q, lump(5, { n: 24, m: 14, bumps: 0.06, flat: 1 }), '#ff6f8f', [0.06, -0.36, 0.2], [0.62, 0.25, 0.22], [0, 0, 0], own('wet')); for (const x of look.teeth) part(q, TOOTH, '#fffaf0', [x, 0.4 - Math.abs(x) * 0.12, 0.29], [0.35, 0.42, 0.2], [0.06, 0, -x * 0.12], own('wet')); }));
  // What only comes out when something funny happens: round cheeks, and the snow that falls on the nose.
  const cheeks = [-1, 1].map((s) => { const c = baked((q) => part(q, EYE, new THREE.Color(lid).lerp(new THREE.Color('#ff8f8f'), 0.25).getStyle(), [0, 0, 0], [0.7, 0.62, 0.45], [0, 0, 0], SHADED)); c.position.set(s * 1.45, -0.75, 0.3); c.scale.setScalar(0.01); c.visible = false; g.add(c); return c; });
  const lumpOfSnow = baked((q) => part(q, BROW, WHITE, [0, 0, 0], [0.42, 0.34, 0.4], [0, 0, 0], DRIFTS)); lumpOfSnow.visible = false; g.add(lumpOfSnow); const jungle = m === VOLCANO; let puffed = 0; let drip = 0; let seen = null;
  let blink = 2 + turn; let open = look.open; let lift = 0;
  world.tickers.push((dt, now) => {
    blink -= dt; if (blink < -0.22) blink = 2.5 + Math.random() * 4.5; const pawn = world.pawns.get(world.cam.focus); const close = pawn ? pawn.root.position.distanceTo(p) < 13 : true; let laugh = world.giggle > 0 && close;
    const r = world.react; const who = r && (r.at.isVector3 ? r.at : r.at.position); const on = who && who.distanceTo(p) < 16; let sly = 0; let wide = 0; let cross = 0; let cheek = 0; const T = on ? r.t : 0; let target = null; if (on) target = who;
    if (on && r.kind === 'laugh') { if (T < 0.5) { sly = jungle ? 0 : 1; wide = jungle ? 1 : 0; } else laugh = T < 2.3; } else if (on && r.kind === 'big') { // the ice mountain bursts out until the snow lands on its nose; the jungle one tries to hold it back first
      if (jungle) { if (T < 0.8) { sly = 1; target = T < 0.4 && r.foe ? r.foe.position : who; } else if (T < 1.6) cheek = 1; else laugh = T < 3.8; } else if (T < 0.55) wide = 1; else if (T < 2.7) laugh = true; else cross = 1; } else if (on) sly = T < 1.4 ? 0.6 : 0;
    puffed += (cheek - puffed) * Math.min(1, dt * 9); cheeks.forEach((c) => { c.visible = puffed > 0.03; c.scale.setScalar(Math.max(0.01, puffed * (1 + Math.sin(now * 34) * 0.05 * cheek))); });
    const fall = on && !jungle && r.kind === 'big' && T > 2.35 && T < 4.2; lumpOfSnow.visible = !!fall; if (fall) { const k = Math.min(1, (T - 2.35) / 0.35); lumpOfSnow.position.set(0, 0.62 + (1 - k * k) * 3, 1.05); if (k === 1 && seen !== r) { seen = r; world.burst(g.localToWorld(new THREE.Vector3(0, 0.6, 1.2)), { n: 12, colors: [WHITE], geo: 'ball', size: 0.1, speed: 2.5, life: 0.7 }); } }
    if (laugh && on && close) { drip -= dt; if (drip < 0) { drip = 0.16; const s = Math.random() < 0.5 ? -1 : 1; if (r.kind === 'big') world.burst(g.localToWorld(new THREE.Vector3(s * 1.75, 1, 0.9)), { n: 1, colors: ['#8fe0ff'], geo: 'drop', size: 0.13, speed: 1.6, g: 6, life: 0.9 }); world.burst(g.localToWorld(new THREE.Vector3((Math.random() - 0.5) * 5, 2.9, 0.8)), jungle ? { n: 1, colors: ['#5fa84a', '#8fce5a'], geo: 'leaf', size: 0.17, speed: 0.8, g: 1.2, life: 2, sway: 1 } : { n: 2, colors: [WHITE, '#d6ecff'], geo: 'ball', size: 0.09, speed: 0.8, g: 5, life: 1 }); } }
    let dx = Math.sin(now * 0.5 + turn); let dy = Math.sin(now * 0.37 + turn) * 0.5; if (pawn || target) { const q = target || pawn.root.position; const d = Math.atan2(q.x - m.x, q.z - m.z) - a; dx = THREE.MathUtils.clamp(Math.atan2(Math.sin(d), Math.cos(d)) * 1.6, -1, 1); dy = THREE.MathUtils.clamp((q.y - p.y) / 5, -1, 1); }
    lift += ((wide || cross ? 0.42 : laugh ? 0.24 : sly && !jungle ? 0.16 : Math.sin(now * 0.4 + turn * 2) > 0.8 ? 0.13 : 0) - lift) * Math.min(1, dt * 5);
    for (const e of eyes) { const q = e.pupil.position; if (cross) { dx = -e.s * 1.15; dy = -0.95; } q.x += (dx * 0.36 - q.x) * Math.min(1, dt * 4); q.y += (dy * 0.3 - 0.06 - q.y) * Math.min(1, dt * 4); q.z = 0.56 * Math.sqrt(Math.max(0.1, 1 - (q.x / 0.86) ** 2 - (q.y / 0.88) ** 2)) - 0.05; e.pupil.rotation.set(-q.y * 0.6, q.x * 0.6, 0); const doze = !jungle && !on && !close ? -0.3 : 0; const shut = blink < 0 && !wide ? 1.25 : 0.93 - (laugh ? 0.75 : wide || cross ? 1 : sly ? 0.3 : look.lid + doze) * 1.75; e.l.rotation.x += (shut - e.l.rotation.x) * Math.min(1, dt * (on || laugh || blink < 0 || jungle ? 16 : e.s > 0 ? 3 : 0.9)); /* the sleepy one opens one eye first */ e.brow.position.y = 2.08 + lift * (e.s > 0 || laugh || wide || cross ? 1 : 0.2); e.brow.rotation.z = -e.s * (look.brow - lift * 0.7); }
    open += ((cheek ? 0.14 : cross ? 0.3 : wide ? (jungle ? 1.15 : 0.5) : sly ? 0.3 : laugh ? 1.1 + Math.sin(now * 22) * 0.35 : look.open + Math.sin(now * 0.7 + turn) * 0.04) - open) * Math.min(1, dt * 12); mouth.scale.set(cheek ? 0.6 : wide ? 0.75 : sly ? 1.12 : 1, Math.max(0.12, open), 1); mouth.rotation.z += ((sly ? 0.12 : 0) - mouth.rotation.z) * Math.min(1, dt * 8);
  });
}
// Somebody is in there.
function den(world, turn, k, m = MAIN) {
  const { p, a } = cliff(turn, k, m); const g = new THREE.Group(); g.position.copy(p); g.rotation.order = 'YXZ'; g.rotation.set(-0.35, a, 0); g.add(A.burrow()); world.scene.add(g);
  const eyes = [-1, 1].map((s) => { const q = new THREE.Group(); part(q, 'ball', '#fff6e2', [0, 0, 0], [0.15, 0.19, 0.06], [0, 0, 0], PANE); part(q, 'ball', '#17111f', [0, 0, 0.05], [0.06, 0.1, 0.03]); const e = A.bake(q); e.position.set(s * 0.26, 0.1, 0.34); g.add(e); return e; });
  world.tickers.push((dt, now) => { const t = (now + turn * 7) % 7; eyes.forEach((e) => { e.visible = t > 1.5; e.scale.y = t % 2.3 < 0.13 ? 0.1 : 1; e.position.y = 0.1 + Math.sin(now * 1.3 + turn) * 0.08; }); });
}
function gate(scene, z) { const p = along(z.from, -0.5); const g = new THREE.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = p.rot; g.add(A.arch(...z.arch)); scene.add(g); }
function sky(world) {
  const { scene, tickers } = world; const g = new THREE.Group();
  // Cable car from the village to the clock, with penguins inside. The cable hangs a little.
  const from = at(42, 2.6, 7); const to = new THREE.Vector3(0, TOPS.main + 5.35, -0.95); const line = (k) => { const q = new THREE.Vector3().lerpVectors(from, to, k); q.y -= Math.sin(k * Math.PI) * 1.5; return q; }; const across = Math.atan2(to.x - from.x, to.z - from.z) + Math.PI / 2;
  part(g, tube(Array.from({ length: 17 }, (_, i) => line(i / 16)), 0.045, 60, 7), '#4a4458', [0, 0, 0], [1, 1, 1], [0, 0, 0], METAL);
  for (const s of [-1, 1]) part(g, tube([[from.x + Math.cos(across) * s * 0.95, -0.2, from.z - Math.sin(across) * s * 0.95], [from.x + Math.cos(across) * s * 0.35, 4, from.z - Math.sin(across) * s * 0.35], [from.x, 7, from.z]], 0.2, 8, 10), '#80502e', [0, 0, 0], [1, 1, 1], [0, 0, 0], WOOD); part(g, 'cyl', '#6b6478', [from.x, 7, from.z], [0.42, 0.14, 0.42], [Math.PI / 2, 0, across + Math.PI / 2], METAL); part(g, lump(3), WHITE, [from.x, 7.38, from.z], [0.42, 0.24, 0.42], [0, 0, 0], DRIFTS); part(g, lump(4), WHITE, [from.x, 0, from.z], [1.5, 0.5, 1.3], [0, 0, 0], DRIFTS); scene.add(A.bake(g));
  [0, 1].forEach((n) => { const o = A.cabin(); o.rotation.y = across; scene.add(o); tickers.push((dt, now) => { const k = 0.5 - Math.cos(now * 0.09 + n * Math.PI) * 0.43; o.position.copy(line(k)); o.position.y -= 1.52; o.rotation.z = Math.sin(now * 1.4 + n) * 0.05; }); });
  const b = A.balloon(); b.scale.setScalar(1.3); scene.add(b); tickers.push((dt, now) => { const a = 1.2 + now * 0.035; b.position.copy(at(38, a, 25 + Math.sin(now * 0.5) * 1.2)); b.rotation.set(0, a, Math.sin(now * 0.8) * 0.05); });
}

const hills = (x, z) => { const deep = floor(x, z); return deep - 0.2 + smooth(away(x, z), 54, 82) * noise(x * 0.07, z * 0.07) * 3 + smooth(Math.hypot(x, z), 27, 36) * smooth(deep, -0.2, 0) * (noise(x * 0.16 + 9, z * 0.16 + 9) - 0.25) * 0.45; };
const onSnow = (p, y = 0) => p.setY(hills(p.x, p.z) + y);
// Snowy plain with a hole for the lagoon, and mountains with white tops in three distances.
function plain(world) {
  const { scene } = world; const N = 150; const S = 220; const pos = []; const idx = []; const col = []; const kind = []; const c = new THREE.Color(); const dip = new THREE.Color('#dbe5f8'); const ice = new THREE.Color('#9fdcf2');
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = (i / N - 0.5) * S - 10; const z = (j / N - 0.5) * S; const deep = floor(x, z); const heap = noise(x * 0.16 + 9, z * 0.16 + 9); pos.push(x, hills(x, z), z);
    c.copy(SNOW).lerp(dip, smooth(heap, 0.55, 0.2)); const wet = smooth(-deep, 0.02, 0.25); c.lerp(ice, wet * 0.6).lerp(BED, smooth(-deep, 0.3, 0.8)); col.push(c.r, c.g, c.b); kind.push(wet * (1 - smooth(-deep, 0.4, 0.8)) * 0.6, 1 - wet, 0, 0); if (i < N && j < N) { const k = j * (N + 1) + i; idx.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 4)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, land()); m.receiveShadow = true; scene.add(m);
  const far = new THREE.Mesh(new THREE.RingGeometry(95, 390, 64), new THREE.MeshStandardMaterial({ color: WHITE, roughness: 1 })); far.rotation.x = -Math.PI / 2; far.position.y = -0.6; scene.add(far);
  // Low hills with soft backs, then sharp mountains, then great pale ones. Where the sun goes down there is a gap.
  const west = Math.atan2(SUN.x, SUN.z); const rows = [[24, 122, 136, 3, 7, 30, 1.7, 0], [17, 165, 185, 12, 21, 38, 1.12, 1], [13, 222, 245, 22, 37, 60, 1, 2]]; const tops = [];
  for (const [n, r0, r1, h0, h1, w, sharp, row] of rows) for (let i = 0; i < n; i++) { const a = ((i + rnd(-0.36, 0.36)) / n) * Math.PI * 2; const d = Math.atan2(Math.sin(a - west), Math.cos(a - west)); const gap = 1 - 0.8 * Math.exp(-((d / 0.2) ** 2)); const p = at(rnd(r0, r1), a); tops.push({ x: p.x, z: p.z, h: rnd(h0, h1) * gap, w: w * rnd(0.8, 1.25), t: i * 2.3, sharp, row, lean: rnd(-0.35, 0.35) }); }
  const A1 = 640; const B1 = 46; const p2 = []; const c2 = []; const i2 = []; const snow = new THREE.Color('#ffffff'); const stones = hex(['#8f95bd', '#6b76a8', '#7f8dc0']); const haze = new THREE.Color('#dfe4f7'); const air = hex(['#f2f5ff', '#cdd6f2', '#b9c6ee']);
  for (let j = 0; j <= B1; j++) for (let i = 0; i <= A1; i++) {
    const a = ((i % A1) / A1) * Math.PI * 2; const q = at(100 + j * 3.9, a, 0); let h = 0; let cap = 0; let row = 0;
    for (const t of tops) { const dx = q.x - t.x; const dz = q.z - t.z; const g = Math.atan2(dx, dz); const d = (Math.hypot(dx, dz) / t.w) * (1 + t.lean * Math.sin(g + t.t)); if (d >= 1) continue; const ridge = Math.abs(Math.sin(g * 2.5 + t.t + noise(Math.cos(g) * 2 + t.t, Math.sin(g) * 2 + 9) * 2.4 + d * 1.1)); const k = t.row ? (1 - d) ** t.sharp : (1 - d * d) ** t.sharp; const y = t.h * k * (1 - (1 - ridge) * (t.row ? 0.26 : 0.08) * Math.min(1, d * 4)); if (y > h) { h = y; cap = k + (ridge - 0.5) * 0.34 + (noise(q.x * 0.12, q.z * 0.12) - 0.5) * 0.25; row = t.row; } }
    h += noise(q.x * 0.09, q.z * 0.09) * 1.6; p2.push(q.x, h - 1.6, q.z); c.copy(haze).lerp(stones[row], smooth(h, 1.5, row ? 9 : 14) * (row ? 1 : 0.45)).lerp(snow, row ? smooth(cap, 0.42, 0.56) : 0.45).lerp(air[row], [0.1, 0.2, 0.46][row]); c2.push(c.r, c.g, c.b); if (i < A1 && j < B1) { const n = j * (A1 + 1) + i; i2.push(n, n + A1 + 1, n + 1, n + 1, n + A1 + 1, n + A1 + 2); }
  }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(c2, 3)); h.setIndex(i2); h.computeVertexNormals(); const peaks = new THREE.Mesh(h, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); world.peaks = peaks.material; scene.add(peaks);
}

// Warm light that windows throw on the snow
function pools(world, homes) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(0.45, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64);
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#ff9a3c', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); const o = new THREE.InstancedMesh(g, m, homes.length); const d = new THREE.Object3D(); homes.forEach(({ p, s, turn }, i) => { d.position.set(p.x + Math.sin(turn) * s * 1.75, p.y + 0.22, p.z + Math.cos(turn) * s * 1.75); d.rotation.y = turn; d.scale.set(s * 3.1, 1, s * 2.2); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.frustumCulled = false; world.scene.add(o); world.tickers.push(() => { m.opacity = Math.min(0.75, (world.mood_?.lamps ?? 1) * 0.5); });
}

export function buildScenery(world) {
  const { scene, tickers } = world; const q0 = built(); buildSky(world);
  const res = 0.4 + q0.mesh * 0.6; const R = (n) => Math.round(n * res); terrain(scene, VOLCANO, R(380), R(120), 18.5, 0.04); terrain(scene, MAIN, R(480), R(160), 27, 0); const drops = caps(scene); bed(scene); plain(world);
  const dry0 = Math.atan2(-VOLCANO.x, -VOLCANO.z); water(world, new THREE.Vector3(VOLCANO.x, -0.42, VOLCANO.z), 36, (x, z) => { const dx = x - VOLCANO.x; const dz = z - VOLCANO.z; const a = Math.atan2(dx, dz); const r = Math.hypot(dx, dz); return Math.min(SHORE(a) - 0.84 - r, r - 15.4 + 3 * smooth(Math.cos(a - dry0), 0.55, 0.66), Math.hypot(x, z) - 19.7); });

  // The living parts of the mountain. Nothing else may stand in front of them.
  const busy = []; const keep = (turn, k, d, m) => busy.push([cliff(turn, k, m).p, d]);
  [[0.95, { brow: 0.25, teeth: [-0.35, 0.05], lid: 0.5, open: 0.5 }], [3.25, { brow: -0.3, teeth: [0.3], lid: 0.56, open: 0.8 }], [6.1, { brow: 0.42, teeth: [-0.5, 0, 0.5], lid: 0.46, open: 0.4 }]].forEach(([t, look]) => { face(world, t, look); keep(t, 0.5, 3.2); keep(t, 0.2, 2.8); });
  face(world, 4.72, { brow: 0.34, teeth: [-0.42, 0.42], lid: 0.47, open: 0.95 }, VOLCANO); keep(4.72, 0.5, 3.2, VOLCANO); keep(4.72, 0.2, 2.8, VOLCANO);
  [[0.25, 0.6, MAIN], [1.45, 0.55, MAIN], [3.75, 0.6, MAIN], [5.6, 0.6, MAIN], [0.4, 0.6, VOLCANO], [1.8, 0.55, VOLCANO], [7.3, 0.4, VOLCANO]].forEach(([t, k, m]) => { den(world, t, k, m); keep(t, k, 1.8, m); });
  for (const t of TUNNELS) for (let i = t.from - 0.5; i <= t.to + 0.5; i += 0.5) { const p = along(i); busy.push([new THREE.Vector3(p.x, p.y + 2, p.z), 3.7]); }
  NIGHT.forEach((i) => { const [x, y, z] = beside(along(i), -1.2, 1.2); busy.push([new THREE.Vector3(x, y, z), 1.4]); });
  TRAIL.forEach(({ i, tall }) => { const p = along(i); const [x, y, z] = beside(p, tall ? -1.2 : 1.42, tall ? 1 : 0.2); busy.push([new THREE.Vector3(x, y, z), tall ? 1.5 : 0.75]); });
  gate(scene, ZONES[1]); { const p = tilePos(12); busy.push([new THREE.Vector3(p.x, p.y + 1, p.z), 2.6]); } { const l = LEGS[2].at(0); busy.push([at(l.r + 2.6, l.a + 0.16, 3.4, VOLCANO), 2.6], [at(12.6, l.a + 0.16, 0, VOLCANO), 2.1], [at(l.r + 3.2, l.a + 0.16, 1.7, VOLCANO), 1.9]); } sky(world); buildWild(world);
  // What hangs from the edges: icicles from snow, vines and flowers from moss
  const hang = drops.filter((q) => q.end > 0.5 && !busy.some(([p, d]) => p.distanceTo(q.p) < d - 0.4)); const out = (q, w, y) => q.p.clone().add(new THREE.Vector3(Math.sin(q.a) * w, y, Math.cos(q.a) * w));
  share(scene, [0, 1, 2, 3].map((k) => () => A.icicles(3 + k, k)), hang.filter((q, i) => [1, 3, 4].includes(q.z) && q.lobe > 0.35 && i % 3 === 0).map((q) => ({ p: out(q, 0.1, 0.06), s: rnd(0.55, 1.05), turn: q.a })), false);
  share(scene, [[1.3, 0, true], [0.8, 1, false], [1.9, 2, false], [1.1, 5, false]].map(([l, k, b]) => () => vine(l, k, b)), hang.filter((q, i) => q.z === 2 && i % 5 === 0).map((q) => ({ p: out(q, 0.08, 0.1), s: rnd(0.75, 1.1), turn: q.a, tilt: -0.24 })), false);
  // Trees on the cliffs and around the foot of the mountain
  const plain_ = []; const lit = []; const stones = [];
  for (const [r, a, k] of [[17.6, -0.16, 3.6], [16.2, -0.13, 3], [18.9, -0.2, 3.2], [15.1, -0.1, 2.6], [19.8, -0.05, 2.6]]) stones.push({ p: at(r, MAIN.START + a, 0.1), s: k, turn: r });
  // [model, share, size] for every land
  const firs = (k, s) => Array.from({ length: A.FIR_LOOKS }, (_, i) => [() => A.fir(false, i, true), k, s]); const palms = Array.from({ length: PALM_LOOKS }, (_, i) => [() => palm(i), 1.7, 1.05]);
  const GROWS = [
    [...firs(1.4, 0.62), [() => A.mushroom('#e5333f', 0), 1.6, 0.75], [() => A.mushroom('#e5333f', 1), 1.6, 0.68], [() => A.mushroom('#ffa92e', 2), 1.6, 0.6], [() => A.mushroom('#8b6fe0', 0), 1.3, 0.85], [() => fern(1), 0.8, 0.7]],
    [[() => A.cane(), 3, 0.6], [() => A.lollipop(), 2, 0.7], [() => A.lollipop('#5ec8f2'), 2, 0.6], [() => A.gumdrop('#7ddc6f'), 2, 0.8], [() => A.gumdrop('#ffb52e'), 2, 0.9], [() => A.gumdrop('#b07cf0'), 2, 0.7], [() => A.crystal('#49c4f2', 3), 2, 0.7]],
    [...palms, [() => fern(0), 2.4, 1], [() => fern(2), 2.4, 1.15], [() => monstera(0), 2.4, 1], [() => monstera(3), 2.4, 1.15], [() => flower(), 3, 1], [() => flower('#ff7a2e'), 1.6, 0.9], [() => A.boulder('#8f7a6e', 0), 1.4, 0.85], [() => bamboo(), 0.8, 0.7], [() => idol(), 0.5, 0.95]],
    [[() => A.crystal('#4fbcf5', 0), 2, 1.1], [() => A.crystal('#66d4f7', 1), 2, 1], [() => A.crystal('#4fbcf5', 2), 1.6, 0.9], [() => A.crystal('#62d4f5', 3), 2.4, 1], [() => A.crystal('#5cc8f8', 4), 1.6, 1.2]],
    [[() => A.crystal('#9a62ee', 0), 3, 0.8], [() => A.crystal('#b98bff', 3), 2, 0.85], [() => A.crystal('#8a5ae6', 1), 2, 0.7], [() => A.crystal('#7fd4ff', 2), 1.6, 0.6]],
  ].map((l) => l.map(([make, share_, size]) => ({ make, share: share_, size, spots: [] })));
  const taken = []; const free = (p, d) => !busy.some(([q, w]) => q.distanceTo(p) < w) && !taken.some((q) => q.distanceTo(p) < Math.max(d, q.room || 0));
  for (let i = 0; i < 6000 && taken.length < 330; i++) {
    const m = i % 5 < 3 ? MAIN : VOLCANO; const r = rnd(2.8, m.R0 + 3.2); const a = rnd(0, 6.283); const p = ground(m, r, a); if (p.gap < 2.6 || p.y < (m === VOLCANO ? -0.05 : 0.02) || groundAt(p.x, p.z) > heightOf(m, r, a) + 0.05) continue; p.y -= 0.15; const land_ = landAt(m, heightOf(m, r, a), r); if (land_ < 3 && Math.abs(heightOf(m, r + 0.3, a) - heightOf(m, r - 0.3, a)) > (land_ === 2 ? 1.1 : 0.9)) continue; if (land_ === 3 && i % 4) continue; if (land_ === 2 && p.y < 2.5 && i % 5 < 2) continue; // plants need a place to stand, crystals need room
    const room = [1.2, 1.35, 1.15, 2.7, 1.7][land_]; if (!free(p, room)) continue; p.room = land_ > 2 ? room : 0; taken.push(p);
    const low = land_ === 0 && r > m.R0 - 1 && p.gap < 6; const list = low ? GROWS[0].slice(A.FIR_LOOKS) : GROWS[land_]; let n = rand() * list.reduce((q, k) => q + k.share, 0); const kind = list.find((k) => (n -= k.share) < 0) || list[0]; kind.spots.push({ p, s: kind.size * rnd(0.78, 1.25), turn: a + rnd(-0.5, 0.5) });
  }
  // There are always palms on top of the volcano
  for (let i = 0, n = 0; i < 600 && n < 4; i++) { const a = i * 2.4; const p = ground(VOLCANO, 2.6 + (i % 13) * 0.22, a); if (p.gap < 1.9 || p.y < TOPS.volcano - 3 || !free(p, 1.05)) continue; p.y -= 0.15; p.room = 1.4; taken.push(p); GROWS[2][n % PALM_LOOKS].spots.push({ p, s: 1 + (n % 3) * 0.12, turn: a }); n++; world.palmsOnTop = n; }
  // Rocks and heaps of snow at the foot of every cliff, moss and grass between the tiles and the wall
  const feet = [[], [], [], [], []]; const lawn = { tuft: [], moss: [], pebble: [], bloom: [] };
  for (let i = 0; i < 700 * (0.5 + q0.detail * 0.5); i++) { const m = i % 2 ? MAIN : VOLCANO; const turn = rnd(0, m.TURN - 1); const { r, a } = cliff(turn, rnd(-0.02, 0.16), m); const p = ground(m, r, a); if (p.gap < 2.05 || p.gap > 3.6 || !free(p, 0.62)) continue; const k = landAt(m, heightOf(m, r, a), r); p.y -= 0.05; p.room = 0.5; taken.push(p); feet[k].push({ p, s: Math.min(1.1, (p.gap - 1.55) * rnd(0.6, 1)), turn: a + rnd(-1, 1) }); }
  const ROCK = ['#93735f', '#8f7688', '#9a6548']; [0, 1, 2].forEach((k) => share(scene, [0, 1, 2].map((l) => () => A.boulder(ROCK[k], l)), feet[k])); share(scene, [1, 2, 3].map((k) => () => A.snowball(k)), [...feet[3], ...feet[4], ...feet[1].filter((_, i) => i % 2)].map((q) => ({ ...q, s: q.s * 2.6, flat: 0.72 })));
  for (let i = 0; i < 2600 * q0.detail; i++) {
    const leg = i % 3 ? LEGS[2] : LEGS[0]; const d = rnd(0.4, leg.length - 0.4); const tile = leg.from + d / STEP; if (leg === LEGS[0] && tile > 11.6) continue; if (TUNNELS.some((t) => tile > t.from - 0.4 && tile < t.to + 0.4)) continue; const q = leg.at(d); const side = rand() < 0.62 ? 1 : -1; const w = side > 0 ? rnd(1.36, 1.72) : -rnd(1.34, 2.1); const p = new THREE.Vector3(...beside(q, w)); if (busy.some(([b, e]) => b.distanceTo(p) < e - 0.9)) continue; const m = leg === LEGS[2] ? VOLCANO : MAIN; p.y = heightOf(m, Math.hypot(p.x - m.x, p.z - m.z), Math.atan2(p.x - m.x, p.z - m.z)) + (side > 0 ? 0.2 : 0.14); if (p.y > q.y + 1.6) continue;
    const k = rand(); if (k < 0.62) lawn.tuft.push({ p, s: rnd(0.4, 0.75), turn: i }); else if (k < 0.8) lawn.moss.push({ p, s: rnd(0.28, 0.6), turn: i }); else if (k < 0.94) { if (lawn.pebble.length < 90) lawn.pebble.push({ p: p.setY(p.y + 0.02), s: rnd(0.14, 0.34), turn: i }); } else if (lawn.bloom.length < 26 && side < 0) lawn.bloom.push({ p, s: rnd(0.4, 0.6), turn: q.a });
  }
  for (let i = 0; i < 500 * q0.detail; i++) { const m = i % 4 ? VOLCANO : MAIN; const { r, a, p: up } = cliff(rnd(0, m.TURN - 0.6), rnd(0.72, 0.98), m); const p = ground(m, r, a); if (![0, 2].includes(landAt(m, up.y, r)) || p.gap < 1.7 || busy.some(([b, e]) => b.distanceTo(p) < e)) continue; lawn.moss.push({ p, s: rnd(0.35, 0.95), turn: a, tilt: 0.5 }); }
  share(scene, [0, 1, 2].map((k) => () => tuft(k)), lawn.tuft, false); share(scene, [0, 1, 2].map((k) => () => moss(k)), lawn.moss, false); share(scene, [0, 1].map((k) => () => A.boulder('#a3958c', k)), lawn.pebble); if (lawn.bloom.length) scatter(scene, flower(), lawn.bloom);

  // The valley: never in the water, never too close to a mountain
  const dry = ({ p }) => floor(p.x, p.z) > -0.03 && Math.hypot(p.x - VOLCANO.x, p.z - VOLCANO.z) > 18 && Math.hypot(p.x, p.z) > 21;
  GROWS.flat().forEach((k) => k.spots.length && scatter(scene, k.make(), k.spots)); const homes = []; const lake0 = at(29, 0.75); const taken2 = [[at(42, 2.6), 2.4]]; buildVillage(world, { homes, trees: [plain_, lit], taken: taken2, scatter, on: onSnow, rnd }); lit.forEach((t) => halo(world, t.p.clone().setY(t.p.y + t.s * 2.75), '#ffd75e', 1.4 + t.s * 0.5));
  // Trees stand in small groups
  let heart = null; for (let i = 0; i < 3600 && plain_.length + lit.length < 420; i++) { const p = heart && i % 4 ? heart.clone().add(new THREE.Vector3(rnd(-5, 5), 0, rnd(-5, 5))) : new THREE.Vector3(rnd(-120, 85), -0.2, rnd(-95, 85)); const o = Math.hypot(p.x, p.z); if (!dry({ p }) || o < 41 || away(p.x, p.z) < RAIL + 2.6 || taken2.some(([q, w]) => Math.hypot(q.x - p.x, q.z - p.z) < w + 0.6) || homes.some((q) => q.p.distanceTo(p) < q.s * 2.4) || plain_.some((q) => q.p.distanceTo(p) < 1.4)) continue; onSnow(p, -0.12); if (!(i % 4)) heart = p; const t = { p, s: rnd(0.8, 1.7), turn: i }; if (i % 6) plain_.push(t); else { lit.push(t); halo(world, p.clone().setY(p.y + t.s * 2.75), '#ffd75e', 1.4 + t.s * 0.5); } }
  share(scene, Array.from({ length: A.FIR_LOOKS }, (_, k) => () => A.fir(false, k, 'far')), plain_); share(scene, [0, 1, 4].map((k) => () => A.fir(true, k, 'far')), lit.filter((t) => t.s < 2)); scatter(scene, A.fir(true, 0, true), lit.filter((t) => t.s >= 2));
  // Around the foot of the big mountain: young firs, mushrooms and crystals on the snow, as if they had come to watch
  const yard = [[], [], []]; for (let i = 0; i < 700 && yard[0].length + yard[1].length + yard[2].length < 85; i++) { const p = at(rnd(21.4, 29), rnd(0, 6.283), -0.14); if (!dry({ p }) || p.distanceTo(lake0) < 7.4 || !free(p, 1.7)) continue; taken.push(p); const k = Math.max(rand(), pathGap(p.clone().setY(0.4)) < 6.5 ? 0.5 + rand() * 0.38 : 0); /* nothing tall between the camera and the path */ yard[k < 0.5 ? 0 : k < 0.88 ? 1 : 2].push({ p, s: rnd(0.8, 1.3), turn: i }); }
  share(scene, [0, 1, 2, 3].map((k) => () => A.fir(false, k, true)), yard[0]); share(scene, [['#e5333f', 0], ['#ffa92e', 1], ['#8b6fe0', 2], ['#e5333f', 1]].map(([c, k]) => () => A.mushroom(c, k)), yard[1]); share(scene, [0, 3].map((k) => () => A.crystal('#49c4f2', k)), yard[2]);
  for (let i = 0; i < 80; i++) { const r = rnd(24, 70); const a = rnd(0, 6.283); const p = at(r, a, -0.15); const w = away(p.x, p.z); if (Math.abs(w - RAIL) < 3 || (w > 40 && w < 60)) continue; stones.push({ p, s: rnd(1.5, r < 40 ? 3.4 : 5), turn: a, flat: rnd(0.55, 0.85) }); }
  const shore = []; for (let i = 0; i < 130; i++) { const a = rnd(0, 6.283); const r = SHORE(a) - rnd(0.6, 2.4); const p = at(r, a, -0.55, VOLCANO); if (Math.hypot(p.x, p.z) > 21 && pathGap(p.clone().setY(0)) > 3) shore.push({ p, s: rnd(0.7, 2.2), turn: a }); } share(scene, [0, 1, 2].map((k) => () => A.boulder('#8f8592', k)), shore.filter((_, i) => i % 3)); share(scene, [4, 5].map((k) => () => A.snowball(k)), shore.filter((_, i) => !(i % 3)).map((q) => ({ ...q, s: q.s * 3.4, flat: 0.7 })));
  // Big round stones where the volcano meets the water
  const wet = []; for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283 + rnd(-0.05, 0.05); const face_ = Math.cos(a - dry0) > 0.6; const p = at((face_ ? 12.9 : 15.6) + rnd(-0.3, 0.7), a, -0.6, VOLCANO); if (pathGap(p.clone().setY(0)) < 2.6 || busy.some(([b, e]) => b.distanceTo(p) < e)) continue; wet.push({ p, s: rnd(0.8, 1.7), turn: i }); } share(scene, [0, 1, 2].map((k) => () => A.boulder('#8f6a55', k)), wet);
  share(scene, [1, 2, 3].map((k) => () => A.snowball(k)), stones.filter((q, i) => i < 5 || dry(q)));
  homes.forEach((q, i) => { q.look = i % A.HOME_LOOKS; }); for (let k = 0; k < A.HOME_LOOKS; k++) for (const fine of [true, false]) { const l = homes.filter((q) => q.look === k && !!q.fine === fine); if (l.length) scatter(scene, A.cottage(k, fine), l); }
  pools(world, homes); homes.forEach(({ p, s, turn }) => halo(world, new THREE.Vector3(p.x + Math.sin(turn) * s * 1.5, p.y + s * 0.9, p.z + Math.cos(turn) * s * 1.5), '#ffa63f', 2.8));
  smoke(world, homes.filter((_, i) => i % 3 === 0).map(({ p, s, turn, look }) => { const [x, y, z] = A.chimneyOf(look); return new THREE.Vector3(p.x + (Math.cos(turn) * x + Math.sin(turn) * z) * s, p.y + y * s, p.z + (-Math.sin(turn) * x + Math.cos(turn) * z) * s); }));
  // Frozen lake with skating penguins
  const lake = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshPhysicalMaterial({ color: '#7fcdee', roughness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.15 })); lake.receiveShadow = true; lake.rotation.x = -Math.PI / 2; const lc = at(29, 0.75, 0); lake.position.copy(lc).setY(0.06); scene.add(lake); const rim = []; for (let i = 0; i < 26; i++) rim.push({ p: new THREE.Vector3(lc.x + Math.sin(i * 0.2417) * 6.1, -0.05, lc.z + Math.cos(i * 0.2417) * 6.1), s: rnd(1.6, 3.2), turn: i, flat: 0.5 }); share(scene, [1, 2].map((k) => () => A.snowball(k)), rim);
  for (let i = 0; i < 3; i++) { const p = A.penguin(); p.scale.setScalar(1.2); scene.add(p); tickers.push((dt, now) => { const a = now * 0.6 + i * 2.1; p.position.set(lc.x + Math.cos(a) * 3.8, 0.06, lc.z + Math.sin(a) * 3.8); p.rotation.set(0, -a, Math.sin(now * 3 + i) * 0.2); }); }
  // Snowfall around the camera's target
  const N = q0.flakes * 3; const pts = new Float32Array(N * 3); for (let i = 0; i < N; i++) pts.set([rnd(-28, 28), rnd(0, 34), rnd(-28, 28)], i * 3);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 32; const dx = dot.getContext('2d'); const dg = dx.createRadialGradient(16, 16, 2, 16, 16, 15); dg.addColorStop(0, '#fff'); dg.addColorStop(1, 'rgba(255,255,255,0)'); dx.fillStyle = dg; dx.fillRect(0, 0, 32, 32);
  const snow = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: 0.2, transparent: true, depthWrite: false, color: '#ffffff' })); snow.frustumCulled = false; snow.userData.few = q0.flakes; geo.setDrawRange(0, q0.flakes); world.flakes = snow; scene.add(snow);
  tickers.push((dt) => { world.giggle = Math.max(0, (world.giggle || 0) - dt); }); nature(world);
  tickers.push((dt, now) => { for (let i = 0; i < Math.min(N, geo.drawRange.count); i++) { const k = i * 3; pts[k + 1] -= dt * (1.4 + (i % 5) * 0.3); pts[k] += Math.sin(now + i) * dt * 0.4; if (pts[k + 1] < 0) pts[k + 1] += 34; } geo.attributes.position.needsUpdate = true; snow.position.set(world.cam.target.x, Math.max(0, world.cam.target.y - 14), world.cam.target.z); });
}
