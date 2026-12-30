// Takes personal details out of a text before it would go to any outside service. Plain rules, no AI.
// The real Portal adds a detection service in the Foundation's own account to rules like these.
const L = 'A-ZÁÉÍÓÚÜÑ', l = 'a-záéíóúüñ', CAP = `[${L}][${l}'’]+(?:-[${L}][${l}]+)?`;
const MONTH = 'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec';
const MES = 'enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre';
const NAMES = 'Aaron|Alejandr[oa]|Alex|Alfredo|Alicia|Amanda|Ana|Andre[as]|Andrew|Angela|Anna|Anthony|Antoni[oa]|Ashley|Barbara|Beatriz|Bill|Bob|Brandon|Brenda|Brian|Carl|Carla|Carlos|Carmen|Carol|Charles|Chris|Christina|Christopher|Cristina|Cynthia|Dan|Daniel|David|Debra|Diana|Diego|Donald|Donna|Eduardo|Elena|Elizabeth|Emily|Eric|Ernesto|Esperanza|Eva|Felipe|Fernando|Francisc[oa]|Frank|Gabriel|George|Gloria|Guadalupe|Heather|Hector|Isabel|Jack|Jacob|James|Jason|Javier|Jeff|Jennifer|Jessica|Jesús|Jim|Joe|John|Jorge|Jose|José|Joseph|Joshua|Juan|Juanita|Julia|Karen|Kate|Kevin|Kim|Laura|Linda|Lisa|Lucia|Lucy|Luis|Luz|Manuel|Marco|Marcos|Margaret|Maria|María|Mario|Mark|Marta|Martin|Mary|Matthew|Melissa|Michael|Michelle|Miguel|Mike|Monica|Nancy|Nicole|Oscar|Pablo|Pamela|Patricia|Paul|Pedro|Peter|Rachel|Rafael|Ramon|Raul|Raymond|Rebecca|Ricardo|Richard|Robert|Roberto|Rosa|Ruben|Ruth|Ryan|Sam|Samuel|Sandra|Sara|Sarah|Scott|Sergio|Sofia|Stephanie|Steve|Steven|Susan|Teresa|Thomas|Tim|Timothy|Tony|Veronica|Victor|Victoria|William|Yolanda';
const KNOWN = /^(?:New Mexico|Santa Fe|Las Cruces|Los Alamos|Rio Rancho|Social Security|Legal Aid|Food Stamps|Section Eight|Child Support|Navajo Nation|United States|Credit Card|Supreme Court|Metropolitan Court|District Court|Magistrate Court|Rio Arriba|San Juan|San Miguel|Doña Ana|De Baca|Nuevo México|Nuevo Mexico|Seguro Social|Corte Suprema|Estados Unidos|Home Depot)$/;
const RULES = [
  ['email', /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
  ['ssn', /\b\d{3}-\d{2}-\d{4}\b/g],
  ['phone', /(?:\+?1[ .-]?)?\(?\b\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}\b/g],
  ['case', /\b[A-Z]{1,2}-?\d{2,4}-[A-Z]{2}-(?:\d{4}|\d{2})-?\d{3,6}\b/gi],
  ['address', new RegExp(`\\b\\d{1,6}\\s+(?:[NSEW]\\.?\\s+)?(?:(?:[${L}0-9][\\w${l}]*)\\s+){1,3}(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Boulevard|Blvd|Court|Ct|Circle|Place|Pl|Trail|Way|Loop)\\b\\.?(?:\\s+(?:NE|NW|SE|SW)\\b)?(?:,?\\s*(?:Apt|Unit|Space|#)\\.?\\s*\\w+)?`, 'g')],
  ['address', new RegExp(`(?:\\b\\d{1,6}\\s+)?\\b(?:Calle|Avenida|Camino|Paseo|Callejón)\\s+(?:de\\s+|del\\s+|la\\s+|los\\s+|las\\s+)*${CAP}(?:\\s+${CAP})?(?:\\s+(?:#\\s*)?\\d{1,6})?`, 'g')],
  ['date', new RegExp(`\\b(?:${MONTH})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?\\b`, 'g')],
  ['date', new RegExp(`\\b\\d{1,2}\\s+de\\s+(?:${MES})(?:\\s+(?:de|del)\\s+\\d{4})?`, 'gi')],
  ['date', /\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/g],
  ['name', new RegExp(`\\b(?:Mr|Mrs|Ms|Miss|Dr|Judge|Officer|Sr|Sra|Srta|Don|Doña|Juez|Jueza)\\.?\\s+(${CAP}(?:\\s+${CAP}){0,2})`, 'g')],
  ['name', new RegExp(`(?:\\b[Mm]y name is|\\bI am|\\bI['’]m|\\bnamed|\\bcalled|\\b[Mm]e llamo|\\b[Mm]i nombre es|\\b[Ss]oy|\\bse llama)\\s+(${CAP}(?:\\s+(?:de\\s+|la\\s+)*${CAP}){0,3})`, 'g')],
  ['name', new RegExp(`\\b(?:landlord|landlady|boss|neighbor|husband|wife|ex|boyfriend|girlfriend|partner|son|daughter|father|mother|brother|sister|dueñ[oa]|caser[oa]|jef[ea]|patr[oó]na?|vecin[oa]|espos[oa]|marido|novi[oa]|pareja|hij[oa]|padre|madre|herman[oa]|papá|mamá),?\\s+(${CAP}(?:\\s+(?:de\\s+|la\\s+)*${CAP}){0,3})`, 'g')],
  ['name', new RegExp(`\\b((?:${NAMES})(?:\\s+(?:de\\s+|la\\s+)*${CAP}){0,2})(?![\\w${l}])`, 'g')],
  ['name', new RegExp(`(?<=[${l},]\\s)(${CAP}(?:\\s+${CAP}){1,3})`, 'g')],
];

/** Pieces of the text in order: { text } or { kind, was }. */
export function hide(text) {
  const cuts = [];
  for (const [kind, re] of RULES) for (const m of text.matchAll(re)) {
    const part = m[1] ?? m[0], from = m.index + m[0].lastIndexOf(part), to = from + part.length;
    if (kind === 'name' && (KNOWN.test(part) || /^(?:Mr|Mrs|Ms|Miss|Dr|Judge|Officer|Sr|Sra|Srta|Don|Doña|Juez|Jueza)$/.test(part))) continue;
    if (!cuts.some(c => from < c.to && to > c.from)) cuts.push({ from, to, kind, was: part });
  }
  cuts.sort((a, b) => a.from - b.from);
  const out = []; let i = 0;
  for (const c of cuts) { if (c.from > i) out.push({ text: text.slice(i, c.from) }); out.push({ kind: c.kind, was: c.was }); i = c.to; }
  if (i < text.length) out.push({ text: text.slice(i) });
  return out;
}
