// Trees, plants, stones and houses are drawn in crowds. Here every single one is asked: can anybody see you?
// Those outside the picture or behind a mountain are left out, those far away get a simpler shape. The place, size and look of everything stays the same.
import * as THREE from 'three';
import { MAIN, VOLCANO, heightOf } from './shared/path.js';
import { EFFECTS, TUNED } from './settings.js';

const FAR = 36; // from this distance on the simple shape is enough
const CELL = 0.035; // smallest detail of the simple shape, about two dots of the screen at that distance
const HAZE = 0.09; // smallest detail inside the soft distance, where everything is blurred anyway
const SHADOW = 3; // things just outside the picture stay: their shadow may fall into it

const BIG = 0.8; // in the soft distance only bigger things still throw a shadow
const TOUCH = 5; // what stands on a mountain or in an opening of it is not hidden by the rock right next to it

// How thick each mountain is for sure at every height, all the way round.
const STEP_Y = 0.25; const core = [MAIN, VOLCANO].map((m) => {
  const n = Math.ceil((m.Y0 + m.H) / STEP_Y); const list = new Float32Array(n).fill(99);
  for (let k = 0; k < 72; k++) { const a = (k / 72) * Math.PI * 2; let r = m.R0 + 1; for (let i = 0; i < n; i++) { while (r > 0 && heightOf(m, r, a) < (i + 1) * STEP_Y) r -= 0.1; list[i] = Math.min(list[i], r - 0.7); } }
  return { x: m.x, z: m.z, R: m.R0, list };
});
// Does a mountain stand between the eye and this point?
function hidden(e, x, y, z) {
  const dx = x - e.x; const dy = y - e.y; const dz = z - e.z; const A = dx * dx + dz * dz; if (A < 1e-6) return false; const end = 1 - TOUCH / Math.sqrt(A + dy * dy); if (end <= 0) return false;
  for (const m of core) {
    const ox = e.x - m.x; const oz = e.z - m.z; const B = ox * dx + oz * dz; const D = B * B - A * (ox * ox + oz * oz - m.R * m.R); if (D <= 0) continue; const s = Math.sqrt(D); const from = Math.max(0, (-B - s) / A); const to = Math.min(end, (-B + s) / A); if (to <= from) continue;
    for (let k = 0; k <= 12; k++) { const t = from + ((to - from) * k) / 12; const h = e.y + dy * t; if (h < 0) continue; const i = Math.floor(h / STEP_Y); if (i >= m.list.length) continue; const r = m.list[i]; if (r > 0 && (ox + dx * t) ** 2 + (oz + dz * t) ** 2 < r * r) return true; }
  }
  return false;
}

// The same shape with fewer corners: corners that lie in the same small box become one.
function simple(g, cell) {
  const p = g.attributes.position; const n = p.count; const src = g.index ? g.index.array : null; const total = src ? src.length : n; const names = Object.keys(g.attributes); const boxes = new Map(); const boxOf = new Int32Array(n); const sum = [];
  for (let i = 0; i < n; i++) { const k = `${Math.round(p.getX(i) / cell)},${Math.round(p.getY(i) / cell)},${Math.round(p.getZ(i) / cell)}`; let b = boxes.get(k); if (b === undefined) { boxes.set(k, b = sum.length); sum.push([0, 0, 0, 0]); } boxOf[i] = b; const s = sum[b]; s[0] += p.getX(i); s[1] += p.getY(i); s[2] += p.getZ(i); s[3]++; }
  const nor = g.attributes.normal; const col = g.attributes.color; const corners = new Map(); const first = []; const to = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = `${boxOf[i]}|${nor ? [nor.getX(i), nor.getY(i), nor.getZ(i)].map((v) => Math.round(v * 1.2)) : ''}|${col ? [col.getX(i), col.getY(i), col.getZ(i)].map((v) => Math.round(v * 8)) : ''}`; let c = corners.get(k); if (c === undefined) { corners.set(k, c = first.length); first.push(i); } to[i] = c; }
  const idx = []; for (let i = 0; i < total; i += 3) { const [a, b, c] = src ? [src[i], src[i + 1], src[i + 2]] : [i, i + 1, i + 2]; if (boxOf[a] !== boxOf[b] && boxOf[b] !== boxOf[c] && boxOf[a] !== boxOf[c]) idx.push(to[a], to[b], to[c]); }
  if (idx.length > total * 0.75 || !idx.length) return null; const out = new THREE.BufferGeometry();
  for (const name of names) { const q = g.attributes[name]; const s = q.itemSize; const list = new Float32Array(first.length * s); first.forEach((i, j) => { for (let c = 0; c < s; c++) list[j * s + c] = q.getComponent(i, c); if (name === 'position') { const b = sum[boxOf[i]]; for (let c = 0; c < 3; c++) list[j * 3 + c] = b[c] / b[3]; } }); out.setAttribute(name, new THREE.BufferAttribute(list, s)); }
  out.setIndex(idx); return out;
}

