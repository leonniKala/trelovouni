// ParticleManager: everything small that flies about. One instanced mesh per shape, made once; nothing is created while the game runs.
import * as THREE from 'three';
import { STAR } from './face.js';
const PI = Math.PI; const S = Math.sin; const C = Math.cos; const rnd = (a, b) => a + Math.random() * (b - a);
const lathe = (pts, n = 10) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const solid = (draw, depth = 0.3) => { const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1, curveSegments: 8 }); g.translate(0, 0, -depth / 2); return g; };
const merge = (list) => { const pos = []; const nor = []; for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; };
const ball = (r, x = 0, y = 0, z = 0) => new THREE.SphereGeometry(r, 10, 7).translate(x, y, z);
const SHAPES = {
  ball: () => new THREE.SphereGeometry(1, 9, 7), box: () => new THREE.BoxGeometry(1, 1, 1), flat: () => new THREE.BoxGeometry(1, 0.12, 0.62),
  spark: () => new THREE.SphereGeometry(1, 8, 6),
  cloud: () => merge([ball(0.8), ball(0.55, 0.62, 0.1), ball(0.5, -0.6, 0.16, 0.1), ball(0.5, 0.05, 0.55), ball(0.42, 0.1, -0.35, 0.45)]),
  star: () => STAR, drop: () => lathe([[0, -1], [0.55, -0.8], [0.72, -0.4], [0.5, 0.1], [0.18, 0.6], [0, 1]]), leaf: () => solid((s) => { s.moveTo(0, -1); s.quadraticCurveTo(0.8, -0.2, 0, 1); s.quadraticCurveTo(-0.8, -0.2, 0, -1); }, 0.03),
  ring: () => new THREE.TorusGeometry(1, 0.09, 7, 30), line: () => new THREE.BoxGeometry(0.07, 0.07, 1), streamer: () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => new THREE.Vector3(C(i * 1.3) * 0.4, (i / 12 - 0.5) * 3, S(i * 1.3) * 0.4))), 40, 0.11, 4),
  ask: () => merge([new THREE.TorusGeometry(0.42, 0.16, 7, 18, PI * 1.25).rotateZ(-PI * 0.42).translate(0, 0.55, 0), new THREE.CylinderGeometry(0.16, 0.16, 0.5, 8).translate(0, -0.12, 0), ball(0.2, 0, -0.75)]), bang: () => merge([new THREE.CylinderGeometry(0.27, 0.13, 1.15, 10).translate(0, 0.35, 0), ball(0.2, 0, -0.65)]),
  spiral: () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 26 }, (_, i) => { const a = i * 0.55; const r = 0.08 + (i / 25) * 0.9; return new THREE.Vector3(C(a) * r, S(a) * r, 0); })), 60, 0.1, 5),
};
const MOST = { spark: 320, ball: 260, box: 160, flat: 200, cloud: 120, star: 60, drop: 80, leaf: 60, ring: 12, line: 60, streamer: 40, ask: 8, bang: 8, spiral: 10 };
const GLOW = { ring: 1, line: 1 }; const FACING = { ask: 1, bang: 1, spiral: 1, star: 1 };
const M = new THREE.Matrix4(); const Q = new THREE.Quaternion(); const E = new THREE.Euler(); const P = new THREE.Vector3(); const Z = new THREE.Vector3(); const K = new THREE.Color(); const FWD = new THREE.Vector3(0, 0, 1);

