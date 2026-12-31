// Mountain, traps, things to throw, characters. Used by the server and the browser.
import { LAST, tilesApart, throwTime, fallTime } from './path.js';
export { LAST };

export const BACKFIRE = 0.5; // chance that a weapon hits the one who used it
export const LUCKY = 0.25; // chance that a trap turns out well
export const luckOf = (trap) => (trap === 'catapult' ? 0.5 : LUCKY); // the catapult throws both ways equally often
export const MAX_LOSS = 12; // nobody is sent further back than this in one go, whatever happens to them
export const MAX_PLAYERS = 7; // as many as the characters
export const FREE_ROLL = 5; // a die this high breaks the ice

// Tiles with a question mark hide a trap or a weapon; nobody sees which until somebody stands on it.
// Without a map made by hand (plan.js) these are the even tiles. The big falls always end on a quiet one.
export const TRAPS = {
  plain: { name: 'Χιόνι', info: 'Ένα ήσυχο τετράγωνο. Εδώ δεν γίνεται τίποτα.' },
  mystery: { name: 'Έκπληξη', info: 'Κάτι κρύβεται μέσα στο βουνό. Παγίδα ή όπλο; Θα το μάθεις μόλις πατήσεις.' },
  catapult: { name: 'Καταπέλτης', info: 'Σε πετάει μακριά, όπου του έρθει.' },
  eagle: { name: 'Κοντόφθαλμος αετός', info: 'Σε περνάει για κοτόπουλο, σε αρπάζει και σε αφήνει αλλού.' },
  spring: { name: 'Κρυμμένο ελατήριο', info: 'Κουτουλάς σε ένα σύννεφο και καρφώνεσαι σε ένα έλατο.' },
  yeti: { name: 'Ο Γέτι', info: 'Σε αγκαλιάζει και χάνεις μία σειρά.' },
  ice: { name: 'Λεπτός πάγος', info: 'Γίνεσαι παγάκι. Λιώνεις με 5, με 6 ή με διπλές. Ή αν σε χτυπήσουν.' },
  bear: { name: 'Αρκούδα που κοιμάται', info: 'Την ξυπνάς, σηκώνεται και σου δίνει μια καρπαζιά.' },
  penguins: { name: 'Πιγκουίνοι μπόουλινγκ', info: 'Έρχονται με φόρα και είσαι η κορίνα.' },
  goat: { name: 'Νευρική κατσίκα', info: 'Σε κουτουλάει.' },
  elephant: { name: 'Ελέφαντας με συνάχι', info: 'Σε ρουφάει με την προβοσκίδα και φτερνίζεται. Όπου σε βγάλει!' },
  cannon: { name: 'Κανόνι του τσίρκου', info: 'Δεν ήταν σπηλιά. Σκας στο απέναντι βουνό και μετά πέφτεις πάλι στον δρόμο.' },
  seesaw: { name: 'Τραμπάλα με φώκια', info: 'Κάθεσαι στη μία άκρη και στην άλλη πέφτει μια χορτάτη φώκια.' },
  ostrich: { name: 'Στρουθοκάμηλος ταξί', info: 'Σε παίρνει χωρίς να ρωτήσει, τρέχει και χώνει το κεφάλι στο χιόνι. Από το τελευταίο τετράγωνο, αν έχεις τύχη, σε πάει ως την κορυφή!' },
  summit: { name: 'Κορυφή', info: 'Όποιος φτάσει πρώτος κερδίζει!' },
};

export const ITEMS = {
  snowball: { name: 'Χιονόμπαλα', text: 'Στο κεφάλι!', target: true },
  cake: { name: 'Τούρτα στη μούρη', text: 'Δεν βλέπει τίποτα: στην επόμενη σειρά ρίχνει ένα ζάρι.', target: true },
  glove: { name: 'Γάντι του μποξ', text: 'Στέλνεις ένα δωράκι. Έχει μέσα γροθιά με ελατήριο!', target: true },
  slipper: { name: 'Παντόφλα της μαμάς', text: 'Στρίβει στις γωνίες και βρίσκει πάντα τον πιο ψηλό αντίπαλο.' },
  cracker: { name: 'Βαρελότο', text: 'Σκάει δίπλα σε κάποιον. Χτυπάει κι όσους είναι μέχρι 3 τετράγωνα γύρω του.', target: true },
  penguin: { name: 'Πιγκουίνος τορπίλη', text: 'Γλιστράει προς τα πάνω και χτυπάει τον πρώτο που θα βρει.' },
  bigball: { name: 'Γιγάντια χιονόμπαλα', text: 'Την κυλάς κάτω. Χτυπάει όποιον είναι μέχρι 15 τετράγωνα πιο κάτω.' },
  banana: { name: 'Μπανανόφλουδα', text: 'Την αφήνεις εδώ. Όποιος περάσει γλιστράει.' },
  clown: { name: 'Κλόουν στο κουτί', text: 'Γυρίζει η μανιβέλα, παίζει μουσικούλα… και πετάγεται ένας κλόουν που τον γλείφει και τον κουτουλάει.', target: true },
  pizza: { name: 'Ιπτάμενη πίτσα', text: 'Του τυλίγει το κεφάλι. Το τυρί τεντώνεται σαν λάστιχο και τον τινάζει.', target: true },
  rocket: { name: 'Έλατο πύραυλος', text: 'Το καβαλάς και φεύγεις.' },
};

