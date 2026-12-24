// Schläger: fährt heran, holt sichtbar aus und schlägt nach vorn. Man kann ausweichen.
import { verletze } from '../kern/schaden.js';
import { gegnerArt } from './arten.js';
import { jage, wechsle } from './verhalten.js';
import { abstand, linieFrei, richtung } from './wegsuche.js';
import { maleGehaeuse } from './bild.js';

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
    if (linieFrei(z, g, s, 4)) verletze(z, s, g.schaden, g.id);
  }
}

gegnerArt({
  name: 'schlaeger',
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
  male(ctx, z, g) {
    const r = g.radius;
    if (g.zustand === 'ausholen' || g.zustand === 'schlagen') {   // Warnung: hier trifft der Schlag
      ctx.fillStyle = g.zustand === 'schlagen' ? '#ff6b5ccc' : '#ff4d5e38';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r + ARMLAENGE + 12, -1.21, 1.21); ctx.fill();
    }
    const arm = g.zustand === 'ausholen' ? -0.7 : g.zustand === 'schlagen' ? 0.5 : 0;
    maleGehaeuse(ctx, g);
    for (const seite of [-1, 1]) {                                // zwei Hämmer
      ctx.fillStyle = '#8a4b4b';
      ctx.fillRect(r * (0.1 + arm * 0.6), seite * r * 0.95 - r * 0.12, r * 0.9, r * 0.24);
      ctx.fillStyle = '#c9b3ad';
      ctx.fillRect(r * (0.85 + arm * 0.6), seite * r * 0.95 - r * 0.28, r * 0.42, r * 0.56);
    }
  },
});
