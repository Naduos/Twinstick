// Baut eine Map des Bioms: Grundriss, Gelände, Raumtypen, Einrichtung, Kämpfe und Gegner. Gleicher Zufall, gleiche Map.
import { imWeg } from '../kern/kollision.js';
import { waehle, zufall, zufallGanz } from '../kern/zufall.js';
import { baueGelaende, schiebePlan } from './gelaende.js';
import { besetzePlaetze, besetzeWellen } from './gegner/index.js';
import { bildschirme, richteEin, verteileTypen } from './einrichten.js';
import { FELD, NORMALE, STAMM, neuerPlan, weitVon } from './plan.js';

const ZUM_START = 420;                               // direkt am Start steht niemand
const VON_GEFAHR = 200;                              // und niemand wartet direkt an Schnappern oder Sporenpilzen
const TOR_LUFT = 40;                                 // so weit reichen die Ranken links und rechts ins Dickicht

export function neueMap(z, station, hilfe) {
  const q = z.zufall, ausDemLoch = Boolean(z.welt?.loch || z.welt?.aufzuege?.some((a) => a.loch));
  for (let versuch = 0; versuch < 200; versuch++) {
    const welt = versuche(q, hilfe.mehrGegner(station.levelImRun), hilfe, ausDemLoch);
    if (welt) return welt;
  }
  throw new Error('Keine Map gefunden');
}

// Öffnung in einer Lichtung, ein Feld tief, direkt außen am Rechteck
function torRechteck(t) {
  const n = NORMALE[t.seite], quer = t.seite % 2, lang = 2 * (t.halb + TOR_LUFT);
  return quer ? { x: t.x - lang / 2, y: n.y > 0 ? t.y : t.y - FELD, b: lang, h: FELD } : { x: n.x > 0 ? t.x : t.x - FELD, y: t.y - lang / 2, b: FELD, h: lang };
}

function versuche(q, mehr, hilfe, ausDemLoch) {
  const plan = neuerPlan(q);
  if (!plan) return null;
  const { breite, hoehe } = schiebePlan(plan), start = plan.baeume.find((b) => b.zweck === 'start');
  const welt = {
    breite, hoehe, start: { x: start.x, y: start.y }, waende: baueGelaende(q, plan, breite, hoehe), einrichtung: [],
    gelaende: {
      wege: [...plan.wege, ...(ausDemLoch ? [{ halb: 90, punkte: [start, start.tor] }] : [])].map(({ halb, punkte }) => ({ halb, punkte: punkte.map(({ x, y }) => ({ x, y })) })),
      schneisen: [], teiche: [], platten: [], duester: [], strassen: [], plaetze: [], flecken: [],
    },
  };
  verteileTypen(q, plan);
  welt.raeume = plan.lichtungen.map((l) => ({
    id: l.id, typ: l.typ, form: 'lichtung', x: l.x, y: l.y, b: l.b, h: l.h, flaeche: Math.round(3.14 * l.rx * l.ry),
    tueren: l.tore.map((t) => ({ ...torRechteck(t), seite: t.seite, ...(t.baum ? { aufzug: t.baum } : { gang: t.weg }) })),
  }));
  welt.gaenge = plan.wege.map(gang);
  welt.aufzuege = plan.baeume.map((a) => ({
    zweck: a.zweck, raum: a.raum, seite: a.seite, x: a.x - STAMM, y: a.y - STAMM, b: 2 * STAMM, h: 2 * STAMM, tuer: torRechteck(a.tor),
    ...(a.zweck === 'start' && ausDemLoch && { ohneBaum: true }),
  }));
  const ausgang = plan.baeume.find((b) => b.zweck === 'ausgang');
  welt.ausgang = { x: ausgang.x, y: ausgang.y, radius: 90 };
  richteEin(q, welt, plan);

  const wege = hilfe.messeWege(welt, 20, 26);
  const da = (x, y) => wege.naechster({ x: x - 20, y: y - 20, b: 40, h: 40 }, x, y);
  if (welt.raeume.some((r) => r.tueren.some((t) => da(t.x + t.b / 2, t.y + t.h / 2) < 0)) || da(ausgang.x, ausgang.y) < 0) return null;
  const truhen = welt.einrichtung.filter((d) => d.art === 'truhe');
  if (truhen.some((d) => wege.naechster({ x: d.x - 90, y: d.y - 80, b: 180, h: 160 }, d.x, d.y) < 0)) return null;

  const gefahren = welt.einrichtung.filter((d) => d.art === 'schnapper' || d.art === 'sporenpilz');
  const frei = (p, gefahr = VON_GEFAHR, platz = 40) => !imWeg({ welt, einrichtung: welt.einrichtung }, p.x, p.y, platz) && da(p.x, p.y) >= 0
    && weitVon(p, welt.start) >= ZUM_START && gefahren.every((g) => weitVon(g, p) >= gefahr);
  welt.tuerraeume = kaempfe(q, welt, plan, mehr, hilfe, frei, (t) => { const k = da(t.x + t.b / 2, t.y + t.h / 2); return k < 0 ? Infinity : wege.weit[k]; });
  if (!welt.tuerraeume) return null;
  welt.gegnerplaetze = gegner(q, welt, plan, mehr, hilfe, frei);
  besetzePlaetze(q, welt, frei);
  besetzeWellen(q, welt);
  return welt;
}

