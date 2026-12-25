// Flächen, die eine Weile Schaden machen statt einmal zu explodieren. Sie entstehen aus einer Explosion mit
// flaeche: { dauer, nachladen }, beides in Schritten, siehe geschosse.js. In z.flaechen steht jede als reines JSON:
//   x, y, radius, von, ab, bis
//   schaden     der Explosion, die sie ersetzt. In 3 Sekunden macht die Fläche zusammen doppelt so viel
//   folgen      [0.4, 0.5]: Danach kommen am selben Ort noch zwei, erst mit 40, dann mit 50 % Schaden (Nachbeben)
//   folge       true: Sie ist selbst so eine, nur fürs Bild
//   nachladen   so viele Schritte länger bleibt sie für jeden besiegten Gegner, höchstens bis laengstens
// Dazu gedraenge, zieht, brennen, frost und nurGegner wie bei jeder Explosion. Überlappen sich zwei, zählen beide voll.
import { explosionsschaden } from './einrichtung.js';

export const TAKTE = 15;               // alle Viertelsekunde ein Treffer
const VOLL = 180, STAERKE = 2;         // in 3 Sekunden zusammen doppelt so viel Schaden wie die Explosion
const HOECHSTENS = 2;                  // Nachladen macht sie höchstens doppelt so lang

const ganzeTakte = (schritte) => Math.max(1, Math.round(schritte / TAKTE)) * TAKTE;

export function legeFlaeche(z, { flaeche: { dauer, nachladen = 0 }, folgen = [], folge = false, ...e }) {
  const lang = ganzeTakte(dauer);
  z.flaechen.push({ ...e, folgen, folge, nachladen, lang, ab: z.schritt, bis: z.schritt + lang, laengstens: z.schritt + lang * HOECHSTENS });
}

// Macht der Kern selbst, einmal pro Schritt. beginne(folge) legt die nächste Fläche eines Nachbebens.
export function rechneFlaechen(z, beginne) {
  for (const f of [...z.flaechen]) {
    const alter = z.schritt - f.ab;
    if (alter > 0 && alter % TAKTE === 0) explosionsschaden(z, { ...f, mal: null, schaden: (f.schaden * STAERKE * TAKTE) / VOLL });
    if (z.schritt < f.bis) continue;
    z.flaechen = z.flaechen.filter((o) => o !== f);
    if (!f.folgen.length) continue;
    const { ab, bis, laengstens, lang, nachladen, schaden, grund = schaden, folgen: [anteil, ...folgen], ...e } = f;
    beginne({ ...e, schaden: grund * anteil, grund, folgen, folge: true, flaeche: { dauer: lang, nachladen } });
  }
}

// Nachladen: Jeder besiegte Gegner lässt sie länger liegen, egal wer ihn besiegt hat. anteil: kleine Gegner zählen nur zum Teil
export function verlaengereFlaechen(z, anteil = 1) {
  for (const f of z.flaechen) {
    if (f.nachladen > 0) f.bis = Math.min(f.laengstens, f.bis + ganzeTakte(f.nachladen * anteil));
  }
}
