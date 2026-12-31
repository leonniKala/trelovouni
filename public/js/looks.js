// The look of the world: the light and the sky of every hour, halos and lamps, water, smoke, waves of wind.
import * as THREE from 'three';
import { JOURNEY, LIGHT, TUNED, built, glide, moodOf } from './settings.js';
import { LAMPLIGHT } from './lanterns.js';
import { noise, hash, fract, grainTexture, TIME, TOUCH } from './surfaces.js';
export { noise, rough, clay, twin } from './surfaces.js';

const C = (c) => new THREE.Color(c); const PI = Math.PI;
const PAINT = (m) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== 'name').map(([k, v]) => [k, typeof v === 'string' ? C(v) : v]));
const paints = new Map(); const paint = (m) => { if (!paints.has(m)) paints.set(m, PAINT(m)); return paints.get(m); };
export const SUNSET = 2; const WHITE = C('#ffffff');

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return new THREE.CanvasTexture(c); };
const dotTexture = () => canvas(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.14, 'rgba(255,255,255,.42)'); g.addColorStop(0.4, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
// Clouds are painted once by the graphics card, all around the sky. red: how thick, green: how much light they catch.
function cloudSheet(renderer) {
  const t = new THREE.WebGLRenderTarget(2048, 512, { type: THREE.HalfFloatType, depthBuffer: false }); t.texture.wrapS = THREE.RepeatWrapping;
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vUv;
      float h(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n(vec3 x) { vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
      float fbm(vec3 p) { float s = 0.0; float a = 0.5; for (int i = 0; i < 6; i++) { s += a * n(p); p = p * 2.03 + 3.7; a *= 0.46; } return s; }
      float thick(vec2 q) { float a = q.x * 6.28318; vec3 p = vec3(cos(a) * 5.0 + 9.0, q.y * 10.0, sin(a) * 5.0 + 9.0); float w = fbm(p * 0.9 + 4.0); float d = fbm(p + vec3(w * 0.8, -w * 0.3, w * 0.7)); float band = smoothstep(0.02, 0.2, q.y) * (1.0 - smoothstep(0.55, 1.0, q.y)); return smoothstep(0.45, 0.74, d + band * 0.05 - (1.0 - band) * 0.18); }
      void main() { float d = thick(vUv); float low = thick(vUv + vec2(0.0, 0.05)); gl_FragColor = vec4(d, clamp(0.5 + (d - low) * 0.9, 0.0, 1.0), 0.0, 1.0); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; const s = new THREE.Scene(); s.add(q); renderer.setRenderTarget(t); renderer.render(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); renderer.setRenderTarget(null); m.dispose(); return t.texture;
}

// ------------------------------------------------------------ sky
// It is drawn after everything solid and lies behind all of it, so that no sky is painted where a mountain stands.
export const SUN = new THREE.Vector3(-Math.sin(2.78), 0.095, -Math.cos(2.78)).normalize(); // seen across the lagoon from tile 30
export function buildSky(world) {
  const { scene, tickers } = world; const u = Object.fromEntries(Object.entries({ low: C('#ffd27e'), warm: C('#ffb288'), mid: C('#f09db2'), high: C('#b49be0'), top: C('#6f98e2'), glow: C('#ffb45e'), cloud: C('#ffd0a8'), under: C('#a883b8'), haze: C('#caa9c6'), disc: 1, clouds: 1, shift: 0, aurora: 0, moon: 0, time: 0, map: cloudSheet(world.renderer), sunDir: SUN.clone() }).map(([k, value]) => [k, { value }]));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.999999; }',
    fragmentShader: `uniform vec3 low; uniform vec3 warm; uniform vec3 mid; uniform vec3 high; uniform vec3 top; uniform vec3 glow; uniform vec3 cloud; uniform vec3 under; uniform vec3 haze; uniform vec3 sunDir; uniform float disc; uniform float clouds; uniform float shift; uniform float aurora; uniform float moon; uniform float time; uniform sampler2D map; varying vec3 vD;
      float h1(float x) { return fract(sin(x * 127.1) * 43758.5453); } float ring(float x, float n) { x = mod(x, n); float i = floor(x); float f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i + n), h1(mod(i + 1.0, n) + n), f); }
      // one curtain of northern light: it winds along the sky, bright at its lower hem, and fades upwards from green to blue and violet
      vec3 curtain(float h, float a, float k) { float b = a / 6.28318 + 0.5; float t = time * 0.02;
        float hem = 0.085 + k * 0.05 + sin(a * 4.0 + k * 2.1 + t * 1.7) * 0.022 + sin(a * 9.0 - k * 1.3 - t * 2.6) * 0.012 + (ring(b * 23.0 + k * 9.0 + t, 23.0) - 0.5) * 0.05; float y = h - hem;
        float folds = 0.45 + 0.55 * ring(b * 150.0 + k * 31.0 + sin(a * 7.0 + t * 3.0) * 1.5, 150.0); float fine = 0.75 + 0.25 * ring(b * 520.0 + k * 7.0 + t * 4.0, 520.0); float place = smoothstep(0.3, 0.75, ring(b * 13.0 + k * 5.0 + t * 0.6, 13.0));
        vec3 c = mix(vec3(0.1, 1.0, 0.36), vec3(0.1, 0.72, 0.8), smoothstep(0.05, 0.15, y)); c = mix(c, vec3(0.5, 0.28, 0.95), smoothstep(0.08, 0.2, y)); return c * smoothstep(-0.022, 0.012, y) * exp(-max(0.0, y) * (15.0 - k * 2.0)) * folds * fine * place; }
      void main() { vec3 d = normalize(vD); float h = d.y; float a = atan(d.x, d.z);
        vec3 c = mix(low, warm, smoothstep(0.0, 0.07, h)); c = mix(c, mid, smoothstep(0.05, 0.15, h)); c = mix(c, high, smoothstep(0.12, 0.28, h)); c = mix(c, top, smoothstep(0.24, 0.55, h));
        float s = max(0.0, dot(d, sunDir)); c += glow * (pow(s, 7.0) * 0.22 + pow(s, 60.0) * 0.42) * disc;
        if (aurora > 0.01) { vec3 l = (curtain(h, a, 0.0) + curtain(h, a, 1.0) * 0.75 + curtain(h, a, 2.0) * 0.5) * aurora; c = c * (1.0 - 0.75 * min(1.0, l.g * 1.3)) + l * 0.95; }
        vec2 t = texture2D(map, vec2(a / 6.28318 + shift, clamp(h * 2.2, 0.0, 1.0))).rg; vec3 body = mix(under, cloud, smoothstep(0.25, 0.8, t.g)) + glow * pow(s, 6.0) * 0.5 * disc; c = mix(c, body, t.r * clouds * smoothstep(0.03, 0.1, h) * 0.85);
        c = mix(mix(haze, low, 0.85 * smoothstep(-0.08, 0.015, h)), c, smoothstep(-0.015, 0.05, h));
        c += vec3(1.0, 0.9, 0.62) * smoothstep(0.99945, 0.9997, s) * step(0.35, disc) * 2.4; c = mix(c, vec3(0.95, 0.97, 1.1) * 1.4, smoothstep(0.9994, 0.9996, s) * moon); c += vec3(0.5, 0.6, 1.0) * pow(s, 90.0) * 0.35 * moon; gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` })); dome.renderOrder = 50; dome.frustumCulled = false; scene.add(dome);
  // Small and big stars, each with its own brightness
  const stars = [[520, 1.6], [90, 2.8]].map(([N, size], n) => { const pts = new Float32Array(N * 3); const col = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = hash(i, 1 + n, 1) * 6.283; const h = 0.05 + hash(i, 2, 5 + n) ** 1.4 * 0.85; const r = Math.sqrt(1 - h * h) * 380; pts.set([Math.sin(a) * r, h * 380, Math.cos(a) * r], i * 3); const b = 0.25 + hash(i, 7, n) * 0.75; col.set([b, b * 0.96, b * (0.85 + hash(i, 3, 9) * 0.25)], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pts, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ vertexColors: true, size, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); p.renderOrder = -9; p.frustumCulled = false; dome.add(p); return p; });
  const now = { ...paint(JOURNEY[SUNSET]) }; for (const k in now) if (now[k].isColor) now[k] = now[k].clone(); world.mood_ = now;
  tickers.push((dt, time) => { TIME.value = time; dome.position.copy(world.camera.position); u.shift.value = time * 0.0005; u.time.value = time; u.aurora.value = now.aurora; stars.forEach((p, i) => { p.material.opacity = now.stars * (i ? 0.75 + Math.sin(time * 0.9) * 0.2 : 0.85); p.visible = now.stars > 0.02; }); });
  world.sky = u; skylight(world, dome.material);
}
// The sky of the moment is photographed all around, sun, clouds and snowy ground included, and lights and mirrors in everything (what others do with an HDRI file).
function skylight(world, paint_) {
  if (world.renderer.isWebGLRenderer !== true) return; const s = new THREE.Scene(); const ball = new THREE.SphereGeometry(50, 48, 32); s.add(new THREE.Mesh(ball, paint_)); const earth = new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, depthTest: false }); const under = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 12, 0, PI * 2, PI / 2 + 0.03, PI / 2 - 0.03), earth); under.renderOrder = 1; s.add(under); s.children[0].renderOrder = 0; s.children[0].frustumCulled = false;
  const lab = new THREE.PMREMGenerator(world.renderer); let old = null; let seen = null; let wait = 0; const state = (n) => [n.low.r, n.mid.g, n.top.b, n.high.r, n.sunI, n.disc, n.aurora, n.height, TUNED.skycol * 0.3, TUNED.clouds * 0.3];
  world.photograph = (dt) => { wait -= dt; if (wait > 0) return; const n = world.mood_; const now = state(n); if (seen && now.every((v, i) => Math.abs(v - seen[i]) < 0.006)) return; seen = now; wait = 0.3; earth.color.copy(n.ground).multiply(n.sun).multiplyScalar(0.1 + n.sunI * 0.17); const t = lab.fromScene(s, 0, 0.1, 200); world.scene.environment = t.texture; old?.dispose(); old = t; };
}

