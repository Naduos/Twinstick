// Rechnet die Map in kleine Kartenfelder um. Ein Kartenfeld ist MASS Pixel in der Welt groß.
import { stueckeVon } from '../kern/gebiete.js';
import { inWand } from '../kern/kollision.js';
import { REIHEN } from '../kern/pixel/farben.js';
import { gangZustand } from './erkundung.js';

export const MASS = 40;

const FARBE = {
  raum: REIHEN.metall[2],
  rand: REIHEN.metall[4],
  hell: REIHEN.metall[3],
  dunkel: REIHEN.wand[4],
  ausgang: REIHEN.mint[4],
};

// Zu jedem freien Feld alles, was dort liegt: { b, h, felder: [null oder [{ art, ... }]] }
export function neueKarte(welt) {
  const b = Math.ceil(welt.breite / MASS), h = Math.ceil(welt.hoehe / MASS);
  const felder = new Array(b * h).fill(null);
  const frei = (i, j) => !inWand({ welt }, (i + 0.5) * MASS, (j + 0.5) * MASS, 1);
  const trageEin = (r, was) => {
    for (let j = Math.floor(r.y / MASS); j < (r.y + r.h) / MASS; j++) {
      for (let i = Math.floor(r.x / MASS); i < (r.x + r.b) / MASS; i++) {
        const n = j * b + i;
        if (felder[n]?.includes(was) || !frei(i, j)) continue;
        (felder[n] ??= []).push(was);
      }
    }
  };
  for (const raum of welt.raeume) {
    const was = { art: 'raum', raum };
    for (const s of stueckeVon(raum)) trageEin(s, was);
  }
  for (const gang of welt.gaenge) {
    const was = { art: 'gang', gang };
    for (const s of gang.stuecke) trageEin(s, was);
  }
  for (const a of welt.aufzuege) {
    const was = { art: 'aufzug', aufzug: a };
    trageEin(a, was); trageEin(a.tuer, was);
  }
  fuelleKurven(b, h, felder, frei);
  return { b, h, felder };
}

// Runde Kurven sind innen etwas breiter als die Stücke des Gangs. Diese Felder kommen hier dazu.
function fuelleKurven(b, h, felder, frei) {
  const offen = felder.flatMap((f, n) => (f?.[0].art === 'gang' ? [n] : []));
  for (const n of offen) {
    const i = n % b, j = Math.floor(n / b);
    for (const [x, y] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (x < 0 || y < 0 || x >= b || y >= h || felder[y * b + x] || !frei(x, y)) continue;
      felder[y * b + x] = [felder[n].find((w) => w.art === 'gang')];
      offen.push(y * b + x);
    }
  }
}

// Farbe für jedes Feld, null = nichts zu sehen
export function kartenfarben(karte, minimap) {
  const { b, felder } = karte;
  const zustand = new Map();
  const gang = (g) => {
    if (!zustand.has(g)) zustand.set(g, gangZustand(minimap, g));
    return zustand.get(g);
  };
  return felder.map((f, n) => {
    if (!f) return null;
    const raeume = f.filter((w) => w.art === 'raum');
    if (raeume.length) {                             // an einer gemeinsamen Grenze genügt einer von beiden
      if (!raeume.some((w) => minimap.raeume.includes(w.raum.id))) return null;
      return [n - 1, n + 1, n - b, n + b].every((m) => felder[m]) ? FARBE.raum : FARBE.rand;
    }
    const aufzug = f.find((w) => w.art === 'aufzug')?.aufzug;
    if (aufzug?.zweck === 'start') return FARBE.hell;             // hier geht es los
    if (aufzug) return minimap.raeume.includes(aufzug.raum) ? FARBE.ausgang : null;
    const alle = f.map((w) => gang(w.gang));
    return alle.includes('hell') ? FARBE.hell : alle.includes('dunkel') ? FARBE.dunkel : null;
  });
}
