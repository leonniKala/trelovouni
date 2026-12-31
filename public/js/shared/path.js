// The shape of the world: two mountains and the path over them. Plain numbers, no 3D library.
// The path climbs the big mountain, crosses a bridge, winds around the jungle volcano and comes back over a high bridge.
export const LAST = 60; // the summit
const PI = Math.PI;
const SIDE = 4.48; const FAR = 33.5; // where the volcano stands: direction and distance
// A mountain is a spiral ledge from radius R0 at height Y0 to radius R1, H higher, TURN radians further on.
export const MAIN = { x: 0, z: 0, R0: 17.5, R1: 3.6, Y0: 0.5, H: 17, TURN: 13.8, START: 0.35, LEDGE: 1.55 };
export const VOLCANO = { x: Math.sin(SIDE) * FAR, z: Math.cos(SIDE) * FAR, R0: 11.7, R1: 4.2, Y0: 0.2, H: 12.6, TURN: 9.58, START: SIDE + PI + 0.4 - 4.1, LEDGE: 1.5 };
export const TOPS = { main: MAIN.Y0 + MAIN.H, volcano: VOLCANO.Y0 + VOLCANO.H };
export const MIDDLE = { x: VOLCANO.x * 0.4, z: VOLCANO.z * 0.4, a: SIDE + PI / 2 }; // for the camera that shows everything

export const spiral = (m, u) => {
  const a = m.START + m.TURN * u; const r = m.R0 + (m.R1 - m.R0) * u;
  return { x: m.x + Math.sin(a) * r, y: m.Y0 + m.H * u, z: m.z + Math.cos(a) * r, a, r };
};
const near = (d) => Math.atan2(Math.sin(d), Math.cos(d));
// Where the camera stands around a mountain (`to`: the direction of the other one, where it would be inside the rock).
const seen = (a, to) => { const d = near(a - to); return Math.abs(d) < 1.15 ? to + 1.15 * Math.sign(d || 1) : a; };
const climb = (m, from, to, other) => ({ kind: 'ledge', m, at: (t) => { const p = spiral(m, from + (to - from) * t); return { ...p, rot: p.a, view: seen(p.a, other) }; } });
const bridge = (p, q, sag, rot) => ({ kind: 'bridge', m: null, at: (t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t - Math.sin(Math.max(0, Math.min(1, t)) * PI) * sag, z: p.z + (q.z - p.z) * t, rot, view: rot }) });

const LEAVE = (4.2 - MAIN.START) / MAIN.TURN; const BACK = (SIDE + 0.3 + 2 * PI - MAIN.START) / MAIN.TURN; const LAND = 4.1 / VOLCANO.TURN;
const legs = [climb(MAIN, 0, LEAVE, SIDE), null, climb(VOLCANO, LAND, 1, SIDE + PI), null, climb(MAIN, BACK, 1, SIDE)];
legs[1] = bridge(legs[0].at(1), legs[2].at(0), 0.7, SIDE - PI / 2); legs[3] = bridge(legs[2].at(1), legs[4].at(0), 1.5, SIDE + PI / 2);
let total = 0;
for (const l of legs) { // a table of lengths, so that all tiles are equally far apart
  l.start = total; l.table = [0]; let p = l.at(0);
  for (let i = 1; i <= 400; i++) { const q = l.at(i / 400); l.table.push(l.table[i - 1] + Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z)); p = q; }
  l.length = l.table[400]; total += l.length;
}
export const STEP = total / (LAST - 1); // distance between two tiles
const portion = (l, d) => { if (d <= 0) return d / l.length; if (d >= l.length) return d / l.length; let a = 0; let b = 400; while (b - a > 1) { const c = (a + b) >> 1; if (l.table[c] <= d) a = c; else b = c; } return (a + (d - l.table[a]) / (l.table[b] - l.table[a])) / 400; };

