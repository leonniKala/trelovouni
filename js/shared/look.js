// The sliders of eikona.html. Every slider goes from -100 to 100 and 0 means "as the game was made".
// key: [name, what the left end does, what the right end does, smallest value]
export const LOOK_GROUPS = [
  { name: 'Εικόνα', items: {
    light: ['Φωτεινότητα', 'σκοτεινή', 'φωτεινή'], contrast: ['Κοντράστ', 'απαλή', 'έντονη'], colour: ['Ένταση χρωμάτων', 'ασπρόμαυρη', 'ζωηρή'], warm: ['Ζεστό ή ψυχρό', 'γαλάζιο', 'πορτοκαλί'], pink: ['Απόχρωση', 'πράσινη', 'ροζ'],
    dark: ['Σκούρα σημεία', 'πιο μαύρα', 'πιο ανοιχτά'], bright: ['Φωτεινά σημεία', 'πιο ήπια', 'πιο άσπρα'], sharp: ['Ευκρίνεια', 'απαλή', 'κοφτή'], corners: ['Σκούρες γωνίες οθόνης', 'καθόλου', 'πολύ', 0] } },
  { name: 'Φως', items: {
    sun: ['Δύναμη ήλιου', 'αδύναμος', 'δυνατός'], sunwarm: ['Χρώμα ήλιου', 'ψυχρό', 'χρυσαφί'], side: ['Από πού έρχεται ο ήλιος', 'μπροστά', 'πίσω'], high: ['Ύψος ήλιου', 'χαμηλά', 'ψηλά'], sky: ['Φως από τον ουρανό (HDRI)', 'λίγο', 'πολύ'], fill: ['Φως μέσα στις σκιές', 'λίγο', 'πολύ'], back: ['Φως στις άκρες από πίσω', 'λίγο', 'πολύ'], ao: ['Σκιές στις εσοχές', 'καθόλου', 'έντονες'] } },
  { name: 'Λάμψη', items: { bloom: ['Λάμψη γύρω από τα φώτα', 'καθόλου', 'πολλή'], lamps: ['Λαμπάκια και παράθυρα', 'σβηστά', 'δυνατά'], gems: ['Φως μέσα στους κρυστάλλους', 'λίγο', 'πολύ'] } },
  { name: 'Βράχος, πάγος, χιόνι', items: {
    relief: ['Ανάγλυφο στις πλάκες', 'λείο', 'έντονο'], cracks: ['Ρωγμές', 'καθόλου', 'έντονες'], rock: ['Βράχος', 'σκούρος', 'ανοιχτός'], ice: ['Πάγος', 'σκούρος', 'ανοιχτός'], iceblue: ['Χρώμα πάγου', 'άσπρος', 'βαθύ μπλε'], gloss: ['Γυαλάδα πάγου', 'ματ', 'καθρέφτης'], grass: ['Γρασίδι', 'σκούρο', 'ανοιχτό'], snowblue: ['Χρώμα χιονιού', 'κρεμ', 'γαλάζιο'], sparkle: ['Σπίθες στο χιόνι', 'καθόλου', 'πολλές'] } },
  { name: 'Ουρανός και αέρας', items: { skycol: ['Χρώματα ουρανού', 'ξεπλυμένα', 'έντονα'], clouds: ['Σύννεφα', 'καθόλου', 'πολλά'], fog: ['Ομίχλη μακριά', 'καθόλου', 'πυκνή'], blur: ['Θόλωμα μακριά', 'καθόλου', 'πολύ'], flakes: ['Χιονόπτωση', 'καθόλου', 'πυκνή'] } },
  { name: 'Κάμερα', items: { far: ['Απόσταση', 'κοντά', 'μακριά'], tilt: ['Ύψος', 'χαμηλά', 'ψηλά'], lens: ['Φακός', 'ζουμ', 'πλατύς'] } },
];
export const LOOK_KEYS = LOOK_GROUPS.flatMap((g) => Object.keys(g.items));
export const LOOK_TIMES = ['day', 'sunset', 'night'];
const LEAST = Object.fromEntries(LOOK_GROUPS.flatMap((g) => Object.entries(g.items).map(([k, l]) => [k, l[3] ?? -100])));
// Only known sliders with sensible numbers. What stands at 0 is left out.
export function cleanLook(raw) {
  const out = { day: {}, sunset: {}, night: {}, note: typeof raw?.note === 'string' ? raw.note.slice(0, 1500) : '' };
  for (const t of LOOK_TIMES) for (const k of LOOK_KEYS) { const v = raw?.[t]?.[k]; if (typeof v === 'number' && Number.isFinite(v)) { const n = Math.round(Math.max(LEAST[k], Math.min(100, v))); if (n) out[t][k] = n; } }
  return out;
}
