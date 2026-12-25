// Verteilt Gegner und Wellen. In jedem Gebiet stehen eine bis drei feste Gruppen (gruppen.js), die zusammenpassen.
// Zum Ausgang hin werden es mehr.
import { ellipse } from '../../kern/formen.js';
import { imWeg } from '../../kern/kollision.js';
import { waehle, zufall, zufallGanz } from '../../kern/zufall.js';
import { staerkeVon } from '../gegner/werte.js';
import { GRUPPEN, WELLEN, artenVon } from './gruppen.js';

const PRO_LEVEL = { 1: 104, 2: 110, 3: 125 };          // ungefähr so viele Gegner hat ein Level
const AM_SCHATZ = 1.9;                 // so viel mehr als sonst bewachen eine Beute ohne Türen
const AM_ANFANG = 0.75, AM_ENDE = 1.25;                // so viel dichter stehen sie zum Ausgang hin
const PRO_GRUPPE = 6, HOECHSTENS = 4;  // ungefähr so viele Gegner pro Gruppe, höchstens so viele Gruppen pro Gebiet
const ZUM_START = 460, PLATZ = 40, PLATZ_KOLOSS = 56;
const ZUR_WELLE = 100;
const KOLOSSE = [1, 2];                // so viele stehen außer dem bei den Truhen noch im Level
const KOLOSS = { 1: 'biom1-koloss', 2: 'biom1-koloss2' };
const PAARE = ['biom1-kabelpaar', 'biom1-kabelpaar2'];              // brauchen zu zweit nebeneinander Platz

const KULTIST = 'biom1-kultist', KULTISTEN = [3, 5], UM_DEN_ALTAR = [152, 176];        // so viele opfern dort, so weit weg stehen sie
const MANCHMAL = 0.25;                 // Chance für das, was in einer Gruppe nur manchmal dabei ist
const RUNDUM = ellipse(0, 0, 1, 1, 15);

const weit2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const weitWeg = (a, b, d) => weit2(a, b) >= d * d;
const mitStaerke = (art) => ({ art, staerke: staerkeVon(art) });

// Wer in einer Gruppe mit etwa so vielen Gegnern steht
export function besetze(g, anzahl) {
  const wer = (g.fest ?? []).flatMap(([art, n]) => Array(n).fill(art));
  for (let i = 0; wer.length < anzahl || i < 1; i++) wer.push(g.dazu[i % g.dazu.length]);
  return wer;
}

// Kultisten im Kreis um den Altar. Wo etwas im Weg steht, rückt einer weiter.
function stelleKultisten(q, altar, frei) {
  const anzahl = zufallGanz(q, ...KULTISTEN), erster = zufallGanz(q, 0, RUNDUM.length - 1), da = [];
  for (let n = 0; n < anzahl; n++) {
    for (let v = 0; v < 12; v++) {
      const r = RUNDUM[(erster + Math.round((n * RUNDUM.length) / anzahl) + (v % 2 ? -v : v) + RUNDUM.length) % RUNDUM.length], weit = UM_DEN_ALTAR[v % 4 < 2 ? 0 : 1];
      const p = { x: Math.round(altar.x + r.x * weit), y: Math.round(altar.y + r.y * weit) };
      if (!frei(p) || da.some((o) => !weitWeg(o, p, 60))) continue;
      da.push(p);
      break;
    }
  }
  return da.map((p) => ({ ...p, ...mitStaerke(KULTIST) }));
}

const passen = (gruppen, a, b) => (a.mit ? a.mit.some((name) => gruppen[name] === b) : [...artenVon(a)].some((art) => artenVon(b).has(art)));