// Für die Minimap: Rechtecke entlang des Wegs, die letzten beiden sind seine Enden.
function gang(w) {
  const r = w.halb, stueck = (p) => ({ x: Math.round(p.x - r), y: Math.round(p.y - r), b: 2 * r, h: 2 * r }), p = w.punkte;
  return { id: w.id, breite: 2 * r, laenge: w.laenge, enden: w.enden.map((raum) => ({ raum })), stuecke: [...p.slice(2, -2), p[1], p.at(-2)].map(stueck), kurven: 1, winkel: 0, kreuzungen: 0 };
}

// So viele Gegner gehören in eine Lichtung. In einem Dorf sind es mehr als doppelt so viele.
const anzahl = (l) => Math.max(2, 1 + 2.2 * bildschirme(l)) * (l.typ === 'dorf' ? 2.3 : 1);

// 2 bis 3 Lichtungen, die Ranken verschließen: der Pilzkreis, die letzte und manchmal eine weitere
function kaempfe(q, welt, plan, mehr, hilfe, frei, weite) {
  const letzte = welt.aufzuege.at(-1).raum, orte = plan.lichtungen.filter((l) => l.typ === 'pilzkreis' || l.id === letzte);
  const andere = plan.lichtungen.filter((l) => l.id !== 0 && !l.riesig && !orte.includes(l) && !['garten', 'sporenfeld', 'dorf'].includes(l.typ));
  if (andere.length && zufall(q) < 0.5) orte.push(waehle(q, andere));
  const liste = [];
  for (const l of orte) {
    const r = welt.raeume[l.id], weit = r.tueren.map((t) => (t.aufzug ? Infinity : weite(t))), runden = l.typ === 'pilzkreis' ? zufallGanz(q, 2, 4) : zufallGanz(q, 1, 3);
    const wellen = Array.from({ length: runden }, () => hilfe.neueWelle(q, r, hilfe.vermehre(q, Math.min(4.2, anzahl({ ...l, typ: '' })), mehr), (p) => frei(p, 130)));
    if (wellen.includes(null)) return null;
    liste.push({ raum: l.id, eingang: weit.indexOf(Math.min(...weit)), luken: [], wellen });
  }
  return liste;
}

function gegner(q, welt, plan, mehr, hilfe, frei) {
  const plaetze = [], zu = new Set(welt.tuerraeume.map((t) => t.raum));
  for (const l of plan.lichtungen) {
    if (zu.has(l.id)) continue;
    plaetze.push(...hilfe.sucheStellen(q, l, hilfe.vermehre(q, anzahl(l), mehr), (p) => frei(p)).map((p) => ({ ...p, raum: l.id })));
  }
  for (const w of plan.wege) {
    if (zufall(q) < 0.5) continue;
    const mitte = w.punkte.slice(3, -3);
    if (!mitte.length) continue;
    for (let n = hilfe.vermehre(q, w.halb < 80 ? 1 : zufallGanz(q, 1, 2), mehr), v = 0; n > 0 && v < 20; v++) {
      const p = { ...waehle(q, mitte), gang: w.id };
      if (frei(p, VON_GEFAHR, 33) && plaetze.every((o) => weitVon(o, p) >= 110)) { plaetze.push(p); n--; }
    }
  }
  return plaetze;
}