// ------------------------------------------------------------ light
// Moves the sky, the air and the lamps towards the mood of one land or of the chosen hour. az: from where the camera looks.
const near = (d) => Math.atan2(Math.sin(d), Math.cos(d));
export function shine(world, zone, az, dt) {
  const now = world.mood_; if (!now) return; const want = paint(moodOf(zone)); const k = 1 - Math.exp(-dt * 1.3); for (const n in want) if (want[n].isColor) now[n].lerp(want[n], k); else now[n] += (want[n] - now[n]) * k;
  const u = world.sky; for (const n of ['low', 'warm', 'mid', 'high', 'top', 'glow', 'cloud', 'under']) u[n].value.copy(now[n]); touch(world, dt, zone); const T = TUNED; if (T.skycol) for (const n of ['low', 'warm', 'mid', 'high', 'top']) { const c = u[n].value; const g = c.r * 0.3 + c.g * 0.55 + c.b * 0.15; const s = 1 + T.skycol * 0.8; c.setRGB(Math.max(0, g + (c.r - g) * s), Math.max(0, g + (c.g - g) * s), Math.max(0, g + (c.b - g) * s)); } u.haze.value.copy(now.far); u.disc.value = now.disc; u.clouds.value = Math.min(1.15, now.clouds * (1 + T.clouds)); u.moon.value = Math.max(0, now.stars * 2 - 1); u.sunDir.value.set(SUN.x, now.height, SUN.z).normalize();
  if (!world.scene.fog) return; world.scene.fog.color.copy(now.far); world.air?.forEach((m) => m.color.copy(now.ground)); world.peaks?.color.copy(now.ground).lerp(WHITE, 0.3); if (world.post) { world.post.exposure = now.expo * 2 ** (T.light * 1.2); world.post.shade.copy(now.shade); }
  world.photograph?.(dt); world.scene.environmentIntensity = now.env * 2 ** (T.sky * 1.6); const glare = now.lamps * (T.lamps < 0 ? 1 + T.lamps : 1 + T.lamps * 1.5); world.glare_ = glare; const lit = Math.min(1.35, Math.max(0.85, now.lamps)) * (T.lamps < 0 ? 1 + T.lamps : 1 + T.lamps * 1.5); LAMPLIGHT.value = lit * (0.97 + Math.sin(TIME.value * 5.1) * 0.015 + Math.sin(TIME.value * 8.7) * 0.02); world.scene.fog.near = 48 * 2 ** (-T.fog * 2); world.scene.fog.far = 430 * 2 ** (-T.fog * 1.8); world.halos?.forEach((m) => { m.opacity = Math.min(1, (m.userData.front ? lit * 1.6 : glare) * 0.38 * (1 + Math.max(0, T.lamps))); }); BULBS.forEach(([m, dim, full]) => m.color.setScalar(dim + (full - dim) * Math.min(1 + Math.max(0, T.lamps) * 1.5, glare / 1.25 + Math.max(0, T.lamps)))); GEMS.value = Math.max(0, now.gems * (1 + T.gems) + Math.max(0, T.gems) * 0.5); if (!world.sun) return;
  const { sun, hemi, rim, back } = world; sun.color.copy(now.sun); sun.intensity = now.sunI * 2 ** (T.sun * 1.5); sun.color.r *= 1 + T.sunwarm * 0.25; sun.color.b *= 1 - T.sunwarm * 0.45; hemi.color.copy(now.hemi); hemi.groundColor.copy(now.earth); hemi.intensity = now.hemiI * (1 + Math.min(0, T.fill)) + Math.max(0, T.fill) * 1.6; rim.color.copy(now.rim); rim.intensity = now.rimI; back.color.copy(now.back); back.intensity = now.backI * (1 + Math.min(0, T.back)) + Math.max(0, T.back) * 2.5;
  // The lamp comes from the side where the visible sun stands. It never goes straight behind the mountain, or every face would be dark.
  const real = Math.atan2(SUN.x, SUN.z); const d0 = near(real - az); if (!world.side_ || Math.abs(d0) < 2.7) world.side_ = Math.sign(d0) || -1; const turn = world.side_ * THREE.MathUtils.clamp(Math.abs(d0), ...LIGHT.side); const a = az + turn + world.side_ * T.side * (T.side > 0 ? 1.2 : 0.6);
  const low = 1 - Math.min(1, now.height * 2.2) * 0.28; const goal = new THREE.Vector3(Math.sin(a) * low, LIGHT.climb * 2 ** (T.high * 1.4), Math.cos(a) * low).normalize(); const dir = world.lamp_ ??= goal.clone(); dir.lerp(goal, 1 - Math.exp(-dt * 1.6)).normalize();
  const wide = LIGHT.reach[world.cam.mode === 'follow' ? 'follow' : 'all']; const t = world.cam.target; const c = sun.shadow.camera;
  if (c.right !== wide) { Object.assign(c, { left: -wide, right: wide, top: wide, bottom: -wide }); c.updateProjectionMatrix(); }
  const grid = (wide * 2) / sun.shadow.mapSize.x * 4; const q = new THREE.Vector3(Math.round(t.x / grid) * grid, Math.round(t.y / grid) * grid, Math.round(t.z / grid) * grid); sun.target.position.copy(q); sun.position.copy(q).addScaledVector(dir, 70); sun.target.updateMatrixWorld();
  back.position.set(SUN.x * 40, 6 + now.height * 20, SUN.z * 40).add(q); back.target.position.copy(q); back.target.updateMatrixWorld(); // the visible sun itself, touches only edges
  const r = az + PI - world.side_ * 0.95; rim.position.set(Math.sin(r) * 40, 14, Math.cos(r) * 40).add(q); rim.target.position.copy(q); rim.target.updateMatrixWorld(); // cold, from behind on the other side
}
// The sliders for rock, ice, snow and the falling snow.
const SNOWS = [new THREE.Vector3(1, 0.96, 0.87), new THREE.Vector3(1, 1, 1), new THREE.Vector3(0.7, 0.82, 1)];
function touch(world, dt, zone) {
  glide(zone, dt); const T = TUNED; TOUCH.uTa.value.set(1 + T.relief * (T.relief > 0 ? 1.3 : 1), 1 + T.cracks * (T.cracks > 0 ? 1.2 : 1), 2 ** (T.rock * 1.4), 2 ** (T.ice * 1.2)); TOUCH.uTb.value.set(T.iceblue, 2 ** (-T.gloss * 2), 2 ** (T.grass * 1.2), 1 + T.sparkle * (T.sparkle > 0 ? 3 : 1)); TOUCH.uTc.value.copy(SNOWS[1]).lerp(SNOWS[T.snowblue < 0 ? 0 : 2], Math.abs(T.snowblue));
  if (world.flakes) { world.flakes.visible = T.flakes > -0.98; world.flakes.material.opacity = 1 + Math.min(0, T.flakes); world.flakes.material.size = 0.2 * (1 + Math.max(0, T.flakes) * 0.8); world.flakes.geometry.setDrawRange(0, Math.round(world.flakes.userData.few * (1 + Math.max(0, T.flakes) * 2))); }
}
export function lamps(world) {
  const { scene } = world; world.hemi = new THREE.HemisphereLight('#c5dcff', '#ab8dba', 0.7); const sun = new THREE.DirectionalLight('#ffd6a0', 2.7); const size = built().shadow || 1024; sun.castShadow = true; sun.shadow.mapSize.set(size, size); const w = LIGHT.reach.follow; Object.assign(sun.shadow.camera, { left: -w, right: w, top: w, bottom: -w, near: 5, far: 150 }); sun.shadow.bias = LIGHT.bias; sun.shadow.normalBias = LIGHT.normalBias; sun.shadow.radius = LIGHT.radius; world.sun = sun;
  world.rim = new THREE.DirectionalLight('#b5dbff', 0.5); world.back = new THREE.DirectionalLight('#ffa35a', 1.4); scene.add(world.hemi, sun, sun.target, world.rim, world.rim.target, world.back, world.back.target);
}
// Materials that shine by themselves: [material, brightness by day, brightness at night].
const BULBS = []; export const bulb = (m, dim, full) => { m.color.setScalar(full); BULBS.push([m, dim, full]); return m; };
export const GEMS = { value: 0.4 }; // light inside the crystals

