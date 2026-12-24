// Verteilt Gegner und Wellen. In jedem Gebiet stehen eine bis drei feste Gruppen (gruppen.js), die zusammenpassen.
// Zum Ausgang hin werden es mehr.
import { imWeg } from '../../kern/kollision.js';
import { waehle, zufall, zufallGanz } from '../../kern/zufall.js';
import { staerkeVon } from '../gegner/werte.js';
import { GRUPPEN, artenVon } from './gruppen.js';

const PRO_LEVEL = { 1: 104, 2: 110, 3: 125 };          // ungefähr so viele Gegner hat ein Level
const AM_SCHATZ = 1.9;                 // so viel mehr als sonst bewachen eine Beute ohne Türen
const AM_ANFANG = 0.75, AM_ENDE = 1.25;                // so viel dichter stehen sie zum Ausgang hin
const PRO_GRUPPE = 6;                  // ab doppelt so vielen Gegnern steht eine zweite Gruppe da
const ZUM_START = 460, PLATZ = 40, PLATZ_KOLOSS = 56;
const ZUR_WELLE = 100;
const KOLOSSE = [1, 2];                // so viele stehen außer dem bei den Truhen noch im Level
const PAARE = ['biom1-kabelpaar'];     // brauchen zu zweit nebeneinander Platz

const weit2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const weitWeg = (a, b, d) => weit2(a, b) >= d * d;
const mitStaerke = (art) => ({ art, staerke: staerkeVon(art) });

// Wer in einer Gruppe mit etwa so vielen Gegnern steht
export function besetze(g, anzahl) {
  const wer = (g.fest ?? []).flatMap(([art, n]) => Array(n).fill(art));
  for (let i = 0; wer.length < anzahl || i < 1; i++) wer.push(g.dazu[i % g.dazu.length]);
  return wer;
}

// Sucht so viele Gruppen aus, wie zur Zahl der Gegner passen. Jede weitere hat mit einer davor eine Art gemeinsam,
// so stehen nie zu viele Arten auf einmal da.
function sucheGruppen(q, gruppen, soll, erste) {
  const anzahl = Math.max(1, Math.min(3, Math.round(soll / PRO_GRUPPE))), wahl = erste ? [erste] : [];
  const offen = () => Object.values(gruppen).filter((g) => !g.selten && !wahl.includes(g) && soll / anzahl >= (g.ab ?? 0));
  while (wahl.length < anzahl) {
    const passt = offen().filter((g) => !wahl.length || wahl.some((w) => [...artenVon(w)].some((art) => artenVon(g).has(art))));
    if (!passt.length) break;
    wahl.push(waehle(q, passt));
  }
  return wahl;
}

const nimmNaechste = (stellen, p) => {
  const i = stellen.reduce((best, s, n) => (weit2(s, p) < weit2(stellen[best], p) ? n : best), 0);
  return stellen.splice(i, 1)[0];
};

// Verteilt eine Gruppe auf freie Stellen rund um eine zufällige davon. stellen wird dabei kürzer.
function stelleGruppe(q, g, wer, stellen, weg) {
  const da = [];
  for (let p = stellen.length ? waehle(q, stellen) : null; stellen.length && da.length < wer.length;) da.push(nimmNaechste(stellen, p));
  const hinten = wer.filter((art) => g.hinten?.includes(art)), paare = wer.filter((art) => PAARE.includes(art)), rest = wer.filter((art) => !hinten.includes(art) && !paare.includes(art));
  const plaetze = [];
  for (let i = 0; i + 1 < paare.length && da.length > 1; i += 2) {      // Partner direkt hintereinander, so finden sie sich
    const a = da.shift();
    plaetze.push({ ...a, ...mitStaerke(paare[i]) }, { ...nimmNaechste(da, a), ...mitStaerke(paare[i]) });
  }
  da.sort((a, b) => weg(b) - weg(a));
  for (const art of [...hinten, ...rest]) if (da.length) plaetze.push({ ...da.shift(), ...mitStaerke(art) });
  return plaetze;
}

