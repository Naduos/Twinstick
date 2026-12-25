// Wirkungen, die eine Weile anhalten: Brennen, Frost und Schilde. Dazu der Kettenblitz. Rechnet der Kern selbst, einmal pro Schritt.
import { durch, merke, verstaerkt } from './herkunft.js';
import { entferneSchild, neueId, verletze } from './schaden.js';
import { wandDazwischen } from './einrichtung.js';
import { melde } from './systeme.js';
import { TAKT } from './werte.js';

export const BRENNTAKT = 30;          // alle halbe Sekunde ein kleiner Schaden
const HERKUENFTE = 12;                // sind es mehr, fliegen die heraus, die kein Stapel mehr braucht

// Zündet ein Ziel an. dauer: in Schritten. Wie stark, sagt entweder schaden (pro Sekunde) oder anteil:
// 0.6 = über die ganze Dauer zusammen 60 % von treffer, dem Schaden des Treffers, der das Feuer gelegt hat.
// Jedes Mal kommt ein eigener Stapel dazu, der einzeln abläuft. Der Schaden aller Stapel zählt zusammen.
// quelle: Name für Feuer, in dem man steht. Davon gibt es nur einen Stapel, er wird verlängert statt verdoppelt.
// mal: damit wird schaden malgenommen, zum Beispiel 0.25. Bei anteil steckt das schon in treffer.
// woher: Herkunft des Treffers für die Statistik. eingebaut: so viel vom Anteil bringt die Waffe schon ohne Erweiterung mit
// ziel.brennt = { naechster, herkuenfte: [...], stapel: [{ schaden, ab, bis, von, quelle, woher }] }, oder null
// woher ist im Stapel nur die Stelle in herkuenfte, denn viele Stapel haben dieselbe. So bleibt der Spielstand klein.
export function zuendeAn(z, ziel, { schaden: fest = 0, anteil = 0, dauer, quelle = null, eingebaut = 0 }, von = null, mal = 1, treffer = 0, woher = null) {
  const schaden = anteil > 0 ? (anteil * treffer) / (dauer * TAKT) : fest * mal;
  if (ziel.tot || schaden <= 0) return;
  if (anteil > 0) woher = eingebaut > 0 ? verstaerkt(woher, 'brennen', anteil / eingebaut) : durch(woher, 'brennen');
  const b = ziel.brennt ??= { naechster: z.schritt + BRENNTAKT, herkuenfte: [], stapel: [] }, bis = z.schritt + dauer;
  const wo = merke(b.herkuenfte, woher);
  const alt = quelle && b.stapel.find((s) => s.quelle === quelle);
  if (alt) Object.assign(alt, { schaden: Math.max(schaden, alt.schaden), bis: Math.max(bis, alt.bis), von, woher: wo });
  else b.stapel.push({ schaden, ab: z.schritt, bis, von, quelle, woher: wo });
}

function raeumeAuf(b) {
  const alle = b.herkuenfte;
  b.herkuenfte = [];
  for (const s of b.stapel) if (s.woher !== null) s.woher = merke(b.herkuenfte, alle[s.woher]);
}

// Alle Stapel zählen im selben Takt, jeder nur in seiner Zeit. Pro Verursacher gibt es einen Treffer.
export function rechneBrennen(z) {
  for (const o of [...z.spieler, ...z.gegner]) {
    const b = o.brennt;
    if (!b) continue;
    if (!o.tot && z.schritt >= b.naechster) {
      b.naechster += BRENNTAKT;
      const summen = new Map();
      let summe = null, letzter;             // meistens ist es derselbe wie davor
      for (const { ab, von, schaden, woher } of b.stapel) {
        if (ab >= z.schritt) continue;
        if (von !== letzter) summen.set(von, summe = summen.get(von) ?? { schaden: 0, je: [] });
        letzter = von;
        summe.schaden += schaden;
        if (woher !== null) summe.je[woher] = (summe.je[woher] ?? 0) + schaden;
      }
      for (const [von, { schaden, je }] of summen) {
        const woher = [];
        je.forEach((anteil, i) => woher.push({ woher: b.herkuenfte[i], schaden: anteil }));
        verletze(z, o, (schaden * BRENNTAKT) / 60, von, woher);
      }
    }
    b.stapel = b.stapel.filter((s) => z.schritt < s.bis);
    if (o.tot || !b.stapel.length) o.brennt = null;
    else if (b.herkuenfte.length > HERKUENFTE) raeumeAuf(b);
  }
}

