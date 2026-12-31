// The songs, written as notes. Four are our own; the galop is by Offenbach (1858) and the rag by Joplin (1902), old and free for everybody.
// "E5:2" is a note and how many steps it lasts, "-" is a rest, "|" a bar. chords: one for every bar of 8 steps, or two with a dot ("C.G").
// up: moves everything by so many half tones. swing: how late the steps in between come, for a hopping walk.
const DANCE = 'G4:2 C5:2 E5:2 G5:4 E5:2 G5:4 | A5:2 G5:2 E5:2 C5:4 E5:2 G5:4 | A5:2 A5:2 C6:2 A5:4 F5:2 A5:4 | G5:2 F5:2 D5:2 B4:4 D5:2 G5:4 | G4:2 C5:2 E5:2 G5:4 E5:2 G5:4 | C6:2 B5:2 A5:2 E5:4 A5:2 C6:4 | A5:2 F5:2 A5:2 C6:2 B5:2 G5:2 A5:2 B5:2 | C6:4 G5:2 E5:2 C5:4 -:4';
const BRIDGE = 'F5:3 F5:1 A5:2 C6:2 A5:4 F5:4 | E5:3 E5:1 G5:2 C6:2 G5:4 E5:4 | D5:3 D5:1 G5:2 B5:2 G5:4 D5:4 | E5:2 F5:2 G5:2 A5:2 G5:8 | F5:3 F5:1 A5:2 C6:2 A5:4 F5:4 | E5:3 E5:1 G5:2 C6:2 G5:4 E5:4 | D5:2 E5:2 F#5:2 A5:2 C6:4 A5:4 | G5:2 G5:2 A5:2 B5:2 D6:4 G5:4';
const DC = 'C C F G C Am F.G C'; const BC = 'F C G C F C D G';

