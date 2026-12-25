// Was sich im Bau bewegt, nur fürs Bild: pulsierende Adern und das Opfer auf dem Altar.
import { PIXEL, figur, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { streu } from '../kern/pixel/farben.js';
import { bildplan } from './boden/index.js';
import { opferteile } from './bilder/bau.js';
import { wertBei } from './feld.js';
import { liegtNoch } from './ritual.js';
import { imBild } from './zustand.js';

const ABSTAND = 5;                                   // jeder fünfte Punkt einer Ader leuchtet
const punkte = new WeakMap();

function leuchtpunkte(welt) {
  if (!punkte.has(welt)) {
    const { adern, feld } = bildplan(welt), liste = [];
    for (const ader of adern) {
      ader.forEach(([x, y, r], i) => {
        const p = { x: x * PIXEL, y: y * PIXEL, r: 5 + Math.round(r * 2), i };
        if (i % ABSTAND === 0 && wertBei(feld, p.x, p.y) < -10) liste.push(p);
      });
    }
    punkte.set(welt, liste);
  }
  return punkte.get(welt);
}

// Wie ein Herzschlag läuft das Leuchten vom Anfang jeder Ader nach außen.
export function maleAdern(ctx, z, bild) {
  for (const p of leuchtpunkte(z.welt)) {
    if (!imBild(bild, p, 40)) continue;
    const hell = Math.sin(z.schritt / 22 - p.i / 9);
    if (hell > 0) maleSchein(ctx, p.x, p.y, p.r, 'violett', Math.round(hell * 6) / 6 * 0.5);
  }
}

// Der Roboter auf dem Altar zuckt, Funken sprühen.
export function maleOpfer(ctx, z, bild) {
  for (const d of z.einrichtung) {
    if (d.art !== 'biom1-altar' || !imBild(bild, d) || !liegtNoch(z, d)) continue;
    const takt = Math.floor(z.schritt / 4), zuckt = streu(Math.floor(takt / 9), d.id, 83) < 0.45 ? (takt % 2 ? 1 : -1) * PIXEL * 0.6 : 0;
    maleFigur(ctx, figur('biom1/opfer', 44, 40, opferteile), d.x + zuckt, d.y, 2);
    maleSchein(ctx, d.x, d.y, 34, 'violett', 0.25 + 0.15 * Math.sin(z.schritt / 22));
    if (streu(Math.floor(takt / 3), d.id, 84) < 0.4) {
      const w = streu(takt, d.id, 85) * 6.283, r = 10 + streu(takt, d.id, 86) * 26;
      maleSchein(ctx, d.x + Math.cos(w) * r, d.y + Math.sin(w) * r, 7, 'gelb', 0.9);
      maleSchein(ctx, d.x, d.y, 16, 'orange', 0.4);
    }
  }
}
