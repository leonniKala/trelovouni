// The 3D world: mountain path, characters, camera and the animation of every game event.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TILES, CHARS, LAST, BRAKE, SLOW, stepTime } from './shared/data.js';
import { MAIN, TOPS, MIDDLE, STEP, tilePos, along, beside, nearest, groundAt, centreOf, inTunnel } from './shared/path.js';
import { play as sfx } from './sound.js';
import { beatNow, dance as danceMusic } from './sound.js';
import * as C from './critters.js';
import * as A from './alpine.js';
import * as G from './gadgets.js';
import * as P from './props.js';
import { TRAP, MOVE, HIT } from './acts.js';
import { Director } from './comedy/director.js';
import { Particles } from './comedy/particles.js';
import { WEAPONS } from './comedy/weapons.js';
import { BACKFIRES } from './comedy/backfires.js';
import { TRAPS } from './comedy/traps.js';
import { SLIPS } from './comedy/slips.js';
import { Character } from './characters.js';
import { TEMPO } from './dances.js';
import { anim } from './comedy/options.js';
import { buildScenery, zoneOf, ZONES } from './scenery.js';
import { lamps, shine, halo, lightHalos, bulb, SUNSET } from './looks.js';
import { Post, studio } from './post.js';
import { Crowd } from './crowd.js';
import { Pace } from './pace.js';
import { QUALITY, LEVELS, CAMERA, MATERIAL, TUNED, chosen, startLevel, watch } from './settings.js';
import { solidShape } from './cast/kit.js';

const TOP = 0.27; // thick rounded slabs lying on the mountain
const LONG = 0.462; const WIDE = 1.13; // half a tile: along the path (in steps) and across it
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); const SIZE = new THREE.Vector2();
const rnd = (a, b) => a + Math.random() * (b - a); const pick = (l) => l[Math.floor(Math.random() * l.length)];
const ease = { io: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2), out: (t) => 1 - (1 - t) ** 3, in: (t) => t * t, back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, lin: (t) => t };
const near = (d) => Math.atan2(Math.sin(d), Math.cos(d)); // shortest way round
const eye = new THREE.Vector3(); const turnTo = (a, b, k) => a + near(b - a) * k;
const polar = (p) => { const m = centreOf(p); return { r: Math.hypot(p.x - m.x, p.z - m.z), a: Math.atan2(p.x - m.x, p.z - m.z), y: p.y, m }; };
const fromPolar = (r, a, y, m = MAIN) => V(m.x + Math.sin(a) * r, y, m.z + Math.cos(a) * r);

// Everything that can be found, thrown and held up.
const THROWN = { ...P.THROWN, clown: () => G.clownBox(1.2), pizza: G.pizza };

// A spring without swinging: it starts softly, follows, and stops softly. v[n]: its speed. time: about how far it lags behind, in seconds.
function damp(v, n, from, to, time, dt) { const w = 2 / time; const x = w * dt; const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x); const d = from - to; const s = ((v[n] || 0) + w * d) * dt; v[n] = ((v[n] || 0) - w * s) * e; return to + (d + s) * e; }