// How far everything sends you, from the first number to the second. ahead: with luck (a trap), or what it is for (the rocket).
// The page of the map can change them; only the changed ones are passed around as `custom`.
export const STEPS = {
  catapult: { back: [2, 6], ahead: [4, 9] }, goat: { back: [5, 5], ahead: [5, 5] }, eagle: { back: [9, 11], ahead: [9, 11] }, spring: { back: [5, 7], ahead: [5, 7] }, yeti: { ahead: [6, 6] }, ice: { ahead: [4, 4] }, bear: { back: [6, 6], ahead: [8, 8] }, penguins: { back: [4, 4], ahead: [4, 4] },
  elephant: { back: [3, 11], ahead: [3, 11] }, cannon: { back: [9, 9], ahead: [9, 9] }, seesaw: { back: [7, 7], ahead: [7, 7] }, ostrich: { back: [10, 10], ahead: [10, 10] },
  snowball: { back: [3, 3] }, cake: { back: [3, 3] }, glove: { back: [7, 7] }, slipper: { back: [2, 2] }, cracker: { back: [5, 5] }, penguin: { back: [6, 6] }, bigball: { back: [5, 5] }, banana: { back: [4, 4] }, clown: { back: [6, 6] }, pizza: { back: [5, 5] }, rocket: { ahead: [6, 6], back: [6, 6] },
};
export const stepsOf = (kind, custom) => ({ ...STEPS[kind], ...custom?.[kind] });
export const count = ([a, b]) => (a === b ? String(a) : `${a} έως ${b}`);
// What a trap or a weapon does, with its numbers.
export function describe(kind, custom) {
  const { back, ahead } = stepsOf(kind, custom); const t = ITEMS[kind]?.text || TRAPS[kind].info; const out = [t];
  if (kind === 'rocket') return `${t} ${count(ahead)} μπροστά. Αν γυρίσει πάνω σου, ${count(back)} πίσω.`;
  if (kind === 'catapult') return `${t} Τις μισές φορές ${count(back)} πίσω, τις άλλες μισές ${count(ahead)} μπροστά.`;
  if (back) out.push(`${count(back)} πίσω.`); if (ahead) out.push(`Αν έχεις τύχη, ${count(ahead)} μπροστά.`); return out.join(' ');
}

// What the mountain hides: how many of each, and the lowest tile where it makes sense.
const HIDDEN = [
  ['eagle', 2, 14], ['cannon', 1, 12], ['elephant', 1, 12], ['ostrich', 1, 12], ['seesaw', 1, 8], ['spring', 2, 8], ['bigball', 1, 8], ['slipper', 1, 6], ['catapult', 2], ['goat', 2], ['bear', 1], ['yeti', 1], ['ice', 1], ['penguins', 1],
  ['glove', 2], ['clown', 1], ['pizza', 1], ['cake', 1], ['snowball', 2], ['banana', 1], ['penguin', 1], ['rocket', 1], ['cracker', 1],
];
// A new layout for every game. Known only to the server.
export function dealBoard(rng = Math.random) {
  const board = Array.from({ length: LAST + 1 }, (_, i) => ({ type: i === LAST ? 'summit' : 'plain' }));
  const free = []; for (let i = 2; i < LAST; i += 2) free.push(i);
  for (const [kind, count, min = 2] of HIDDEN) for (let n = 0; n < count; n++) {
    const fits = free.filter((i) => i >= min); const i = fits[Math.floor(rng() * fits.length)]; free.splice(free.indexOf(i), 1);
    board[i] = ITEMS[kind] ? { type: 'weapon', item: kind } : { type: kind };
  }
  return board;
}
// What everybody may know about the tiles.
export const TILES = Array.from({ length: LAST + 1 }, (_, i) => { const type = i === LAST ? 'summit' : i && i % 2 === 0 ? 'mystery' : 'plain'; return { i, type, ...TRAPS[type] }; });

export const CHARS = {
  granny: { name: 'Κυρά Λίτσα', color: '#9a5de0', line: 'Ανέβηκε μόνο για να σου πει να βάλεις ζακέτα.' },
  grandpa: { name: 'Παππούς Μήτσος', color: '#2f9e5b', line: 'Στα χρόνια του το ανέβαιναν ξυπόλυτοι. Δύο φορές τη μέρα.' },
  octopus: { name: 'Καπετάν Χταπόδιος', color: '#ea6fb4', line: 'Τόσα χέρια και πάλι δεν προλαβαίνει να πιαστεί.' },
  baby: { name: 'Μπέμπης Μπουσούλας', color: '#3f8fe8', line: 'Δεν περπατάει ακόμα. Σε προσπερνάει μπουσουλώντας.' },
  sausage: { name: 'Λάκης Λουκάνικος', color: '#e8573f', line: 'Έφερε και τη μουστάρδα του. Για καλό και για κακό.' },
  robot: { name: 'Τενεκές ο Τρίτος', color: '#e8961a', line: 'Έχει μία ρόδα και καθόλου φρένα.' },
  dragon: { name: 'Σεφ Δρακούλης', color: '#3fae5a', line: 'Ψήνει τα μπισκότα με την ανάσα του. Συνήθως τα καίει.' },
};

