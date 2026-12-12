// Player name filter and report limits. Shared: the phones check a name before using it, and the room server
// checks it again (a phone can send anything). Tune the lists here; tests/names.test.ts covers the rules.

/** Different players who must report a name before the server hides it from rankings and renames it. */
export const REPORT_HIDE = 3;
/** Reports one connection may send (stops one phone spamming the list). */
export const REPORT_MAX_PER_CONN = 10;
/** Names one phone can block (each report blocks that name for the reporter). */
export const BLOCK_MAX = 50;

// Matched anywhere in the name once spaces are removed. Only stems that rarely sit inside harmless words.
const ANYWHERE = [
  'fuck', 'fck', 'shit', 'cunt', 'bitch', 'whore', 'slut', 'pussy', 'penis', 'vagina', 'porn', 'dildo', 'boob',
  'nigger', 'nigga', 'faggot', 'fagot', 'retard', 'tranny', 'wetback', 'hitler', 'nazi', 'rapist', 'pedo', 'molest',
  'asshole', 'bastard', 'motherf', 'jerkoff', 'blowjob', 'handjob', 'cumshot', 'nudes', 'horny', 'kkk',
  'caonima', 'mierda', 'pendejo', 'cabron', 'verga', 'caralho', 'buceta', 'merde', 'salope', 'connard', 'putain',
  'scheisse', 'fotze', 'hurensohn', 'pukimak', 'kontol', 'memek', 'ngentot',
  'admin', 'moderator',
];
// Matched only as a whole word (split at spaces, case changes and digits), because they hide inside real words
// (grape, cucumber, Dickson, peacock, Sussex, computadora, raccoon).
const WHOLE = [
  'ass', 'arse', 'cum', 'tit', 'tits', 'dick', 'cock', 'sex', 'sexy', 'anal', 'rape', 'fag', 'kys', 'coon', 'gook',
  'chink', 'spic', 'kike', 'puta', 'porra', 'shabi', 'babi', 'sial', 'bodoh', 'hoe', 'wank', 'twat', 'prick',
  'official', 'staff', 'support', 'developer', 'google', 'apple',
];

// Harmless words a stem above would catch; taken out before checking.
const ALLOW = ['shiitake', 'scunthorpe', 'cockatoo', 'cockatiel', 'hancock', 'dickens'];

const LEET ={ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' };
/** Lower case, no accents, look-alike digits as letters, only a–z left. */
const fold = (s) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[0-9]/g, (d) => LEET[d] ?? '').replace(/[^a-z]/g, '');
/** "boob" -> /b+o{2,}b+/: stretched letters ("fuuuck") still match, but doubles must stay doubled ("bob" is fine). */
const pattern = (w) => w.replace(/(.)\1*/g, (run, c) => (run.length > 1 ? `${c}{${run.length},}` : `${c}+`));
const ANY_RE = new RegExp(ANYWHERE.map(pattern).join('|'));
const WHOLE_RE = new RegExp(`^(?:${WHOLE.map(pattern).join('|')})$`);

/** Spaces tidied, anything but letters, numbers and spaces dropped, at most 16 long. */
export function cleanName(raw) {
  return String(raw ?? '').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}

/** True if the name holds a blocked word. */
export function nameBlocked(name) {
  const s = String(name ?? '');
  if (ANY_RE.test(ALLOW.reduce((t, w) => t.replaceAll(w, '-'), fold(s)))) return true;
  // Words: split at spaces, at lower-to-upper case changes ("BigAss") and between letters and digits ("ass69").
  const words = s.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').replace(/(\p{L})(\p{N})|(\p{N})(\p{L})/gu, '$1$3 $2$4').split(/\s+/);
  return words.some((w) => { const f = fold(w); return !!f && WHOLE_RE.test(f); });
}