export function verteileGegner(q, welt, hilfe, levelImRun) {
  const level = welt.bauplan.level, gruppen = GRUPPEN[level] ?? GRUPPEN[1];
  const z = { welt, einrichtung: welt.einrichtung }, wege = hilfe.messeWege(welt, 20, 26);
  const weg = (p) => { const k = wege.naechster({ x: p.x - 20, y: p.y - 20, b: 40, h: 40 }, p.x, p.y); return k < 0 ? -1 : wege.weit[k]; };
  const frei = (p) => !imWeg(z, p.x, p.y, PLATZ) && weitWeg(p, welt.start, ZUM_START) && (welt.treibsand ?? []).every((g) => weitWeg(p, g, g.radius)) && weg(p) >= 0;

  // Wellen in den Beutekammern: alle kommen aus Kokons, die schon vorher dort liegen
  let ausKokons = 0;
  for (const t of welt.tuerraeume) {
    const r = welt.raeume.find((o) => o.id === t.raum), belegt = [], anzahl = 2 + Math.min(3, Math.floor(r.flaeche / 330000));
    for (let n = zufallGanz(q, 2, 3); n > 0; n--) {
      const stellen = hilfe.sucheStellen(q, r, hilfe.vermehre(q, anzahl, hilfe.mehrGegner(levelImRun)), (p) => frei(p) && belegt.every((b) => weitWeg(b, p, ZUR_WELLE)));
      if (stellen.length < 2) return false;
      const g = waehle(q, Object.values(gruppen).filter((o) => !o.selten && !o.ab)), welle = stelleGruppe(q, g, besetze(g, stellen.length).slice(0, stellen.length), stellen, weg);
      belegt.push(...welle);
      t.wellen.push(welle.map((o) => ({ ...o, wie: 'kokon' })));
    }
    ausKokons += belegt.length;
  }

  const ohne = new Set(welt.tuerraeume.map((t) => t.raum)), dichter = (s = 0.5) => AM_ANFANG + (AM_ENDE - AM_ANFANG) * s;
  const gebiete = [
    ...welt.raeume.filter((r) => !ohne.has(r.id)).map((g) => ({ g, wo: { raum: g.id }, viel: g.flaeche * dichter(g.stufe) * (g.schatz ? AM_SCHATZ : g.id === 0 ? 0.6 : 1) })),
    ...welt.gaenge.filter(() => zufall(q) < 0.5).map((g) => ({ g: { ...g, ...umfang(g.stuecke) }, wo: { gang: g.id }, viel: 90000 })),
  ];
  const summe = gebiete.reduce((n, o) => n + o.viel, 0), gesamt = Math.max(20, PRO_LEVEL[level] - ausKokons);
  const mitKoloss = level === 1 ? waehleKolosse(q, gebiete) : [];
  let kolosse = 0;
  for (const o of gebiete) {
    const { g, wo, viel } = o, soll = hilfe.vermehre(q, 1, (gesamt * viel) / summe), erste = mitKoloss.includes(o) ? (g.schatz ? gruppen.kolossSchatz : gruppen.koloss) : null;
    if (!soll) continue;
    const koloss = erste ? hilfe.sucheStellen(q, g, 1, (p) => frei(p) && !imWeg(z, p.x, p.y, PLATZ_KOLOSS)) : [];
    const stellen = hilfe.sucheStellen(q, g, soll - koloss.length, (p) => frei(p) && koloss.every((k) => weitWeg(k, p, 130)));
    kolosse += koloss.length;
    welt.gegnerplaetze.push(...koloss.map((p) => ({ ...p, ...mitStaerke('biom1-koloss'), ...wo })));
    const wahl = sucheGruppen(q, gruppen, soll, koloss.length ? { ...erste, fest: [] } : null);
    wahl.forEach((gruppe, i) => {
      const anzahl = i === wahl.length - 1 ? stellen.length : Math.round(soll / wahl.length);
      welt.gegnerplaetze.push(...stelleGruppe(q, gruppe, besetze(gruppe, anzahl), stellen, weg).map((p) => ({ ...p, ...wo })));
    });
  }
  return kolosse === mitKoloss.length && welt.gegnerplaetze.length + ausKokons >= gesamt * 0.9;
}

// Einer bewacht die Truhen, die anderen stehen in großen Gebieten weiter hinten.
function waehleKolosse(q, gebiete) {
  const wahl = gebiete.filter((o) => o.g.schatz), offen = gebiete.filter((o) => o.wo.raum && !o.g.schatz && o.g.stufe >= 0.35 && o.g.flaeche > 700000);
  for (let n = zufallGanz(q, ...KOLOSSE); n > 0 && offen.length; n--) wahl.push(offen.splice(zufallGanz(q, 0, offen.length - 1), 1)[0]);
  return wahl;
}

export function umfang(stuecke) {
  const x = Math.min(...stuecke.map((s) => s.x)), y = Math.min(...stuecke.map((s) => s.y));
  return { x, y, b: Math.max(...stuecke.map((s) => s.x + s.b)) - x, h: Math.max(...stuecke.map((s) => s.y + s.h)) - y };
}
