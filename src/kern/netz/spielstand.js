// Der ganze Spielstand als Text, und eine Prüfsumme, mit der zwei Computer ihre Stände vergleichen.
export const alsText = (z) => JSON.stringify(z);

// Tauscht den Inhalt von z aus. z selbst bleibt dasselbe Objekt, weil sich das Bild darauf bezieht.
export function uebernimm(z, text) {
  const neu = JSON.parse(text);
  for (const k of Object.keys(z)) delete z[k];
  Object.assign(z, neu);
}

function summe(text) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
  }
  return `${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`;
}

// Die Map ist der größte Teil und ändert sich im Level kaum, darum wird jeder Teil davon nur einmal gerechnet.
// Türen und Bosse setzen in derselben Map neue Wände oder einen neuen bildrand. Darum zählt jeder Teil für sich.
const teile = new WeakMap();
function teilsumme(teil) {
  if (teil === null || typeof teil !== 'object') return JSON.stringify(teil);
  let t = teile.get(teil);
  if (!t || t.anzahl !== teil.length) teile.set(teil, (t = { anzahl: teil.length, summe: summe(JSON.stringify(teil)) }));
  return t.summe;
}
const weltsumme = (welt) => Object.entries(welt).map(([name, teil]) => `${name}:${teilsumme(teil)}`).join();

export function pruefsumme(z) {
  const { welt, ...rest } = z;
  return `${welt ? summe(weltsumme(welt)) : ''}/${summe(JSON.stringify(rest))}`;
}