// Milliseconds on one tile: the old people take their time. Long walks go faster, so that nobody waits more than 7 seconds.
export const PACE = { grandpa: 540, granny: 480, octopus: 400, baby: 340, sausage: 500, robot: 300, dragon: 440 };
export const stepTime = (char, n) => Math.min(PACE[char] ?? 430, 7000 / n);
export const BRAKE = { robot: 700 }; // extra time on the last tile
// How long the browser takes to show an event (ms). The server uses it to pace robots. char: who walks.
// The comedy scenes: how long up to the blow, and how long from there to the end. Measured (longest variant). A ! is the weapon that comes back.
// SLOW: how many times longer the comedy scenes last than they were made (1 = as made, 1.5 = half as long again).
export const SLOW = 1.5;
const SCENES = {
  snowball: [1800, 3600], 'snowball!': [2300, 4300], slipper: [1450, 3500], 'slipper!': [1900, 4100], glove: [1200, 3900], 'glove!': [2300, 4600], cake: [1400, 3300], 'cake!': [1900, 3900], cracker: [1600, 3700], 'cracker!': [2300, 4200], clown: [1600, 3800], 'clown!': [2600, 4300], 'banana!': [2200, 4400], pizza: [1450, 3900], 'pizza!': [1900, 4400], rocket: [1000, 4250], 'rocket!': [1000, 5200], banana: [1450, 2200], slip: [250, 3750], goat: [950, 4200], eagle: [1200, 6950], bear: [1400, 4650], catapult: [1200, 5050], seesaw: [2850, 5250], spring: [1000, 5150], elephant: [1200, 4400], cannon: [2100, 3950], ostrich: [1200, 6000],
};
// The flights take as long as their way is (path.js). These say how much longer or shorter than what was measured above.
const FALL = { eagle: 2500, rocket: 2125, 'rocket!': 2125, seesaw: 1850, spring: 1500, catapult: 1500, cannon: 1450, elephant: 1300 }; const STILL = ['ostrich'];
const fell = (e) => { if (e.from === undefined || STILL.includes(e.by)) return 0; const ms = FALL[e.by] ?? 1050; return Math.round(0.8 * (fallTime(ms, tilesApart(e.from, e.path.at(-1))) - ms)); };
const threw = (e) => (e.at === undefined || e.kind === 'rocket' || (e.kind === 'banana' && !e.backfire) ? 0 : Math.round((((d) => (d < 11 ? 500 * throwTime(d) / throwTime(12) : throwTime(d)))(tilesApart(e.from, e.at)) - 500) * (e.backfire ? 1.4 : 1)));
export function duration(e, char) {
  switch (e.t) {
    case 'turn': return 1200;
    case 'dice': return 2700;
    case 'move': if (e.by) return SLOW * ((SCENES[e.by]?.[1] ?? 5000) + fell(e)); return { walk: 500 + e.path.length * stepTime(char, e.path.length) + (BRAKE[char] || 0), eagle: 5500, spring: 4900, sneeze: 3400, cannon: 5200, seesaw: 3200, ostrich: 2700 + e.path.length * 200, roll: 1100 + e.path.length * 250, slap: 3100 }[e.mode] ?? 3500;
    case 'trap': if (SCENES[e.kind]) return 1250 + SLOW * (SCENES[e.kind][0] + (e.dest === undefined ? SCENES[e.kind][1] : 0)); return 1250 + ({ elephant: 4000, cannon: 3900, seesaw: 2600, ostrich: 2400, yeti: 3300, bear: 3600, eagle: 2000, spring: 2000 }[e.kind] ?? 2700); // first it comes out of the mountain
    case 'found': return 3150;
    case 'item': { const s = SCENES[e.kind + (e.backfire ? '!' : '')]; if (s) return SLOW * (s[0] + threw(e) + (e.dest === undefined ? s[1] : 0)); } if (e.kind === 'clown') return e.backfire ? 7700 : 7100; if (e.kind === 'pizza') return e.backfire ? 5500 : 4900; return e.kind === 'rocket' || e.kind === 'banana' ? 2000 : e.backfire ? 5200 : 4200;
    case 'slip': return e.by ? 0 : SLOW * (SCENES.slip[0] + (e.dest === undefined ? SCENES.slip[1] : 0));
    case 'status': return e.by ? 0 : e.on ? 1400 : 500;
    case 'note': return 1900;
    case 'banana': return 700;
    case 'end': return 1500;
    default: return 0;
  }
}
