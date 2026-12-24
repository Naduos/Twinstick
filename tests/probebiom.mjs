// Ein einfaches Biom nur für Tests: ein offenes Feld mit einem Durchgang statt eines Aufzugs.
import { biom } from '../src/kern/biome.js';
import { leererRaum } from '../src/kern/welt.js';

export const gemalt = [];               // was die eigenen Malfunktionen zu sehen bekamen

export function probewelt(station, hilfe) {
  const welt = leererRaum(2560, 1440);
  welt.waende = welt.waende.flatMap((w) => (w.x === 2520 ? [{ ...w, h: 560 }, { ...w, y: 840, h: 560 }] : [w]));
  return {
    ...welt, start: { x: 300, y: 720 },
    raeume: [{ id: 0, x: 40, y: 40, b: 1200, h: 1360, flaeche: 1632000 }, { id: 1, x: 1240, y: 40, b: 1280, h: 1360, flaeche: 1740800 }],
    aufzuege: [{ zweck: 'ausgang', raum: 1, seite: 0, x: 2360, y: 600, b: 160, h: 200, tuer: { x: 2320, y: 600, b: 40, h: 200 } }],
    tuerraeume: [{ raum: 1, wellen: [[{ x: 1900, y: 400, art: 'springer', staerke: 'mittel', wie: 'ranke' }, { x: 1900, y: 1000, art: 'schlaeger', staerke: 'mittel', wie: 'teleport' }]] }],
    gegnerplaetze: Array.from({ length: Math.round(2 * hilfe.mehrGegner(station.levelImRun)) }, (_, i) => ({ x: 900, y: 200 + i * 120, raum: 0 })),
  };
}

export const meldeProbebiom = () => biom('biom1', {
  name: 'Probefeld',
  map: (z, station, hilfe) => probewelt(station, hilfe),
  uebergang: { boden: (ctx, z, a) => gemalt.push(['boden', a.zweck]), oben: (ctx, z, a, stand) => gemalt.push(['oben', stand]) },
  auftritte: { ranke: { schaden: 7, unten: (ctx, a, t) => gemalt.push(['ranke', t]) } },
  ausblick: (px, b, h) => { px(0, 0, b, h, '#123456'); px(-5, h - 2, 10, 50, '#abcdef'); },
});
