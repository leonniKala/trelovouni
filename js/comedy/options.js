// What the player chose for the comedy scenes. mode: 'full' | 'short' (quicker, the joke stays) | 'calm' (no turning over, no cuts, no shaking).
const KEY = 'tr.anim'; const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const soft = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
export const MODES = { full: 'Πλήρεις', short: 'Σύντομες', calm: 'Ήρεμες' };
export const anim = { mode: soft() ? 'calm' : 'full', shake: true, funny: true, laughs: true, ...read() }; if (!MODES[anim.mode]) anim.mode = 'full';
export function setAnim(k, v) { anim[k] = v; try { localStorage.setItem(KEY, JSON.stringify(anim)); } catch { /* private window */ } }
// How much shorter everything between the jokes becomes.
export const pace = () => (anim.mode === 'short' ? 0.42 : 0.66);
