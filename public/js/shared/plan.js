// The map somebody made by hand (plan.html), and the ideas that can be chosen on it but are not built yet.
import { LAST, TRAPS, ITEMS, STEPS, MAX_LOSS, stepsOf, count, dealBoard } from './data.js';

export const IDEAS = {
  toilet: { trap: true, name: 'Τουαλέτα του βουνού', text: 'Κάθεσαι να ξεκουραστείς, τραβιέται μόνο του το καζανάκι και βγαίνεις από τον σωλήνα πιο κάτω.' },
  plant: { trap: true, name: 'Λαίμαργο φυτό', text: 'Σε μασάει σαν τσίχλα, κάνει φούσκα, δεν του αρέσεις και σε φτύνει πίσω.' },
  rhino: { trap: true, name: 'Ποδοπάτημα', text: 'Τρέμει το βουνό και περνάει από πάνω σου όλη η ζούγκλα. Μένεις χαλκομανία και κολλάς στην πατούσα του τελευταίου.' },
  boulder: { trap: true, name: 'Ο βράχος που σε κυνηγάει', text: 'Κυλάει πίσω σου, στρίβει όπου στρίβεις και σταματάει μόνο για να σου πατήσει το πόδι.' },
  monkey: { trap: true, name: 'Μαϊμού που κλέβει βρακιά', text: 'Σου παίρνει το βρακί και τρέχεις πίσω της με τα χέρια μπροστά. Το φοράει στο κεφάλι της.' },
  croc: { trap: true, name: 'Κροκόδειλος οδοντίατρος', text: 'Ανοίγει το στόμα για έλεγχο. Χλαπ! Σε καταπίνει, ρεύεται και πετάγεσαι από την άλλη.' },
  elevator: { trap: true, name: 'Τρελό ασανσέρ', text: 'Ντιν! Ανοίγει πόρτα στον βράχο. Μουσικούλα, χορεύεις λίγο, και σε βγάζει σε λάθος όροφο.' },
  laundry: { trap: true, name: 'Μπουγάδα στον γκρεμό', text: 'Μπλέκεσαι στο σκοινί με τα σώβρακα, τεντώνεται σαν σφεντόνα και φεύγεις με ένα βρακί στο κεφάλι.' },
  gum: { trap: true, name: 'Γιγάντια τσίχλα', text: 'Κολλάει το πόδι σου. Τραβάς, τραβάς, τεντώνεται δέκα μέτρα, και σε γυρίζει πίσω με ένα σνακ.' },
  sheep: { trap: true, name: 'Κοπάδι πρόβατα', text: 'Σε παίρνουν στην πλάτη τους όπως περνάνε. Όπου πάνε αυτά, πας κι εσύ. Μπεεε.' },
  aunt: { trap: true, name: 'Θεία με τα φιλιά', text: '«Ματς μουτς, πόσο μεγάλωσες!» Σου τραβάει το μάγουλο σαν λάστιχο και το αφήνει. Γεμίζεις κραγιόν.' },
  dog: { trap: true, name: 'Σκύλος που τινάζεται', text: 'Τεράστιος και βρεγμένος. Τινάζεται, σε πετάει στον τοίχο, και μετά σε φέρνει πίσω σαν μπαλάκι.' },
  barber: { trap: true, name: 'Κουρέας του βουνού', text: 'Σε καθίζει στην καρέκλα, σε στριφογυρίζει και σε αμολάει. Κρατάς το γελοίο κούρεμα για δύο σειρές.' },
  cookie: { trap: true, name: 'Γιγάντιος κουραμπιές', text: 'Τον δαγκώνεις και φτερνίζεται αυτός. Πουφ! Κάτασπρος από τη ζάχαρη, δεν βλέπεις πού πας.' },
  hand: { trap: true, name: 'Χέρι από το χιόνι', text: 'Βγαίνει ένα τεράστιο χέρι, σε γαργαλάει, σε βάζει στο δάχτυλο και, τσακ, σε πετάει σαν βόλο.' },
  mole: { trap: true, name: 'Τυφλοπόντικας με κράνος', text: 'Σκάβει ακριβώς κάτω από τα πόδια σου. Πέφτεις στην τρύπα και ξεφυτρώνεις από άλλη, με το κράνος του.' },
  bees: { trap: true, name: 'Θυμωμένη κυψέλη', text: 'Σου πέφτει στο κεφάλι σαν καπέλο. Τρέχεις με το σμήνος πίσω σου να έχει σχήμα γροθιάς.' },
  cuckoo: { trap: true, name: 'Κούκος με ελατήριο', text: 'Ανοίγει ένα πορτάκι στον βράχο. Κούκου! Σε κουτουλάει μία φορά για κάθε ώρα. Είναι δώδεκα.' },
  frog: { trap: true, name: 'Βάτραχος με γλώσσα', text: 'Σε περνάει για μύγα. Σλουρπ! Σε δοκιμάζει, κάνει μια γκριμάτσα και σε φτύνει γεμάτο σάλια.' },
  washer: { trap: true, name: 'Πλυντήριο στον βράχο', text: 'Σε ρουφάει, σε κάνει στύψιμο στις 1400 στροφές και βγαίνεις πεντακάθαρος, αφράτος και ζαλισμένος.' },
  plunger: { name: 'Βεντούζα της τουαλέτας', text: 'Κολλάει στη μούρη με ένα σπλοτς. Τραβάει, τραβάει, πλοπ! Φεύγει πίσω μαζί με το σκούφο του.' },
  pan: { name: 'Τηγάνι της γιαγιάς', text: 'Ντοοοΐνγκ! Το κεφάλι παίρνει το σχήμα του τηγανιού και βλέπει κοτοπουλάκια γύρω γύρω.' },
  bucket: { name: 'Κουβάς με γλίτσα', text: 'Αδειάζει από ψηλά και μένει στο κεφάλι του. Περπατάει στα τυφλά και γλιστράει προς τα πίσω.' },
  melon: { name: 'Καρπούζι κράνος', text: 'Σκάει πάνω στο κεφάλι του και του μένει για καπέλο. Φτύνει κουκούτσια όσο κατρακυλάει.' },
  swatter: { name: 'Γιγάντια μυγοσκοτώστρα', text: 'Κατεβαίνει από τον ουρανό. ΠΛΑΤΣ! Γίνεται λεπτός σαν χαρτί και τον παίρνει ο αέρας.' },
  balloon: { name: 'Μπαλόνι με νερό', text: 'Τεράστιο. Τον καταπίνει ολόκληρο, κολυμπάει λίγο μέσα, και σκάει.' },
  pepper: { name: 'Καυτερή πιπεριά', text: 'Τη μασάει, κοκκινίζει, βγάζει καπνό από τα αυτιά και η φωτιά από το στόμα τον σπρώχνει προς τα πίσω.' },
  pot: { name: 'Κατσαρόλα στο κεφάλι', text: 'Σφηνώνει ως τα μάτια. Της δίνεις μία με την κουτάλα, ΜΠΟΝΓΚ, και φεύγει δονούμενος.' },
  magnet: { name: 'Μαγνήτης', text: 'Τον τραβάει προς τα πίσω από τη ζώνη του, με όλα τα κουτάλια του χωριού να τον ακολουθούν.' },
  diaper: { name: 'Λερωμένη πάνα', text: 'Προσγειώνεται στο πρόσωπο και τυλίγεται μόνη της. Όλοι γύρω κάνουν «μπλιαχ».' },
  wand: { name: 'Μαγικό ραβδί', text: 'Αλλάζετε θέση με ένα πουφ, αν είστε μέχρι 12 τετράγωνα μακριά. Τα καπέλα σας μπερδεύονται.' },
  beans: { name: 'Φασόλια της γιαγιάς', text: 'Τα τρώει όλα. Η κοιλιά φουσκώνει, γουργουρίζει, και φεύγει πίσω με αέριο προωθητικό.' },
  spaghetti: { name: 'Μακαρονάδα με κιμά', text: 'Σκάει στο κεφάλι του σαν περούκα. Ένα μακαρόνι τον πιάνει από τη μύτη και τον τραβάει πίσω.' },
  hammer: { name: 'Σφυρί που σφυρίζει', text: 'ΣΚΟΥΙΚ! Τον κάνει ακορντεόν. Περπατάει ανοιγοκλείνοντας και βγάζει νότες.' },
  egg: { name: 'Αυγό στρουθοκαμήλου', text: 'Σπάει στο κεφάλι του και βγαίνει ένα πουλάκι που τον φωνάζει «μαμά» και τον τραβάει πίσω στη φωλιά.' },
  umbrella: { name: 'Ομπρέλα που ανοίγει μόνη της', text: 'ΦΛΑΠ! Ανοίγει στα χέρια του, την παίρνει ο αέρας, και αυτός δεν προλαβαίνει να την αφήσει.' },
  vacuum: { name: 'Ηλεκτρική σκούπα', text: 'Του ρουφάει τη μύτη, μετά όλο το πρόσωπο. Πατάς «φύσα» και εκτοξεύεται πίσω με σκόνη.' },
  icecream: { name: 'Παγωτό στο κούτελο', text: 'Καρφώνεται ανάποδα και μοιάζει με μονόκερο. Λιώνει, τρέχει στα μάτια του και γλιστράει.' },
  skunk: { name: 'Κουνάβι με φιόγκο', text: 'Του το δίνεις για γατάκι. Το χαϊδεύει, αυτό σηκώνει την ουρά… και το βουνό αδειάζει.' },
  jelly: { name: 'Ζελέ που τρέμει', text: 'Τον καταπίνει ένας τεράστιος κύβος ζελέ. Κολυμπάει μέσα, και στο πρώτο φτέρνισμα πετάγεται πίσω.' },
  toothpaste: { name: 'Οδοντόκρεμα μπαζούκας', text: 'Πατάς το σωληνάριο και με τα δύο πόδια. Τον σπρώχνει μια λουρίδα οδοντόκρεμα, με γεύση μέντα.' },
  sock: { name: 'Βρωμερή κάλτσα', text: 'Πράσινο σύννεφο. Λιποθυμάει αυτός, και όποιος είναι δίπλα του κάνει τρία βήματα πίσω με κλειστή μύτη.' },
};
export const REAL_TRAPS = Object.keys(TRAPS).filter((k) => !['plain', 'mystery', 'summit'].includes(k));
export const KINDS = new Set(['random', ...REAL_TRAPS, ...Object.keys(ITEMS), ...Object.keys(IDEAS)]);