export class World {
  constructor(canvas, tags) {
    this.canvas = canvas; this.tagsEl = tags;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.level = startLevel(); const q = QUALITY[this.level];
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.autoUpdate = false; // see tick()
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.autoClear = false; this.renderer.toneMapping = THREE.NeutralToneMapping; this.post = new Post(this.renderer, q);
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#caa9c6', 48, 430); this.scene.environment = studio(this.renderer); this.scene.environmentIntensity = 0.42;
    this.camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.5, 700);
    this.cam = { az: 0.6, el: 0.3, dist: 60, target: V(0, 8, 0), userAz: 0, userEl: 0, zoom: 1, mode: 'menu', focus: null, track: null, ahead: 0 };
    this.tweens = new Set(); this.tickers = [];
    this.pawns = new Map(); this.tiles = []; this.bananas = new Map(); this.marks = [];
    this.rate = 1; this.skip = false; let store = null; try { store = localStorage; } catch { /* private window */ } this.pace = new Pace(store);
    this.clock = new THREE.Clock();
    this.onTile = null;
    this.lights(); this.diceTable(); this.input(); watch(() => { if (startLevel() !== this.level) this.setLevel(startLevel()); });
    addEventListener('resize', () => this.resize());
    this.resize();
  }

  // ------------------------------------------------------------ loading
  async load(progress) {
    const step = async (k, fn) => { fn(); progress(k); await new Promise((r) => setTimeout(r, 15)); };
    await step(0.2, () => { this.icons = this.drawIcons(); });
    await step(0.5, () => buildScenery(this));
    await step(1, () => this.buildPath());
    await step(1, () => { this.crowd = new Crowd(this.scene); this.post?.ground(this.scene); this.warm(); }); this.renderer.setAnimationLoop((t) => this.frame(t));
  }
  // 60 pictures a second while something happens, 30 while the players think. Fast screens (120, 144 Hz) do not get more than that either.
  frame(t) { if (this.quiet()) this.calm = Math.min(60, (this.calm || 0) + 1); else this.calm = 0; if (t - (this.drawn ?? -99) < (this.calm > 40 || this.pace.steady ? 27 : 12.5)) return; const gap = (t - (this.drawn ?? t - 16.7)) / 1000; this.drawn = t; const from = performance.now(); this.tick(gap);
    if (this.level === 'max' || !this.post) return; if (this.calm === 0) this.pace.seen(gap * 1000, performance.now() - from); else if (this.calm > 6 && this.pace.settle()) this.fit(); // see pace.js
  }
  // How many dots are really drawn: the quality says it, a slow device a little fewer.
  fit() { if (this.post) this.post.scale = (QUALITY[this.level].scale || 1) * (this.level === 'max' ? 1 : this.pace.size); }
  quiet() { const e = (this.eye_ ??= V()); const moving = this.camera.position.distanceToSquared(e) > 1e-5; e.copy(this.camera.position); return this.cam.mode === 'menu' || !(this.tweens.size || this.party || this.cam.drag || this._director?.scene || moving); }
  // Everything that will be needed later is drawn once behind the loading picture, very small. Otherwise the first throw of every weapon would stutter.
  warm() {
    const box = new THREE.Group(); const kept = this.tickers.length; const trap = (type) => this.deco({ type, i: 0 }, new THREE.Group());
    for (const make of [...Object.values(THROWN), G.elephant, () => G.cannon(true), G.seesaw, G.ostrich, ...['catapult', 'eagle', 'spring', 'yeti', 'ice', 'bear', 'penguins', 'goat'].map((k) => () => trap(k))]) { const o = make(); o.scale.multiplyScalar(0.02); box.add(o); }
    this.tickers.length = kept; this.scene.add(box); this.warming = true; this.fx.warm(); this.resize();
    try {
      for (let i = 0; i < 3; i++) { if (i === 1) { this.renderer.setRenderTarget(this.post?.main || null); this.renderer.compile(this.scene, this.camera); this.renderer.setRenderTarget(null); } this.camera.updateMatrixWorld(); box.position.set(0, 0, -6).applyMatrix4(this.camera.matrixWorld); box.traverse((o) => { o.frustumCulled = false; }); this.tick(); }
    } finally { this.warming = false; this.fx.clear(); this.scene.remove(box); this.free(box); }
  }
  // Takes the shapes of things that are gone out of the memory of the graphics card. A shape that somebody else still uses is simply sent there again.
  free(o) { o?.traverse?.((m) => { if (m.isMesh) m.geometry.dispose(); }); }
  lights() { lamps(this); }
  get fx() { return (this._fx ??= new Particles(this.scene)); }
  get director() { return (this._director ??= new Director(this)); }

  // ------------------------------------------------------------ path
  buildPath() {
    TILES.forEach((t, i) => {
      const p = tilePos(i); const g = new THREE.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = p.rot; this.scene.add(g); const tile = { g, deco: null, type: t.type };
      if (i === LAST) { tile.body = this.platform(g); } else {
        tile.body = new THREE.Mesh(this.slab(i), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: MATERIAL.tile.rough })); this.scene.add(tile.body); // the shade under a tile comes from the dark bed and from AO
        tile.face = new THREE.Mesh(this.patch(i), new THREE.MeshStandardMaterial({ transparent: true, roughness: 1, envMapIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2 })); tile.face.receiveShadow = true; this.scene.add(tile.face);
      }
      tile.body.receiveShadow = true; tile.body.userData.tile = i; this.tiles.push(tile); if (i < LAST) this.paint(i, t.type);
    });
    this.clockTower = A.clockTower(); this.clockTower.position.set(0, TOPS.main + TOP, -0.95); this.scene.add(this.clockTower);
    // Bulbs in the snow along the outer edge, pebbles in the woods
    const d = new THREE.Object3D(); const cols = ['#ffd75e', '#ff8ad0', '#6fe3ff', '#ffd75e', '#c79bff']; const spots = []; for (let i = 0; i < LAST; i++) { const n = ZONES.indexOf(zoneOf(i)); if (n !== 0 && n !== 2 && tilePos(i).kind === 'ledge') for (const k of [-0.33, 0, 0.33]) spots.push(V(...beside(along(i, k), 1.46, 0.36))); }
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 14, 10), bulb(new THREE.MeshBasicMaterial(), 1, 1.8), spots.length); spots.forEach((p, n) => { d.position.copy(p); d.updateMatrix(); bulbs.setMatrixAt(n, d.matrix); bulbs.setColorAt(n, new THREE.Color(cols[n % 5]).lerp(new THREE.Color('#ffffff'), 0.1)); halo(this, p, cols[n % 5], 1.1, n % 9 === 0 ? 0.35 : 0); });
    const list = []; for (let i = 0; i < LAST; i++) if (tilePos(i).kind === 'ledge' && [0, 2].includes(ZONES.indexOf(zoneOf(i)))) for (let k = 0; k < 2; k++) if ((i * 7 + k * 3) % 5 < 3) list.push([i, -0.3 + k * 0.5 + Math.sin(i * 5 + k) * 0.12, -1.42 - k * 0.12]); // only on the inside, so that no number is hidden
    const stones = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 9, 7), new THREE.MeshStandardMaterial({ roughness: 0.8 }), list.length); list.forEach(([i, k, w], n) => { d.position.set(...beside(along(i, k), w, 0.24)); d.rotation.set(n, n * 2, 0); const s = 0.7 + Math.abs(Math.sin(n * 1.7)) * 1.1; d.scale.set(s * 1.2, s * 0.75, s); d.updateMatrix(); stones.setMatrixAt(n, d.matrix); stones.setColorAt(n, new THREE.Color('#a89a92').lerp(new THREE.Color('#d8cabd'), (n % 4) / 4)); });
    stones.receiveShadow = stones.castShadow = true; for (const m of [bulbs, stones]) { m.frustumCulled = false; this.scene.add(m); }
    // A golden fence around the summit, open where the path arrives
    const rail = new THREE.Group(); const posts = []; let last = 0; const end = along(LAST - 1); const gap = Math.atan2(end.x, end.z); for (let i = 0; i < 14; i++) { const a = gap + 0.62 + (i / 13) * (Math.PI * 2 - 1.24); if (Math.abs(near(a)) < 0.62) continue; const lamp = i % 3 === 0; const x = Math.sin(a) * 2.36; const z = Math.cos(a) * 2.36; last = posts.push(V(x, lamp ? 0.78 : 0.68, z)); A.part(rail, 'cyl', '#8a5526', [x, lamp ? 0.6 : 0.36, z], [0.075, lamp ? 1.2 : 0.72, 0.075], [0, 0, 0], A.WOOD); A.part(rail, 'cyl', '#ffc040', [x, 0.05, z], [0.13, 0.1, 0.13], [0, 0, 0], A.METAL); if (!lamp) A.part(rail, 'ball', '#ffc040', [x, 0.76, z], [0.1, 0.1, 0.1], [0, 0, 0], A.METAL); if (lamp) { A.part(rail, 'cyl', '#ffc040', [x, 1.2, z], [0.15, 0.08, 0.15], [0, 0, 0], A.METAL); A.part(rail, 'ball', '#ffdc7a', [x, 1.38, z], [0.2, 0.2, 0.2], [0, 0, 0], A.GLOW); halo(this, V(x, TOPS.main + TOP + 1.38, z), '#ffc04a', 2.4, 0.9); } }
    for (let i = 1; i < last; i++) { const [p, q] = [posts[i - 1], posts[i]]; if (p.distanceTo(q) > 1.6) continue; const m = p.clone().lerp(q, 0.5); m.y -= 0.24; A.part(rail, A.tube([p, m, q], 0.035, 10, 7), '#ffc040', [0, 0, 0], [1, 1, 1], [0, 0, 0], A.METAL); }
    const chain = A.bake(rail); chain.position.set(0, TOPS.main + TOP, 0); this.scene.add(chain); halo(this, V(0, TOPS.main + TOP + 5.2, -0.95), '#ffcf4a', 3); halo(this, V(0, TOPS.main + TOP + 2.5, 0.1), '#ffe0a0', 3); lightHalos(this);
    // Golden light under the one who plays
    this.spotlight = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3 })); this.spotlight.frustumCulled = false; this.glowOn(0); this.spotlight.visible = false; this.scene.add(this.spotlight);
  }
  // A line of light that runs along the edge of tile i, and a warm shine inside it.
  glowOn(i) {
    if (this.glowing === i) return; this.glowing = i; const S = 64; const rings = [[0, 1, 0.1], [0.6, 1, 0.22], [0.83, 1, 0.5], [0.845, 1.35, 1], [0.905, 1.35, 1], [0.92, 1, 0.5], [0.97, 1, 0.1]]; const pos = []; const col = []; const idx = []; const bow = (v) => Math.sign(v) * Math.abs(v) ** 0.36; const o = this.spot(LAST); const c = new THREE.Color('#ffd02e');
    rings.forEach(([k, b, alpha], j) => { for (let n = 0; n <= S; n++) { const a = (n / S) * Math.PI * 2; pos.push(...(i === LAST ? [o.x + Math.cos(a) * k * 0.95, o.y + 0.02, o.z + Math.sin(a) * k * 0.95] : beside(along(i, bow(Math.cos(a)) * LONG * k), bow(Math.sin(a)) * WIDE * k, TOP + 0.014))); col.push(c.r * b, c.g * b, c.b * b, alpha); if (j && n < S) { const q = j * (S + 1) + n; idx.push(q, q - S - 1, q + 1, q + 1, q - S - 1, q - S); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); this.spotlight.geometry.dispose(); this.spotlight.geometry = g; this.spotlight.material.side = THREE.DoubleSide;
  }
  // The golden stage at the top: two steps with round edges, a ring of stars in relief, a line of light. Returns what can be clicked.
  platform(g) {
    const body = new THREE.Mesh(A.turned([[0.001, TOP, 1], [1.62, TOP, 1], [1.66, TOP + 0.025, 1.15], [1.74, TOP + 0.025, 1.15], [1.78, TOP, 0.8], [2.2, TOP, 1], [2.24, TOP + 0.03, 1.15], [2.46, TOP + 0.03, 1.12], [2.54, TOP, 1.1], [2.58, TOP - 0.07, 1], [2.55, TOP - 0.16, 0.75], [2.5, TOP - 0.2, 0.6], [2.62, 0.02, 0.8], [2.72, -0.05, 1], [2.74, -0.14, 0.9], [2.66, -0.3, 0.6]], 72), new THREE.MeshStandardMaterial({ color: '#f5ab2c', vertexColors: true, roughness: 0.34, metalness: 0.62 })); body.castShadow = true; g.add(body);
    const d = new THREE.Group(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; const p = [Math.sin(a) * 1.99, TOP + 0.005, Math.cos(a) * 1.99]; if (i % 2) A.part(d, 'cyl', '#ffcf5a', p, [0.07, 0.04, 0.07], [0, 0, 0], A.METAL); else A.part(d, A.STAR, '#ffd468', p, [0.13, 0.13, 0.13], [-Math.PI / 2, 0, a], A.METAL); }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; A.part(d, 'ball', '#ffe2a0', [Math.sin(a) * 2.6, 0.06, Math.cos(a) * 2.6], [0.055, 0.055, 0.055], [0, 0, 0], A.GLOW); } A.part(d, new THREE.TorusGeometry(2.565, 0.022, 6, 80), '#ffd98a', [0, TOP - 0.09, 0], [1, 1, 1], [Math.PI / 2, 0, 0], A.GLOW); g.add(A.bake(d)); return body;
  }
  // One stone of the path: a rounded cushion that follows the bends.
  slab(i) {
    const S = 56; const rings = [[0, TOP], [0.55, TOP], [0.86, TOP], [0.915, TOP - 0.008], [0.955, TOP - 0.028], [0.984, TOP - 0.062], [0.998, TOP - 0.105], [1, TOP - 0.15], [0.985, 0.03], [0.95, -0.06]]; const pos = []; const idx = []; const bow = (v) => Math.sign(v) * Math.abs(v) ** 0.36;
    rings.forEach(([k, h], j) => { for (let n = 0; n <= S; n++) { const a = (n / S) * Math.PI * 2; pos.push(...beside(along(i, bow(Math.cos(a)) * LONG * k), bow(Math.sin(a)) * WIDE * k, h)); if (j && n < S) { const b = j * (S + 1) + n; idx.push(b, b - S - 1, b + 1, b + 1, b - S - 1, b - S); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.rings = rings.length; g.userData.size = S + 1; return g;
  }
  // The place for the number of a tile.
  patch(i) {
    const N = 10; const rows = [-0.06, 0.21, 0.48, 0.75, 1.02]; const half = 0.45; const pos = []; const uv = []; const idx = []; const M = rows.length;
    for (let k = 0; k <= N; k++) for (const [j, w] of rows.entries()) { pos.push(...beside(along(i, -half + (k / N) * half * 2), w, TOP + 0.008)); uv.push(k / N, 1 - j / (M - 1)); if (k < N && j < M - 1) { const a = k * M + j; idx.push(a, a + 1, a + M, a + 1, a + M + 1, a + M); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // Colours of a tile: a little lighter in the middle, darker down the side.
  paint(i, type) {
    const { body, face } = this.tiles[i]; this.tiles[i].type = type; const z = zoneOf(i); const main = new THREE.Color(z[type]); const lite = main.clone().lerp(new THREE.Color('#ffffff'), 0.3); const dark = main.clone().multiply(main).multiplyScalar(0.8); const c = new THREE.Color(); const col = []; const { rings, size } = body.geometry.userData;
    for (let j = 0; j < rings; j++) for (let n = 0; n < size; n++) { c.copy(main); if (j === 4 || j === 5) c.lerp(lite, 0.8); if (j > 6) c.lerp(dark, [0.45, 0.85, 1][j - 7]); col.push(c.r, c.g, c.b); }
    body.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); face.material.map?.dispose?.(); face.material.map = this.label({ ...TILES[i], type }); face.material.needsUpdate = true;
  }
  // Which tiles hide something. Known to everybody; what it is, is not.
  setMystery(list) { this.tiles.forEach((t, i) => { if (i === LAST) return; const type = list.includes(i) ? 'mystery' : 'plain'; if (type !== t.type) this.paint(i, type); }); }
  label(t) {
    const c = document.createElement('canvas'); c.width = 448; c.height = 212; const x = c.getContext('2d'); const z = zoneOf(t.i); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.fillStyle = x.strokeStyle = z.ink; x.lineWidth = 15;
    const text = (s, px, py, size) => { x.font = `700 ${size}px Comfortaa, sans-serif`; x.strokeText(s, px, py); x.fillText(s, px, py); };
    if (t.type === 'mystery') { text(String(t.i), 148, 122, 156); x.beginPath(); x.arc(352, 112, 64, 0, 7); x.fill(); x.fillStyle = x.strokeStyle = new THREE.Color(z.mystery).lerp(new THREE.Color('#ffffff'), 0.6).getStyle(); x.lineWidth = 9; text('?', 352, 122, 100); } else text(String(t.i || 'ΠΑΜΕ!'), 224, 122, t.i ? 160 : 104);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return tex;
  }
  deco(t, g) {
    const put = (o, s = 1, pos = [0, TOP, -0.55], turn = 0) => { o.scale.setScalar(s); o.position.set(...pos); o.rotation.y = turn; g.add(o); return o; };
    switch (t.type) {
      case 'catapult': return put(P.catapult(), 0.85, [0, TOP, -0.4], Math.PI / 2);
      case 'yeti': { const o = put(A.yeti(), 0.85, [0, TOP, -0.75]); this.tickers.push((dt, now) => { o.rotation.z = Math.sin(now * 2 + t.i) * 0.07; }); return o; }
      case 'bear': { const o = put(P.bear(), 0.9, [-0.1, TOP, -0.6]); this.tickers.push((dt, now) => { const k = 1 + Math.sin(now * 1.6) * 0.04; o.scale.set(0.9, 0.9 * k, 0.9); }); return o; }
      case 'penguins': { const o = new THREE.Group(); [[-0.5, 0.1], [0, -0.2], [0.5, 0.1]].forEach(([x, z]) => { const p = A.penguin(); p.position.set(x, 0, z); p.scale.setScalar(0.72); o.add(p); }); put(o, 1, [0, TOP, -0.6]); this.tickers.push((dt, now) => o.children.forEach((p, i) => { p.rotation.z = Math.sin(now * 4 + i * 2) * 0.13; })); return o; }
      case 'goat': { const o = put(P.goat(), 0.85, [-0.2, TOP, -0.65], Math.PI / 2); this.tickers.push((dt, now) => { if (!o.userData.busy) o.position.y = TOP + Math.max(0, Math.sin(now * 5 + t.i)) ** 6 * 0.3; }); return o; }
      case 'eagle': { const o = put(P.eagle(), 0.85, [0, TOP, -0.65]); this.tickers.push((dt, now) => { if (o.userData.busy) return; o.rotation.y = Math.sin(now * 0.8 + t.i) * 0.6; const f = (now + t.i) % 6; o.userData.flap(f > 5 ? -0.5 + Math.sin(f * 30) * 0.5 : -1.15); }); return o; }
      case 'spring': { const o = put(P.spring(), 0.95, [0, TOP, -0.6]); this.tickers.push((dt, now) => { if (!o.userData.busy) o.userData.set(0.5 + Math.max(0, Math.sin(now * 1.7 + t.i)) ** 8 * 0.25 * Math.abs(Math.sin(now * 14))); }); return o; }
      case 'ice': { const o = new THREE.Group(); for (let i = 0; i < 5; i++) C.part(o, 'cone', i % 2 ? '#bdf1ff' : '#7fd3ef', [-0.8 + i * 0.4, 0.3 + (i % 2) * 0.2, 0], [0.18, 0.7 + (i % 2) * 0.4, 0.18]); return put(A.bake(o), 1, [0, TOP, -0.75]); }
      case 'elephant': { const o = put(G.elephant(), 0.72, [0, TOP, -0.95]); return o; }
      case 'cannon': return put(G.cannon(), 0.85, [0, TOP, -0.95]);
      case 'seesaw': { const o = put(G.seesaw(), 0.82, [0, TOP, -0.4]); o.userData.tilt(0.3); o.userData.seal.visible = false; return o; } // the seal is on its way
      case 'ostrich': return put(G.ostrich(), 0.72, [0, TOP, -0.65]);
      default: return null;
    }
  }

  // ------------------------------------------------------------ characters
  makePawn(p, index, all = 6) {
    const def = CHARS[p.char]; const who = new Character(p.char); const { eyes } = who.def;
    const root = new THREE.Group(); const flip = new THREE.Group(); root.add(flip); flip.add(who.root);
    const ball = new THREE.Mesh(World.ball, C.mat('#ffffff')); ball.scale.setScalar(1.05); ball.position.y = 1; ball.visible = false; ball.castShadow = true; flip.add(ball);
    const cube = new THREE.Mesh(new RoundedBoxGeometry(2, 3, 1.9, 2, 0.2), new THREE.MeshStandardMaterial({ color: '#8fe3f7', transparent: true, opacity: 0.5, roughness: 0.1 })); cube.position.y = 1.45; cube.visible = false; root.add(cube);
    const hug = A.yeti(); hug.position.set(0, 0, -0.95); hug.scale.setScalar(1.45); hug.visible = false; root.add(hug);
    const cream = new THREE.Group(); [[0, 0.02, 0.46], [-0.32, 0.16, 0.24], [0.3, -0.18, 0.26], [0.24, 0.26, 0.2], [-0.2, -0.28, 0.2]].forEach(([x, y, r], i) => C.part(cream, 'ball', i % 2 ? '#ff9fc4' : '#fff3f7', [x, y, 0], [r, r, 0.2])); C.part(cream, 'ball', '#e5333f', [0.05, 0.1, 0.24], [0.13, 0.13, 0.13]); cream.position.set(0, eyes.y - 0.05, eyes.z + 0.2); cream.visible = false; who.body.add(cream);
    const tag = document.createElement('div'); tag.className = 'tag'; tag.style.setProperty('--c', def.color);
    const nm = document.createElement('b'); nm.textContent = p.name; tag.append(nm); this.tagsEl.append(tag);
    const an = (index / Math.max(6, all)) * Math.PI * 2;
    const pawn = { id: p.id, char: p.char, root, flip, who, ball, cube, hug, cream, tag, color: def.color, pos: 0, status: {}, offset: [Math.cos(an) * 0.6, Math.sin(an) * 0.42] };
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.2), World.blob ??= World.shade()); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; root.add(blob); pawn.blob = blob;
    this.scene.add(root); return pawn;
  }
  // Soft round shade under the feet, for devices that cannot afford the real one (AO).
  static shade() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(40,22,56,.62)'); g.addColorStop(1, 'rgba(40,22,56,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); }
  // What the character is doing now; with `ms` it goes back to resting afterwards.
  mood(pawn, name, ms = 0) { pawn.who.mood = name; clearTimeout(pawn.back); if (ms) pawn.back = setTimeout(() => this.rest(pawn), ms / this.speed); }
  unmask(pawn) { if (pawn.pie) pawn.pie.removeFromParent(); pawn.pie = null; }
  rest(pawn) { clearTimeout(pawn.back); const s = pawn.status; pawn.who.mood = s.hug ? 'squeeze' : s.frozen ? 'scared' : 'idle'; }
  spot(i, pawn) {
    const p = tilePos(i); const o = pawn?.offset || [0, 0]; if (i === LAST) return V(o[0], TOPS.main + TOP, 1.5 + o[1]);
    return V(...beside(p, 0.42 + o[1], TOP)).add(V(Math.cos(p.rot) * o[0], along(i, o[0] / STEP).y - p.y, -Math.sin(p.rot) * o[0])); // the path climbs, so whoever stands further on stands higher
  }
  reset(state) {
    this.drop(); this.fx.amount = { high: 1, medium: 0.75 }[this.level] || (this.level === 'low' ? 0.5 : 1);
    state.players.forEach((p, i) => this.pawns.set(p.id, this.makePawn(p, i, state.players.length)));
    this.cam.mode = 'follow'; this.sync(state);
  }
  drop() {
    this._director?.clear();
    for (const p of this.pawns.values()) { clearTimeout(p.back); this.scene.remove(p.root); this.free(p.root); p.tag.remove(); }
    this.pawns.clear(); this.conceal(); this.mark([]); this.hideDice(); this.cam.track = null; clearInterval(this.fireworksTimer); if (this.party) { danceMusic(false); this.party = null; this.cam.zoom = 1; } this.cam.aside = 0;
  }
  clear() { this.drop(); for (const b of this.bananas.values()) this.scene.remove(b); this.bananas.clear(); this.cam.mode = 'menu'; }
  // Puts everything exactly where the server says, without animation.
  sync(state) {
    this._director?.end();
    if (state.mystery) this.setMystery(state.mystery);
    for (const p of state.players) {
      const pawn = this.pawns.get(p.id); if (!pawn) continue;
      pawn.pos = p.pos; pawn.root.position.copy(this.spot(p.pos, pawn)); pawn.root.rotation.set(0, tilePos(p.pos).view, 0);
      pawn.flip.rotation.set(0, 0, 0); pawn.flip.position.set(0, 0, 0); pawn.flip.scale.setScalar(1); pawn.ball.visible = false; pawn.size = 1; this.unmask(pawn);
      pawn.status = { ...p.status }; this.applyStatus(pawn);
      pawn.who.flat = 1; if (pawn.who.mood !== 'cheer' && !this._director?.audience.busy.has(p.id)) this.rest(pawn);
    }
    for (const [i, m] of this.bananas) if (!state.bananas.includes(i)) { this.scene.remove(m); this.bananas.delete(i); }
    state.bananas.forEach((i) => this.addBanana(i));
    this.cam.focus = state.turn;
  }
  applyStatus(p) {
    const s = p.status; p.cube.visible = !!s.frozen; p.hug.visible = !!s.hug; p.cream.visible = !!s.cake;
  }
  addBanana(i) { if (this.bananas.has(i)) return; const b = P.banana(); b.scale.setScalar(1.3); b.position.copy(this.spot(i)); this.scene.add(b); this.bananas.set(i, b); }

  // ------------------------------------------------------------ time
  tween(ms, fn, curve = ease.io) {
    if (this.skip) { fn(1); return Promise.resolve(); }
    return new Promise((resolve) => { this.tweens.add({ t: 0, len: ms / 1000, fn, curve, resolve }); });
  }
  wait(ms) { return this.tween(ms, () => {}); }
  finishAll() { for (const w of [...this.tweens]) { this.tweens.delete(w); w.fn(w.curve(1)); w.resolve(); } }
  // How fast everything goes. The comedy scenes take their time.
  get speed() { return this.rate * (this._director?.scene ? 1 / SLOW : 1); }
  // gap: seconds since the last picture by the clock of the screen. It is steadier than our own clock, so nothing jerks.
  tick(gap) {
    const own = this.clock.getDelta(); const delta = gap ?? own; const real = Math.min(delta, 0.1); if (this.hold > 0) { this.hold -= real; if (this.hold <= 0) this.tempo = 1; } const tempo = this.speed * (this.tempo ?? 1); const dt = real * tempo; const now = this.clock.elapsedTime; // tempo: the short stop at a blow, slow motion
    this.adapt(delta);
    for (const w of [...this.tweens]) { w.t += Math.min(delta, 3) * tempo; const k = Math.min(1, w.t / w.len); w.fn(w.curve(k)); if (k >= 1) { this.tweens.delete(w); w.resolve(); } }
    for (const f of this.tickers) f(real, now);
    if (this.party) this.dance(dt); this._director?.tick(dt); Character.camera.copy(this.camera.position);
    for (const p of this.pawns.values()) {
      if (!p.status.frozen) p.who.update(dt, now);
      p.root.scale.setScalar(0.66 * (p.size ?? 1));
      if (p.blob) p.blob.visible = !this.post || this.level === 'low' ? this.spot(p.pos, p).distanceTo(p.root.position) < 0.4 : false;
      
    }
    this.marks.forEach((m) => { m.position.y = m.userData.y + Math.abs(Math.sin(now * 4)) * 0.4; m.rotation.y += dt * 2; });
    this._fx?.update(dt, this.camera, now);
    this.moveCamera(real, now); this.beat = !this.beat || this.calm > 40; this.sight(); this.placeTags(); const on = this.pawns.get(this.cam.focus);
    if (this.spotlight) { const show = !!on && this.cam.mode !== 'menu'; if (show) { this.spotlight.visible = this.spot(on.pos, on).distanceTo(on.root.position) < 0.5; this.glowOn(on.pos); this.spotlight.material.color.setScalar(0.92 + Math.sin(now * 4) * 0.12); } else this.spotlight.visible = false; }
    if (this.beat && this.renderer.shadowMap) { this.renderer.shadowMap.needsUpdate = true; if (this.crowd && !this.warming && this.sun?.castShadow) this.crowd.shadows(this.sun); } // shadows are drawn anew in every second picture: nobody sees it, and it costs half
    this.renderer.clear(); if (this.post) { this.renderer.getDrawingBufferSize(SIZE); this.post.size(SIZE.x, SIZE.y); this.post.render(this.scene, this.camera, this.cam.mode !== 'follow'); } else this.renderer.render(this.scene, this.camera);
    if (this.tray.visible) {
      this.sparkles.forEach((o, i) => o.scale.setScalar(0.75 + Math.sin(now * 3 + i * 2) * 0.3));
      const b = this.diceBox; this.renderer.setViewport(b.x, b.y, b.s, b.s); this.renderer.setScissor(b.x, b.y, b.s, b.s); this.renderer.setScissorTest(true);
      this.renderer.shadowMap.needsUpdate = true; this.renderer.clearDepth(); this.renderer.render(this.diceScene, this.diceCam);
      this.renderer.setScissorTest(false); this.renderer.setViewport(0, 0, innerWidth, innerHeight);
    }
  }
  // Who can be seen? Asked in the pictures without new shadows, so that every picture is about the same work. After a big step of the camera it is asked at once.
  sight() {
    const c = this.camera; const e = (this.seen ??= { at: V(0, 999, 0), way: new THREE.Quaternion() }); if (this.beat && !(this.calm > 40) && !this.warming && c.position.distanceToSquared(e.at) < 0.04 && Math.abs(c.quaternion.dot(e.way)) > 0.99998) return;
    e.at.copy(c.position); e.way.copy(c.quaternion); this.crowd?.update(c, this.warming, this.cam.mode === 'follow' && !!this.post?.useSoft);
  }
  // Changes the quality while the game runs. The number of small plants changes the next time the page opens.
  setLevel(name) {
    const q = QUALITY[name]; this.level = name; this.post?.setLevel(q); const s = this.sun?.shadow; if (s && s.mapSize.x !== q.shadow) { s.mapSize.set(q.shadow, q.shadow); s.map?.dispose(); s.map = null; } this.resize();
  }
  // Slow device: one level down, and in the end no shadows. Only if the players left the choice to the game. Very long frames are a throttled window, not a slow device.
  adapt(delta) {
    if (this.calm > 40) return; // slow on purpose
    this.slow = Math.max(0, (this.slow || 0) + (delta > (this.level === 'high' && !this.pace.steady ? 0.026 : 0.042) && delta < 0.25 ? 1 : -0.5));
    if (this.slow < 90 || !this.post || chosen.quality !== 'auto') return; this.slow = 0; const next = LEVELS[LEVELS.indexOf(this.level) + 1];
    if (next) this.setLevel(next); else { this.post?.free(); this.post = null; this.renderer.shadowMap.enabled = false; this.scene.traverse((o) => { if (o.material) [o.material].flat().forEach((m) => { m.needsUpdate = true; }); }); }
  }

  // ------------------------------------------------------------ camera
  resize() {
    const w = innerWidth; const h = innerHeight; const q = QUALITY[this.level]; this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, q.pixels, Math.sqrt(q.most / (w * h)))); this.renderer.setSize(w, h, false); this.pace.begin(`${this.level} ${w > 1.2 * 1920 ? 'big' : w > 1000 ? 'middle' : 'small'}`); this.fit();
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    const small = w < 760; this.diceBox = { x: small ? 4 : 14, y: small ? 62 : 14, s: small ? 215 : Math.min(390, h * 0.48) };
  }
  moveCamera(dt, now) {
    const c = this.cam; const tall = Math.max(1, 1.2 / this.camera.aspect); let az; let el; let dist; const target = V(); const pawn = this.pawns.get(c.focus); const shot = c.mode === 'follow' && !this.party ? this.shot : null; let cut = false;
    if (shot) { // the director chose the picture
      const q = shot.on.isVector3 ? shot.on : shot.on.isObject3D ? shot.on.getWorldPosition(target) : shot.on(); target.copy(q); const p = nearest(target); az = (target.y > TOPS.main - 1 && Math.hypot(target.x, target.z) < 3.2 ? 0 : p.view) + shot.az; el = shot.el + (p.kind === 'bridge' ? 0.12 : 0); dist = Math.max(shot.dist, inTunnel(p.s) ? 7 : 0) * Math.min(tall, 1.35); target.y += shot.up; cut = shot.cut; shot.cut = false; if (shot.glide) c.soft = 0.9;
    } else if (c.mode === 'menu') { az = now * 0.05; el = 0.2; dist = CAMERA.menu * Math.min(tall, 1.8); target.set(MIDDLE.x, 8, MIDDLE.z); } else if ((c.mode === 'all' || !pawn) && !c.track) {
      az = MIDDLE.a; el = 0.36; dist = CAMERA.all * Math.min(tall, 2.4); target.set(MIDDLE.x, 6.5, MIDDLE.z);
    } else {
      const p = c.track ? c.track.position : pawn.root.position; target.copy(p); az = p.y > TOPS.main - 1 && Math.hypot(p.x, p.z) < 3.2 ? 0 : nearest(p).view;
      if (c.ahead && !c.track) { const q = along(Math.min(LAST - 1, pawn.pos + c.ahead * (tall > 1.2 ? 0.36 : 0.45))); target.set(q.x, q.y, q.z); az = q.view; }
      el = CAMERA.tilt + (tilePos(THREE.MathUtils.clamp(Math.round(nearest(p).s), 0, LAST)).kind === 'bridge' ? CAMERA.bridge : 0); dist = c.ahead ? CAMERA.ahead * Math.min(tall, 2) : CAMERA.far * Math.min(tall, 1.55); target.y += 1.1; // the feet stay above the dice button
    }
    const k = cut ? 1 : 1 - Math.exp(-dt * (shot ? shot.fast : c.track ? 4 : 2.4)); this.stage = shot ? nearest(target).s : null; c.soft = cut ? 0 : Math.max(0, (c.soft || 0) - dt); // soft: it turns gently while it follows something around the mountain
    const v = (c.v ??= {}); if (cut || c.mode !== 'follow') for (const n in v) v[n] = 0; const lag = 1.25 / (shot ? shot.fast : c.track ? 4 : 2.4); const slow = c.soft > 0 ? Math.max(lag, 0.34) : lag; const go = (n, from, to, time) => (cut ? to : damp(v, n, from, to, time, dt));
    c.az = c.mode === 'menu' ? az : go('az', c.az, c.az + near(az - c.az), slow);
    c.el = go('el', c.el, el, slow); c.dist = go('dist', c.dist, dist, slow); for (const n of ['x', 'y', 'z']) c.target[n] = go(n, c.target[n], target[n], lag);
    // A straight line between two sides would cut through the mountain.
    if (c.mode === 'follow') { const g = groundAt(c.target.x, c.target.z); if (c.target.y < g + 0.6) c.target.y = g + 0.6; }
    if (!c.drag) { c.idle = (c.idle || 0) + dt; if (c.idle > 6 && c.mode === 'follow') { c.userAz *= 1 - k; c.userEl *= 1 - k; } } else c.idle = 0;
    if (c.aside && c.mode === 'follow') { const wide = this.camera.aspect > 1.15; const s = c.shown = (c.shown || 0) + (c.aside - (c.shown || 0)) * k; const r = Math.tan(this.camera.fov * Math.PI / 360) * c.dist * c.zoom * s; if (wide) { eye.set(Math.cos(c.az) * r * this.camera.aspect, 0, -Math.sin(c.az) * r * this.camera.aspect); } else eye.set(0, -r, 0); } else { c.shown = 0; eye.set(0, 0, 0); } // the winner stands beside the card, not behind it
    const a = c.az + c.userAz; const near_ = c.mode === 'menu' ? 0 : 1; const e = THREE.MathUtils.clamp(c.el + c.userEl + TUNED.tilt * 0.4 * near_, 0.1, 1.45); const d = c.dist * c.zoom * 2 ** (TUNED.far * 0.8 * near_); const lens = CAMERA.fov * 2 ** (TUNED.lens * 0.6 * near_); if (Math.abs(this.camera.fov - lens) > 0.01) { this.camera.fov = lens; this.camera.updateProjectionMatrix(); }
    this.camera.position.set(c.target.x + Math.sin(a) * Math.cos(e) * d, c.target.y + Math.sin(e) * d, c.target.z + Math.cos(a) * Math.cos(e) * d);
    const under = groundAt(this.camera.position.x, this.camera.position.z) + 2; c.lift = (c.lift || 0) + (Math.max(0, under - this.camera.position.y) - (c.lift || 0)) * Math.min(1, dt * 8); if (cut) c.lift = Math.max(0, under - this.camera.position.y); this.camera.position.y += c.lift; // never inside a mountain
    shine(this, c.mode === 'menu' ? SUNSET : ZONES.indexOf(zoneOf(Math.floor(nearest(c.track || !pawn ? c.target : pawn.root.position).s))), c.az, cut ? 9 : dt); // after a cut the light is there at once
    if (this.shake > 0) { this.shake -= dt; const a = anim.shake && anim.mode !== 'calm' ? 0.012 * Math.min(d, 14) : 0; this.camera.position.x += rnd(-a, a); this.camera.position.y += rnd(-a, a); }
    // On a tall screen the buttons cover the bottom, so the path is kept higher up.
    const low = c.mode === 'follow' ? (this.camera.aspect < 1 ? d * 0.1 : -d * CAMERA.up) : 0;
    this.camera.lookAt(c.target.x, c.target.y - low, c.target.z); this.camera.position.add(eye); this.camera.updateMatrixWorld();
  }
  input() {
    const el = this.canvas; const pts = new Map(); let moved = 0; let pinch = 0;
    el.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); moved = 0; this.cam.drag = true; pinch = 0; });
    el.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0]; const dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.cam.zoom = THREE.MathUtils.clamp(this.cam.zoom * (pinch / d), 0.4, 1.8); pinch = d; } else if (this.cam.mode !== 'menu') { this.cam.userAz -= dx * 0.006; this.cam.userEl = THREE.MathUtils.clamp(this.cam.userEl + dy * 0.004, -0.4, 0.9); }
    });
    const up = (e) => { const had = pts.delete(e.pointerId); this.cam.drag = pts.size > 0; pinch = 0; if (had && e.type === 'pointerup' && moved < 8 && this.onTile) { const i = this.tileAt(e.clientX, e.clientY); if (i !== null) this.onTile(i); } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.cam.zoom = THREE.MathUtils.clamp(this.cam.zoom * (1 + Math.sign(e.deltaY) * 0.1), 0.4, 1.8); }, { passive: false });
  }
  tileAt(x, y) {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), this.camera);
    const hit = ray.intersectObjects(this.tiles.map((t) => t.body), false)[0]; return hit ? hit.object.userData.tile : null;
  }
  // Arrows over the tiles the player may walk to.
  mark(list) {
    this.marks.forEach((m) => this.scene.remove(m)); this.tiles.forEach((t) => t.body.material.emissive.set('#000000')); this.cam.ahead = 0;
    this.marks = list.map((i) => { this.tiles[i].body.material.emissive.set('#c97a00'); const m = new THREE.Mesh(World.arrow, C.mat('#ffd23f', { emissive: '#ffb300', emissiveIntensity: 0.6 })); m.position.copy(this.spot(i)); m.userData.y = m.position.y + 2; m.rotation.x = Math.PI; this.scene.add(m); return m; });
  }

  // ------------------------------------------------------------ name tags
  placeTags() {
    for (const p of this.pawns.values()) {
      const v = p.root.position.clone(); v.y += p.who.def.tag || 2.35; const far = this.cam.mode === 'follow' && v.distanceTo(this.camera.position) > this.cam.dist * this.cam.zoom + 9; v.project(this.camera);
      const show = !far && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; p.tag.style.display = show ? '' : 'none';
      if (show) p.tag.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
      p.tag.style.zIndex = Math.round((1 - v.z) * 10000);
    }
  }

  // ------------------------------------------------------------ effects
  burst(at, o) { if (!this.skip) this.fx.burst(at, o); }
  at(id, h = 1) { return this.pawns.get(id).root.position.clone().add(V(0, h, 0)); }
  puff(p, n = 14) { this.burst(p, { n, colors: ['#ffffff', '#dfeaff'], geo: 'ball', fade: true, size: 0.28, speed: 3, g: 0.5, life: 0.9, grow: 0.4 }); }
  firework() {
    const a = rnd(-1.2, 1.2) + this.cam.az + Math.PI; const p = this.party ? fromPolar(rnd(22, 32), a, rnd(20, 32)) : fromPolar(rnd(4, 20), a, rnd(20, 30)); /* well behind the dancer */ const c = pick([['#ff5b6b', '#ffe066'], ['#6fe3ff', '#ffffff'], ['#8dff9a', '#ffe066'], ['#ff9ff0', '#b07cf0']]);
    if (this.skip) return; if (!this.party) sfx('bang');
    this.fx.sparkle(p, 46, c);
  }
  // Moves something from one place to another around the mountain, never through it.
  travel(obj, from, to, ms, high, extra, curve = ease.lin) {
    const p = polar(from); const q = polar(to); const da = near(q.a - p.a); let lift = high;
    const way = (k) => fromPolar(p.r + (q.r - p.r) * k + Math.sin(k * Math.PI) * (1 + Math.abs(da) * 2), p.a + da * k, 0, p.m);
    if (p.m === q.m) { for (let k = 0.1; k < 0.91; k += 0.04) { const g = way(k); lift = Math.max(lift, (groundAt(g.x, g.z) + TOP + 0.3 - p.y - (q.y - p.y) * k) / Math.sin(k * Math.PI)); } lift = Math.min(lift, high + 7); } // the whole arc goes higher, instead of a kink where it would touch the rock
    if (p.m !== q.m) for (let k = 0.08; k < 0.95; k += 0.04) lift = Math.max(lift, (groundAt(from.x + (to.x - from.x) * k, from.z + (to.z - from.z) * k) + 1.5 - from.y - (to.y - from.y) * k) / Math.sin(k * Math.PI)); // from one mountain to the other, over everything
    return this.tween(ms, (k) => {
      if (k === 1) obj.position.copy(to); else if (p.m !== q.m) { obj.position.lerpVectors(from, to, k); obj.position.y += Math.sin(k * Math.PI) * lift; } else { obj.position.copy(way(k)); obj.position.y = Math.max(p.y + (q.y - p.y) * k + Math.sin(k * Math.PI) * lift, groundAt(obj.position.x, obj.position.z) + TOP); }
      extra?.(k);
    }, curve);
  }
  async hop(pawn, to, ms, h) {
    const from = pawn.root.position.clone(); const goal = Math.atan2(to.x - from.x, to.z - from.z); const r0 = pawn.root.rotation.y;
    this.tween(ms * 0.4, (k) => { pawn.root.rotation.y = turnTo(r0, goal, k); });
    await this.tween(ms, (k) => { pawn.root.position.lerpVectors(from, to, k); pawn.root.position.y += Math.sin(k * Math.PI) * h; }, ease.lin);
  }

  // Walks tile by tile, everybody in their own way (gaits.js), a little turned to the camera so that the face shows.
  async stride(pawn, path) {
    const { who, root, char } = pawn; const { gait } = who; const ms = stepTime(char, path.length);
    for (const [i, tile] of path.entries()) {
      const from = root.position.clone(); const to = this.spot(tile, pawn); const last = i === path.length - 1; const goal = Math.atan2(to.x - from.x, to.z - from.z); const face = turnTo(goal, tilePos(tile).view, 0.34); const r0 = root.rotation.y; const beats = gait.beats(i, last); let b = 0;
      await this.tween(ms + (last ? BRAKE[char] || 0 : 0), (k) => {
        const q = gait.path(k, i, last, tile === LAST); const side = q.side || 0; root.position.lerpVectors(from, to, q.p); root.position.y += inTunnel(tile) ? Math.min(q.y, 0.45) : q.y; root.position.x += Math.cos(goal) * side; root.position.z -= Math.sin(goal) * side; root.rotation.y = turnTo(r0, face, Math.min(1, k / 0.35)); this.tumble(pawn, q.flip || 0); who.step = { k, i, last };
        while (b < beats.length && k >= beats[b][0]) { const [, sound, wobble, ground] = beats[b++]; if (this.skip) continue; sfx(sound); if (wobble) who.boing(wobble); if (ground) { this.burst(root.position, { n: 6, colors: ['#ffffff', '#dfeaff'], geo: 'ball', fade: true, size: 0.13, speed: 2.4, g: 0.5, life: 0.6, grow: 0.25, up: 0.4 }); if (ground === 'shake') this.shake = Math.max(this.shake || 0, 0.07); } }
      }, ease.lin);
      root.position.copy(to);
    }
    who.step = null; this.tumble(pawn, 0);
  }

  // Falls flat like a pancake, thinks about it, pops back up.
  async pancake(pawn) {
    if (!this.skip) sfx('splat'); this.puff(pawn.root.position, 14); this.shake = 0.25; pawn.who.mood = 'idle';
    await this.tween(90, (k) => { pawn.who.flat = 1 - k * 0.86; }); await this.wait(620);
    if (!this.skip) sfx('boing'); this.tween(130, (k) => { pawn.who.flat = 0.14 + k * 0.86; }); pawn.who.boing(9); await this.wait(330);
  }
  async move(e) {
    const pawn = this.pawns.get(e.p); const end = e.path.at(-1); this.cam.focus = e.p; this.cam.track = null; const loud = (n) => { if (!this.skip) sfx(n); }; const dir = this._director; const played = dir?.scene?.after && dir.scene.hit.id === e.p; if (!played) dir?.end();
    if (played) { await dir.finish(this.spot(end, pawn)); dir.end(); pawn.flip.rotation.set(0, 0, 0); pawn.flip.position.set(0, 0, 0); pawn.flip.scale.setScalar(1); pawn.root.position.copy(this.spot(end, pawn));
    } else if (e.mode === 'walk') {
      this.mood(pawn, 'run'); await this.stride(pawn, e.path);
    } else if (e.mode === 'roll') { // becomes a snowball that grows
      this.mood(pawn, 'fly'); await this.tween(300, (k) => { pawn.root.position.y += Math.sin(k * Math.PI) * 0.06; pawn.flip.rotation.z = Math.sin(k * Math.PI * 4) * 0.3; }); pawn.flip.rotation.z = 0;
      pawn.ball.visible = true; loud('slip'); let spin = 0; const n = e.path.length;
      for (const [j, i] of e.path.entries()) { await Promise.all([this.hop(pawn, this.spot(i, pawn), 250, 0.18), this.tween(250, (k) => { this.tumble(pawn, spin + k * 1.9); pawn.ball.scale.setScalar(0.75 + ((j + k) / n) * 0.6); }, ease.lin)]); spin += 1.9; }
      pawn.ball.visible = false; this.tumble(pawn, 0); this.burst(this.at(e.p, 0.7), { n: 30, geo: 'ball', size: 0.2, speed: 5 }); this.rest(pawn); loud('splat'); pawn.who.boing(-8); await this.wait(600);
    } else if (MOVE[e.mode]) await MOVE[e.mode](this, e, pawn, this.spot(end, pawn));
    else if (e.mode === 'eagle') { // "chicken!" … "yuck, not chicken"
      const { deco } = this.tiles[pawn.pos]; const bird = P.eagle(); bird.scale.setScalar(1.35); bird.position.copy(deco.getWorldPosition(V())); bird.rotation.y = tilePos(pawn.pos).view; deco.visible = false; this.scene.add(bird); let t = 0; const flap = (k, n, wide = 0.75) => { bird.userData.flap(Math.sin((t + k) * n) * wide); };
      const a = bird.position.clone(); const claw = () => pawn.root.position.clone().add(V(0, 1.75, 0)); await this.tween(650, (k) => { bird.position.lerpVectors(a, claw(), k); bird.position.y += Math.sin(k * Math.PI) * 1.4; flap(k, 30); }); loud('slap'); this.mood(pawn, 'fly'); pawn.who.boing(-6);
      const drop = this.spot(end, pawn); const high = drop.clone().add(V(0, 5, 0)); let last = pawn.root.position.clone(); let feather = 0;
      const hold = (k, n) => { bird.position.copy(claw()); const m = pawn.root.position; if (m.distanceTo(last) > 0.02) bird.rotation.y = turnTo(bird.rotation.y, Math.atan2(m.x - last.x, m.z - last.z), 0.15); pawn.root.rotation.y = bird.rotation.y; last = m.clone(); flap(k, n); pawn.flip.rotation.x = 0.5; pawn.flip.rotation.z = Math.sin(k * n * 0.5) * 0.25; if (k > feather) { feather += 0.12; this.burst(bird.position.clone().add(V(0, 1, 0)), { n: 2, colors: ['#7a4a2c', '#ffffff'], geo: 'flat', speed: 1.5, g: 1.2, life: 1.6, size: 0.2 }); } };
      await this.travel(pawn.root, pawn.root.position.clone(), high, 2300, 4, (k) => hold(k, 34)); loud('eagle'); await this.tween(900, (k) => { hold(k, 24); bird.rotation.x = Math.sin(k * 25) * 0.18; });
      const b = bird.position.clone(); const away = fromPolar(polar(b).r + 26, polar(b).a + 0.5, b.y + 12, polar(b).m); const go = Math.atan2(away.x - b.x, away.z - b.z); this.tween(1900, (k) => { bird.position.lerpVectors(b, away, k); bird.rotation.set(0, turnTo(bird.rotation.y, go, 0.15), 0); flap(k, 40); }, ease.in).then(() => { this.scene.remove(bird); deco.visible = true; });
      loud('slip'); const r = pawn.flip.rotation.z; await this.tween(520, (k) => { pawn.root.position.lerpVectors(high, drop, k); pawn.flip.rotation.set(0.5 * (1 - k), 0, r * (1 - k)); }, ease.in); await this.pancake(pawn);
    } else if (e.mode === 'spring') { // up into a cloud, down into a tree
      const { deco } = this.tiles[pawn.pos]; const { set } = deco.userData; const a = pawn.root.position.clone(); const top = a.clone().add(V(0, 7.5, 0)); const cloud = A.cloud(); const seen = tilePos(pawn.pos).view; cloud.rotation.y = seen; cloud.position.copy(top).add(V(0, 2.5, 0)); cloud.scale.setScalar(0.01); this.scene.add(cloud); this.tween(300, (k) => cloud.scale.setScalar(Math.max(0.01, k * 1.25)), ease.back);
      loud('boing'); this.mood(pawn, 'fly'); this.puff(a, 10); this.tween(160, (k) => set(0.15 + k * 1.9)).then(() => this.tween(900, (k) => set(2.05 - k * 1.55 + Math.sin(k * 30) * 0.3 * (1 - k)))).then(() => { deco.userData.busy = false; });
      await this.tween(620, (k) => { pawn.root.position.lerpVectors(a, top, k); this.tumble(pawn, k * Math.PI * 2); }, ease.out); this.tumble(pawn, 0); loud('slap'); this.shake = 0.35; this.burst(top.clone().add(V(0, 2, 0)), { n: 16, colors: ['#ffe066', '#ffffff'], glow: true, geo: 'ball', size: 0.13, speed: 5 }); 
      this.mood(pawn, 'scared'); await this.tween(620, (k) => { pawn.who.flat = 1 - Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.55; cloud.scale.set(1.25 + Math.sin(k * 18) * 0.12, 1.25 - Math.sin(k * 18) * 0.2, 1.25); }); pawn.who.flat = 1; this.puff(cloud.position, 10); this.scene.remove(cloud);
      const to = this.spot(end, pawn); const tree = P.tree(); tree.position.copy(to); tree.scale.setScalar(0.01); this.scene.add(tree); this.tween(500, (k) => tree.scale.setScalar(Math.max(0.01, k * 0.8)), ease.back); loud('whoosh'); this.mood(pawn, 'fly');
      const stuck = to.clone().add(V(0, 1.15, 0)); await this.travel(pawn.root, top, stuck, 1350, 0.6, (k) => this.tumble(pawn, k * Math.PI * 5)); loud('splat'); this.shake = 0.25; this.burst(stuck, { n: 26, colors: ['#2c7a56', '#ffffff', '#ff5b6b'], speed: 5, size: 0.16 }); // head first, legs in the air
      await this.tween(950, (k) => { this.tumble(pawn, Math.PI + Math.sin(k * 22) * 0.12); tree.rotation.z = Math.sin(k * 26) * 0.09; }); this.puff(to.clone().add(V(0, 0.8, 0)), 14); this.scene.remove(tree); loud('pop');
      await this.tween(260, (k) => { pawn.root.position.lerpVectors(stuck, to, k); this.tumble(pawn, Math.PI + k * Math.PI); }, ease.in); this.tumble(pawn, 0); await this.pancake(pawn);
    } else { // flying: catapult, goat, glove, rocket
      const ride = this.riding?.id === e.p ? this.riding : null; this.riding = null; let tree = null; const to = this.spot(end, pawn); const punch = e.mode === 'punch';
      if (ride) {
        tree = P.rocket(); tree.scale.setScalar(0.95); const pivot = new THREE.Group(); pivot.position.y = 0.75; tree.rotation.x = Math.PI / 2; tree.position.z = -1.1; pivot.add(tree); pawn.root.add(pivot); this.mood(pawn, 'sit'); pawn.flip.position.y = 0.55;
        pawn.root.rotation.y = tilePos(pawn.pos).rot + Math.PI / 2; // always sure that this is the way up
        for (let i = 0; i < 3; i++) { loud('fart'); this.burst(pawn.root.position.clone().add(V(0, 0.8, 0)), { n: 6, colors: ['#8d8798', '#c9c4d2'], geo: 'ball', fade: true, speed: 1.6, g: -0.5, size: 0.3 }); await this.tween(230, (k) => { pivot.rotation.x = Math.sin(k * Math.PI) * 0.2; }); }
        if (ride.bad) { const r = pawn.root.rotation.y; await this.tween(300, (k) => { pawn.root.rotation.y = r + Math.PI * k; }); }
        tree = pivot;
      } else if (!punch) { this.mood(pawn, 'scared'); await this.tween(420, (k) => { pawn.who.flat = 1 - k * 0.4; }); pawn.who.flat = 1; pawn.who.boing(10); }
      loud('whoosh'); if (!ride) this.mood(pawn, 'fly');
      await this.travel(pawn.root, pawn.root.position.clone(), to, 1850, punch ? 2.6 : 5.5, (k) => { if (!ride) this.tumble(pawn, k * Math.PI * (punch ? -6 : 4)); if (ride && Math.random() < 0.6) this.burst(pawn.root.position.clone().add(V(0, 0.7, 0)), { n: 2, colors: ['#ffb13d', '#ff5b3d', '#ffe066'], geo: 'ball', fade: true, size: 0.28, speed: 1.2, g: 0, life: 0.8 }); });
      if (tree) pawn.root.remove(tree); this.tumble(pawn, 0); await this.pancake(pawn);
    }
    pawn.pos = end; pawn.size = 1; this.unmask(pawn); const r0 = pawn.root.rotation.y; pawn.who.flat = 1; this.rest(pawn); this.tween(260, (k) => { pawn.root.rotation.y = turnTo(r0, tilePos(end).view, k); });
  }
  // Turns the character around its middle.
  tumble(p, a) { p.flip.rotation.x = a; p.flip.position.set(0, 1.1 - Math.cos(a) * 1.1, -Math.sin(a) * 1.1); }

  // The peel is on the tile. A scene that shows its own peel keeps this one out of sight.
  async peel(tile) { const x = this._director?.scene; const own = x?.peel; (this.layers ??= new Map()).set(tile, x?.p?.id); /* who laughs when somebody slips on it */ this.addBanana(tile); if (own) this.bananas.get(tile).visible = false; else await this.wait(500); }
  async slip(e) {
    const own = this._director?.scene; if (own?.peel && own.p.id === e.p) { const m = this.bananas.get(e.tile); if (m) this.scene.remove(m); this.bananas.delete(e.tile); return; } // the last step of the scene of the peel that came back
    if (SLIPS) { const pawn = this.pawns.get(e.p); this.cam.focus = e.p; const peel = this.bananas.get(e.tile); this.bananas.delete(e.tile); await this.act({ banana: SLIPS }, { ...e, kind: 'banana' }, { p: pawn, foe: this.closest(pawn), hit: pawn, peel, layer: this.pawns.get(this.layers?.get(e.tile)) }); if (peel) this.scene.remove(peel); return; }
    const p = this.pawns.get(e.p); const b = this.bananas.get(e.tile); this.bananas.delete(e.tile); this.mood(p, 'teeter'); if (!this.skip) sfx('slip');
    await this.wait(800);
    if (b) { const p0 = b.position.clone(); this.tween(900, (k) => { b.position.set(p0.x, p0.y + Math.sin(k * Math.PI) * 4, p0.z); b.rotation.x = k * 14; }).then(() => this.scene.remove(b)); }
    this.mood(p, 'fly'); await this.tween(550, (k) => { this.tumble(p, -k * Math.PI * 2); p.flip.position.y += Math.sin(k * Math.PI) * 1.6; }); this.tumble(p, 0);
  }
  // Hands an event over to the director. Whoever is moved by the rules afterwards finishes the scene in move().
  async act(table, e, who) { const dir = this.director; const x = await dir.begin(table, e.kind, e, { v: e.v || 0, ...who }); if (dir.scene !== x) return; if (e.dest === undefined || !x.after) { await dir.finish(); dir.end(); this.cam.focus = who.hit.id; } }
  // Somebody to play the other part when the rules name nobody.
  closest(pawn) { let best = null; let d = Infinity; for (const p of this.pawns.values()) { const q = Math.abs(p.pos - pawn.pos); if (p !== pawn && q < d) { d = q; best = p; } } return best; }
  status(e) {
    const p = this.pawns.get(e.p); if (this._director?.scene?.after) { if (e.on) p.status[e.status] = 1; else delete p.status[e.status]; return; } // the scene shows it itself if (e.on) p.status[e.status] = 1; else delete p.status[e.status];
    if (!this.skip) { if (e.status === 'frozen') sfx('freeze'); else if (e.on) sfx({ cake: 'splat', hug: 'boing' }[e.status]); }
    if (e.status === 'frozen' && !e.on) this.burst(this.at(e.p, 1), { n: 24, colors: ['#8fe3f7', '#d9f8ff'], speed: 5, size: 0.25 }); else if (e.on) this.puff(this.at(e.p, 1));
    this.applyStatus(p); this.rest(p); p.who.boing(-6);
  }
  // The character holds up what it found.
  async found(e) {
    this.cam.focus = e.p; const p = this.pawns.get(e.p); const { g } = this.tiles[p.pos]; if (!this.skip) sfx('tada'); this.mood(p, 'cheer', 1700);
    const m = THROWN[e.kind](); this.scene.add(m); const a = g.localToWorld(V(0, 1.2, -1.9));
    await this.tween(600, (k) => { const b = this.at(e.p, 2.9); m.position.lerpVectors(a, b, k); m.position.y += Math.sin(k * Math.PI) * 1.2; m.scale.setScalar(0.4 + k * 0.7); m.rotation.y = k * 7; }, ease.out);
    this.burst(m.position, { n: 22, colors: ['#ffe066', '#ff9ff0', '#6fe3ff'], speed: 4, glow: true, geo: 'ball', size: 0.1 }); await this.tween(1000, (k) => { m.rotation.y = 7 + k * 5; m.position.y += Math.sin(k * 12) * 0.012; }); this.scene.remove(m); this.free(m);
  }
  // The mountain rumbles, a hole opens in the cliff and something jumps out of it.
  async reveal(id, kind) {
    this.conceal(); const pawn = this.pawns.get(id); const i = pawn.pos; const { g } = this.tiles[i]; const at = tilePos(i); const [bx, , bz] = beside(at, -2.7); let hole = A.burrow();
    if (at.kind === 'bridge') { hole = new THREE.Group(); const c = A.cloud(); c.scale.setScalar(0.85); hole.add(c); hole.position.set(0, 0.45, -2.5); } else if (groundAt(bx, bz) - at.y < 1.3) { hole.position.set(0, 0.14, -1.6); hole.rotation.x = -1.35; } else { hole.position.set(0, 1.15, -2.05); hole.rotation.x = -0.45; } g.add(hole); // out of a cloud, the ground or the cliff
    const n = this.tickers.length; const o = kind ? this.deco({ type: kind, i }, g) : null; const moves = this.tickers.splice(n); this.tiles[i].deco = o; this.surprise = { i, g, hole, o, moves };
    if (!this.skip) {
      this.cam.focus = id; const mouth = g.localToWorld(V(0, 1.2, -1.7)); hole.scale.setScalar(0.01); const to = o?.position.clone(); const size = o?.scale.clone(); if (o) o.visible = false;
      sfx('rumble'); this.shake = 0.55; this.giggle = 2.4; this.mood(pawn, 'scared'); 
      this.burst(mouth, { n: 10, colors: ['#ffffff', '#8b84a8'], speed: 2.5, size: 0.16 }); await this.tween(560, (k) => { hole.scale.setScalar(Math.max(0.01, k)); hole.position.x = Math.sin(k * 40) * 0.05 * (1 - k); }, ease.back);
      sfx('pop'); this.burst(mouth, { n: 24, colors: ['#ffffff', '#dfeaff', '#8b84a8'], speed: 5, size: 0.2, geo: 'ball' });
      if (o) { o.visible = true; const from = V(0, 0.9, -2.1); await this.tween(480, (k) => { o.position.lerpVectors(from, to, k); o.position.y += Math.sin(k * Math.PI) * 1.2; o.scale.copy(size).multiplyScalar(0.2 + k * 0.8); }, ease.lin); this.tween(260, (k) => { const b = Math.sin(k * Math.PI) * 0.25; o.scale.set(size.x * (1 + b), size.y * (1 - b), size.z * (1 + b)); }); await this.wait(270); o.scale.copy(size); o.position.copy(to); }
    }
    this.tickers.push(...moves);
  }
  conceal() {
    const s = this.surprise; if (!s) return; this.surprise = null; this.tiles[s.i].deco = null; for (const f of s.moves) { const k = this.tickers.indexOf(f); if (k >= 0) this.tickers.splice(k, 1); }
    const all = [s.hole, s.o].filter(Boolean); const size = all.map((o) => o.scale.clone()); this.tween(380, (k) => all.forEach((o, n) => o.scale.copy(size[n]).multiplyScalar(Math.max(0.01, 1 - k)))).then(() => { s.g.remove(...all); all.forEach((o) => this.free(o)); });
  }
  async trap(e) {
    this.cam.focus = e.p; const pawn = this.pawns.get(e.p); const { deco: d } = this.tiles[pawn.pos]; const p = this.at(e.p, 0.4); const loud = (n) => { if (!this.skip) sfx(n); };
    if (TRAPS[e.kind]) { await this.act(TRAPS, e, { p: pawn, foe: null, hit: pawn, deco: d }); return; }
    this.mood(pawn, e.kind === 'bear' ? 'tiptoe' : 'scared');
    if (TRAP[e.kind]) { await TRAP[e.kind](this, e, pawn, d); return; }
    if (e.kind === 'eagle') { // looks up, wipes its glasses, sees lunch
      d.userData.busy = true; loud('eagle'); await this.tween(1500, (k) => { d.rotation.y = Math.sin(k * 14) * 0.25 * (1 - k); d.position.y = TOP + Math.abs(Math.sin(k * Math.PI * 4)) * 0.3; d.scale.setScalar(0.85 * (1 + k * 0.2)); d.userData.flap(-0.4 + Math.sin(k * 40) * 0.6); }); d.scale.setScalar(0.85); d.position.y = TOP; d.userData.busy = false; return;
    }
    if (e.kind === 'spring') {
      d.userData.busy = true; const a = pawn.root.position.clone(); const seat = () => d.localToWorld(V(0, d.userData.h + 0.12, 0)); const set = (h) => { d.userData.h = h; d.userData.set(h); }; set(0.5); const s0 = seat(); await this.tween(420, (k) => { pawn.root.position.lerpVectors(a, s0, k); pawn.root.position.y += Math.sin(k * Math.PI) * 0.8; });
      this.mood(pawn, 'teeter'); for (const [from, to] of [[0.5, 0.3], [0.3, 0.42], [0.42, 0.15]]) { loud('tick'); await this.tween(360, (k) => { set(from + (to - from) * k); pawn.root.position.copy(seat()); }); } return;
    }
    loud({ yeti: 'roar', ice: 'freeze', penguins: 'quack', goat: 'goat', catapult: 'slip' }[e.kind]); const s = d ? d.scale.x : 1;
    if (e.kind === 'yeti') { // "come here, you"
      const z = d.position.z; await this.tween(900, (k) => { d.scale.setScalar(s * (1 + Math.sin(k * Math.PI * 4) * 0.12)); d.rotation.x = Math.sin(k * Math.PI * 2) * 0.15; }); await this.tween(500, (k) => { d.position.z = z + k * 0.75; }); this.mood(pawn, 'squeeze'); loud('boing');
      await this.tween(1200, (k) => d.scale.set(s * (1 - Math.abs(Math.sin(k * 9.4)) * 0.12), s * (1 + Math.abs(Math.sin(k * 9.4)) * 0.12), s)); d.position.z = z; d.rotation.x = 0; d.scale.setScalar(s); return;
    }
    if (e.kind === 'catapult') {
      const { arm } = d.userData; const seat = d.localToWorld(V(0, 1.5, -1)); const a = pawn.root.position.clone(); this.mood(pawn, 'fly'); await this.tween(600, (k) => { pawn.root.position.lerpVectors(a, seat, k); pawn.root.position.y += Math.sin(k * Math.PI) * 1.2; }); this.mood(pawn, 'sit');
      for (let i = 0; i < 3; i++) { loud('tick'); await this.tween(330, (k) => { arm.rotation.x = -0.45 - Math.sin(k * Math.PI) * 0.09; }); } loud('boing'); this.tween(260, (k) => { arm.rotation.x = -0.45 + k * 1.7; }, ease.in).then(() => this.tween(1200, (k) => { arm.rotation.x = 1.25 - k * 1.7; })); await this.wait(180); return;
    }
    if (e.kind === 'goat') { // scrapes the ground, runs, headbutts
      d.userData.busy = true; const z = d.position.z; const r = d.rotation.y; await this.tween(1000, (k) => { d.rotation.y = r * (1 - Math.min(1, k * 2)); d.position.z = z - Math.abs(Math.sin(k * Math.PI * 3)) * 0.25; d.rotation.x = 0.15; }); await this.tween(260, (k) => { d.position.z = z + k * 0.85; d.rotation.x = 0.5 * k; }, ease.in); loud('slap'); this.shake = 0.4; pawn.who.boing(-9);
      this.tween(700, (k) => { d.position.z = z + 0.85 * (1 - k); d.rotation.x = 0.5 * (1 - k); d.rotation.y = r * k; }).then(() => { d.userData.busy = false; }); await this.wait(200); return;
    }
    if (e.kind === 'penguins') { const z = d.children.map((q) => q.position.clone()); await this.tween(900, (k) => d.children.forEach((q, i) => { q.position.y = Math.abs(Math.sin(k * 9.4 + i)) * 0.4; })); await this.tween(480, (k) => d.children.forEach((q, i) => { q.rotation.x = 1.4 * k; q.position.set(z[i].x * (1 - k * 0.6), 0.3 * k, z[i].z + k * 1.15); }), ease.in); loud('bang'); this.shake = 0.35; pawn.who.boing(-9); this.tween(700, (k) => d.children.forEach((q, i) => { q.rotation.x = 1.4 * (1 - k); q.position.lerpVectors(q.position.clone(), z[i], k); })); return; }
    await this.wait(1500);
  }
  // Wind-up, flight, and every second time a change of mind in mid-air.
  async item(e) {
    const pawn = this.pawns.get(e.p); this.cam.focus = e.p; const loud = (n) => { if (!this.skip) sfx(n); }; const at = () => this.at(e.p, 1.3); const table = e.backfire ? BACKFIRES : WEAPONS;
    if (table[e.kind]) { const foe = (e.kind === 'banana' || e.kind === 'rocket' ? null : this.pawns.get(e.target)) || this.closest(pawn); await this.act(table, e, { p: pawn, foe, hit: e.backfire || e.kind === 'rocket' || e.kind === 'banana' ? pawn : foe, back: e.backfire }); return; }
    if (e.kind === 'rocket') { this.riding = { id: e.p, bad: e.backfire }; this.mood(pawn, 'cheer'); loud('chaos'); await this.wait(1100); return; }
    if (e.kind === 'banana') { this.mood(pawn, 'smug'); loud('chaos'); await this.wait(1300); return; }
    const aim = this.pawns.get(e.target); const m = e.kind === 'glove' ? P.gift('#1f6fe0') : e.kind === 'clown' ? G.clownBox() : THROWN[e.kind](); this.scene.add(m); const path = e.kind === 'bigball' || e.kind === 'penguin';
    const r0 = pawn.root.rotation.y; const d = aim.root.position; const face = Math.atan2(d.x - pawn.root.position.x, d.z - pawn.root.position.z); this.tween(350, (k) => { pawn.root.rotation.y = turnTo(r0, face, k); });
    loud('chaos'); this.mood(pawn, 'windup'); await this.tween(1050, (k) => { const h = this.at(e.p, 1.9); m.position.copy(h).add(V(Math.sin(k * 20) * 0.5, Math.cos(k * 20) * 0.5, 0)); m.scale.setScalar(1.1 + Math.sin(k * 20) * 0.1); m.rotation.z = -k * 20; });
    this.mood(pawn, 'throw', 900); loud('whoosh'); this.cam.track = m; m.rotation.set(0, 0, 0);
    const hit = e.backfire ? pawn : aim; const fear = () => this.mood(hit, 'scared');
    if (path) {
      const big = e.kind === 'bigball'; const list = []; const go = (a, b) => { for (let i = a; i !== b;) { i += Math.sign(b - a); list.push(i); } };
      list.push(e.from); if (e.backfire) { const far = big ? Math.max(0, e.from - 4) : Math.min(LAST - 1, e.from + 4); go(e.from, far); list.push(far); go(far, e.from); fear(); } else { go(e.from, e.to); if (!big) fear(); }
      if (!big) m.rotation.order = 'YXZ'; if (big) loud('rumble');
      await this.tween(e.backfire ? 2600 : 2300, (k) => { const f = k * (list.length - 1); const a = this.spot(list[Math.floor(f)]); const b = this.spot(list[Math.min(list.length - 1, Math.ceil(f))]); m.position.lerpVectors(a, b, f % 1); if (big) { const s = 2 + k * 3.2; m.scale.setScalar(s); m.position.y += s * 0.3; m.rotation.x = k * 26; } else { m.position.y += 0.35 + Math.abs(Math.sin(k * 25)) * 0.12; m.rotation.set(Math.PI / 2.2, a.distanceTo(b) > 0.01 ? Math.atan2(b.x - a.x, b.z - a.z) : m.rotation.y, Math.sin(k * 30) * 0.3); } }, ease.io);
    } else {
      const from = m.position.clone(); const to = d.clone().add(V(0, 1.25, 0));
      if (e.backfire) {
        // Flies half way, stops, thinks, and comes home.
        const p = polar(from); const q = polar(to); const da = THREE.MathUtils.clamp(near(q.a - p.a), -0.5, 0.5); const mid = p.m === q.m ? fromPolar(p.r + 1.6, p.a + (Math.abs(da) < 0.15 ? 0.3 : da), p.y + 1.6, p.m) : from.clone().lerp(to, 5 / Math.max(5, from.distanceTo(to))).add(V(0, 1.6, 0));
        await this.travel(m, from, mid, 800, 1.2, (k) => { m.rotation.x = k * 10; }); loud('goat');
        await this.tween(900, (k) => { m.rotation.x = 10 + Math.sin(k * 25) * 0.3; m.position.y = mid.y + Math.sin(k * 12) * 0.12; m.scale.setScalar(1.1 + k * 0.6); }); fear(); loud('whoosh'); await this.travel(m, mid, at(), 520, 0.5, (k) => { m.rotation.x = 10 - k * 14; }, ease.in);
      } else if (e.kind === 'slipper') { // misses, stops, takes the corner
        const p = polar(from); const q = polar(to); const past = fromPolar(q.r + 0.6, q.a + Math.sign(near(q.a - p.a) || 1) * 0.3, q.y + 1.5, q.m); m.scale.setScalar(1.7); await this.travel(m, from, past, 1250, 3, (k) => { m.rotation.set(0, k * 22, 0); });
        loud('tick'); await this.tween(650, (k) => { m.rotation.set(0.6 * k, 22 + Math.sin(k * 20) * 0.4, 0); m.scale.setScalar(1.7 + k * 0.8); }); fear(); loud('whoosh'); await this.tween(330, (k) => { m.position.lerpVectors(past, to, k); m.rotation.y = 22 + k * 9; }, ease.in);
      } else { fear(); await this.travel(m, from, to, 1650, 4.2, (k) => { if (e.kind === 'pizza') m.rotation.set(0.35, k * 24, 0); else m.rotation.x = k * 16; }); }
      this.cam.track = null; this.cam.focus = hit.id;
      if (HIT[e.kind]) await HIT[e.kind](this, e, hit, m);
      if (e.kind === 'cracker') { m.position.copy(hit.root.position).add(V(0, 0.4, 0)).add(V(Math.sin(this.cam.az), 0, Math.cos(this.cam.az))); m.rotation.set(0, 0, 0.2); for (let i = 0; i < 4; i++) { loud('tick'); this.burst(m.position.clone().add(V(0, 0.7, 0)), { n: 4, colors: ['#ffe066'], glow: true, size: 0.08, speed: 2 }); await this.tween(260, (k) => m.scale.setScalar(1.2 + Math.sin(k * Math.PI) * 0.25)); } }
      if (e.kind === 'glove') { // "a present? for me?"
        const up = this.spot(Math.min(LAST - 1, hit.pos + 1)).sub(this.spot(hit.pos)).setY(0); if (up.length() < 0.1) up.set(1, 0, 0); up.normalize(); const g = hit.root.position.clone().addScaledVector(up, 1.9); m.position.copy(g); m.rotation.set(0, Math.atan2(up.x, up.z), 0); m.scale.setScalar(1.1); loud('pop'); this.mood(hit, 'idle'); hit.root.rotation.y = Math.atan2(up.x, up.z); 
        await this.tween(800, (k) => m.scale.set(1.1 + Math.sin(k * 30) * 0.08, 1.1 - Math.sin(k * 30) * 0.08, 1.1)); const arm = new THREE.Group(); const f = P.fist(); const w = A.wire(); arm.add(f, w); arm.position.copy(g).add(V(0, 0.9, 0)); arm.rotation.y = Math.atan2(-up.x, -up.z); this.scene.add(arm); const reach = (l) => { f.position.z = l; w.scale.z = Math.max(0.01, l - 0.3); }; f.scale.setScalar(1.35);
        loud('boing'); await this.tween(130, (k) => reach(k * 1.5), ease.in); m.position.copy(hit.root.position).add(V(0, 1, 0)); m.visible = false; const box = P.gift('#1f6fe0'); box.position.copy(g); box.rotation.copy(m.rotation); this.scene.add(box); this.shake = 0.5; this.tween(900, (k) => reach(1.5 + Math.sin(k * 24) * 0.35 * (1 - k))).then(() => { this.puff(g, 8); this.scene.remove(arm, box); });
      }
    }
    this.scene.remove(m); this.cam.track = null; this.cam.focus = hit.id; const boom = e.kind === 'cracker';
    loud(boom ? 'bang' : e.kind === 'pizza' ? 'whoosh' : ['glove', 'slipper', 'clown'].includes(e.kind) ? 'slap' : 'splat'); if (boom || e.kind === 'bigball') this.shake = 0.7; hit.who.boing(-9);
    this.burst(m.position, boom ? { n: 60, colors: ['#ffe066', '#ff5b6b', '#ff9d2e'], speed: 9, glow: true, geo: 'ball', size: 0.22 } : { n: 26, colors: e.kind === 'cake' ? ['#fff3f7', '#ff8fb8'] : e.kind === 'pizza' ? ['#ffd35c', '#d8382f'] : ['glove', 'slipper', 'clown'].includes(e.kind) ? ['#ffe066', '#ffffff'] : ['#ffffff'], speed: 5, geo: 'ball', size: 0.19 });
    if (!e.backfire) this.mood(pawn, 'cheer', 1500); await this.wait(350);
  }

  // ------------------------------------------------------------ dice: on their own little tray in the corner
  diceTable() {
    this.diceScene = new THREE.Scene(); this.diceScene.environment = this.scene.environment; this.diceScene.environmentIntensity = 0.45; this.diceCam = new THREE.PerspectiveCamera(38, 1, 0.1, 100); this.diceCam.position.set(0, 9.1, 9.1); this.diceCam.lookAt(0, -0.8, -0.2);
    this.diceScene.add(new THREE.HemisphereLight('#f1eaff', '#a07a90', 0.45)); const l = new THREE.DirectionalLight('#ffe9c8', 2); l.position.set(3.5, 9, 2.5); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 1, far: 24 }); l.shadow.radius = 5; l.shadow.normalBias = 0.03; const cold = new THREE.DirectionalLight('#6f8cff', 1.5); cold.position.set(-8, 2.5, 1); this.diceScene.add(l, cold);
    this.tray = new THREE.Group(); this.tray.visible = false; this.diceScene.add(this.tray);
    const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m.isMaterial ? m : new THREE.MeshPhysicalMaterial(m)); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; this.tray.add(o); return o; }; const flat = -Math.PI / 2;
    // A golden rim, felt with a seam, light under the rim, a purple foot with three stars.
    const gold = new THREE.MeshPhysicalMaterial({ color: '#f3b548', roughness: 0.27, metalness: 0.82 }); const purple = { color: '#54155f', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15 };
    add(new THREE.CylinderGeometry(2.86, 2.98, 1.4, 72), purple, 0, -0.72); add(new THREE.TorusGeometry(2.99, 0.09, 10, 80), { ...purple, color: '#7a2a8a' }, 0, -1.28).rotation.x = flat; add(new THREE.TorusGeometry(2.76, 0.29, 18, 90), gold, 0, 0.06).rotation.x = flat;
    const glow = add(new THREE.TorusGeometry(2.47, 0.045, 8, 90), new THREE.MeshBasicMaterial({ color: '#ffe05a' }), 0, 0.05); glow.rotation.x = flat; glow.castShadow = false; add(new THREE.CircleGeometry(2.5, 72), { map: this.felt(), roughness: 0.95 }).rotation.x = flat;
    const star = (n, r, q, depth) => solidShape((s) => { for (let i = 0; i <= n * 2; i++) { const a = (i * Math.PI) / n; const k = i % 2 ? r * q : r; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * k, Math.cos(a) * k); } }, depth, depth); for (const [a, r] of [[-0.27, 0.2], [0, 0.36], [0.27, 0.2]]) { const o = add(star(5, r, 0.5, 0.045), gold, Math.sin(a) * 2.94, -0.73, Math.cos(a) * 2.94); o.rotation.set(-0.08, a, 0, 'YXZ'); }
    // It stands in the snow, between fir trees and mushrooms.
    const snow = new THREE.MeshStandardMaterial({ color: '#e4dcf6', roughness: 0.9 }); const BALL = new THREE.SphereGeometry(1, 48, 24); const heap = (x, y, z, a, b, c) => add(BALL, snow, x, y, z).scale.set(a, b, c); heap(0, -1.95, -0.1, 4.2, 0.72, 4.1); for (let i = 0; i < 11; i++) { const a = i * 0.571 + 0.2; heap(Math.sin(a) * 3.4, -1.62, Math.cos(a) * 3.4 - 0.1, 0.85 + (i % 3) * 0.12, 0.42 + (i % 2) * 0.14, 0.75); }
    for (const [make, x, z, k] of [[A.fir, -3.35, -1.9, 0.92], [A.fir, -1.9, -3.2, 0.8], [A.fir, -0.55, -3.7, 0.55], [A.fir, 0.75, -3.75, 0.5], [A.fir, 2, -3.2, 0.78], [A.fir, 3.4, -2, 0.95], [A.fir, 3.75, 0.75, 0.5], [A.fir, -3.35, 2.15, 0.45], [A.fir, 3.1, 2.5, 0.5], [A.mushroom, -3.75, -0.2, 0.85], [A.mushroom, -2.55, -2.35, 0.7], [A.mushroom, 3.6, -0.6, 1.15]]) { const o = make(); o.position.set(x * 0.97, -1.32, z); o.rotation.y = x * 3; o.scale.setScalar(k); this.tray.add(o); }
    const bulb = new THREE.MeshBasicMaterial({ color: '#ffd76a' }); for (let i = 0; i < 9; i++) { const k = i / 8; const o = add(World.ball, bulb, -3.3 + k * 6.6, 0.75 - Math.abs(Math.sin(k * Math.PI * 2)) * 0.4, -2.6 - Math.sin(k * Math.PI) * 0.7); o.scale.setScalar(0.075); o.castShadow = false; }
    this.sparkles = [-1.15, 1.15].map((x) => { const o = add(star(4, 0.34, 0.2, 0.02), new THREE.MeshBasicMaterial({ color: '#ffe25a' }), x, 1, -2.75); o.castShadow = false; o.quaternion.copy(this.diceCam.quaternion); return o; });
    this.dieMeshes = [['#f3dfc0', '#24104f'], ['#6a1cb4', '#f7e6c8']].map(([c, p]) => this.glossyDie(c, p)); this.dieMeshes.forEach((m) => this.tray.add(m));
  }
  // Orange felt with a seam along the edge.
  felt() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#e8992f'; x.fillRect(0, 0, 512, 512); x.lineWidth = 1.2;
    for (let i = 0; i < 5200; i++) { const u = rnd(0, 512); const v = rnd(0, 512); const a = rnd(0, 6.3); x.strokeStyle = i % 2 ? 'rgb(255 205 120 / .28)' : 'rgb(140 70 10 / .2)'; x.beginPath(); x.arc(u, v, rnd(2, 5), a, a + 1.6); x.stroke(); }
    const s = x.createRadialGradient(256, 256, 120, 256, 256, 256); s.addColorStop(0, 'rgb(120 50 0 / 0)'); s.addColorStop(0.86, 'rgb(120 50 0 / .12)'); s.addColorStop(1, 'rgb(255 225 90 / .75)'); x.fillStyle = s; x.fillRect(0, 0, 512, 512); x.lineWidth = 3; x.setLineDash([9, 5]); x.strokeStyle = '#fbe3b4'; x.beginPath(); x.arc(256, 256, 236, 0, 7); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  // Rounded and glossy: one cream with purple dots, one purple with cream dots.
  glossyDie(color, pip) {
    const at = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
    const faces = [2, 5, 1, 6, 3, 4].map((n) => {
      const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = color; x.fillRect(0, 0, 256, 256); x.fillStyle = pip;
      for (const [a, b] of at[n]) { const [u, v] = [128 + a * 56, 128 + b * 56]; x.beginPath(); x.arc(u, v, 28, 0, 7); x.fill(); const s = x.createLinearGradient(u, v - 28, u, v + 28); s.addColorStop(0, 'rgb(20 5 40 / .45)'); s.addColorStop(0.45, 'rgb(20 5 40 / 0)'); s.addColorStop(1, 'rgb(255 255 255 / .28)'); x.fillStyle = s; x.fill(); x.fillStyle = pip; } // pressed in a little
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
    });
    const m = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.5, 1.5, 6, 0.32), faces); m.castShadow = true; return m;
  }
  hideDice() { if (this.tray?.visible && !this.skip) this.tween(260, (k) => this.tray.scale.setScalar(Math.max(0.01, 1 - k))).then(() => { this.tray.visible = false; }); else if (this.tray) this.tray.visible = false; }
  async dice(e, landed) {
    this.cam.focus = e.p; if (this.skip) return; const p = this.pawns.get(e.p); this.mood(p, 'windup');
    this.tray.visible = true; this.dieMeshes.forEach((m, i) => { m.visible = false; m.userData.on = i < e.dice.length; }); await this.tween(380, (k) => this.tray.scale.setScalar(Math.max(0.01, k)), ease.back); this.mood(p, 'throw', 700); sfx('dice');
    await Promise.all(e.dice.map((v, i) => {
      const m = this.dieMeshes[i]; m.visible = true; const to = V((i - (e.dice.length - 1) / 2) * 1.95, 0.73, rnd(0.1, 0.65)); const start = V(-3 + i, 3.4, 3.4); const q1 = C.dieRotation(v, rnd(-0.3, 0.3)); const axis = V(rnd(0.4, 1), rnd(-0.4, 0.4), rnd(-1, -0.4)).normalize(); const spins = (3 + i) * Math.PI * 2; const q = new THREE.Quaternion();
      return this.tween(1350 + i * 250, (k) => { m.position.lerpVectors(start, to, k); m.position.y = to.y + Math.abs(Math.cos(k * k * Math.PI * 3.5)) * (1 - k) ** 1.4 * 2.7; q.setFromAxisAngle(axis, (1 - k) * spins); m.quaternion.copy(q).multiply(q1); }, ease.out);
    }));
    landed?.(); sfx('pop'); await this.tween(650, (k) => this.dieMeshes.forEach((m) => { if (m.userData.on) m.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.12); })); this.rest(p);
  }

  // One step of the dance (dances.js)
  dance(dt) {
    const { pawn, base } = this.party; const { who, root, flip } = pawn; const heard = beatNow(); const b = (this.party.b = heard === null ? this.party.b + dt * TEMPO : Math.max(this.party.b, heard)); who.beat = b; const q = who.dance.move(b);
    root.position.copy(base); root.position.x += q.side || 0; root.rotation.y = tilePos(pawn.pos).view; this.tumble(pawn, q.flip || 0); flip.rotation.y = q.turn || 0; flip.position.y += q.y || 0;
    const n = Math.floor(b); if (n === this.party.n) return; this.party.n = n; if (this.skip || document.hidden) return; who.boing(-2.4);
    if (n % 4 === 0) this.burst(this.at(pawn.id, 2.6), { n: 16, colors: ['#f2545b', '#ffd23f', '#4cc173', '#5ec8f2', '#f57fc0'], speed: 4, g: 6, life: 1.8, size: 0.09, geo: 'flat' });
  }
  async podium(order) {
    this.cam.mode = 'follow'; this.cam.focus = order[0]; this.cam.track = null; this.cam.ahead = 0; this.cam.userAz = this.cam.userEl = 0; const winner = this.pawns.get(order[0]); const top = winner.pos >= LAST; this.party = { pawn: winner, base: top ? V(0, TOPS.main + TOP, 1.15) : winner.root.position.clone(), b: 0, n: -1 }; danceMusic(true); this.cam.zoom = 0.5; this.cam.aside = 0.42;
    this.pawns.forEach((p) => { if (p.id === order[0]) this.mood(p, 'cheer'); else this.rest(p); }); clearInterval(this.fireworksTimer); this.fireworksTimer = setInterval(() => { if (!document.hidden) this.firework(); }, 650);
    const { party } = this; for (let i = 0; i < 5 && this.party === party; i++) { this.burst(this.at(order[0], 2.4), { n: 36, colors: ['#f2545b', '#ffd23f', '#4cc173', '#5ec8f2', '#f57fc0'], speed: 7, g: 7, life: 2, size: 0.18, geo: 'flat' }); await this.wait(750); }
  }

  // Small pictures of our own traps and weapons, for the tiles and the menus.
  drawIcons(more = {}, views = {}, size = 160) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(size, size); const out = {}; r.toneMapping = THREE.NeutralToneMapping;
    const scene = new THREE.Scene(); scene.environment = studio(r); scene.environmentIntensity = 0.5; scene.add(new THREE.HemisphereLight('#ffffff', '#8f86b8', 1)); const sun = new THREE.DirectionalLight('#fff4e6', 2.1); sun.position.set(-3, 5, 4); scene.add(sun); const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
    const kept = this.tickers.length; const trap = (type) => this.deco({ type, i: 0 }, new THREE.Group());
    const list = { ...THROWN, summit: A.clockTower, elephant: G.elephant, cannon: () => G.cannon(true), seesaw: G.seesaw, ostrich: G.ostrich }; for (const k of ['catapult', 'eagle', 'spring', 'yeti', 'ice', 'bear', 'penguins', 'goat']) list[k] = () => trap(k);
    list.bigball = () => { const g = new THREE.Group(); C.part(g, 'ball', '#ffffff', [0, 0, 0], [1, 1, 1]); C.part(g, 'ball', '#27304d', [0.95, -0.85, 0.5], [0.16, 0.2, 0.16]); return g; };
    Object.assign(list, more); const from = { ...views, elephant: [0.9, 0.2, 1], cannon: [1, 0.3, 0.7], ostrich: [0.8, 0.15, 1], pizza: [0.2, 1, 1], clown: [0.5, 0.2, 1], catapult: [0.2, 0.5, 1], banana: [0.3, 0.9, 1], summit: [0.35, 0.1, 1], slipper: [1, 0.9, 0.9], glove: [0.5, 0.2, 1], spring: [0.3, 0.35, 1], goat: [0.2, 0.2, 1] };
    for (const [k, make] of Object.entries(list)) {
      const o = make(); scene.add(o); o.updateMatrixWorld(true); const s = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere()); const d = V(...(from[k] || [0.35, 0.3, 1])).normalize();
      cam.position.copy(s.center).addScaledVector(d, s.radius * 4.1); cam.lookAt(s.center); r.render(scene, cam); const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(r.domElement, 0, 0, size, size); out[k] = c; scene.remove(o);
    }
    this.tickers.length = kept; r.dispose(); r.forceContextLoss(); return out;
  }
  portraits() {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(260, 260); r.toneMapping = THREE.NeutralToneMapping;
    const scene = new THREE.Scene(); scene.environment = studio(r); scene.environmentIntensity = 0.45; scene.add(new THREE.HemisphereLight('#f4eeff', '#a08c98', 0.8)); const sun = new THREE.DirectionalLight('#fff0dc', 2); sun.position.set(-2, 3, 4); scene.add(sun);
    const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50); cam.position.set(1, 1.95, 6.9); cam.lookAt(0, 1.52, 0); const out = {};
    for (const [k, face] of Object.keys(CHARS).flatMap((q) => [[q, ''], [q, 'biglaugh'], [q, 'gasp']])) { const c = new Character(k); c.t = 1; c.blink = 9; for (let i = 0; i < 30; i++) c.update(0.02, 0); if (face) { c.mood = face; for (let i = 0; i < 28; i++) c.update(0.02, 0); } scene.add(c.root); cam.position.set(1, 1.95, 6.9).multiplyScalar(c.def.far || 1); cam.lookAt(0, c.def.look || 1.52, 0); r.render(scene, cam); out[k + ({ biglaugh: ':laugh', gasp: ':wow' }[face] || '')] = r.domElement.toDataURL('image/png'); scene.remove(c.root); }
    r.dispose(); r.forceContextLoss(); return out;
  }
}
World.box = new THREE.BoxGeometry(1, 1, 1);
World.ball = new THREE.SphereGeometry(1, 18, 14);
World.dot = new THREE.SphereGeometry(1, 9, 7);
World.arrow = new THREE.ConeGeometry(0.42, 0.95, 4);
