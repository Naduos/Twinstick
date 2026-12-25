// Verteilt Geräte auf die beiden Spielerplätze. A oder Leertaste = mitspielen.
import { PLAETZE } from '../werte.js';
import { LEER, zusammen } from './format.js';
import { alleController, leseController, mitspielenGedrueckt } from './controller.js';
import { eingabetaste, kartentaste, leertaste, leseTastatur, pausentaste } from './tastatur.js';

const plaetze = Array(PLAETZE).fill(null);       // 'tastatur' oder Controller-Nummer

const FERN = 'fern';                             // dieser Spieler sitzt online am anderen Computer
let fremdes = 'controller';                      // womit er dort spielt
export const setzeFremdesGeraet = (geraet) => { fremdes = geraet; };

const verbunden = (geraet, pads) => geraet === 'tastatur' || geraet === FERN || pads.some((p) => p.index === geraet);

function nimmPlatz(geraet, pads, offen) {
  if (plaetze.includes(geraet)) return;
  // Zuerst einen Platz übernehmen, dessen Controller weg ist, dann einen freien.
  let i = plaetze.findIndex((g) => g !== null && !verbunden(g, pads));
  if (i < 0 && offen) i = plaetze.indexOf(null);
  if (i >= 0) plaetze[i] = geraet;
}

// Im Startmenü sitzt noch niemand auf einem Platz. Alle Geräte zusammen bedienen es als eingaben[0].
const drueckt = new Set();
let zuletzt = null;                              // das Gerät, das als Letztes etwas gewählt hat, online: das zuletzt benutzte

function leseAlle(pads) {
  plaetze.fill(null);
  const alle = [['tastatur', leseTastatur(null)], ...pads.map((p) => [p.index, leseController(p)])];
  for (const [geraet, e] of alle) {
    const an = e.waehlen || e.klick;
    if (an && !drueckt.has(geraet)) zuletzt = geraet;
    if (an) drueckt.add(geraet); else drueckt.delete(geraet);
  }
  return [alle.map(([, e]) => e).reduce(zusammen), null];
}

// Gilt ab dem nächsten Lesen: Wer im Startmenü "Spielen" gewählt hat, bekommt Platz 1.
export function setzeAufPlatz1() { setzeAufPlatz(0); }
export function setzeAufPlatz(platz) { plaetze.fill(null); plaetze[platz] = zuletzt ?? 'tastatur'; }

// Online sitzt an jedem Computer nur einer. Er steuert mit dem Gerät, an dem er zuletzt etwas gedrückt hat,
// und kann jederzeit wechseln. Eine nur bewegte Maus zählt nicht, sonst reicht ein Stoß an den Tisch.
const benutzt = new Set();
const inBenutzung = (e) => Object.values(e).some((w) => w === true) || !!(e.bewegen.x || e.bewegen.y)
  || (!e.zeiger && !!(e.zielen.x || e.zielen.y));

export function leseEigene(platz, roboterAufBildschirm) {
  const alle = [['tastatur', leseTastatur(roboterAufBildschirm(platz))], ...alleController().map((p) => [p.index, leseController(p)])];
  for (const [geraet, e] of alle) {
    const an = inBenutzung(e);
    if (an && !benutzt.has(geraet)) zuletzt = geraet;
    if (an) benutzt.add(geraet); else benutzt.delete(geraet);
  }
  plaetze.fill(FERN);
  plaetze[platz] = zuletzt ?? 'tastatur';
  return { eingabe: alle.find(([geraet]) => geraet === plaetze[platz])?.[1] ?? LEER, tastatur: plaetze[platz] === 'tastatur' };
}

// offen: false mitten im Run, dann kann niemand neu einsteigen
// menue: true, solange ein Menü offen ist, das alle Geräte bedienen
// alle: true im Startmenü, bevor jemand mitspielt
export function leseEingaben(roboterAufBildschirm, { offen = true, menue = false, alle = false } = {}) {
  const pads = alleController();
  if (alle) return leseAlle(pads);
  for (const p of pads) if (mitspielenGedrueckt(p)) nimmPlatz(p.index, pads, offen);
  if (leertaste()) nimmPlatz('tastatur', pads, offen);
  const eingaben = plaetze.map((g, i) => {
    if (g === null) return null;
    if (g === 'tastatur') return leseTastatur(roboterAufBildschirm(i));
    const pad = pads.find((p) => p.index === g);
    return pad ? leseController(pad) : LEER;
  });
  // Leertaste, Enter, Esc und Tab gelten auch, wenn beide mit Controller spielen.
  const erster = eingaben.findIndex((e) => e);
  if (erster >= 0 && !plaetze.includes('tastatur')) {
    const e = eingaben[erster];
    eingaben[erster] = { ...(menue ? zusammen(e, leseTastatur(null)) : e), a: e.a || leertaste(), start: e.start || eingabetaste(), pause: e.pause || pausentaste(), karte: e.karte || kartentaste() };
  }
  return eingaben;
}

// 'tastatur' oder 'controller': damit steht im Bild die richtige Taste
export const geraetVonPlatz = (platz) => {
  if (plaetze[platz] === FERN) return fremdes;
  return plaetze[platz] === 'tastatur' ? 'tastatur' : 'controller';
};

export const controllerVonPlatz = (platz) => alleController().find((p) => p.index === plaetze[platz]) ?? null;

// 'frei', 'dabei' oder 'getrennt' für jeden Platz
export function platzStatus() {
  const pads = alleController();
  return plaetze.map((g) => (g === null ? 'frei' : verbunden(g, pads) ? 'dabei' : 'getrennt'));
}