// Only numbers that make sense and differ from the usual ones.
function cleanSteps(raw) {
  const out = {}; const ok = (n) => Number.isInteger(n) && n >= 1 && n <= MAX_LOSS;
  for (const [k, sides] of Object.entries(STEPS)) for (const [side, usual] of Object.entries(sides)) { const v = raw?.[k]?.[side]; if (!Array.isArray(v) || !ok(v[0]) || !ok(v[1])) continue; const [a, b] = v[0] <= v[1] ? v : [v[1], v[0]]; if (a !== usual[0] || b !== usual[1]) (out[k] ??= {})[side] = [a, b]; }
  return out;
}
// Whatever a browser sends, only a clean map comes out.
export function cleanPlan(raw) {
  const tiles = {}; for (let i = 1; i < LAST; i++) { const k = raw?.tiles?.[i]; if (typeof k === 'string' && KINDS.has(k)) tiles[i] = k; }
  return { on: raw?.on === true, tiles, likes: Array.isArray(raw?.likes) ? Object.keys(IDEAS).filter((k) => raw.likes.includes(k)) : [], note: typeof raw?.note === 'string' ? raw.note.slice(0, 2000) : '', steps: cleanSteps(raw?.steps) };
}
export const emptyPlan = () => ({ on: false, tiles: Object.fromEntries(Array.from({ length: LAST / 2 - 1 }, (_, i) => [i * 2 + 2, 'random'])), likes: [], note: '', steps: {} });
// The board of a game. Ideas that are not built yet are replaced by a random trap or weapon.
export function planBoard(plan, rng = Math.random) {
  const board = Array.from({ length: LAST + 1 }, (_, i) => ({ type: i === LAST ? 'summit' : 'plain' })); const any = (l) => l[Math.floor(rng() * l.length)];
  for (const [i, k] of Object.entries(plan.tiles)) {
    let kind = k; if (IDEAS[k]) kind = any(IDEAS[k].trap ? REAL_TRAPS : Object.keys(ITEMS)); if (k === 'random') kind = any([...REAL_TRAPS, ...Object.keys(ITEMS)]);
    board[i] = ITEMS[kind] ? { type: 'weapon', item: kind } : { type: kind };
  }
  return board;
}
// A finished deal as a map, to start from.
export const dealtPlan = () => Object.fromEntries(dealBoard().flatMap((t, i) => (t.type === 'plain' || t.type === 'summit' ? [] : [[i, t.item || t.type]])));

