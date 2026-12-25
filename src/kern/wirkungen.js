// Wirkungen, die eine Weile anhalten: Brennen, Frost und Schilde. Dazu der Kettenblitz. Rechnet der Kern selbst, einmal pro Schritt.
import { entferneSchild, neueId, verletze } from './schaden.js';
import { wandDazwischen } from './einrichtung.js';
import { melde } from './systeme.js';
import { TAKT } from './werte.js';

export const BRENNTAKT = 30;          // alle halbe Sekunde ein kleiner Schaden

// Zündet ein Ziel an. dauer: in Schritten. Wie stark, sagt entweder schaden (pro Sekunde) oder anteil:
// 0.6 = über die ganze Dauer zusammen 60 % von treffer, dem Schaden des Treffers, der das Feuer gelegt hat.
// Jedes Mal kommt ein eigener Stapel dazu, der einzeln abläuft. Der Schaden aller Stapel zählt zusammen.
// quelle: Name für Feuer, in dem man steht. Davon gibt es nur einen Stapel, er wird verlängert statt verdoppelt.
// mal: damit wird schaden malgenommen, zum Beispiel 0.25. Bei anteil steckt das schon in treffer.
// ziel.brennt = { naechster, stapel: [{ schaden, ab, bis, von, quelle }] }, oder null
export function zuendeAn(z, ziel, { schaden: fest = 0, anteil = 0, dauer, quelle = null }, von = null, mal = 1, treffer = 0) {
  const schaden = anteil > 0 ? (anteil * treffer) / (dauer * TAKT) : fest * mal;
  if (ziel.tot || schaden <= 0) return;
  const b = ziel.brennt ??= { naechster: z.schritt + BRENNTAKT, stapel: [] }, bis = z.schritt + dauer;
  const alt = quelle && b.stapel.find((s) => s.quelle === quelle);
  if (alt) Object.assign(alt, { schaden: Math.max(schaden, alt.schaden), bis: Math.max(bis, alt.bis), von });
  else b.stapel.push({ schaden, ab: z.schritt, bis, von, quelle });
}

// Alle Stapel zählen im selben Takt, jeder nur in seiner Zeit. Pro Verursacher gibt es einen Treffer.
export function rechneBrennen(z) {
  for (const o of [...z.spieler, ...z.gegner]) {
    const b = o.brennt;
    if (!b) continue;
    if (!o.tot && z.schritt >= b.naechster) {
      b.naechster += BRENNTAKT;
      const summen = new Map();
      for (const s of b.stapel) if (s.ab < z.schritt) summen.set(s.von, (summen.get(s.von) ?? 0) + s.schaden);
      for (const [von, schaden] of summen) verletze(z, o, (schaden * BRENNTAKT) / 60, von);
    }
    b.stapel = b.stapel.filter((s) => z.schritt < s.bis);
    if (o.tot || !b.stapel.length) o.brennt = null;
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
// Meldet 'blitz' mit { x, y }, wenn er mindestens einmal gesprungen ist.
export function springeUeber(z, start, { ziele, anzahl, schaden, von = null, ohne = [], weite = BLITZWEITE, brennen = null, frost = null }) {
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
    const zaehlt = verletze(z, best, schaden, von) || best.team === 'gegner';   // ein geschützter Spieler fängt kein Feuer
    if (brennen && zaehlt) zuendeAn(z, best, brennen, von, 1, schaden);
    if (frost && zaehlt) friereEin(z, best, frost);
  }
}

export function rechneBlitze(z) {
  if (z.blitze.length) z.blitze = z.blitze.filter((b) => z.schritt < b.ab + BLITZDAUER);
}

export function rechneSchilde(z) {
  for (const o of [...z.spieler, ...z.gegner]) if (o.schild && (o.tot || z.schritt >= o.schild.bis)) entferneSchild(z, o);
}
