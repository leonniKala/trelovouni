// The darkroom: the picture is drawn with real brightness first, then it gets soft shade in every corner, light that spills
// around lamps, a soft distance and its final colours (tone mapping and sRGB happen here, once). Also the studio that all materials reflect.
import * as THREE from 'three';
import { EFFECTS, TUNED } from './settings.js';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const shader = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, defines, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, toneMapped: false });

// red: how open the place is, green: distance
const AO = `varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 inv; uniform vec2 px; uniform float zoom; uniform float strength; uniform float R;
  vec3 at(vec2 uv) { vec4 p = inv * vec4(vec3(uv, texture2D(tDepth, uv).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
  void main() {
    vec3 p = at(vUv); if (-p.z > 120.0) { gl_FragColor = vec4(1.0, -p.z, 0.0, 1.0); return; }
    vec3 l = p - at(vUv - vec2(px.x, 0.0)); vec3 r = at(vUv + vec2(px.x, 0.0)) - p; vec3 d = p - at(vUv - vec2(0.0, px.y)); vec3 u = at(vUv + vec2(0.0, px.y)) - p;
    vec3 n = normalize(cross(abs(l.z) < abs(r.z) ? l : r, abs(d.z) < abs(u.z) ? d : u));
    float spin = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832; float sum = 0.0;
    for (int i = 0; i < POINTS; i++) { float k = (float(i) + 0.5) / float(POINTS); float a = spin + float(i) * 2.39996; vec2 off = vec2(cos(a) * px.x / px.y, sin(a)) * min(0.16, k * k * R * zoom / -p.z);
      vec3 v = at(vUv + off) - p; float dd = dot(v, v); float f = max(0.0, 1.0 - dd / (R * R)); sum += f * max(0.0, dot(v, n) - 0.0016 * -p.z) / (sqrt(dd) + 0.04); }
    float ao = clamp(1.0 - sum / float(POINTS) * strength, 0.0, 1.0); gl_FragColor = vec4(mix(ao, 1.0, smoothstep(70.0, 120.0, -p.z)), -p.z, 0.0, 1.0);
  }`;
const SOFTEN = `varying vec2 vUv; uniform sampler2D map; uniform vec2 px;
  void main() { vec2 c = texture2D(map, vUv).rg; float sum = 0.0; float w = 0.0; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 s = texture2D(map, vUv + (vec2(x, y) + 0.5) * px).rg; float k = max(0.001, 1.0 - abs(s.g - c.g) * 1.6 / (0.4 + c.g * 0.05)); sum += s.r * k; w += k; } gl_FragColor = vec4(sum / w, c.g, 0.0, 1.0); }`;
// bright > 0: keep only what shines
const DOWN = `varying vec2 vUv; uniform sampler2D map; uniform vec2 px; uniform float bright;
  vec3 g(float x, float y) { vec3 c = min(texture2D(map, vUv + vec2(x, y) * px).rgb, vec3(8.0)); if (bright > 0.0) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(bright, bright * 1.8, m); } return c; }
  void main() { gl_FragColor = vec4(g(0.0, 0.0) * 0.25 + (g(-1.0, -1.0) + g(1.0, -1.0) + g(-1.0, 1.0) + g(1.0, 1.0)) * 0.125 + (g(-2.0, 0.0) + g(2.0, 0.0) + g(0.0, 2.0) + g(0.0, -2.0)) * 0.0625, 1.0); }`;
const UP = `varying vec2 vUv; uniform sampler2D map; uniform sampler2D more; uniform vec2 px; uniform float amount;
  void main() { vec3 c = vec3(0.0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float w = (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); c += texture2D(more, vUv + vec2(x, y) * px).rgb * w; } gl_FragColor = vec4(texture2D(map, vUv).rgb + c / 16.0 * amount, 1.0); }`;
export const GRADE = `
  vec3 neutral(vec3 c) { // soft shoulder: bright colours stay colours
    c = max(c, vec3(0.0)); float x = min(c.r, min(c.g, c.b)); float o = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= o; float p = max(c.r, max(c.g, c.b)); float s = 0.74; if (p < s) return c; float d = 1.0 - s; float q = 1.0 - d * d / (p + d - s); c *= q / p; float g = 1.0 - 1.0 / (0.15 * (p - q) + 1.0); return mix(c, vec3(q), g); }
  vec3 aces(vec3 c) { c = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * c / 0.6; vec3 a = c * (c + 0.0245786) - 0.000090537; vec3 b = c * (0.983729 * c + 0.4329510) + 0.238081; return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * (a / b), 0.0, 1.0); }`;