// Sucht Gruppen aus, bis alle Gegner verteilt sind: [{ gruppe, anzahl }]. Jede weitere passt zu einer davor,
// so stehen nie zu viele Arten auf einmal da. stufe: 0 am Anfang bis 1 am Ausgang
function sucheGruppen(q, gruppen, soll, stufe, erste) {
  const jede = soll / Math.max(1, Math.min(3, Math.round(soll / PRO_GRUPPE))), wahl = [];
  const nimm = (gruppe) => {
    const uebrig = rest(), anzahl = Math.min(gruppe.hoechstens ?? Infinity, uebrig < jede * 1.4 ? uebrig : Math.round(jede));
    wahl.push({ gruppe, anzahl });
  };
  const rest = () => soll - wahl.reduce((n, w) => n + w.anzahl, 0);
  if (erste) nimm(erste);
  while (rest() > 0 && wahl.length < HOECHSTENS) {
    const offen = Object.values(gruppen).filter((g) => !g.selten && !wahl.some((w) => w.gruppe === g) && rest() >= Math.max(g.ab ?? 0, festeZahl(g)));
    const passt = offen.filter((g) => !wahl.length || wahl.some((w) => passen(gruppen, w.gruppe, g)));
    if (!passt.length) break;
    nimm(waehleNachOrt(q, passt, stufe));
  }
  const uebrig = rest();
  if (uebrig > 0) {                                      // Sie verstärken eine Gruppe, die das verträgt, notfalls kommt so eine dazu
    const w = wahl.find((o) => !o.gruppe.hoechstens) ?? (uebrig < 3 ? wahl.at(-1) : null);
    if (w) w.anzahl += uebrig; else wahl.push({ gruppe: waehle(q, einfache(gruppen)), anzahl: uebrig });
  }
  return wahl;
}
const festeZahl = (g) => (g.fest ?? []).reduce((n, [, anzahl]) => n + anzahl, 0);
const einfache = (gruppen) => {        // die mit den wenigsten festen Plätzen, die beliebig groß werden dürfen
  const offen = Object.values(gruppen).filter((g) => !g.selten && !g.hoechstens), wenig = Math.min(...offen.map(festeZahl));
  return offen.filter((g) => festeZahl(g) === wenig);
};

// Ab und zu ist jemand dabei, der sonst nicht zu der Gruppe gehört
const mitGast = (q, g, wer) => (g.manchmal && zufall(q) < MANCHMAL ? [...wer.slice(0, -1), g.manchmal] : wer);

function waehleNachOrt(q, liste, stufe) {
  const gewicht = (g) => (g.wo === undefined ? 1 : 0.02 + (1 - Math.abs(g.wo - stufe)) ** 4);
  let w = zufall(q) * liste.reduce((n, g) => n + gewicht(g), 0);
  return liste.find((g) => (w -= gewicht(g)) < 0) ?? liste.at(-1);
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
    const r = welt.raeume.find((o) => o.id === t.raum), belegt = [], anzahl = 2 + Math.min(1, Math.floor(r.flaeche / 330000));
    const plan = WELLEN[level] ?? Array.from({ length: zufallGanz(q, 2, 3) }, () => waehle(q, Object.values(gruppen).filter((o) => !o.selten && !o.ab)));
    for (const g of plan) {
      const stellen = hilfe.sucheStellen(q, r, hilfe.vermehre(q, anzahl, hilfe.mehrGegner(levelImRun)), (p) => frei(p) && belegt.every((b) => weitWeg(b, p, ZUR_WELLE)));
      if (stellen.length < 2) return false;
      const welle = stelleGruppe(q, g, besetze(g, stellen.length).slice(0, stellen.length), stellen, weg);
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
  const mitKoloss = KOLOSS[level] ? waehleKolosse(q, gebiete) : [];
  let kolosse = 0;
  for (const o of gebiete) {
    const { g, wo, viel } = o, soll = hilfe.vermehre(q, 1, (gesamt * viel) / summe);
    const erste = mitKoloss.includes(o) ? { ...((g.schatz && gruppen.kolossSchatz) || gruppen.koloss), fest: [] } : g.art === 'kult' ? gruppen.diener : g.art === 'brut' && soll > 1 ? gruppen.brutkammer : null;
    if (!soll) continue;
    const koloss = mitKoloss.includes(o) ? hilfe.sucheStellen(q, g, 1, (p) => frei(p) && !imWeg(z, p.x, p.y, PLATZ_KOLOSS)) : [];
    const altar = level === 3 && g.art === 'kult' && welt.einrichtung.find((d) => d.art === 'biom1-altar' && d.x === Math.round(g.mitte.x) && d.y === Math.round(g.mitte.y));
    const kultisten = altar ? stelleKultisten(q, altar, frei) : [];
    if (altar && kultisten.length < KULTISTEN[0]) return false;
    welt.gegnerplaetze.push(...kultisten.map((p) => ({ ...p, ...wo })));
    const stellen = hilfe.sucheStellen(q, g, Math.max(0, soll - koloss.length - kultisten.length), (p) => frei(p) && koloss.every((k) => weitWeg(k, p, 130)) && kultisten.every((k) => weitWeg(k, p, 90)));
    kolosse += koloss.length;
    welt.gegnerplaetze.push(...koloss.map((p) => ({ ...p, ...mitStaerke(KOLOSS[level]), ...wo })));
    for (const { gruppe, anzahl } of sucheGruppen(q, gruppen, stellen.length, g.stufe ?? 0.5, erste)) {
      welt.gegnerplaetze.push(...stelleGruppe(q, gruppe, mitGast(q, gruppe, besetze(gruppe, anzahl)), stellen, weg).map((p) => ({ ...p, ...wo })));
    }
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