// Shapes are shared by many things, so every simple one is made once. Lamps and windows are left alone: their light shows through the blur.
const made = new Map(); const shines = (m) => m.isMeshBasicMaterial || ['glow', 'pane'].includes(m.userData?.kind);
function lighter(m, scale, cell) {
  const g = m.geometry; const tris = (g.index?.count || g.attributes.position.count) / 3; if (tris < 100 || Array.isArray(m.material) || g.groups.length > 1 || g.morphAttributes.position || !g.attributes.normal || m.material.map || shines(m.material)) return null; // pictures, numbers and lamps stay exact
  const c = cell / Math.max(0.2, scale); const key = g.uuid + c.toFixed(3); if (!made.has(key)) made.set(key, simple(g, c)); return made.get(key);
}
// From where on is the picture so soft that nobody can see small things? In the view of everything there is no blur.
const hazeFrom = (soft) => { if (!soft) return Infinity; const d = EFFECTS.distance; if (d.amount * (1 + TUNED.blur) < 0.8) return Infinity; return Math.max(FAR + 2, (d.from + (d.to - d.from) * 0.8) * (1 - Math.max(0, TUNED.blur) * 0.65)); };

const M = new THREE.Matrix4(); const F = new THREE.Frustum(); const V = new THREE.Vector3(); const SIDE = new THREE.Vector3(); const BALL = new THREE.Sphere(); const W = new THREE.Matrix4(); const L = new THREE.Frustum();
export class Crowd {
  constructor(scene) {
    this.list = []; this.last = new THREE.Matrix4(); const found = []; this.turn = 0; this.haze = Infinity;
    scene.traverse((o) => { if (o.isInstancedMesh && o.frustumCulled && o.visible && o.count > 1 && o.parent === scene && !Object.keys(o.geometry.attributes).some((k) => o.geometry.attributes[k].isInstancedBufferAttribute)) found.push(o); });
    for (const m of found) {
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); m.updateMatrixWorld(); const q = { m, n: m.count, at: new Float32Array(m.count * 4), version: -1, shown: [[], [], []] }; this.place(q);
      let mean = 0; for (let i = 0; i < q.n; i++) mean += q.at[i * 4 + 3]; mean /= q.n * (m.geometry.boundingSphere.radius || 1);
      const mid = lighter(m, mean, CELL);
      q.twins = [m.geometry, mid, lighter(m, mean, HAZE) || mid || m.geometry].map((g, k) => { if (!g) return null; const t = new THREE.InstancedMesh(g, m.material, q.n); t.castShadow = m.castShadow && (k < 2 || mean * m.geometry.boundingSphere.radius > BIG); t.userData.casts = t.castShadow; t.receiveShadow = m.receiveShadow; t.renderOrder = m.renderOrder; t.frustumCulled = false; t.count = 0; t.visible = false; if (m.instanceColor) t.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(q.n * 3), 3); scene.add(t); return t; });
      m.visible = false; this.list.push(q); // the first one only keeps the places from now on
    }
    // Everything else that is part of the landscape: animals, the train, skaters, lanterns. They move, so they are asked again and again.
    this.loose = []; const own = new Set(this.list.flatMap((q) => [q.m, ...q.twins])); scene.traverse((o) => {
      if (!o.isMesh || own.has(o) || !o.frustumCulled || (o.isInstancedMesh && o.count > 1)) return; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() > 9) return; // not the mountains
      o.updateWorldMatrix(true, false); if (o.isInstancedMesh) { o.getMatrixAt(0, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld); const s = M.getMaxScaleOnAxis(); const tile = !!o.parent?.children.some((c) => c.material?.map); const mid = s > 0.01 && !tile ? lighter(o, s, CELL) : null; // the tiles of the way stay as they are
      this.loose.push({ o, keep: tile || s * g.boundingSphere.radius > BIG, full: g, shapes: [g, mid || g, (s > 0.01 && !tile && lighter(o, s, HAZE)) || mid || g], casts: o.castShadow, at: 0 });
    });
  }
  place(q) { const { m } = q; const b = m.geometry.boundingSphere; for (let i = 0; i < q.n; i++) { m.getMatrixAt(i, M); V.copy(b.center).applyMatrix4(M); q.at.set([V.x, V.y, V.z, b.radius * M.getMaxScaleOnAxis()], i * 4); } }
  // Before new shadows are drawn: a crowd of which nothing stands in the light of the sharp shadows need not be asked. The picture stays exactly the same.
  shadows(light) {
    const cam = light.shadow.camera; light.updateMatrixWorld(); light.target.updateMatrixWorld(); light.shadow.updateMatrices(light); L.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const q of this.list) q.twins.forEach((t, k) => { if (!t?.userData.casts || !t.visible) return; t.castShadow = q.shown[k].some((i) => { BALL.center.fromArray(q.at, i * 4); BALL.radius = q.at[i * 4 + 3] + 0.1; return L.intersectsSphere(BALL); }); });
  }
  // One separate thing: is it in sight, and how far away?
  ask(q, e) {
    const { o } = q; const b = q.full.boundingSphere; if (o.isInstancedMesh) { o.getMatrixAt(0, W); W.premultiply(o.matrixWorld); } else W.copy(o.matrixWorld); V.copy(b.center).applyMatrix4(W); const r = b.radius * W.getMaxScaleOnAxis(); BALL.center.copy(V); BALL.radius = r + (q.casts ? SHADOW : 0.6);
    const d = V.distanceTo(e); const out = !F.intersectsSphere(BALL) || (r < 4 && hidden(e, V.x, V.y + r, V.z) && hidden(e, V.x + SIDE.x * r, V.y, V.z + SIDE.z * r) && hidden(e, V.x - SIDE.x * r, V.y, V.z - SIDE.z * r)); this.dress(q, d > this.haze ? 2 : d > FAR ? 1 : 0, !out);
  }
  dress(q, k, seen) { const { o } = q; if (seen) o.layers.set(0); else o.layers.set(7); if (q.at !== k && q.shapes.includes(o.geometry)) { q.at = k; o.geometry = q.shapes[k]; o.castShadow = q.casts && (k < 2 || q.keep); } }
  // all: everything is shown once, in every shape, behind the loading picture, so that nothing has to be sent to the graphics card later.
  update(camera, all = false, soft = false) {
    if (all) { this.pass = ((this.pass ?? 2) + 1) % 3; for (const q of this.loose) this.dress(q, this.pass, true); this.last.elements.fill(0); for (const q of this.list) q.twins.forEach((t, k) => { if (!t) return; q.shown[k] = []; t.instanceMatrix.array.set(q.m.instanceMatrix.array); if (t.instanceColor) { t.instanceColor.array.set(q.m.instanceColor.array); t.instanceColor.needsUpdate = true; } t.instanceMatrix.needsUpdate = true; t.count = q.n; t.visible = true; q.version = -1; }); return; }
    const haze = hazeFrom(soft); const other = Math.abs(haze - this.haze) > 0.5 || (haze === Infinity) !== (this.haze === Infinity); if (other) { this.haze = haze; this.last.elements.fill(0); }
    camera.updateMatrixWorld(); M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); let still = true; for (let i = 0; i < 16 && still; i++) still = Math.abs(M.elements[i] - this.last.elements[i]) < 1e-3; if (!still) { this.last.copy(M); F.setFromProjectionMatrix(M); SIDE.setFromMatrixColumn(camera.matrixWorld, 0); } const e = camera.position;
    if (!still || other) this.loose.forEach((q) => this.ask(q, e)); else { this.turn = (this.turn + 1) % 3; for (let i = this.turn; i < this.loose.length; i += 3) this.ask(this.loose[i], e); }
    for (const q of this.list) {
      const moved = q.version !== q.m.instanceMatrix.version; if (still && !moved) continue; if (moved) { q.version = q.m.instanceMatrix.version; this.place(q); }
      const now = [[], [], []]; const h2 = this.haze ** 2;
      for (let i = 0; i < q.n; i++) {
        const x = q.at[i * 4]; const y = q.at[i * 4 + 1]; const z = q.at[i * 4 + 2]; const r = q.at[i * 4 + 3]; BALL.center.set(x, y, z); BALL.radius = r + (q.m.castShadow ? SHADOW : 0.6); if (!F.intersectsSphere(BALL)) continue;
        if (r < 4 && hidden(e, x, y + r, z) && hidden(e, x + SIDE.x * r, y, z + SIDE.z * r) && hidden(e, x - SIDE.x * r, y, z - SIDE.z * r)) continue;
        const d = (x - e.x) ** 2 + (y - e.y) ** 2 + (z - e.z) ** 2; now[d > h2 ? 2 : q.twins[1] && d > FAR * FAR ? 1 : 0].push(i);
      }
      now.forEach((l, k) => { const t = q.twins[k]; if (!t) return; const old = q.shown[k]; if (!moved && l.length === old.length && l.every((v, j) => v === old[j])) return; q.shown[k] = l; l.forEach((i, j) => { t.instanceMatrix.array.set(q.m.instanceMatrix.array.subarray(i * 16, i * 16 + 16), j * 16); if (t.instanceColor) t.instanceColor.array.set(q.m.instanceColor.array.subarray(i * 3, i * 3 + 3), j * 3); }); t.count = l.length; t.visible = l.length > 0; t.instanceMatrix.needsUpdate = true; if (t.instanceColor) t.instanceColor.needsUpdate = true; });
    }
  }
}
