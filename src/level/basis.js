// Map-Generator für die Sci-Fi-Basis. Gleicher Zufall = gleiche Map.
import { waehle, zufall, zufallGanz } from '../kern/zufall.js';
import { ABSTAND, FELD, GROESSE, LEER, RICHTUNGEN, alleSind, neuerPlan } from './raster.js';
import { flaeche, mischeFormen, neuerRaum, raumWaende, setzeRaum, sucheRaumplatz } from './raeume.js';
import { baueGang, gangAnschluesse, kurvenWaende, raumAnschluesse, sucheWeg, zufallsbreite } from './gaenge.js';
import { setzeAufzug } from './aufzug.js';
import { messeWege } from './wege.js';
import { mehrGegner, verteileGegner } from './gegnerplaetze.js';
import { planeTuerraeume } from './tuerraeume.js';
import { richteEin } from './einrichten.js';
import { gefaengnisraum } from './raumtypen/gefaengnis.js';

// level: das wievielte Level des Runs, davon hängt die Zahl der Gegner ab.
// gefaengnis: true für das erste Level eines Runs. Es beginnt in Zellen statt im Aufzug.
export function neueBasis(q, { gefaengnis = false, level = 1 } = {}) {
  for (let versuch = 0; versuch < 300; versuch++) {
    const welt = versuche(q, gefaengnis, mehrGegner(level));
    if (welt) return welt;
  }
  throw new Error('Keine Map gefunden');
}

function versuche(q, gefaengnis, mehr) {
  const plan = neuerPlan(), formen = mischeFormen(q, zufallGanz(q, 12, 15));
  const haupt = zufallGanz(q, 6, 8);                // so viele Räume hat die erste Kette
  const erster = gefaengnis ? gefaengnisraum(q) : neuerRaum(q, formen[0]);
  erster.x = erster.y = GROESSE / 2 - 15;
  setzeRaum(plan, erster);
  if (!gefaengnis && !setzeAufzug(q, plan, erster, 'start')) return null;

  let richtung = zufallGanz(q, 0, 3);
  for (let i = 1; i < formen.length; i++) {
    if (!neuerRaumMitGang(q, plan, formen[i], i < haupt, () => (richtung = i < haupt && zufall(q) < 0.5 ? richtung : zufallGanz(q, 0, 3)))) return null;
  }
  for (let n = zufallGanz(q, 1, 3), v = 0; n > 0 && v < 25; v++) if (rundweg(q, plan)) n--;

  // Ausgang an den Raum mit dem weitesten Weg
  const vorher = baueWelt(plan), wege = messeWege(vorher);
  const weite = raumWeiten(vorher, wege);
  if (weite.includes(-1)) return null;
  const letzter = weite.indexOf(Math.max(...weite));
  if (letzter === 0 || !setzeAufzug(q, plan, plan.raeume[letzter], 'ausgang')) return null;

  const welt = baueWelt(plan);
  const ausgang = welt.aufzuege.at(-1);
  welt.ausgang = { x: ausgang.x + ausgang.b / 2, y: ausgang.y + ausgang.h / 2, radius: 90 };
  const { naechster, wegZu } = messeWege(welt);
  const ziel = naechster(ausgang, welt.ausgang.x, welt.ausgang.y);
  if (ziel < 0) return null;
  const weg = wegZu(ziel);
  for (const r of welt.raeume) r.hauptweg = weg.some((p) => p.x > r.x && p.y > r.y && p.x < r.x + r.b && p.y < r.y + r.h);
  if (welt.raeume.filter((r) => r.hauptweg).length < 5 || !abwechslung(welt)) return null;
  if (!richteEin(q, welt, gefaengnis) || !allesErreichbar(welt)) return null;
  // Durch Umwege um die Einrichtung kann ein anderer Raum weiter weg sein als der Ausgang.
  const danach = raumWeiten(welt, messeWege(welt));
  if (danach[letzter] < Math.max(...danach)) return null;
  welt.tuerraeume = planeTuerraeume(q, welt, mehr);
  if (!welt.tuerraeume) return null;
  welt.gegnerplaetze = verteileGegner(q, welt, mehr);
  return welt;
}

