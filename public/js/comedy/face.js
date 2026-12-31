// What a face can do beyond opening the mouth: eyes closed from laughter, spirals, red cheeks, stars around the head.
// Built once for a hero, the first time it is needed, and hidden again afterwards.
import * as THREE from 'three';
const PI = Math.PI; const S = Math.sin; const C = Math.cos;
const paint = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...more });
const INK = paint('#2b1322'); const SWIRL = new THREE.MeshBasicMaterial({ color: '#3a1a5c' }); const BLUSH = paint('#ff4f5e', { transparent: true, opacity: 0.75, depthWrite: false }); export const GOLD = new THREE.MeshStandardMaterial({ color: '#ffcf3a', emissive: '#ffae00', emissiveIntensity: 0.75, roughness: 0.3 });
const ARC = new THREE.TorusGeometry(1, 0.2, 8, 20, PI);
const SPIRAL = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => { const a = i * 0.52; const r = 0.05 + (i / 29) * 0.85; return new THREE.Vector3(C(a) * r, S(a) * r, 0); })), 70, 0.085, 5);
const DOT = new THREE.SphereGeometry(1, 14, 10);
export const STAR = (() => { const s = new THREE.Shape(); for (let i = 0; i <= 10; i++) { const r = i % 2 ? 0.48 : 1; const a = (i * PI) / 5; s[i ? 'lineTo' : 'moveTo'](S(a) * r, C(a) * r); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 2 }); g.translate(0, 0, -0.12); return g; })();

export class Face {
  constructor(c) { this.c = c; this.now = { joy: 0, dizzy: 0, blush: 0, stars: 0 }; const { y, z, gap, r } = c.def.eyes; this.at = { y, z, gap, r, tilt: c.def.crawl ? 0.35 : 0 }; }
  make(name) {
    const { c } = this; const { y, z, gap, r } = this.at; const g = new THREE.Group(); const wide = c.def.eyes.look ? 0.92 : 1;
    if (name === 'joy') for (const s of [-1, 1]) { const m = new THREE.Mesh(ARC, INK); m.position.set(s * gap, y - r * 0.25, z + r * (wide + 0.24)); m.scale.set(r * 0.78, r * 0.62, r * 0.78); m.rotation.y = s * 0.12; g.add(m); }
    if (name === 'dizzy') for (const s of [-1, 1]) { const m = new THREE.Mesh(SPIRAL, SWIRL); m.position.set(s * gap, y, z + r * 1.0); m.scale.setScalar(r * 1.02); g.add(m); }
    if (name === 'blush') for (const s of [-1, 1]) { const m = new THREE.Mesh(DOT, BLUSH); m.position.set(s * (gap + r * 1.15), y - r * 1.55, z + (c.def.crawl ? -0.02 : -0.06)); m.scale.set(r * 0.95, r * 0.62, r * 0.45); m.rotation.y = s * 0.6; g.add(m); }
    if (name === 'stars') for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(STAR, GOLD); m.scale.setScalar(0.15); g.add(m); }
    g.traverse((o) => { o.castShadow = false; }); g.visible = false; (name === 'stars' ? c.root : c.body).add(g); return g;
  }
  // q: the pose. Called after everything else has moved.
  update(q, dt, t) {
    const n = this.now; const k = Math.min(1, dt * 16);
    for (const name of ['joy', 'dizzy', 'blush', 'stars']) { const want = name === 'blush' ? q?.blush || 0 : q?.[name] ? 1 : 0; if (!want && !this[name]) continue; this[name] ??= this.make(name); n[name] += (want - n[name]) * k; const g = this[name]; g.visible = n[name] > 0.06; }
    if (this.joy?.visible) this.joy.scale.y = 1; if (this.dizzy?.visible) this.dizzy.children.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * t * 9; }); if (this.blush?.visible) for (const m of this.blush.children) m.scale.x = this.at.r * 0.95 * n.blush;
    if (this.stars?.visible) { const top = (this.c.def.tag || 2.35) + 0.12; this.stars.children.forEach((m, i) => { const a = t * 4.6 + (i * PI) / 2; m.position.set(S(a) * 0.72, top + S(t * 6 + i * 2) * 0.09, C(a) * 0.72); m.rotation.y = -t * 5 + i; m.scale.setScalar(0.15 * n.stars); }); }
    const shut = n.joy > 0.5; if (shut !== this.shut) { this.shut = shut; if (!this.c.def.lids) for (const e of this.c.eyes) e.visible = !shut; }
    const spin = n.dizzy > 0.5; if (spin !== this.spin) { this.spin = spin; for (const e of this.c.eyes) e.userData.pupil.visible = !spin; }
  }
}
