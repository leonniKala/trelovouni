// Small models made from simple shapes: chicken, duck, donkey, toilet, banana peel, dice...
import * as THREE from 'three';

const mats = new Map();
export function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra }));
  return mats.get(key);
}
const G = {
  ball: new THREE.SphereGeometry(1, 18, 14), box: new THREE.BoxGeometry(1, 1, 1),
  cone: new THREE.ConeGeometry(1, 1, 14), cyl: new THREE.CylinderGeometry(1, 1, 1, 20),
};
export function part(parent, geo, color, [x, y, z], [sx, sy, sz], rot = [0, 0, 0], extra) {
  const m = new THREE.Mesh(typeof geo === 'string' ? G[geo] : geo, mat(color, extra));
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(...rot);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
function eyes(g, y, z, gap, r) {
  for (const s of [-1, 1]) {
    part(g, 'ball', '#ffffff', [s * gap, y, z], [r, r, r]);
    part(g, 'ball', '#1d1626', [s * gap * 0.85, y, z + r * 0.75], [r * 0.5, r * 0.5, r * 0.5]);
  }
}

export function bird({ body = '#ffffff', wing = '#f1ece2', comb = true, beak = '#ff9d2e' } = {}) {
  const g = new THREE.Group();
  part(g, 'ball', body, [0, 0.62, 0], [0.46, 0.42, 0.52]);
  part(g, 'ball', body, [0, 1.12, 0.26], [0.29, 0.31, 0.29]);
  part(g, 'cone', body, [0, 0.82, -0.52], [0.2, 0.46, 0.2], [-0.9, 0, 0]);
  part(g, 'cone', beak, [0, 1.07, 0.62], [comb ? 0.09 : 0.17, 0.26, 0.07], [Math.PI / 2, 0, 0]);
  if (comb) {
    [-0.1, 0.02, 0.14].forEach((z, i) => part(g, 'ball', '#e5333f', [0, 1.43 + (i === 1 ? 0.05 : 0), 0.3 - z], [0.05, 0.12, 0.09]));
    part(g, 'ball', '#e5333f', [0, 0.92, 0.54], [0.06, 0.1, 0.05]);
  }
  eyes(g, 1.2, 0.48, 0.13, 0.075);
  g.userData.wings = [-1, 1].map((s) => {
    const p = new THREE.Group(); p.position.set(s * 0.42, 0.75, 0); g.add(p);
    part(p, 'ball', wing, [s * 0.05, -0.12, -0.05], [0.09, 0.25, 0.34]);
    p.userData.side = s;
    return p;
  });
  for (const s of [-1, 1]) {
    part(g, 'cyl', beak, [s * 0.17, 0.14, 0], [0.035, 0.3, 0.035]);
    part(g, 'box', beak, [s * 0.17, 0.02, 0.07], [0.16, 0.04, 0.24]);
  }
  return g;
}
export const chicken = () => bird();
export const duck = () => bird({ body: '#ffd633', wing: '#ffbe1a', comb: false, beak: '#ff7a1a' });

export function donkey() {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body); g.userData.body = body;
  const c = '#8d8798'; const l = '#e9e2d8';
  part(body, 'ball', c, [0, 1.05, 0], [0.48, 0.45, 0.8]);
  part(body, 'cyl', c, [0, 1.5, 0.72], [0.22, 0.8, 0.22], [0.6, 0, 0]);
  part(body, 'ball', c, [0, 1.9, 1.05], [0.3, 0.3, 0.42]);
  part(body, 'ball', l, [0, 1.76, 1.4], [0.25, 0.22, 0.22]);
  part(body, 'box', '#fffdf5', [0, 1.62, 1.56], [0.24, 0.1, 0.05]);
  eyes(body, 2.03, 1.32, 0.17, 0.1);
  for (const s of [-1, 1]) {
    part(body, 'ball', c, [s * 0.2, 2.42, 0.85], [0.1, 0.42, 0.07], [-0.2, 0, -s * 0.3]);
    part(body, 'cyl', c, [s * 0.26, 0.4, 0.5], [0.1, 0.8, 0.1]);
    part(body, 'cyl', '#443c50', [s * 0.26, 0.06, 0.5], [0.12, 0.12, 0.12]);
  }
  const back = new THREE.Group(); back.position.set(0, 0.85, -0.5); body.add(back); g.userData.back = back;
  for (const s of [-1, 1]) {
    part(back, 'cyl', c, [s * 0.26, -0.45, 0], [0.1, 0.8, 0.1]);
    part(back, 'cyl', '#443c50', [s * 0.26, -0.79, 0], [0.12, 0.12, 0.12]);
  }
  part(body, 'cyl', '#443c50', [0, 1, -0.9], [0.04, 0.7, 0.04], [0.5, 0, 0]);
  return g;
}

