// Which business names may ask for a place on the shared cloth. The owner still approves each one; this only keeps the
// obvious junk out of the queue. Every refusal is a short Hebrew sentence the page can show as it is.

// Phones write curly quotes and a Hebrew hyphen by themselves. They become the plain signs, and invisible marks go.
const plain = text => text
  .replace(/[\u2018\u2019\u201a\u201b\u2032`\u00b4]/g, "'").replace(/[\u201c\u201d\u201e\u201f\u2033]/g, '"')
  .replace(/[\u05be\u2010-\u2015\u2212]/g, '-').normalize('NFKC')
  .replace(/[\p{Cf}\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7]/gu, '')
  .replace(/\s+/gu, ' ').trim();

const letter = '[\\p{Script=Hebrew}\\p{Script=Latin}\\p{Script=Arabic}\\p{Script=Cyrillic}]';
const allowed = new RegExp(`^(?:(?=\\p{L})${letter}|[0-9 .,'"&+!\u05f3\u05f4-])+$`, 'u'), hasLetter = /\p{L}/u;
const link = /https?|\bwww\b|נקודה קום?(?!\p{L})|\.(?:com|net|org|info|biz|io|co|il|me|app|shop|store|online|site|website|xyz|ru|us|uk|de|fr|eu|tv|cc|ly|ai|dev|club|link|click|top|vip|live|gg|to|קום)(?![\p{L}])/iu;

// Whole words only, with the Hebrew prefixes, so "כוס קפה" and "Matsushita" pass. A word that is also somebody's name or
// an ordinary one (זין, אנס, כוסית) is left to the owner: a wrong refusal insults a customer, a wrong pass costs one tap.
const words = new Set('זונה זונות זיון זיונים שרמוטה שרמוטות שרמוט מניאק מניאקית קוקסינל מזדיין מזדיינת לזיין תזדיין תזדיינו חרא נאצי נאצים פדופיל shit bullshit cunt dick dicks cock cocks sex sexy xxx porn nazi nazis whore slut bitch rape rapist penis vagina pussy asshole anal fag'.split(' ').map(fold));
// Never innocent, so they are also looked for inside a word and across spaces and dots.
const parts = ['כוסאמק', 'כוסאמא', 'כוסאומו', 'בןזונה', 'היטלר', 'מוותלערבים', 'מוותליהודים', 'fuck', 'hitler', 'nigger', 'nigga', 'faggot', 'pornhub'].map(fold);
function fold(text) { return text.toLowerCase().replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]); }
const rude = name => {
  const low = fold(name).replace(/[013457]/g, d => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' })[d]), solid = low.replace(/[^\p{L}]/gu, '');
  return low.split(/[^\p{L}]+/u).some(w => words.has(w) || (/^[הובלמשכ]/.test(w) && words.has(w.slice(1))))
    || parts.some(p => solid.includes(p)) || solid.replace(/(.)\1+/gu, '$1').includes('fuck');
};

/** One name however it is typed: letters and digits only, so "דפוס-ראובן" and "דפוס ראובן" are the same thread. */
export const threadOf = name => name.toLowerCase().replace(/[^\p{L}\d]/gu, '');

/** { name } ready to store, or { error } in Hebrew. */
export function readName(value) {
  if (typeof value !== 'string' || value.length > 400) return { error: 'צריך שם של עסק.' };
  const name = plain(value), size = [...name].length;
  if (size < 2 || size > 28) return { error: 'שם של 2 עד 28 תווים.' };
  if (link.test(name) || /[/@:\\]/.test(name)) return { error: 'רק שם, בלי קישורים.' };
  if (!allowed.test(name)) return { error: 'רק אותיות, מספרים וסימני פיסוק.' };
  if (!hasLetter.test(name)) return { error: 'חסרה אות אחת לפחות.' };
  if (name.replace(/\D/g, '').length >= 7) return { error: 'רק שם, בלי מספר טלפון.' };
  if (rude(name)) return { error: 'את השם הזה לא נארוג.' };
  return { name };
}
