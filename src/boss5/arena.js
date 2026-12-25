// Der Friedhof der Roboter: eine Lichtung von genau einem Bildschirm, ringsum Dickicht. Vier Wracks dienen als Deckung,
// zwei Sporenpilze und zwei Schnapper stören beim Ausweichen. Wie die Pflanzen sich verhalten, rechnet "biom2",
// denn die Arena gehört mit biom: 'biom2' zu seinem Biom.
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { eckwand, ellipse } from '../kern/formen.js';
import { inWand } from '../kern/kollision.js';
import { zufallGanz } from '../kern/zufall.js';
import { WRACK } from './zustand.js';

export const WAND = 40;
const ECKE = 170;                             // so weit sind die Ecken rund
export const UNTEN = SICHT_H - WAND, RECHTS = SICHT_B - WAND;
export const MITTE = { x: SICHT_B / 2, y: SICHT_H / 2 };
export const LIEGT = { x: 640, y: 190 };      // hier liegt der Boss am Anfang als Wrack
export const WRACKRADIUS = 46;

// Was die Kamera zeigt: beim Ankommen auch den Baum unten, im Kampf nur die Lichtung, danach auch den Baum rechts
export const BILD = {
  ankunft: { x: 0, y: 0, b: SICHT_B, h: SICHT_H + 240 },
  kampf: { x: 0, y: 0, b: SICHT_B, h: SICHT_H },
  danach: { x: 0, y: 0, b: SICHT_B + 240, h: SICHT_H },
};

// Beim Minenlegen fährt er von einer dieser Stellen zur nächsten.
export const RUNDE = [{ x: 250, y: 170 }, { x: 1010, y: 180 }, { x: 1010, y: 560 }, { x: 420, y: 560 }];

const wrack = (nr, x, y) => ({ art: `${WRACK}${nr}`, x, y, radius: WRACKRADIUS, hoch: true });
const EINRICHTUNG = [
  wrack(1, 335, 235), wrack(2, 935, 215), wrack(3, 330, 520), wrack(4, 865, 545),
  { art: 'sporenpilz', x: 175, y: 375, radius: 35, hoch: true, takt: 0 },
  { art: 'sporenpilz', x: 1075, y: 420, radius: 35, hoch: true, takt: 240 },
];

// Hier kann ein Schnapper stehen: in der Mitte und in jeder Ecke, unten etwas höher, damit die Anzeige der Spieler ihn nicht verdeckt.
// Vor jedem Kampf lost der Zufall aus, welche Plätze besetzt sind.
export const SCHNAPPERPLAETZE = [[600, 375], [122, 122], [1158, 122], [108, 555], [1172, 555]], SCHNAPPER = 2;
function schnapper(q) {
  const frei = [...SCHNAPPERPLAETZE];
  return Array.from({ length: SCHNAPPER }, () => frei.splice(zufallGanz(q, 0, frei.length - 1), 1)[0])
    .map(([x, y]) => ({ art: 'schnapper', x, y, radius: 29, hoch: false }));
}

// Runde Ecken aus schmalen Dreiecken
function ecken() {
  const punkte = ellipse(0, 0, ECKE, ECKE, 6), liste = [];
  [[RECHTS, UNTEN], [WAND, UNTEN], [WAND, WAND], [RECHTS, WAND]].forEach(([ex, ey], v) => {
    const mx = ex + (ex === WAND ? ECKE : -ECKE), my = ey + (ey === WAND ? ECKE : -ECKE);
    for (let i = 0; i < 6; i++) {
      const [p, q] = [punkte[v * 6 + i], punkte[(v * 6 + i + 1) % 24]];
      liste.push(eckwand([{ x: ex, y: ey }, { x: mx + p.x, y: my + p.y }, { x: mx + q.x, y: my + q.y }]));
    }
  });
  return liste;
}

export const arena = (z) => ({
  biom: 'biom2',
  breite: SICHT_B, hoehe: SICHT_H,
  start: { x: MITTE.x, y: UNTEN - 80 },       // mit Übergang gilt dessen Fläche
  waende: [
    { x: 0, y: 0, b: SICHT_B, h: WAND }, { x: 0, y: UNTEN, b: SICHT_B, h: WAND },
    { x: 0, y: WAND, b: WAND, h: UNTEN - WAND }, { x: RECHTS, y: WAND, b: WAND, h: UNTEN - WAND }, ...ecken(),
  ],
  einrichtung: [...EINRICHTUNG.map((d) => ({ ...d })), ...schnapper(z.zufall)],
  bildrand: BILD.ankunft,
  gelaende: {
    wege: [{ halb: 80, punkte: [{ x: MITTE.x, y: SICHT_H + 60 }, { x: 660, y: 520 }, { x: 760, y: 380 }, { x: SICHT_B + 60, y: MITTE.y }] }],
    duester: [{ x: MITTE.x, y: 330, radius: 470 }],
    flecken: [
      { x: 300, y: 230, radius: 170, art: 'brand' }, { x: 940, y: 240, radius: 170, art: 'schlamm' }, { x: 330, y: 540, radius: 170, art: 'humus' },
      { x: 880, y: 560, radius: 160, art: 'brand' }, { x: 175, y: 375, radius: 130, art: 'staub' }, { x: 1075, y: 420, radius: 130, art: 'staub' },
    ],
  },
});

// Schiebt eine Stelle so weit auf die Lichtung, dass rundherum rand frei bleibt. Runde Ecken zählen nicht mit.
export const imFeld = (p, rand) => ({
  x: Math.max(WAND + rand, Math.min(RECHTS - rand, p.x)), y: Math.max(WAND + rand, Math.min(UNTEN - rand, p.y)),
});

// Das Ende einer Linie von p in Richtung r, bis ein Kreis mit diesem Radius ans Dickicht stößt
export function bisZurWand(z, p, r, radius) {
  let weit = 0;
  const stelle = (d) => ({ x: p.x + r.x * d, y: p.y + r.y * d });
  while (weit < 1500) {
    const q = stelle(weit + 10);
    if (inWand(z, q.x, q.y, radius)) break;
    weit += 10;
  }
  return { ...stelle(weit), weit };
}
