// EnvironmentReactionController: the clock of world.react (what the mountains and the animals watch) and everything that grows near a blow.
// world.thump: a point where something heavy came down. Plants round it bounce, trees drop snow or leaves. Nothing that carries a tile ever moves.
import * as THREE from 'three';
import { VOLCANO } from '../shared/path.js';
const { sin: S, PI } = Math; const O = new THREE.Object3D(); O.rotation.order = 'YXZ'; const FAR = 5.5; const MOST = 36; const LONG = 1.1;

export function friend(world, kind, at, far = 12) { const f = { kind, at, far, kick: 0 }; (world.friends ??= []).push(f); return f; }

export function nature(world) {
  let moving = []; let t = 0;
  const put = (q, k) => { const { p, s = 1, turn = 0, tilt = 0, flat = 1 } = q.item; const b = k < 1 ? S(k * 21) * (1 - k) * q.power : 0; O.position.copy(p); O.scale.set(s * (1 - b * 0.35), s * flat * (1 + b), s * (1 - b * 0.35)); O.rotation.set(tilt + S(k * 17 + turn) * (k < 1 ? 0.12 * (1 - k) * q.power : 0), turn, 0); O.updateMatrix(); q.m.setMatrixAt(q.i, O.matrix); q.m.instanceMatrix.needsUpdate = true; };
  world.tickers.push((dt) => {
    const r = world.react; if (r) { r.t += dt; if (r.t > r.len) world.react = null; } for (const f of world.friends || []) if (f.kick > 0) f.kick = Math.max(0, f.kick - dt * 0.45);
    if (world.thump) {
      const at = world.thump; world.thump = null; moving.forEach((q) => put(q, 1)); moving = []; t = 0; const seen = new Set();
      for (const { m, list } of world.scene.userData.plants || []) { if (moving.length >= MOST) break; if (m.boundingSphere && m.boundingSphere.distanceToPoint(at) > FAR) continue; for (let i = 0; i < list.length && moving.length < MOST; i++) { const d = list[i].p.distanceTo(at); if (d < FAR) { moving.push({ m, i, item: list[i], power: 0.3 * (1 - d / FAR) + 0.08 }); if (seen.size < 4) seen.add(list[i].p); } } }
      const wild = Math.hypot(at.x - VOLCANO.x, at.z - VOLCANO.z) < 19; for (const p of seen) world.burst(p.clone().add(new THREE.Vector3(0, 1.6, 0)), wild ? { n: 3, colors: ['#5fa84a', '#8fce5a', '#3f7f3a'], geo: 'leaf', size: 0.13, speed: 1.3, g: 1, life: 1.8, sway: 1 } : { n: 4, colors: ['#ffffff'], geo: 'ball', size: 0.08, speed: 1.1, g: 4, life: 0.9 });
      for (const f of world.friends || []) if (f.kind === 'lamp' && (f.at.position || f.at).distanceTo(at) < 7) f.kick = 1;
    }
    if (moving.length) { t += dt / LONG; moving.forEach((q) => put(q, Math.min(1, t))); if (t >= 1) moving = []; }
  });
}
