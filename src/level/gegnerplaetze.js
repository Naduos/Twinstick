// Verteilt Plätze für Gegner: 2 bis 5 pro Raum, je nach Größe. In etwa der Hälfte der Gänge
// stehen auch welche: 1 in schmalen, 1 bis 2 in breiten.
import { waehle, zufall, zufallGanz } from '../kern/zufall.js';
import { imWeg } from '../kern/kollision.js';
import { FELD } from './raster.js';
import { bandUnter } from './foerderband.js';

const PLATZ = 40;               // so viel Luft bis zur Wand
const PLATZ_GANG = 34;          // der größte Gegner hat Radius 31, der schmalste Gang ist 80 breit
const UNTEREINANDER = 110;
const ZUM_AUFZUG = 420;         // direkt vor dem Startaufzug steht niemand

const weitGenug = (a, b, d) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 >= d * d;

// Auf Förderbändern steht auch niemand, sonst würden wartende Gegner weggeschoben.
const belegt = (welt, x, y, platz) => imWeg({ welt, einrichtung: welt.einrichtung }, x, y, platz) || Boolean(bandUnter({ welt }, { x, y }));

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

export function verteileGegner(q, welt) {
  const plaetze = [], ruhig = gaengeAmGefaengnis(welt);
  for (const r of welt.raeume) {
    if (r.typ === 'gefaengnis') continue;
    const anzahl = 2 + Math.min(3, Math.floor((r.flaeche - 460000) / 350000));
    const hier = [];
    for (let versuch = 0; versuch < 200 && hier.length < anzahl; versuch++) {
      const p = { x: Math.round(r.x + zufall(q) * r.b), y: Math.round(r.y + zufall(q) * r.h) };
      if (belegt(welt, p.x, p.y, PLATZ) || !weitGenug(p, welt.start, ZUM_AUFZUG)) continue;
      if (hier.every((g) => weitGenug(g, p, UNTEREINANDER))) hier.push({ ...p, raum: r.id });
    }
    plaetze.push(...hier);
  }
  for (const g of welt.gaenge) {
    if (ruhig.has(g.id) || zufall(q) < 0.5) continue;
    const anzahl = g.breite < 160 ? 1 : zufallGanz(q, 1, 2);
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
