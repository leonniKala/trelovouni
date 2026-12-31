// Somebody steps on a peel that was lying there: the feet go one way, the rest the other, at once. The joke comes after the landing.
import * as J from './gags.js';

async function slip(x) {
  const { p, peel: m } = x; if (m) x.w.scene.add(m); x.shot(p, { dist: 7 }); x.audience.watch(p.root); x.sfx('squish'); x.sfx('slip', { rate: 1.3 }); x.mood(p, 'surprise', { gaze: null }); x.voice(p, 'oh'); await x.tween(170, (k) => { p.flip.rotation.z = -x.away * 0.5 * k; m?.position.copy(p.root.position); }); if (m) m.visible = false; x.stars(x.home(p), 6); x.boing(p, 7);
  return (to) => x.fall(p, to, { land: x.pick('bottom', 'pancake', 'belly'), high: 2.2, flips: -1, ms: 950, crown: m, gag: () => x.pick(J.stagger, J.casual, J.bump)(x, p) });
}
export const SLIPS = [slip, slip, slip];