const HILL_A = 'E5:1 G5:1 C6:2 G5:2 E5:2 | F5:1 A5:1 C6:2 A5:4 | G5:1 F5:1 E5:2 C5:2 E5:2 | D5:2 G4:2 D5:4 | E5:1 G5:1 C6:2 G5:2 E5:2 | F5:1 A5:1 C6:2 D6:2 C6:2 | B5:1 A5:1 G5:2 A5:1 G5:1 D5:2 | C5:2 G5:2 C5:2 -:2';
const HILL_B = 'A5:3 A5:1 C6:2 A5:2 | G5:3 G5:1 C6:2 G5:2 | F5:2 E5:2 D5:2 F5:2 | E5:2 G5:2 E5:4 | A5:3 A5:1 C6:2 A5:2 | G5:3 E5:1 G5:2 C6:2 | D6:2 C6:2 A5:2 F#5:2 | G5:2 A5:1 B5:1 D6:2 -:2';
const SUN_A = 'G5:3 E5:3 C5:2 | D5:3 E5:3 G5:2 | A5:3 G5:3 E5:2 | G5:6 -:2 | G5:3 E5:3 C5:2 | D5:3 E5:3 F5:2 | E5:1 E5:1 D5:2 D5:1 E5:1 D5:2 | C5:4 -:4';
const SUN_B = 'C6:2 C6:1 A5:3 F5:2 | A5:2 G5:1 E5:3 C5:2 | D5:2 D5:1 F5:3 A5:2 | G5:6 -:2 | C6:2 C6:1 A5:3 F5:2 | A5:2 G5:1 E5:3 G5:2 | F5:1 E5:1 D5:2 B4:2 D5:2 | G5:4 -:4';
const TOY_A = 'C5:1 E5:1 G5:1 E5:1 C6:2 G5:2 | A5:1 F5:1 A5:1 C6:1 G5:4 | F5:1 D5:1 F5:1 A5:1 G5:1 E5:1 C5:2 | D5:2 E5:2 D5:2 G4:2 | C5:1 E5:1 G5:1 E5:1 C6:2 G5:2 | A5:1 F5:1 A5:1 C6:1 D6:2 C6:2 | B5:1 G5:1 A5:1 B5:1 D6:2 B5:2 | C6:2 G5:2 C6:2 -:2';
const TOY_B = 'E5:2 E5:1 G5:1 A5:2 E5:2 | D5:2 D5:1 F5:1 A5:2 D5:2 | G5:1 A5:1 B5:1 G5:1 D5:2 G5:2 | E5:2 G5:2 C6:4 | E5:2 E5:1 G5:1 A5:2 E5:2 | A5:1 B5:1 C6:1 B5:1 A5:2 F#5:2 | G5:2 B5:2 D6:2 B5:2 | G5:4 F5:2 D5:2';
const GOAT_A = 'G5:2 G5:1 A5:1 G5:2 E5:2 | C5:1 D5:1 E5:1 F5:1 G5:4 | F5:2 F5:1 G5:1 F5:2 D5:2 | B4:1 C5:1 D5:1 E5:1 F5:4 | G5:2 G5:1 A5:1 G5:2 E5:2 | C5:1 E5:1 G5:1 C6:1 E6:4 | D6:1 C6:1 B5:1 A5:1 G5:1 F5:1 E5:1 D5:1 | C5:2 E5:2 C5:2 -:2';
const GOAT_B = 'A5:2 C6:2 A5:1 G5:1 F5:2 | E5:2 G5:2 C6:4 | B5:2 D6:2 B5:1 A5:1 G5:2 | C6:2 B5:1 C6:1 G5:4 | A5:2 C6:2 A5:1 G5:1 F5:2 | E5:2 G5:2 C6:2 E6:2 | D6:1 D6:1 C6:2 A5:1 A5:1 F#5:2 | G5:2 G5:1 A5:1 G5:2 F5:2';
const CAN_1 = 'C5:4 D5:1 F5:1 E5:1 D5:1 | G5:2 G5:2 G5:1 A5:1 E5:1 F5:1 | D5:2 D5:2 D5:1 F5:1 E5:1 D5:1'; const CAN_A = `${CAN_1} | C5:1 C6:1 B5:1 A5:1 G5:1 F5:1 E5:1 D5:1 | ${CAN_1} | C5:1 G5:1 D5:1 E5:1 C5:2 -:2`;
const CAN_B = 'C6:2 C6:1 B5:1 A5:2 F5:2 | B5:2 B5:1 A5:1 G5:2 D5:2 | A5:2 A5:1 G5:1 F5:2 D5:2 | G5:1 A5:1 G5:1 F5:1 E5:4 | C6:2 C6:1 B5:1 A5:2 F5:2 | B5:2 B5:1 A5:1 G5:2 D5:2 | G5:2 G5:1 F#5:1 G5:2 A5:2 | G5:2 F5:2 E5:2 D5:2';
const RAG_1 = 'E5:1 C6:2 E5:1 C6:2 E5:1 C6:6 C6:1 D6:1 D#6:1'; const RAG_2 = 'E6:1 C6:1 D6:1 E6:2 B5:1 D6:2 C6:6'; const RAG_3 = 'E6:1 C6:1 D6:1 E6:2 C6:1 D6:1 C6:1';
const RAG_A = `${RAG_1} | ${RAG_2} D5:1 D#5:1 | E5:1 C6:2 E5:1 C6:2 E5:1 C6:3 A5:1 G5:1 F#5:1 A5:1 C6:1 E6:1 | -:1 D6:1 C6:1 A5:1 D6:6 -:4 D5:1 D#5:1 | ${RAG_1} | ${RAG_2} C6:1 D6:1 | ${RAG_3} ${RAG_3} | ${RAG_2} D5:1 D#5:1`;
const RAG_B = 'G5:2 G5:1 A5:1 G5:2 E5:2 C5:2 D5:2 E5:4 | A5:2 A5:1 B5:1 A5:2 F5:2 D5:2 E5:2 F5:4 | G5:1 A5:1 B5:1 D6:3 B5:2 C6:2 G5:2 E5:4 | A5:2 F#5:2 A5:2 C6:2 B5:2 G5:2 -:2 D5:1 D#5:1';
const aaba = (a, b) => [a, a, b, a]; const SHAPE = (a, b, ca, cb) => ({ tune: aaba(a, b).join(' | '), chords: aaba(ca, cb).join(' ') }); const RAG_C = 'C F C.G C C D D G C F C.G C C C C.G C';