export class Particles {
  constructor(scene) { this.scene = scene; this.pools = {}; this.amount = 1; this.live = 0; }
  pool(shape) {
    return (this.pools[shape] ??= (() => {
      const n = MOST[shape]; const mat = shape === 'spark' ? new THREE.MeshBasicMaterial({ color: '#ffffff' }) : GLOW[shape] ? new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false }) : new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, emissive: '#ffffff', emissiveIntensity: 0.1 });
      const mesh = new THREE.InstancedMesh(SHAPES[shape](), mat, n); mesh.setColorAt(0, K.set('#ffffff')); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.castShadow = false; mesh.count = 0; mesh.visible = false; this.scene.add(mesh);
      const all = Array.from({ length: n }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Color(), r: new THREE.Vector3(), w: new THREE.Vector3(), to: null, life: 0, max: 1, size: 1, g: 0, drag: 0, grow: 0, sway: 0, stretch: 1 })); return { mesh, all, next: 0, facing: !!FACING[shape] };
    })());
  }
  // One piece of every shape, for the first picture behind the loading screen.
  warm() { for (const k of Object.keys(SHAPES)) { const q = this.one(k); q.p.set(0, 5, 0); q.c.set('#ffffff'); q.size = 0.01; q.life = q.max = 1; } }
  one(shape) { const p = this.pool(shape); const q = p.all[p.next]; p.next = (p.next + 1) % p.all.length; q.on = true; q.drag = q.grow = q.sway = q.g = 0; q.stretch = 1; q.to = null; q.v.set(0, 0, 0); q.r.set(0, 0, 0); q.w.set(0, 0, 0); return q; }
  // The old way of asking: n pieces from one point.
  burst(at, { n = 14, colors = ['#ffffff'], speed = 4, g = 9, life = 1, size = 0.13, geo = 'box', fade = false, grow = 0, up = 1, drag = 0, sway = 0, glow = false } = {}) {
    const shape = fade ? 'cloud' : glow ? 'spark' : geo; const many = Math.max(1, Math.round(n * this.amount));
    for (let i = 0; i < many; i++) { const q = this.one(shape); q.c.set(colors[i % colors.length]); q.size = size * rnd(0.6, 1.4) * (fade ? 0.62 : 1); q.p.copy(at); const a = rnd(0, 6.3); q.v.set(C(a) * speed * rnd(0.2, 1), speed * rnd(0.4, 1.1) * up, S(a) * speed * rnd(0.2, 1)); q.g = g; q.life = q.max = life * rnd(0.6, 1); q.grow = grow; q.drag = drag; q.sway = sway; q.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); q.w.set(rnd(-6, 6), rnd(-6, 6), rnd(-3, 3)); }
  }
  // One firework: a ball of sparks.
  sparkle(at, n, colors) { for (let i = 0; i < n; i++) { const q = this.one('spark'); q.p.copy(at); q.c.set(colors[i % colors.length]); q.v.randomDirection().multiplyScalar(rnd(6, 8)); q.g = 4; q.size = 0.24; q.life = q.max = rnd(1.1, 1.8); } }
  // A rubber ring that jumps outwards where something hits.
  ring(at, size = 1.2, color = '#fff4c4', facing = null) { const q = this.one('ring'); q.p.copy(at); q.c.set(color); q.size = 0.15; q.grow = size * 5; q.life = q.max = 0.28; if (facing) q.to = facing.clone(); }
  // ? or ! or a spiral over a head.
  sign(shape, at, color = '#ffd23f', size = 0.24, life = 0.9) { const q = this.one(shape); q.p.copy(at); q.c.set(color); q.size = size; q.v.set(0, 0.55, 0); q.life = q.max = life; if (shape === 'spiral') q.w.set(0, 0, 9); }
  // Lines behind something fast.
  line(at, v, color = '#ffffff', len = 0.9) { const q = this.one('line'); q.p.copy(at); q.p.x += rnd(-0.35, 0.35); q.p.y += rnd(-0.35, 0.35); q.p.z += rnd(-0.35, 0.35); q.c.set(color); q.size = 1; q.stretch = len; q.to = v.clone().normalize(); q.life = q.max = 0.22; }
  drop(at, v, color = '#7fd4ff', size = 0.07) { const q = this.one('drop'); q.p.copy(at); q.v.copy(v); q.c.set(color); q.size = size; q.g = 7; q.life = q.max = 0.65; }
  update(dt, camera, now) {
    let live = 0;
    for (const name in this.pools) {
      const { mesh, all, facing } = this.pools[name]; let n = 0;
      for (const q of all) {
        if (!q.on) continue; q.life -= dt; if (q.life <= 0) { q.on = false; continue; }
        q.v.y -= q.g * dt; if (q.drag) q.v.multiplyScalar(Math.max(0, 1 - q.drag * dt)); q.p.addScaledVector(q.v, dt); q.r.addScaledVector(q.w, dt); if (q.sway) { q.p.x += S(now * 3 + q.max * 40) * q.sway * dt; q.p.z += C(now * 2.6 + q.max * 30) * q.sway * dt; }
        const k = q.life / q.max; const born = Math.min(1, (1 - k) * q.max * 14); const s = (q.size + q.grow * (1 - k) * q.max) * born * Math.min(1, k * 2.6);
        if (q.to) { Q.setFromUnitVectors(FWD, q.to); Z.set(s, s, name === 'line' ? s * q.stretch : s); } else if (name === 'ring' && camera) { Q.copy(camera.quaternion); Z.setScalar(s); } else if (facing && camera) { Q.copy(camera.quaternion); E.set(0, name === 'star' ? S(q.r.y) * 0.8 : 0, name === 'ask' || name === 'bang' ? S(now * 14) * 0.18 : q.r.z); Q.multiply(QE.setFromEuler(E)); Z.setScalar(s); } else { E.set(q.r.x, q.r.y, q.r.z); Q.setFromEuler(E); if (name === 'drop') Q.identity(); Z.setScalar(s); }
        M.compose(P.copy(q.p), Q, Z); mesh.setMatrixAt(n, M); mesh.setColorAt(n, q.c); n++;
      }
      if (n || mesh.count) { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; } live += n;
    }
    this.live = live;
  }
  clear() { for (const n in this.pools) for (const q of this.pools[n].all) q.on = false; }
}
const QE = new THREE.Quaternion();
