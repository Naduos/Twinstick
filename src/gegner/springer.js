// Springer: duckt sich kurz, stürmt aus der Nähe schnell nach vorn und macht dann eine Pause.
import { kreiseTreffen } from '../kern/kollision.js';
import { verletze } from '../kern/schaden.js';
import { TAKT } from '../kern/werte.js';
import { gegnerArt } from './arten.js';
import { fahre, jage, wechsle } from './verhalten.js';
import { richtung } from './wegsuche.js';
import { maleGehaeuse } from './bild.js';

const DUCKEN = 20;         // Schritte, 60 = eine Sekunde
const PAUSE = 45;
const ENTFERNUNG = 230;    // ab hier springt er
const SPRUNG = 290;        // so weit springt er
const SCHNELLER = 3.2;     // Sprungtempo im Vergleich zum normalen Tempo

gegnerArt({
  name: 'springer',
  neu(z, g) { wechsle(z, g, 'jagen'); },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      if (lage.frei && lage.weit < ENTFERNUNG) {
        g.blick = richtung(g, lage.ziel);
        wechsle(z, g, 'ducken', DUCKEN);
      } else jage(z, g, lage);
    } else if (g.zustand === 'springen') {
      const wand = fahre(z, g, g.blick, g.tempo * SCHNELLER);
      const opfer = lage.spieler.find((s) => kreiseTreffen(g, s));
      if (opfer) verletze(z, opfer, g.schaden, g.id);
      if (opfer || wand || z.schritt >= g.bis) wechsle(z, g, 'pause', PAUSE);
    } else if (z.schritt >= g.bis) {
      if (g.zustand === 'ducken') wechsle(z, g, 'springen', Math.round(SPRUNG / (g.tempo * SCHNELLER * TAKT)));
      else wechsle(z, g, 'jagen');
    }
  },
  male(ctx, z, g) {
    const r = g.radius;
    if (g.zustand === 'ducken') {                                 // Warnung: dorthin springt er
      ctx.fillStyle = '#ff4d5e30';
      ctx.fillRect(0, -r * 0.8, SPRUNG, r * 1.6);
    }
    const streck = g.zustand === 'springen' ? 1.35 : g.zustand === 'ducken' ? 0.75 : 1;
    ctx.strokeStyle = '#8a4b4b'; ctx.lineWidth = r * 0.2; ctx.lineCap = 'round';
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {  // vier Beine
      ctx.beginPath(); ctx.moveTo(a * r * 0.4, b * r * 0.4);
      ctx.lineTo(a * r * 0.9 * streck, b * r * 1.0); ctx.lineTo(a * r * 1.3 * streck, b * r * 0.95); ctx.stroke();
    }
    maleGehaeuse(ctx, g, 0.75);
    ctx.fillStyle = '#c9b3ad';
    ctx.beginPath(); ctx.moveTo(r * 1.15, 0); ctx.lineTo(r * 0.5, -r * 0.35); ctx.lineTo(r * 0.5, r * 0.35); ctx.fill();
  },
});
