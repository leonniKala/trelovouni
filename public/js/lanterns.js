// The lanterns of the jungle and of the last climb in the night: where they are, and their light. They all burn all the time, wherever the camera is.
// A real lamp costs a lot on every point of the screen, so three.js gets only a few of them (see lightHalos in looks.js). These lanterns never move:
// their places are written into the shader of every material, and only what is near them does the sum.
import * as THREE from 'three';
import { LAST, LEGS, TOPS, TUNNELS, along, beside, railing } from './shared/path.js';

const { bridges, trail, night } = (() => {
  const bridges = []; for (const w of [-1.5, 1.5]) { const side = railing(LEGS[1], w); for (let i = 1; i < side.posts; i += 2) bridges.push({ p: side.at(i / side.posts), w }); }
  const l = LEGS[2]; const trail = []; for (let i = Math.ceil(l.from) + 0.5, n = 0; i < l.to - 0.4; i++, n++) if (!TUNNELS.some((t) => i > t.from - 0.8 && i < t.to + 0.8)) trail.push({ i, tall: n % 2 === 0 });
  const e = LEGS[4]; const night = [0.6, 2.6, 4.6].map((d) => Math.round(e.from + d) + 0.5);
  return { bridges, trail, night };
})();
// Lanterns along the path stand between two tiles, because out of the tiles come the surprises. tall: hangs from a branch on the side of the rock.
export const TRAIL = trail;
// Three big ones on the way to the summit, also between two tiles, on the side of the rock.
export const NIGHT = night;
export const NIGHT_AT = [-0.62, 1.72]; // how far from the middle of the path the light hangs, and how high
// The summit: the lamps on the golden fence (world.js puts them there), and the light that falls out of the clock tower on the winner.
const summit = (() => { const e = along(LAST - 1); const gap = Math.atan2(e.x, e.z); const y = TOPS.main + 0.2; const list = [[0, y + 2.7, 1, 5]]; for (let i = 0; i < 14; i += 3) { const a = gap + 0.62 + (i / 13) * (Math.PI * 2 - 1.24); list.push([Math.sin(a) * 2.36, y + 1.38, Math.cos(a) * 2.36, 4]); } return list; })();
// x, y, z of the light and how strong it is
const GROUPS = [[...bridges.map(({ p, w }) => [...beside(p, w * 0.95, 0.85), 10]), ...trail.map(({ i, tall }) => (tall ? [...beside(along(i), -0.6, 1.35), 15] : [...beside(along(i), 1.3, 0.6), 8]))], [...night.map((i) => [...beside(along(i), ...NIGHT_AT), 14]), ...summit]];
export const LAMPLIGHT = { value: 1 };

const REACH = 6; const f = (x) => x.toFixed(3);
// Every group has a ball around it: whatever is outside of it skips the whole sum.
const ball = (list) => { const mid = [0, 1, 2].map((k) => list.reduce((s, l) => s + l[k], 0) / list.length); return { mid, wide: Math.max(...list.map((l) => Math.hypot(...mid.map((m, k) => l[k] - m)))) + REACH }; };
THREE.ShaderChunk.lights_pars_begin += `\nuniform float uLamplight;\n${GROUPS.map((list, g) => `const vec4 LANTERNS${g}[${list.length}] = vec4[${list.length}](${list.map((l) => `vec4(${l.map(f).join(', ')})`).join(', ')});`).join('\n')}\n`;
THREE.ShaderChunk.lights_fragment_end += `
#if defined( RE_Direct ) && defined( STANDARD )
  if (uLamplight > 0.0) { vec3 spot0 = (-vViewPosition) * mat3(viewMatrix) + cameraPosition; float sum0 = 0.0; vec3 way0 = vec3(0.0); vec3 off0;
    ${GROUPS.map((list, g) => { const { mid, wide } = ball(list); return `off0 = spot0 - vec3(${mid.map(f).join(', ')});
    if (dot(off0, off0) < ${f(wide * wide)}) for (int i = 0; i < ${list.length}; i++) { vec3 to0 = LANTERNS${g}[i].xyz - spot0; float d0 = dot(to0, to0); if (d0 > ${f(REACH * REACH)}) continue; float edge1 = 1.0 - d0 / ${f(REACH * REACH)}; float w0 = LANTERNS${g}[i].w * edge1 * edge1 / (d0 + 0.5); sum0 += w0; way0 += to0 * (w0 / sqrt(d0 + 0.0001)); }`; }).join('\n    ')}
    if (sum0 > 0.001) { IncidentLight lamp0; lamp0.color = vec3(1.0, 0.42, 0.1) * sum0 * uLamplight; lamp0.direction = normalize((viewMatrix * vec4(way0, 0.0)).xyz + geometryNormal * sum0 * 0.25); lamp0.visible = true; RE_Direct(lamp0, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); } }
#endif`;
// Materials without a shader of their own get the brightness here, the others in carry() of surfaces.js.
THREE.MeshStandardMaterial.prototype.onBeforeCompile = (s) => { s.uniforms.uLamplight = LAMPLIGHT; };
