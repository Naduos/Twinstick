// Verteilt Gegner und Wellen. Es sind insgesamt etwa so viele wie in einem Level der Basis.
import { imWeg } from '../../kern/kollision.js';
import { zufall, zufallGanz } from '../../kern/zufall.js';

const PRO_LEVEL = 58;                  // so viele wären es in Level 1 des Runs, mehrGegner macht daraus die richtige Zahl
const AM_SCHATZ = 1.9;                 // so viel mehr als sonst bewachen eine Beute ohne Türen
const ZUM_START = 460, PLATZ = 40;
const ZUR_WELLE = 100;

const weitWeg = (a, b, d) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 >= d * d;

export function verteileGegner(q, welt, hilfe, level) {
  const z = { welt, einrichtung: welt.einrichtung }, mehr = hilfe.mehrGegner(level), wege = hilfe.messeWege(welt, 20, 26);
  const erreichbar = (p) => { const k = wege.naechster({ x: p.x - 20, y: p.y - 20, b: 40, h: 40 }, p.x, p.y); return k >= 0 && wege.weit[k] >= 0; };
  const frei = (p) => !imWeg(z, p.x, p.y, PLATZ) && weitWeg(p, welt.start, ZUM_START) && (welt.treibsand ?? []).every((g) => weitWeg(p, g, g.radius)) && erreichbar(p);

  // Wellen in den Beutekammern: alle kommen aus Kokons, die schon vorher dort liegen
  let ausKokons = 0;
  for (const t of welt.tuerraeume) {
    const r = welt.raeume.find((o) => o.id === t.raum), belegt = [], anzahl = 2 + Math.min(3, Math.floor(r.flaeche / 330000));
    const platz = (p) => frei(p) && belegt.every((b) => weitWeg(b, p, ZUR_WELLE));
    for (let n = zufallGanz(q, 2, 3); n > 0; n--) {
      // Mit luken kommen auch die Arten vor, die sonst nur aus Luken steigen
      const luken = hilfe.sucheStellen(q, r, 3, platz), welle = hilfe.neueWelle(q, r, hilfe.vermehre(q, anzahl, mehr), platz, luken);
      if (!welle) return false;
      belegt.push(...welle);
      t.wellen.push(welle.map((g) => ({ ...g, wie: 'kokon' })));
    }
    ausKokons += belegt.length;
  }

  const ohne = new Set(welt.tuerraeume.map((t) => t.raum));
  const gebiete = [
    ...welt.raeume.filter((r) => !ohne.has(r.id)).map((g) => ({ g, wo: { raum: g.id }, viel: g.flaeche * (g.schatz ? AM_SCHATZ : g.id === 0 ? 0.6 : 1) })),
    ...welt.gaenge.filter(() => zufall(q) < 0.5).map((g) => ({ g: { ...g, ...umfang(g.stuecke) }, wo: { gang: g.id }, viel: 90000 })),
  ];
  const summe = gebiete.reduce((n, o) => n + o.viel, 0), gesamt = Math.max(20, PRO_LEVEL * mehr - ausKokons);
  for (const { g, wo, viel } of gebiete) {
    const stellen = hilfe.sucheStellen(q, g, hilfe.vermehre(q, 1, (gesamt * viel) / summe), frei);
    welt.gegnerplaetze.push(...stellen.map((p) => ({ ...p, ...wo })));
  }
  return welt.gegnerplaetze.length + ausKokons >= gesamt * 0.75;
}

export function umfang(stuecke) {
  const x = Math.min(...stuecke.map((s) => s.x)), y = Math.min(...stuecke.map((s) => s.y));
  return { x, y, b: Math.max(...stuecke.map((s) => s.x + s.b)) - x, h: Math.max(...stuecke.map((s) => s.y + s.h)) - y };
}