const FINISH = `varying vec2 vUv; uniform sampler2D map; uniform sampler2D tAo; uniform sampler2D soft; uniform sampler2D glow; uniform float exposure; uniform float bloom; uniform float useAo; uniform vec3 shade; uniform vec3 focus; uniform vec3 look; uniform float tone; uniform vec4 t1; uniform vec4 t2; uniform vec2 px;
  ${GRADE}
  void main() {
    vec2 ao = texture2D(tAo, vUv).rg; vec3 c = texture2D(map, vUv).rgb; if (t2.z != 0.0) { vec3 b = vec3(0.0); for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708 + 0.4; b += min(texture2D(map, vUv + vec2(cos(a), sin(a)) * px * 1.4).rgb, vec3(4.0)); } b *= 0.25; c = max(c + clamp((min(c, vec3(4.0)) - b) * t2.z, -0.35, 0.35), vec3(0.0)); } c = mix(c, texture2D(soft, vUv).rgb, useAo * smoothstep(focus.x, focus.y, ao.g) * focus.z);
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722)); c *= mix(shade, vec3(1.0), mix(1.0, ao.r, useAo * (1.0 - smoothstep(0.9, 1.8, lum))));
    c += texture2D(glow, vUv).rgb * bloom; c *= exposure * vec3(1.0 + 0.24 * t1.y, 1.0 + 0.03 * t1.y - 0.16 * t1.z, 1.0 - 0.26 * t1.y); c = tone > 0.5 ? aces(c) : neutral(c);
    vec3 s = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); s = mix(s, s * s * (3.0 - 2.0 * s), look.y); float g = dot(s, vec3(0.299, 0.587, 0.114)); s = mix(vec3(g), s, look.x);
    s = (s - 0.46) * (1.0 + t1.x * (t1.x > 0.0 ? 0.8 : 0.6)) + 0.46; s = clamp(s, 0.0, 1.0); vec3 q = 1.0 - s; s += t1.w * 0.22 * q * q * q * (t1.w < 0.0 ? smoothstep(0.0, 0.25, s) * 1.6 : vec3(1.0)); s += t2.x * 0.24 * s * s * (t2.x > 0.0 ? 1.0 : 0.9); s = clamp(s, 0.0, 1.0);
    vec2 e = vUv - 0.5; s *= 1.0 - dot(e, e) * look.z; s += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0; gl_FragColor = vec4(s, 1.0);
  }`;
// Smooth edges for devices without MSAA.
const EDGES = `varying vec2 vUv; uniform sampler2D map; uniform vec2 px; float l(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
  void main() { vec3 m = texture2D(map, vUv).rgb; float a = l(texture2D(map, vUv + vec2(-1.0, -1.0) * px).rgb); float b = l(texture2D(map, vUv + vec2(1.0, -1.0) * px).rgb); float c = l(texture2D(map, vUv + vec2(-1.0, 1.0) * px).rgb); float d = l(texture2D(map, vUv + vec2(1.0, 1.0) * px).rgb); float e = l(m);
    float lo = min(e, min(min(a, b), min(c, d))); float hi = max(e, max(max(a, b), max(c, d))); vec2 dir = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); float r = max((a + b + c + d) * 0.03125, 0.0078); dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + r), -8.0, 8.0) * px;
    vec3 A = 0.5 * (texture2D(map, vUv + dir * -0.1667).rgb + texture2D(map, vUv + dir * 0.1667).rgb); vec3 B = A * 0.5 + 0.25 * (texture2D(map, vUv - dir * 0.5).rgb + texture2D(map, vUv + dir * 0.5).rgb); float q = l(B); gl_FragColor = vec4(q < lo || q > hi ? A : B, 1.0); }`;