// Wie weit ist es vom Start bis zur Mitte jedes Raums? -1 heißt: nicht erreichbar.
const raumWeiten = (welt, { weit, naechster }) => welt.raeume.map((r) => {
  const k = naechster(r, r.x + r.b / 2, r.y + r.h / 2);
  return k < 0 ? -1 : weit[k];
});

// Auch mit Einrichtung muss man in jeden Raum, jeden Gang und zum Ausgang kommen.
function allesErreichbar(welt) {
  const { naechster } = messeWege(welt, 20, 26);
  return [...welt.raeume.flatMap((r) => r.tueren), ...welt.gaenge.flatMap((g) => g.stuecke), welt.aufzuege.at(-1)]
    .every((r) => naechster(r, r.x + r.b / 2, r.y + r.h / 2) >= 0);
}

// Jede Map soll alles einmal zeigen: Kurve, Winkel, Kreuzung, schmal und breit.
const abwechslung = ({ gaenge }) =>
  gaenge.some((g) => !g.kurven && !g.winkel) && gaenge.some((g) => g.kurven) && gaenge.some((g) => g.winkel) && gaenge.some((g) => g.kreuzungen) &&
  gaenge.some((g) => g.breite === 2 * FELD) && gaenge.some((g) => g.breite === 7 * FELD);

function neuerRaumMitGang(q, plan, form, aufKette, naechsteRichtung) {
  for (let versuch = 0; versuch < 40; versuch++) {
    let w = zufallsbreite(q);
    const abzweig = !aufKette && zufall(q) < 0.6;
    let von, start = null;
    if (abzweig) {
      // Gegenüber einer Abzweigung weiterbauen ergibt eine Kreuzung mit vier Wegen.
      start = plan.kreuzungen.pop() ?? abzweigung(q, plan, w);
      if (!start || !alleSind(plan, start.x, start.y, start.w, start.w, LEER)) continue;
      w = start.w;
      von = { x: start.x, y: start.y, b: w, h: w };
    } else von = aufKette ? plan.raeume.at(-1) : waehle(q, plan.raeume);
    const richtung = start ? start.d : naechsteRichtung();
    const r = sucheRaumplatz(q, plan, neuerRaum(q, form), von, RICHTUNGEN[richtung]);
    if (!r) continue;
    // Erst auf Probe setzen: Klappt der Gang nicht, kommt der Raum wieder weg.
    const alt = { was: plan.was.slice(), offen: plan.offen.slice() };
    setzeRaum(plan, r);
    const a = start ? [start] : raumAnschluesse(plan, von, w), b = raumAnschluesse(plan, r, w);
    if (verbinde(q, plan, a, b)) return true;
    plan.raeume.pop();
    plan.was = alt.was; plan.offen = alt.offen;
  }
  return false;
}

function abzweigung(q, plan, w) {
  if (!plan.strecken.length) return null;
  const liste = gangAnschluesse(plan, waehle(q, plan.strecken), w);
  return liste.length ? waehle(q, liste) : null;
}

// Zusätzliche Verbindung, damit manche Abzweigungen zum Hauptweg zurückführen
function rundweg(q, plan) {
  const w = zufallsbreite(q), r = waehle(q, plan.raeume);
  const mitte = (a) => [a.x + a.b / 2, a.y + a.h / 2], [mx, my] = mitte(r);
  const verbunden = (s) => plan.gaenge.some((g) => g.enden.some((e) => e.raum === r.id) && g.enden.some((e) => e.raum === s.id));
  const nah = plan.raeume.filter((s) => s !== r && !verbunden(s) && Math.abs(mitte(s)[0] - mx) + Math.abs(mitte(s)[1] - my) < 75);
  const a = raumAnschluesse(plan, r, w);
  if (zufall(q) < 0.5) {
    const start = abzweigung(q, plan, w);
    if (!start || plan.gaenge[start.gang].enden.some((e) => e.raum === r.id) || Math.abs(start.x - mx) + Math.abs(start.y - my) > 70) return false;
    return verbinde(q, plan, a, [start]);
  }
  return nah.length > 0 && verbinde(q, plan, a, raumAnschluesse(plan, waehle(q, nah), w));
}