export function toilet() {
  const g = new THREE.Group(); const w = '#ffffff';
  part(g, 'cyl', w, [0, 0.3, 0.1], [0.42, 0.6, 0.5]);
  part(g, 'ball', w, [0, 0.62, 0.15], [0.62, 0.3, 0.75]);
  part(g, 'cyl', '#7fd6f5', [0, 0.86, 0.18], [0.4, 0.06, 0.52]);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.11, 10, 26), mat('#ff8fb8'));
  ring.rotation.x = -Math.PI / 2; ring.scale.set(1, 1.2, 0.8); ring.position.set(0, 0.9, 0.18); ring.castShadow = true; g.add(ring);
  part(g, 'box', w, [0, 1.2, -0.62], [1.2, 1, 0.42]);
  part(g, 'box', '#eef4f7', [0, 1.74, -0.62], [1.3, 0.12, 0.5]);
  part(g, 'ball', '#ffc93c', [0.4, 1.5, -0.38], [0.09, 0.09, 0.09]);
  part(g, 'cyl', w, [0.98, 0.28, 0.2], [0.24, 0.42, 0.24]);
  part(g, 'cyl', '#c9a27a', [0.98, 0.5, 0.2], [0.09, 0.03, 0.09]);
  return g;
}

export function banana() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    part(g, 'ball', '#ffdb2e', [Math.cos(a) * 0.24, 0.08, Math.sin(a) * 0.24], [0.3, 0.05, 0.1], [0, -a, -0.25]);
  }
  part(g, 'cyl', '#7a5b23', [0, 0.22, 0], [0.045, 0.24, 0.045], [0.2, 0, 0.2]);
  return g;
}

export function discoBall() {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(0.7, 2);
  const ball = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.35, roughness: 0.15, flatShading: true, emissive: '#b05cff', emissiveIntensity: 0.35 }));
  ball.position.y = 2.6; ball.castShadow = true;
  g.add(ball);
  part(g, 'cyl', '#443c50', [-0.95, 1.7, -0.95], [0.06, 3.4, 0.06]);
  part(g, 'cyl', '#443c50', [-0.47, 3.4, -0.47], [0.05, 1.4, 0.05], [Math.PI / 2, 0, -Math.PI / 4]);
  g.userData.ball = ball;
  return g;
}

export function chest() {
  const g = new THREE.Group();
  part(g, 'box', '#b8692e', [0, 0.35, 0], [1.2, 0.7, 0.8]);
  part(g, 'cyl', '#cf7c3a', [0, 0.7, 0], [0.4, 1.2, 0.4], [0, 0, Math.PI / 2]);
  for (const x of [-0.42, 0.42]) { part(g, 'box', '#ffc93c', [x, 0.36, 0], [0.14, 0.73, 0.84]); part(g, 'cyl', '#ffc93c', [x, 0.7, 0], [0.42, 0.14, 0.42], [0, 0, Math.PI / 2]); }
  part(g, 'box', '#ffe28a', [0, 0.66, 0.42], [0.24, 0.28, 0.08]);
  return g;
}

export function startArch() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) part(g, 'cyl', '#f2545b', [s * 1.45, 1.3, 0], [0.12, 2.6, 0.12]);
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#2b1d3a'; x.fillRect(i * 32, j * 32, 32, 32); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const b = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.62, 0.1), new THREE.MeshStandardMaterial({ map: t }));
  b.position.y = 2.5; b.castShadow = true; g.add(b);
  return g;
}

const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]] };
export function die() {
  const faces = [2, 5, 1, 6, 3, 4].map((n) => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 128, 128);
    x.fillStyle = n === 1 ? '#f2545b' : '#2b1d3a';
    for (const [a, b] of PIPS[n]) { x.beginPath(); x.arc(64 + a * 32, 64 + b * 32, n === 1 ? 20 : 13, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 });
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), faces);
  m.castShadow = true;
  return m;
}
const H = Math.PI / 2;
const TOP = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [0, 0, H], 5: [0, 0, -H], 3: [-H, 0, 0], 4: [H, 0, 0] };
export function dieRotation(value, yaw) {
  return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
    .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...TOP[value])));
}
