// Woher ein Schaden kommt: für die Statistik, am Schaden selbst ändert sich dadurch nichts.
//
// Eine Herkunft ist reines JSON und reist mit jedem Geschoss, jeder Explosion und jedem Feuer mit (Feld woher):
//   waffe      Sorte der Waffe oder des Tools, bei Karten deren Name: 'drohne', 'brandspur'
//   durch      Erweiterungen, ohne die es diesen Treffer gar nicht gäbe, zum Beispiel ['splitter']. Sie teilen ihn sich
//   mal        so viel mehr ist es durch alle Verstärker zusammen: 1.4 = 40 % mehr, 0.9 = 10 % weniger
//   kraefte    { mehrSchaden: ln(1.4) }: wie viel davon jeder Verstärker beiträgt, zusammen ln(mal). Minus = schwächt ab
//
// Beispiel: 14 Schaden mit Mehr Schaden (mal 1.4) sind 10 für die Waffe und 4 für Mehr Schaden.
// Gezählt wird in spieler.statistik[waffe][teil], teil ist GRUND oder die Sorte einer Erweiterung. Alle Teile zusammen
// sind genau die Leben, die die Waffe gekostet hat. Ein Teil kann auch im Minus sein.
export const GRUND = 'grund';

export const neueHerkunft = (waffe) => ({ waffe, durch: [], mal: 1, kraefte: {} });

// Natürlicher Logarithmus als Reihe, denn Math.log rundet je nach Browser anders.
export function ln(x) {
  let n = 0;
  while (x > 1.42) { x /= 2; n++; }
  while (x < 0.71) { x *= 2; n--; }
  const t = (x - 1) / (x + 1), q = t * t;
  let summe = 0, p = t;
  for (let i = 1; i < 18; i += 2) { summe += p / i; p *= q; }
  return 2 * summe + n * 0.6931471805599453;
}

// Diesen Treffer gibt es nur wegen dieser Erweiterung. Ohne Herkunft (null) bleibt es null, wie bei allen Gegnern.
export const durch = (h, sorte) => (!h || h.durch.includes(sorte) ? h : { ...h, durch: [...h.durch, sorte] });

// mehrere: { sorte: Anteil }, die sich addieren und zusammen mit faktor malnehmen. Einer allein: verstaerkt(h, 'gedraenge', 1.3)
export function verstaerkt(h, wer, faktor) {
  if (!h || !(faktor > 0)) return h;
  const anteile = typeof wer === 'string' ? { [wer]: 1 } : wer, summe = Object.values(anteile).reduce((a, b) => a + b, 0);
  if (typeof wer === 'string' && faktor === 1) return h;
  // Heben sich die Anteile auf, ist faktor 1, und jeder zählt mit seinem eigenen Anteil.
  const je = Math.abs(summe) < 1e-9 ? 1 : ln(faktor) / summe, kraefte = { ...h.kraefte };
  for (const [sorte, anteil] of Object.entries(anteile)) kraefte[sorte] = (kraefte[sorte] ?? 0) + anteil * je;
  return { ...h, mal: h.mal * faktor, kraefte };
}

// Dieselbe Herkunft steht nur einmal in liste. Gibt ihre Stelle zurück, ohne Herkunft null
export function merke(liste, h) {
  if (!h) return null;
  const i = liste.findIndex((o) => o === h || gleich(o, h));
  return i < 0 ? liste.push(h) - 1 : i;
}
function gleich(a, b) {
  if (a.mal !== b.mal || a.waffe !== b.waffe || a.durch.length !== b.durch.length || a.durch.some((s, i) => s !== b.durch[i])) return false;
  const namen = Object.keys(a.kraefte);
  return namen.length === Object.keys(b.kraefte).length && namen.every((n) => a.kraefte[n] === b.kraefte[n]);
}

// { teil: Anteil am Schaden }, zusammen 1
export function teileAuf({ durch: wer, mal, kraefte }) {
  const teile = {}, dazu = (teil, wert) => { teile[teil] = (teile[teil] ?? 0) + wert; };
  for (const teil of wer.length ? wer : [GRUND]) dazu(teil, 1 / mal / (wer.length || 1));
  const summe = Object.values(kraefte).reduce((a, b) => a + b, 0), je = Math.abs(summe) < 1e-9 ? 1 : (1 - 1 / mal) / summe;
  for (const [sorte, kraft] of Object.entries(kraefte)) dazu(sorte, kraft * je);
  return teile;
}

// Zählt menge für den Spieler s. woher: eine Herkunft, oder bei gemischtem Schaden eine Liste { woher, schaden }
export function zaehle(s, woher, menge) {
  if (!s || !woher) return;
  if (Array.isArray(woher)) {
    const summe = woher.reduce((a, w) => a + w.schaden, 0);       // ist sie leer, passiert nichts
    for (const w of woher) zaehle(s, w.woher, (menge * w.schaden) / summe);
    return;
  }
  const waffe = s.statistik[woher.waffe] ??= {};
  for (const [teil, anteil] of Object.entries(teileAuf(woher))) waffe[teil] = (waffe[teil] ?? 0) + menge * anteil;
}