// Everything that was chosen, as text that can be sent to somebody.
export function planText(plan) {
  const name = (k) => (k === 'random' ? 'Τυχαία έκπληξη' : IDEAS[k] ? `${IDEAS[k].name} (νέα ιδέα)` : ITEMS[k]?.name || TRAPS[k].name);
  const far = Object.keys(plan.steps || {}).map((k) => { const { back, ahead } = stepsOf(k, plan.steps); return `- ${name(k)}: ${[back && `${count(back)} πίσω`, ahead && `${count(ahead)} μπροστά`].filter(Boolean).join(', ')}`; });
  return ['ΤΡΕΛΟΒΟΥΝΙ, ΟΙ ΕΠΙΛΟΓΕΣ ΜΟΥ', '', `Παίζουμε με αυτόν τον χάρτη: ${plan.on ? 'ναι' : 'όχι'}`, '', 'Νέες ιδέες που θέλω:', ...(plan.likes.length ? plan.likes.map((k) => `- ${IDEAS[k].name} (${IDEAS[k].trap ? 'παγίδα' : 'όπλο'})`) : ['- καμία ακόμα']),
    '', 'Τι έχει κάθε τετράγωνο (όσα λείπουν είναι ήσυχα):', ...Object.entries(plan.tiles).map(([i, k]) => `${i}: ${name(k)}`), '', 'Βήματα που άλλαξα:', ...(far.length ? far : ['- κανένα']), '', 'Σημειώσεις:', plan.note.trim() || '-', ''].join('\n');
}
