// Verteilt Plätze für Gegner: 2 bis 5 pro Raum, je nach Größe, aber keine in Türräumen. In etwa der Hälfte der Gänge
// stehen auch welche: 1 in schmalen, 1 bis 2 in breiten. Das gilt für Level 1, bis Level 6 werden es doppelt so viele.
import { waehle, zufall, zufallGanz } from '../kern/zufall.js';
import { imGebiet } from '../kern/gebiete.js';
import { imWeg } from '../kern/kollision.js';
import { FELD } from './raster.js';
import { bandUnter } from './foerderband.js';

const PLATZ = 40;               // so viel Luft bis zur Wand
const PLATZ_GANG = 34;          // der größte Gegner hat Radius 31, der schmalste Gang ist 80 breit
export const UNTEREINANDER = 110;
const DOPPELT_IN = 6;            // in diesem Level des Runs sind es doppelt so viele Gegner wie in Level 1
const ZUM_AUFZUG = 420;         // direkt vor dem Startaufzug steht niemand

export const weitGenug = (a, b, d) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 >= d * d;

// Auf Förderbändern steht auch niemand, sonst würden wartende Gegner weggeschoben.
export const belegt = (welt, x, y, platz = PLATZ) => imWeg({ welt, einrichtung: welt.einrichtung }, x, y, platz) || Boolean(bandUnter({ welt }, { x, y }));

// Gegner kommen erst ab dem zweiten Raum: alle Gänge, die vom Gefängnis bis dorthin führen
function gaengeAmGefaengnis(welt) {
  const raum = welt.raeume.find((r) => r.typ === 'gefaengnis'), liste = new Set();
  for (let vorher = -1; raum && vorher !== liste.size;) {
    vorher = liste.size;
    for (const g of welt.gaenge) {
      if (g.enden.some((e) => e.raum === raum.id || liste.has(e.gang))) liste.add(g.id);
      if (liste.has(g.id)) for (const e of g.enden) if (e.gang !== undefined) liste.add(e.gang);
    }
  }
  return liste;
}

// So viele Gegner passen zur Größe eines Raums: 2 bis 5
export const gegnerzahl = (r) => 2 + Math.min(3, Math.floor((r.flaeche - 460000) / 350000));

// So viel mal mehr Gegner als in Level 1. Steigt mit jedem Level gleichmäßig.
export const mehrGegner = (level) => 1 + (level - 1) / (DOPPELT_IN - 1);

// Aus 2 mal 1,2 wird meistens 2 und manchmal 3, im Durchschnitt stimmt es also genau.
export function vermehre(q, anzahl, mehr) {
  const genau = anzahl * mehr, ganz = Math.floor(genau + 1e-9), rest = genau - ganz;
  return rest > 1e-9 && zufall(q) < rest ? ganz + 1 : ganz;
}

// Sucht zufällige Stellen in einem Raum. Es können weniger als anzahl sein, wenn der Platz nicht reicht.
export function sucheStellen(q, r, anzahl, passt) {
  // Schmale, krumme Gebiete füllen ihr Rechteck kaum aus, darum entsprechend öfter probieren
  const versuche = r.stuecke ? Math.ceil((200 * r.b * r.h) / r.stuecke.reduce((n, s) => n + s.b * s.h, 0)) : 200;
  const hier = [];
  for (let versuch = 0; versuch < versuche && hier.length < anzahl; versuch++) {
    const p = { x: Math.round(r.x + zufall(q) * r.b), y: Math.round(r.y + zufall(q) * r.h) };
    if (imGebiet(r, p) && passt(p) && hier.every((g) => weitGenug(g, p, UNTEREINANDER))) hier.push(p);
  }
  return hier;
}

// In Türräumen steht noch niemand, dort tauchen die Gegner erst auf (tuerraeume.js).
export function verteileGegner(q, welt, mehr = 1) {
  const plaetze = [], ruhig = gaengeAmGefaengnis(welt);
  for (const r of welt.raeume) {
    if (r.typ === 'gefaengnis' || welt.tuerraeume.some((t) => t.raum === r.id)) continue;
    const hier = sucheStellen(q, r, vermehre(q, gegnerzahl(r), mehr), (p) => !belegt(welt, p.x, p.y) && weitGenug(p, welt.start, ZUM_AUFZUG));
    plaetze.push(...hier.map((p) => ({ ...p, raum: r.id })));
  }
  for (const g of welt.gaenge) {
    if (ruhig.has(g.id) || zufall(q) < 0.5) continue;
    const anzahl = vermehre(q, g.breite < 160 ? 1 : zufallGanz(q, 1, 2), mehr);
    const lang = g.stuecke.filter((s) => Math.max(s.b, s.h) > 2 * FELD);   // nicht direkt in der Tür
    const hier = [];
    for (let versuch = 0; versuch < 60 && hier.length < anzahl; versuch++) {
      const s = waehle(q, lang.length ? lang : g.stuecke), luft = (l) => PLATZ_GANG + zufall(q) * (l - 2 * PLATZ_GANG);
      const p = { x: Math.round(s.x + luft(s.b)), y: Math.round(s.y + luft(s.h)) };
      if (belegt(welt, p.x, p.y, PLATZ_GANG - 1) || !weitGenug(p, welt.start, ZUM_AUFZUG)) continue;
      if (plaetze.every((a) => weitGenug(a, p, UNTEREINANDER)) && hier.every((a) => weitGenug(a, p, UNTEREINANDER))) hier.push({ ...p, gang: g.id });
    }
    plaetze.push(...hier);
  }
  return plaetze;
}