// ------------------------------------------------------------ halos: every lamp says where it is, then all are drawn at once
// real: the lamp may also throw real light on what is near it.
// front: the halo lies before the glass of its lantern, not inside it.
export function halo(world, p, color, size = 2, real = 0, front = false) { (world.glows ??= []).push([p.x, p.y, p.z, color, front ? -size : size]); if (real) (world.spots ??= []).push({ p: new THREE.Vector3(p.x, p.y, p.z), color: C(color), power: real }); }
export function lightHalos(world) {
  const map = dotTexture(); const by = new Map(); (world.glows || []).forEach((g) => by.set(g[4], [...(by.get(g[4]) || []), g])); world.glows = [];
  world.halos = [...by].map(([size, list]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((l) => l.slice(0, 3)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap((l) => { const c = C(l[3]); return [c.r, c.g, c.b]; }), 3)); const m = new THREE.PointsMaterial({ map, size: Math.abs(size), vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); if (size < 0) { m.userData.front = true; m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position = projectionMatrix * vec4(mvPosition.xyz * (1.0 + 0.4 / mvPosition.z), 1.0);'); }; m.customProgramCacheKey = () => 'front'; } const p = new THREE.Points(g, m); p.frustumCulled = false; world.scene.add(p); return m; });
  // Only the few lamps that are nearest to the action are real. A lamp fades out before it moves on to another place.
  const few = Array.from({ length: built().lamps }, () => { const l = new THREE.PointLight('#ffb85c', 0, 7, 1.7); world.scene.add(l); return { l, at: null }; }); if (!few.length || !world.spots) return; let wait = 0; let best = [];
  world.tickers.push((dt) => {
    wait -= dt; if (wait < 0) { wait = 0.25; const t = world.cam.target; best = world.spots.map((s) => [s.p.distanceToSquared(t), s]).sort((a, b) => a[0] - b[0]).slice(0, few.length).map((q) => q[1]); }
    const power = world.glare_ ?? world.mood_?.lamps ?? 1; const free = best.filter((s) => !few.some((f) => f.at === s));
    for (const f of few) { const keep = f.at && best.includes(f.at); const want = keep ? f.at.power * power * 1.1 : 0; f.l.intensity += (want - f.l.intensity) * Math.min(1, dt * 5); if (!keep && f.l.intensity < 0.05 && free.length) { f.at = free.shift(); f.l.position.copy(f.at.p); f.l.color.copy(f.at.color); f.l.intensity = 0; } }
  });
}
// Smoke of the chimneys: slow puffs that grow thin.
export function smoke(world, chimneys) {
  const K = 9; const n = chimneys.length * K; const pos = new Float32Array(n * 3); const col = new Float32Array(n * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: dotTexture(), size: 2.2, vertexColors: true, transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending })); p.frustumCulled = false; world.scene.add(p);
  world.tickers.push((dt, now) => { chimneys.forEach((c, i) => { for (let j = 0; j < K; j++) { const k = fract(now * 0.09 + j / K + i * 0.37); const q = (i * K + j) * 3; pos[q] = c.x + Math.sin(k * 5 + i) * 0.3 * k + k * 0.7; pos[q + 1] = c.y + k * 2.4; pos[q + 2] = c.z; col[q] = col[q + 1] = col[q + 2] = Math.sin(k * PI) * 0.8; } }); g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; });
}

// ------------------------------------------------------------ water: turquoise, darker where it is deep, two layers of slow waves, a clear mirror only at flat angles
// shore(x, z): how far the nearest dry land is.
export function water(world, centre, radius, shore) {
  const NR = 40; const NA = 120; const pos = []; const dist = []; const idx = [];
  for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) { const r = (j / NR) * radius; const a = (i / NA) * PI * 2; const x = Math.sin(a) * r; const z = Math.cos(a) * r; pos.push(x, 0, z); dist.push(shore(centre.x + x, centre.z + z)); if (i < NA && j < NR) { const k = j * (NA + 1) + i; idx.push(k, k + NA + 1, k + 1, k + 1, k + NA + 1, k + NA + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aShore', new THREE.Float32BufferAttribute(dist, 1)); g.setIndex(idx); g.computeVertexNormals();
  const { sky } = world; const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, envMapIntensity: 0.35 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uGrain: { value: grainTexture() }, uTime: TIME, sLow: sky.low, sMid: sky.mid, sHigh: sky.high, sGlow: sky.glow, sDisc: sky.disc, sSun: sky.sunDir });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aShore; varying float vShore; varying vec3 vWorld;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorld = (modelMatrix * vec4(position, 1.0)).xyz; vShore = aShore;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWorld; varying float vShore; uniform sampler2D uGrain; uniform float uTime; uniform vec3 sLow; uniform vec3 sMid; uniform vec3 sHigh; uniform vec3 sGlow; uniform vec3 sSun; uniform float sDisc;
      float wave(vec2 p) { return texture2D(uGrain, p * 0.02 + vec2(uTime * 0.0042, uTime * 0.0026)).r * 1.2 + texture2D(uGrain, p * vec2(0.034, 0.045) - vec2(uTime * 0.0045, -uTime * 0.0032)).r * 0.8; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec2 wp = vWorld.xz; float w0 = wave(wp); float calm = 1.0 - 0.65 * smoothstep(18.0, 75.0, length(vViewPosition)); vec2 slope = vec2(wave(wp + vec2(0.35, 0.0)) - w0, wave(wp + vec2(0.0, 0.35)) - w0) * 0.95 * calm; vec3 wn = normalize(vec3(-slope.x, 1.0, -slope.y)); vec3 eye = normalize(vWorld - cameraPosition); vec3 mir = reflect(eye, wn); mir.y = abs(mir.y);
      float deep = clamp(vShore / 7.5 + (w0 - 1.0) * 0.45, 0.0, 1.0); vec3 tone = mix(vec3(0.130, 0.730, 0.640), vec3(0.020, 0.485, 0.497), smoothstep(0.0, 0.45, deep)); tone = mix(tone, vec3(0.006, 0.205, 0.323), smoothstep(0.35, 1.0, deep)); diffuseColor.rgb = tone;
      float net = smoothstep(0.03, 0.0, abs(w0 - 1.02)) * 0.55 + smoothstep(0.022, 0.0, abs(w0 - 0.88)) * 0.35; diffuseColor.rgb += net * vec3(0.10, 0.22, 0.20) * (1.0 - smoothstep(0.1, 0.8, deep) * 0.75) * calm;
      float beat = fract(vShore * 0.62 - uTime * 0.075 + (w0 - 1.0) * 0.6); float foam = smoothstep(0.86, 0.95, beat) * smoothstep(1.0, 0.96, beat) * smoothstep(2.6, 0.3, vShore) * 0.55 + smoothstep(0.42, 0.12, vShore + (w0 - 1.0) * 0.9) * 0.6; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.97, 0.97), foam * smoothstep(-0.8, 0.0, vShore));`)
      .replace('#include <opaque_fragment>', `float fres = 0.03 + 0.62 * pow(1.0 - saturate(dot(-eye, wn)), 4.0); vec3 heaven = mix(sLow, mix(sMid, sHigh, smoothstep(0.12, 0.4, mir.y)), smoothstep(0.0, 0.16, mir.y)); vec3 to = normalize(vec3(sSun.x, max(0.1, sSun.y * 0.6), sSun.z)); float spark = max(0.0, dot(mir, to));
      outgoingLight = mix(outgoingLight, heaven * 0.85, fres) + sGlow * sDisc * (pow(spark, 40.0) * 0.16 + pow(spark, 300.0) * 0.7) * calm;\n#include <opaque_fragment>`);
  };
  const o = new THREE.Mesh(g, m); o.position.copy(centre); o.receiveShadow = true; world.scene.add(o); return o;
}
// Rings that run outwards on the water. list: [x, z, size, strength]. Returns move(i, x, z).
export function ripples(world, y, list) {
  const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-PI / 2); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { uTime: TIME }, vertexShader: 'varying vec2 vP; varying float vK; varying float vS; void main() { vP = position.xz; vec4 o = instanceMatrix[3]; vK = fract(sin(dot(vec2(float(gl_InstanceID), 3.0), vec2(12.9, 78.2))) * 43758.5); vS = instanceColor.r; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vP; varying float vK; varying float vS; uniform float uTime; void main() { float r = length(vP); float w = fract(r * 2.2 - uTime * 0.22 + vK); float k = smoothstep(0.7, 0.9, w) * smoothstep(1.0, 0.92, w) * smoothstep(1.0, 0.55, r) * smoothstep(0.2, 0.42, r); gl_FragColor = vec4(vec3(0.55, 0.85, 0.85) * k * vS, 1.0); }' });
  const o = new THREE.InstancedMesh(g, m, list.length); const d = new THREE.Object3D(); const put = (i, x, z) => { d.position.set(x, y, z); d.scale.setScalar(list[i][2]); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }; list.forEach(([x, z, , k], i) => { put(i, x, z); o.setColorAt(i, new THREE.Color(k, k, k)); }); o.frustumCulled = false; o.renderOrder = 1; world.scene.add(o);
  return (i, x, z) => { put(i, x, z); o.instanceMatrix.needsUpdate = true; };
}
// A strip of falling water. rows: points from the top to the bottom, each [left, right].
export function waterfall(world, rows, foot) {
  const M = 8; const pos = []; const uv = []; const idx = []; let run = 0; rows.forEach(([a, b], j) => { if (j) run += a.distanceTo(rows[j - 1][0]); for (let i = 0; i <= M; i++) { const k = i / M; const p = a.clone().lerp(b, k); pos.push(p.x, p.y, p.z); uv.push(k, run); if (j && i < M) { const q = j * (M + 1) + i; idx.push(q, q - M - 1, q + 1, q + 1, q - M - 1, q - M); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, side: THREE.DoubleSide, transparent: true }); m.defines = { USE_UV: '' };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uGrain: { value: grainTexture() }, uTime: TIME, uLamplight: LAMPLIGHT, uLen: { value: run } }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGrain; uniform float uTime; uniform float uLen;')
    .replace('#include <color_fragment>', `float fall = vUv.y - uTime * 2.3; float s1 = texture2D(uGrain, vec2(vUv.x * 0.42, fall * 0.035)).r; float s2 = texture2D(uGrain, vec2(vUv.x * 0.9 + 0.3, fall * 0.06)).r; float s3 = s1 * 0.6 + s2 * 0.4; float white = smoothstep(0.5, 0.66, s3) + smoothstep(uLen - 1.1, uLen, vUv.y) * 0.7; diffuseColor.rgb = mix(mix(vec3(0.02, 0.42, 0.52), vec3(0.12, 0.72, 0.74), smoothstep(0.3, 0.55, s3)), vec3(0.93, 1.0, 1.0), clamp(white, 0.0, 1.0));
      float edge = min(vUv.x, 1.0 - vUv.x) * 2.0; diffuseColor.a = smoothstep(0.02, 0.3, edge + (s2 - 0.5) * 0.45) * 0.95;`); };
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; world.scene.add(o);
  // Foam that boils at the foot, and a few drops in the air
  const N = 26; const foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshStandardMaterial({ color: '#f4fdff', roughness: 0.85, emissive: '#9fd8e0', emissiveIntensity: 0.12 }), N); foam.frustumCulled = false; foam.receiveShadow = true; world.scene.add(foam); const d = new THREE.Object3D(); const { at, side, out } = foot;
  const K = 34; const dp = new Float32Array(K * 3); const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const drops = new THREE.Points(dg, new THREE.PointsMaterial({ map: dotTexture(), color: '#eaffff', size: 0.34, transparent: true, opacity: 0.8, depthWrite: false })); drops.frustumCulled = false; world.scene.add(drops);
  world.tickers.push((dt, now) => {
    for (let i = 0; i < N; i++) { const w = (hash(i, 1) - 0.5) * 2.5; const f = hash(i, 2) ** 1.5 * 1.25; const b = 0.5 + 0.5 * Math.sin(now * (1.6 + hash(i, 3)) + i * 2.1); const r = (0.15 + hash(i, 4) * 0.2) * (1 - f * 0.25) * (0.8 + b * 0.35); d.position.copy(at).addScaledVector(side, w).addScaledVector(out, f); d.position.y += r * 0.35 + b * 0.05; d.scale.set(r * 1.15, r, r * 1.15); d.updateMatrix(); foam.setMatrixAt(i, d.matrix); } foam.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < K; i++) { const k = fract(now * (0.55 + hash(i, 5) * 0.4) + hash(i, 6)); const q = at.clone().addScaledVector(side, (hash(i, 7) - 0.5) * 2 * (1 + k * 0.5)).addScaledVector(out, 0.15 + k * hash(i, 8) * 1.5); dp.set([q.x, q.y + 0.1 + Math.sin(k * PI) * (0.35 + hash(i, 9) * 0.65), q.z], i * 3); } dg.attributes.position.needsUpdate = true;
  });
}