// Probiert ein paar Anschlüsse und baut den ersten Gang, der passt.
function verbinde(q, plan, von, nach) {
  if (!von.length || !nach.length) return false;
  // Aus zufälligen Paaren zuerst die nahen nehmen, sonst laufen Gänge oft außen herum.
  const paare = Array.from({ length: 16 }, () => [waehle(q, von), waehle(q, nach)]);
  const weite = ([a, b]) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  paare.sort((p, r) => weite(p) - weite(r));
  for (const [a, b] of paare.slice(0, 3)) {
    const weg = sucheWeg(plan, a, b, zufallGanz(q, 2, 14));
    if (!weg) continue;
    baueGang(q, plan, a, b, weg);
    return true;
  }
  return false;
}

// Macht aus dem Bauplan eine Map in Pixeln.
function baueWelt(plan) {
  let x0 = GROESSE, y0 = GROESSE, x1 = 0, y1 = 0;
  for (let y = 0; y < GROESSE; y++) {
    for (let x = 0; x < GROESSE; x++) {
      if (!plan.offen[y * GROESSE + x]) continue;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
  }
  x0 -= ABSTAND; y0 -= ABSTAND; x1 += ABSTAND + 1; y1 += ABSTAND + 1;
  const px = (r) => ({ x: (r.x - x0) * FELD, y: (r.y - y0) * FELD, b: r.b * FELD, h: r.h * FELD });
  const schiebe = (w) => ({
    ...w, x: w.x - x0 * FELD, y: w.y - y0 * FELD,
    ecken: w.ecken.map((p) => ({ x: p.x - x0 * FELD, y: p.y - y0 * FELD })),
  });
  const aufzuege = plan.aufzuege.map((a) => ({ zweck: a.zweck, raum: a.raum, seite: a.seite, ...px(a.kabine), tuer: px(a.tuer) }));
  const start = aufzuege.find((a) => a.zweck === 'start') ?? px(plan.raeume[0]);
  return {
    biom: 'basis',
    breite: (x1 - x0) * FELD, hoehe: (y1 - y0) * FELD,
    start: { x: start.x + start.b / 2, y: start.y + start.h / 2 },
    waende: [
      ...massiv(plan, x0, y0, x1, y1).map(px),
      ...plan.raeume.flatMap(raumWaende).map(schiebe),
      ...plan.gaenge.flatMap((g) => g.kurven.flatMap((k) => kurvenWaende(k, g.w))).map(schiebe),
    ],
    raeume: plan.raeume.map((r) => ({
      id: r.id, form: r.form, ...px(r), flaeche: Math.round(flaeche(r) * FELD * FELD),
      tueren: r.tueren.map((t) => ({ ...px(tuerRechteck(r, t)), seite: t.seite, ...(t.aufzug ? { aufzug: t.aufzug } : { gang: t.gang }) })),
    })),
    gaenge: plan.gaenge.map((g) => ({
      id: g.id, breite: g.w * FELD, laenge: g.laenge * FELD, enden: g.enden, stuecke: g.stuecke.map(px),
      kurven: g.kurven.length, winkel: g.winkel, kreuzungen: g.kreuzungen,
    })),
    aufzuege,
  };
}

// Türöffnung: ein Feld tief in der Wand direkt am Raum
function tuerRechteck(r, { seite, pos, w }) {
  return [
    { x: r.x + r.b, y: r.y + pos, b: 1, h: w }, { x: r.x + pos, y: r.y + r.h, b: w, h: 1 },
    { x: r.x - 1, y: r.y + pos, b: 1, h: w }, { x: r.x + pos, y: r.y - 1, b: w, h: 1 },
  ][seite];
}

// Fasst alle Felder ohne Boden zu möglichst wenigen Rechtecken zusammen.
function massiv(plan, x0, y0, x1, y1) {
  const fertig = [];
  let offen = new Map();
  for (let y = y0; y <= y1; y++) {
    const reihe = new Map();
    for (let x = x0; y < y1 && x < x1; x++) {
      if (plan.offen[y * GROESSE + x]) continue;
      const von = x;
      while (x < x1 && !plan.offen[y * GROESSE + x]) x++;
      const k = `${von},${x}`, r = offen.get(k) ?? { x: von, y, b: x - von, h: 0 };
      offen.delete(k);
      r.h++; reihe.set(k, r);
    }
    fertig.push(...offen.values());
    offen = reihe;
  }
  return fertig;
}