const SONGS = [
  { name: 'Σφυρίζοντας στο Τρελοβούνι', step: 0.17, bar: 8, up: 0, swing: 0.3, sound: 'whistle', second: 'uke', ...SHAPE(HILL_A, HILL_B, 'C F C G C F G C', 'F C G C F C D G') },
  { name: 'Βόλτα στη ζούγκλα', step: 0.155, bar: 8, up: 2, swing: 0, sound: 'marimba', second: 'whistle', ...SHAPE(SUN_A, SUN_B, 'C G Am C C Dm.G C.G C', 'F C Dm G F C G G') },
  { name: 'Το καν καν', step: 0.135, bar: 8, up: 0, swing: 0, sound: 'clarinet', second: 'marimba', ...SHAPE(CAN_A, CAN_B, 'C C G G C C G C', 'F G Dm C F G C.D G') },
  { name: 'Τα παιχνίδια χορεύουν', step: 0.15, bar: 8, up: 0, swing: 0.22, sound: 'marimba', second: 'clarinet', ...SHAPE(TOY_A, TOY_B, 'C F.C Dm.C G C F G C', 'Am Dm G C Am D G G') },
  { name: 'Ο διασκεδαστής', step: 0.145, bar: 16, half: 4, up: 0, swing: 0.12, sound: 'piano', second: 'clarinet', tune: [RAG_A, RAG_B, RAG_A].join(' | '), chords: `${RAG_C} C C Dm Dm G C D G ${RAG_C}` },
  { name: 'Η πόλκα της κατσίκας', step: 0.145, bar: 8, up: -2, swing: 0, sound: 'clarinet', second: 'piano', ...SHAPE(GOAT_A, GOAT_B, 'C C G G C C G C', 'F C G C F C D G') },
];
// For the winner: our own tune. Four steps are one beat of the dance (TEMPO in dances.js).
const PARTY = { name: 'party', step: 0.25 / 2.1, bar: 16, up: 0, sound: 'brass', tune: [DANCE, DANCE, BRIDGE, DANCE].join(' | '), chords: [DC, DC, BC, DC].join(' ') };

const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; const pitch = (s) => 12 * (+s.at(-1) + 1) + NOTE[s[0]] + (s[1] === '#' ? 1 : 0);
const CHORDS = { C: [48, 64, 67], F: [41, 65, 69], G: [43, 62, 67], D: [50, 62, 66], Dm: [50, 62, 65], Am: [45, 64, 69], E: [40, 64, 68] }; // the bass, and two notes that answer it
// From writing to steps: notes[step] = [pitch, length], chords[half bar] = [bass, a, b].
export function read(song) {
  const bars = song.tune.split('|').map((b) => b.trim().split(/\s+/)); const notes = []; let at = 0;
  bars.forEach((bar, n) => { for (const q of bar) { const [name, len] = q.split(':'); if (name !== '-') notes[at] = [pitch(name) + song.up, +len]; at += +len; } if (at !== (n + 1) * song.bar) throw new Error(`${song.name}: bar ${n + 1}`); });
  const chords = song.chords.split(' ').flatMap((c) => { const [a, b = a] = c.split('.'); return [CHORDS[a], CHORDS[b]]; }).map((c) => c.map((k) => k + song.up)); if (chords.length * (song.half || song.bar / 2) !== at) throw new Error(`${song.name}: ${chords.length} chords for ${at} steps`);
  return { ...song, notes, chords, steps: at };
}
export const TUNES = SONGS.map(read); export const DANCING = read(PARTY);
