import { LOOK_KEYS, cleanLook } from './shared/look.js';
// All the knobs of the picture in one place: quality, time of the day, light, materials, effects.
// Change a number here, reload the page, look at the mountain.

// ------------------------------------------------------------ quality
// pixels: most pixels per point of the screen. most: most pixels of the whole picture, bigger screens (4K) stretch it. shadow: size of the shadow picture, 0 = none. samples: smooth edges (MSAA), 0 = a cheaper filter (FXAA).
// scale: how much of the width and height is really drawn. The rest is added by FSR (post.js), which costs the card far less. 1 = every pixel is drawn.
// ao: points per pixel for the soft shade in corners, 0 = none. soft: soft distance. detail: small things (grass, moss, stones, knots).
// mesh: how round small things are, 1 = as round as they are drawn. lamps: real lamps near the camera. gems: 'glass' | 'plain' crystals. fine: the finest grain on rock, ice and snow.
export const QUALITY = {
  max: { name: 'Μέγιστη', pixels: 1.75, most: 2560 * 1440, scale: 1, shadow: 2048, samples: 2, ao: 12, soft: true, detail: 1, mesh: 1, lamps: 3, gems: 'glass', fine: true, flakes: 500 },
  high: { name: 'Υψηλή', pixels: 1.75, most: 2560 * 1440, scale: 0.77, shadow: 2048, samples: 2, ao: 12, soft: true, detail: 1, mesh: 1, lamps: 3, gems: 'glass', fine: true, flakes: 500 },
  medium: { name: 'Μεσαία', pixels: 1.25, most: 2240 * 1260, scale: 0.77, shadow: 1536, samples: 2, ao: 8, soft: true, detail: 0.5, mesh: 0.72, lamps: 1, gems: 'glass', fine: true, flakes: 350 },
  low: { name: 'Χαμηλή', pixels: 1, most: 1920 * 1080, scale: 0.77, shadow: 1024, samples: 0, ao: 0, soft: false, detail: 0.15, mesh: 0.5, lamps: 0, gems: 'plain', fine: false, flakes: 200 },
};

// ------------------------------------------------------------ time of the day
// low, warm, mid, high, top: the sky from the horizon upwards. glow, disc: the sun (or the moon) and its light in the air. height: how high it stands.
// cloud, under: the bright and the shaded side of clouds. far: colour of the air. ground: snow far away.
// sun: the lamp that throws shadows. hemi, earth: light from the sky and from the ground. rim: cold light from behind. back: the visible sun from behind.
// shade: colour of soft shadows. env: how much light and reflection comes from the picture of the sky itself (see skylight in looks.js). lamps: how bright windows and bulbs are. gems: light inside the crystals. expo: how long the film is exposed.
const DAY = { low: '#e6f3ff', warm: '#cbe6ff', mid: '#9ccdfb', high: '#62a9f2', top: '#2f7fdd', glow: '#fff1cc', disc: 0.6, height: 0.42, clouds: 0.85, cloud: '#ffffff', under: '#c6d7f3', stars: 0, aurora: 0, lamps: 0.35, gems: 0.25, far: '#c3dbf8', ground: '#fbfcff', hemi: '#aecbff', earth: '#a8a4b4', hemiI: 0.3, sun: '#ffe9c6', sunI: 2.5, rim: '#b5dbff', rimI: 0.5, back: '#fff2d8', backI: 0.3, shade: '#4a6cb4', env: 0.6, expo: 1.07 };
const SUNSET_ = { low: '#ffd27e', warm: '#ffb288', mid: '#f09db2', high: '#b49be0', top: '#6f98e2', glow: '#ffb45e', disc: 1, height: 0.095, clouds: 0.8, cloud: '#ffd0a8', under: '#a883b8', stars: 0, aurora: 0, lamps: 0.85, gems: 0.4, far: '#caa9c6', ground: '#f3effa', hemi: '#c5dcff', earth: '#ab8dba', hemiI: 0.2, sun: '#ffd6a0', sunI: 2.6, rim: '#b5dbff', rimI: 0.5, back: '#ffa35a', backI: 1.5, shade: '#54518f', env: 0.55, expo: 0.98 };
const NIGHT = { low: '#a868c4', warm: '#7448b4', mid: '#432f98', high: '#241d6c', top: '#100d40', glow: '#c9d8ff', disc: 0, height: 0.5, clouds: 0.35, cloud: '#8a74c8', under: '#3a2f82', stars: 1, aurora: 1, lamps: 1.9, gems: 0.9, far: '#46378c', ground: '#a9a2e4', hemi: '#9a94f0', earth: '#6a4a9c', hemiI: 0.3, sun: '#d2caff', sunI: 1.0, rim: '#b5dbff', rimI: 0.5, back: '#b07cf5', backI: 0.9, shade: '#2c2874', env: 0.8, expo: 1.04 };
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, typeof a[n] === 'string' ? '#' + hex(a[n]).map((v, i) => Math.round(v + (hex(b[n])[i] - v) * k).toString(16).padStart(2, '0')).join('') : a[n] + (b[n] - a[n]) * k]));
export const TIMES = { day: { name: 'Μέρα', ...DAY }, sunset: { name: 'Ηλιοβασίλεμα', ...SUNSET_ }, night: { name: 'Νύχτα', ...NIGHT } };
// "auto": the day passes while they climb. One entry for every land of the path.
// The last climb: still night, but with a full moon, so that heroes, snow and rock are easy to see.
const MOONLIT = { ...NIGHT, sun: '#f1ecff', sunI: 1.75, ground: '#8f88cf', hemi: '#c3c4ff', earth: '#8a74b8', hemiI: 0.45, rimI: 0.8, back: '#c9a2ff', backI: 1.1, shade: '#403c94', env: 0.85, expo: 1.03 };
export const JOURNEY = [DAY, { ...DAY, low: '#ece6ff', warm: '#d3d6ff', mid: '#aebff8', high: '#8aa2ec', top: '#6a86de', far: '#ccd0f6', under: '#bcc0ec', sun: '#ffecd2', shade: '#5c66ae', gems: 0.4, lamps: 0.55 }, SUNSET_, mix(SUNSET_, NIGHT, 0.42), MOONLIT];
export const moodOf = (land) => (chosen.time === 'auto' ? JOURNEY[land] : TIMES[chosen.time]);

