// Schläger: fährt heran, holt sichtbar aus und schlägt nach vorn. Man kann ausweichen.
import { verletze } from '../kern/schaden.js';
import { gegnerArt } from '../kern/gegner/arten.js';
import { jage, wechsle } from '../kern/gegner/verhalten.js';
import { abstand, richtung, schussFrei } from '../kern/gegner/wegsuche.js';
import { maleKoerper, maleSchlagflaeche } from './nahbild.js';
import { schlaeger } from './bilder/schlaeger.js';

const AUSHOLEN = 30;       // Schritte, 60 = eine Sekunde
const SCHLAG = 8;
const PAUSE = 30;
const ANFANGEN = 14;       // Lücke zum Spieler, ab der er ausholt
const ARMLAENGE = 34;      // Lücke, die der Schlag überbrückt

function schlage(z, g, spieler) {
  for (const s of spieler) {
    if (abstand(g, s) > g.radius + s.radius + ARMLAENGE) continue;
    const r = richtung(g, s);
    if (r.x * g.blick.x + r.y * g.blick.y < 0.35) continue;      // nur nach vorn, etwa 140 Grad breit
    if (schussFrei(z, g, s, 4)) verletze(z, s, g.schaden, g.id);
  }
}

gegnerArt({
  name: 'schlaeger',
  auftritt: ['luke'],
  neu(z, g) { wechsle(z, g, 'jagen'); },
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      if (lage.frei && lage.weit < g.radius + lage.ziel.radius + ANFANGEN) {
        g.blick = richtung(g, lage.ziel);
        wechsle(z, g, 'ausholen', AUSHOLEN);
      } else jage(z, g, lage);
    } else if (z.schritt >= g.bis) {
      if (g.zustand === 'ausholen') { schlage(z, g, lage.spieler); wechsle(z, g, 'schlagen', SCHLAG); }
      else if (g.zustand === 'schlagen') wechsle(z, g, 'pause', PAUSE);
      else wechsle(z, g, 'jagen');
    }
  },
  warne(ctx, z, g, x, y) {                                        // hier trifft der Schlag
    if (g.zustand === 'ausholen' || g.zustand === 'schlagen') maleSchlagflaeche(ctx, g, x, y, g.radius + ARMLAENGE + 12, 1.21, g.zustand === 'schlagen');
  },
  malePixel(ctx, z, g, x, y) {
    const arm = g.zustand === 'ausholen' ? -1 : g.zustand === 'schlagen' ? 1 : 0;
    maleKoerper(ctx, g, x, y, arm, (r) => schlaeger(r, g, arm));
  },
});