export const HOECHSTFROST = 0.7;       // langsamer wird niemand, egal wie viel Frost zusammenkommt

// Macht ein Ziel langsamer. anteil: 0.2 = 20 % langsamer, dauer: in Schritten. Es zählt der stärkere Frost und die längere Zeit.
// eis: false bremst nur und zeigt keinen Raureif, für alles, was nicht kalt ist.
// Wirkt nur auf Gegner mit friert: true, deren Bereich beim Fahren mit tempofaktor(z, g) rechnet. Bosse haben das nicht.
export function friereEin(z, ziel, { anteil, dauer, eis = true }) {
  if (ziel.tot || !ziel.friert) return;
  const alt = ziel.frost, kalt = alt && alt.eisBis > z.schritt, bis = z.schritt + dauer;
  ziel.frost = {
    anteil: Math.min(HOECHSTFROST, Math.max(anteil, alt?.anteil ?? 0)), bis: Math.max(bis, alt?.bis ?? 0),
    eisAb: kalt ? alt.eisAb : z.schritt, eisBis: Math.max(eis ? bis : 0, alt?.eisBis ?? 0),       // nur fürs Bild
  };
}

// So schnell ist jemand noch: 1 = normal, 0.8 = 20 % langsamer
export const tempofaktor = (z, o) => 1 - (o.frost?.anteil ?? 0);

export function rechneFrost(z) {
  for (const o of z.gegner) if (o.frost && (o.tot || z.schritt >= o.frost.bis)) o.frost = null;
}

export const BLITZWEITE = 240;         // so weit springt ein Blitz höchstens
export const BLITZDAUER = 12;          // Schritte, die man ihn sieht

// Springt von { x, y } der Reihe nach zum jeweils nächsten Ziel, nicht durch Wände. Jedes trifft er nur einmal.
// ziele: wer getroffen werden kann, anzahl: so viele Sprünge, ohne: ids, die er auslässt, weite: so weit reicht der erste Sprung
// brennen, frost: wirken auf jeden, den er trifft, freiwillig
// woher: Herkunft des Treffers, von dem er kommt
// Meldet 'blitz' mit { x, y }, wenn er mindestens einmal gesprungen ist.
export function springeUeber(z, start, { ziele, anzahl, schaden, von = null, ohne = [], weite = BLITZWEITE, brennen = null, frost = null, woher: treffer = null }) {
  const woher = durch(treffer, 'kettenblitz');
  const schon = [...ohne];
  let ort = start, reicht = weite;
  for (let i = 0; i < anzahl; i++) {
    let best = null, nah = reicht ** 2;
    for (const o of ziele) {
      const d = (o.x - ort.x) ** 2 + (o.y - ort.y) ** 2;
      if (o.tot || schon.includes(o.id) || d > nah || (best && d === nah) || wandDazwischen(z, ort, o)) continue;
      best = o; nah = d;
    }
    if (!best) break;
    if (i === 0) melde(z, 'blitz', { x: start.x, y: start.y });
    z.blitze.push({ id: neueId(z), ab: z.schritt, x: ort.x, y: ort.y, x2: best.x, y2: best.y });
    schon.push(best.id);
    ort = { x: best.x, y: best.y };
    reicht = BLITZWEITE;
    const zaehlt = verletze(z, best, schaden, von, woher) || best.team === 'gegner';   // ein geschützter Spieler fängt kein Feuer
    if (brennen && zaehlt) zuendeAn(z, best, brennen, von, 1, schaden, woher);
    if (frost && zaehlt) friereEin(z, best, frost);
  }
}

export function rechneBlitze(z) {
  if (z.blitze.length) z.blitze = z.blitze.filter((b) => z.schritt < b.ab + BLITZDAUER);
}

export function rechneSchilde(z) {
  for (const o of [...z.spieler, ...z.gegner]) if (o.schild && (o.tot || z.schritt >= o.schild.bis)) entferneSchild(z, o);
}