// ------------------------------------------------------------ light
export const LIGHT = {
  reach: { follow: 22, all: 46 }, // half the width of the ground that gets sharp shadows
  bias: -0.0005, normalBias: 0.05, radius: 4,
  side: [0.62, 1.12], // the sun stays on its own side, but never frontal and never fully behind: smallest and largest turn from the camera
  climb: 0.84, // height of the lamp
};

// ------------------------------------------------------------ materials
export const MATERIAL = {
  rock: { rough: 0.84, bump: 0.6 }, moss: { rough: 0.92 }, snow: { rough: 0.92, bump: 0.16, sparkle: 1 },
  ice: { rough: [0.16, 0.36], clearcoat: 0.4, clearcoatRoughness: 0.16, bump: 0.16, edge: 0.42 },
  gem: { rough: 0.12, ior: 1.31, transmission: 0.4, thickness: 0.7 }, tile: { rough: 0.42 }, wood: { rough: 0.72 }, gold: { rough: 0.28, metal: 0.8 },
};

// ------------------------------------------------------------ effects
export const EFFECTS = {
  tone: 'neutral', // or 'aces'
  bloom: { strength: 0.24, radius: 0.78, threshold: 1.25 }, ao: { strength: 1.75, radius: 1.5 },
  distance: { from: 58, to: 170, amount: 0.55 }, // soft far background; off in the view of everything
  colour: 1.06, contrast: 0.2, corners: 0.08,
};

// ------------------------------------------------------------ camera
// up: how much higher than the player the camera looks, so that some sky is seen
// bridge: how much steeper it looks on the bridges, over the rail
export const CAMERA = { fov: 41, tilt: 0.25, bridge: 0.2, up: 0.025, far: 17.5, ahead: 23, all: 66, menu: 64 };

// ------------------------------------------------------------ the sliders of eikona.html
// TUNED: where every slider stands now, from -1 to 1. It glides from one hour to the next like the light does.
export const TUNED = Object.fromEntries(LOOK_KEYS.map((k) => [k, 0])); let look = cleanLook(null); let quick = 0;
export function setLook(next) { look = cleanLook(next); quick = 0.6; }
export const lookTime = (land) => (chosen.time !== 'auto' ? chosen.time : ['day', 'day', 'sunset', 'sunset', 'night'][land] || 'sunset');
export function glide(land, dt) { quick = Math.max(0, quick - dt); const k = 1 - Math.exp(-dt * (quick ? 14 : 1.3)); const set = look[lookTime(land)]; for (const n in TUNED) { const want = (set[n] || 0) / 100; TUNED[n] += (want - TUNED[n]) * k; if (Math.abs(want - TUNED[n]) < 0.0005) TUNED[n] = want; } }

// ------------------------------------------------------------ what the player chose
const KEY = 'tr.gfx'; const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const chosen = { quality: 'auto', time: 'auto', ...read() }; const listeners = new Set();
if (!QUALITY[chosen.quality]) chosen.quality = 'auto'; if (!TIMES[chosen.time]) chosen.time = 'auto';
export function choose(change, keep = true) { Object.assign(chosen, change); if (keep) try { localStorage.setItem(KEY, JSON.stringify(chosen)); } catch { /* private window */ } listeners.forEach((f) => f(chosen)); }
export const watch = (f) => { listeners.add(f); return () => listeners.delete(f); };
const touch = () => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } };
export const LEVELS = ['high', 'medium', 'low']; // the way down for a slow device; 'max' is only for who asks for it
export const startLevel = () => (chosen.quality === 'auto' ? (touch() ? 'medium' : 'high') : chosen.quality);
// Small things are built once, when the page opens.
export const built = () => QUALITY[startLevel()] || QUALITY.high;