const legOf = (i) => legs.findIndex((l, k) => i * STEP <= l.start + l.length + 1e-6 || k === legs.length - 1);
// The path near tile i, `d` tiles further on, continued past the end of its leg.
// rot: the side of the path that looks away from the rock. view: from which side the camera looks.
export function along(i, d = 0) { const k = legOf(i); const l = legs[k]; const p = l.at(portion(l, (i + d) * STEP - l.start)); p.leg = k; p.kind = l.kind; return p; }
export function tilePos(i) { return i >= LAST ? { x: 0, y: TOPS.main, z: 0.4, rot: 0, view: 0, leg: 4, kind: 'top' } : along(i); }
// A place on the path: w to the outside, h up.
export const beside = (p, w, h = 0) => [p.x + Math.sin(p.rot) * w, p.y + h, p.z + Math.cos(p.rot) * w];
export const LEGS = legs.map((l) => ({ kind: l.kind, length: l.length, from: l.start / STEP, to: (l.start + l.length) / STEP, at: (d) => l.at(portion(l, d)) }));
// Tiles with a roof of rock over them.
export const TUNNELS = [{ from: 14.5, to: 17.5, look: 'candy' }, { from: 32.5, to: 35.5, look: 'idol' }];
export const inTunnel = (i) => TUNNELS.find((t) => i >= t.from && i <= t.to);
const smooth = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
// Height of one mountain, r and a around its own middle: flat ledges, cliffs between them.
export function heightOf(m, r, a) {
  const first = (((a - m.START) % (PI * 2)) + PI * 2) % (PI * 2);
  const ring = (k) => { const u = (first + k * PI * 2) / m.TURN; return { r: m.R0 + (m.R1 - m.R0) * u, y: u < 0 ? 0 : m.Y0 + m.H * Math.min(u, 1) }; };
  let below = ring(-1);
  for (let k = 0; k < 5; k++) {
    const next = ring(k);
    if (r > next.r) { const from = below.r - m.LEDGE; const to = next.r + m.LEDGE; return below.y + (next.y - below.y) * smooth((from - r) / Math.max(0.6, from - to)); }
    below = next;
  }
  return m.Y0 + m.H;
}
export const centreOf = (p) => (Math.hypot(p.x - VOLCANO.x, p.z - VOLCANO.z) < FAR / 2 - 1 ? VOLCANO : MAIN);
export const groundAt = (x, z) => Math.max(...[MAIN, VOLCANO].map((m) => heightOf(m, Math.hypot(x - m.x, z - m.z), Math.atan2(x - m.x, z - m.z))));
// The handrail of a bridge on side w. The path turns in the middle of the ledge, but the big posts stand further on, at the edge of the rock.
// at(k): from 0, the first post, to 1, the last one; near the ends it goes up a little, on top of the ground.
export function railing(leg, w) {
  const ground = (d) => { const p = leg.at(d); const [x, , z] = beside(p, w); return groundAt(x, z); };
  const edge = (way) => { let top = -Infinity; for (let d = 0; d < 4; d += 0.05) { const y = ground(way(d)); if (y < top - 0.12) return Math.max(0, d - 0.2); top = Math.max(top, y); } return 0; };
  const from = edge((d) => d); const to = leg.length - edge((d) => leg.length - d); const posts = Math.round((leg.length - 3) / 2.1); const lift = [from, to].map((d) => Math.max(0, ground(d) - leg.at(d).y));
  return { from, to, posts, at(k) { const p = leg.at(from + (to - from) * k); p.y += lift[k < 0.5 ? 0 : 1] * Math.max(0, 1 - Math.min(k, 1 - k) * posts); return p; } };
}
// The length of a flight: around the mountain, or straight over to the other one. a, b: {x, y, z}
export function flight(a, b) { const m = centreOf(a); if (m !== centreOf(b)) return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); const [p, q] = [a, b].map((c) => ({ r: Math.hypot(c.x - m.x, c.z - m.z), a: Math.atan2(c.x - m.x, c.z - m.z) })); return Math.hypot(near(q.a - p.a) * ((p.r + q.r) / 2 + 1), q.r - p.r, b.y - a.y); }
// Milliseconds. Near things take a moment, far ones as long as the eye needs to follow; the longer the way, the faster it goes.
export const throwTime = (d) => Math.round(Math.min(2300, 330 + 105 * Math.max(0, d) ** 0.72)); // something thrown at somebody
export const fallTime = (ms, d) => Math.round(Math.min(2900, ms * Math.min(2.1, 0.72 + 0.04 * Math.max(0, d)))); // somebody sent flying; ms: how long that kind of flight takes over two tiles
export const tilesApart = (i, k) => flight(tilePos(i), tilePos(k));
// How far (sideways) the walked path is from a point of about the same height.
const SAMPLES = []; for (let i = 0; i <= (LAST - 1) * 4; i++) SAMPLES.push({ s: i / 4, ...along(i / 4) });
export function nearest(p) { let best = null; let d = Infinity; for (const q of SAMPLES) { const e = (q.x - p.x) ** 2 + (q.y - p.y) ** 2 * 1.5 + (q.z - p.z) ** 2; if (e < d) { d = e; best = q; } } return best; }
export function pathGap(p, up = 3, down = 4) { let d = Infinity; for (const q of SAMPLES) if (q.y - p.y < up && p.y - q.y < down) d = Math.min(d, (q.x - p.x) ** 2 + (q.z - p.z) ** 2); return Math.sqrt(d); }