export class Post {
  constructor(renderer, level) {
    this.renderer = renderer; this.exposure = 1; this.shade = new THREE.Color('#54518f'); this.near = 0; this.setLevel(level);
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.stage = new THREE.Scene(); this.stage.add(this.quad);
    const v = () => new THREE.Vector2(); this.soften = shader(SOFTEN, { map: null, px: v() }); this.down = shader(DOWN, { map: null, px: v(), bright: 0 }); this.up = shader(UP, { map: null, more: null, px: v(), amount: 1 }); this.edges = shader(EDGES, { map: null, px: v() });
    this.finish = shader(FINISH, { map: null, tAo: null, soft: null, glow: null, exposure: 1, bloom: 0.2, useAo: 1, shade: this.shade, focus: new THREE.Vector3(), look: new THREE.Vector3(), tone: 0, t1: new THREE.Vector4(), t2: new THREE.Vector4(), px: v() });
  }
  setLevel(q) {
    this.samples = q.samples; this.useAo = q.ao > 0; this.useSoft = q.soft; if (!this.useAo || this.points === q.ao) return; this.points = q.ao; this.ao?.dispose();
    this.ao = shader(AO, { tDepth: null, inv: new THREE.Matrix4(), px: new THREE.Vector2(), zoom: 1, strength: EFFECTS.ao.strength, R: EFFECTS.ao.radius }, { POINTS: q.ao });
  }
  size(w, h) {
    if (this.w === w && this.h === h && this.made === this.samples) return; this.w = w; this.h = h; this.made = this.samples; this.free(); const rt = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(a)), Math.max(2, Math.round(b)), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.main = rt(w, h, { depthBuffer: true, samples: this.samples }); this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.aoA = rt(w / 2, h / 2); this.aoB = rt(w / 2, h / 2); this.half = rt(w / 2, h / 2); this.soft = rt(w / 4, h / 4); this.soft2 = rt(w / 2, h / 2);
    this.flat = this.samples ? null : rt(w, h, { type: THREE.UnsignedByteType }); this.mips = [2, 4, 8, 16, 32].map((k) => rt(w / k, h / k)); this.sums = [2, 4, 8, 16].map((k) => rt(w / k, h / k));
  }
  free() { for (const t of [this.main, this.aoA, this.aoB, this.half, this.soft, this.soft2, this.flat, ...(this.mips || []), ...(this.sums || [])]) t?.dispose(); this.main?.depthTexture?.dispose(); }
  pass(m, to, set) { for (const k in set) m.uniforms[k].value = set[k]; this.quad.material = m; this.renderer.setRenderTarget(to); this.renderer.render(this.stage, this.cam); }
  render(scene, camera, wide = false) {
    const r = this.renderer; const { main, mips, sums } = this; const px = (t, k = 1) => new THREE.Vector2(k / t.width, k / t.height); r.setRenderTarget(main); r.clear(); r.render(scene, camera); const calls = r.info.render.calls; const tris = r.info.render.triangles; const kept = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    if (this.useAo) { this.pass(this.ao, this.aoA, { tDepth: main.depthTexture, inv: camera.projectionMatrixInverse, px: px(this.aoA), zoom: camera.projectionMatrix.elements[5] * 0.5, strength: EFFECTS.ao.strength * (1 + TUNED.ao * (TUNED.ao > 0 ? 2 : 1)) }); this.pass(this.soften, this.aoB, { map: this.aoA.texture, px: px(this.aoA) }); }
    const { distance: d, bloom: b } = EFFECTS; this.near += ((wide || !this.useSoft ? 0 : Math.min(1, d.amount * (1 + TUNED.blur))) - this.near) * 0.06; if (this.near > 0.01) { this.pass(this.down, this.half, { map: main.texture, px: px(main), bright: 0 }); this.pass(this.down, this.soft, { map: this.half.texture, px: px(this.half) }); this.pass(this.up, this.soft2, { map: this.soft.texture, more: this.soft.texture, px: px(this.soft), amount: 0 }); }
    this.pass(this.down, mips[0], { map: main.texture, px: px(main), bright: b.threshold }); for (let i = 1; i < mips.length; i++) this.pass(this.down, mips[i], { map: mips[i - 1].texture, px: px(mips[i - 1]), bright: 0 });
    let last = mips.at(-1); for (let i = sums.length - 1; i >= 0; i--) { this.pass(this.up, sums[i], { map: mips[i].texture, more: last.texture, px: px(last), amount: b.radius }); last = sums[i]; }
    const f = this.finish.uniforms; const T = TUNED; const close = 1 - Math.max(0, T.blur) * 0.65; f.focus.value.set(d.from * close, d.to * close, this.near); f.look.value.set(EFFECTS.colour * (1 + T.colour * 0.95), EFFECTS.contrast, EFFECTS.corners + T.corners * 1.3); f.t1.value.set(T.contrast, T.warm, T.pink, T.dark); f.t2.value.set(T.bright, 0, T.sharp > 0 ? T.sharp * 1.6 : T.sharp * 0.85, 0);
    this.pass(this.finish, this.flat, { map: main.texture, tAo: this.aoB.texture, soft: this.soft2.texture, glow: last.texture, exposure: this.exposure, px: px(main), bloom: b.strength * (1 + TUNED.bloom * (TUNED.bloom > 0 ? 7 : 1)), useAo: this.useAo ? 1 : 0, tone: EFFECTS.tone === 'aces' ? 1 : 0 });
    if (this.flat) this.pass(this.edges, null, { map: this.flat.texture, px: px(this.flat) }); r.shadowMap.autoUpdate = kept; this.stats = { calls, tris };
  }
}

// A photographer's studio, drawn once: a big warm lamp on the left, a cool window on the right, soft ceiling, light floor.
export function studio(renderer) {
  const s = new THREE.Scene(); const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; float lamp(vec3 n, vec3 to, float a, float b) { return smoothstep(a, b, dot(n, normalize(to))); }
      void main() { vec3 n = normalize(d); vec3 c = mix(vec3(0.40, 0.37, 0.38), vec3(0.62, 0.72, 0.90), smoothstep(-0.5, 0.7, n.y));
        c += vec3(1.0, 0.82, 0.56) * lamp(n, vec3(-0.85, 0.42, 0.45), 0.72, 0.95) * 2.8; c += vec3(1.0, 0.98, 0.94) * lamp(n, vec3(-0.15, 0.8, 0.62), 0.78, 0.96) * 2.2; c += vec3(0.56, 0.74, 1.0) * lamp(n, vec3(0.95, 0.25, -0.35), 0.6, 0.96) * 1.9; c += vec3(0.62, 0.68, 1.0) * lamp(n, vec3(0.1, 0.3, -1.0), 0.6, 0.95) * 0.8; gl_FragColor = vec4(c, 1.0); }` }); s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m));
  const p = new THREE.PMREMGenerator(renderer); const t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}
