// Nur zum Testen: hinter die Adresse "#test" schreiben, z. B. dist/index.html#test
// Stellt Zielpuppen auf. Die rote schießt jede Sekunde auf den nächsten Spieler.
// Dazu ein runder Raum rechts und ein Trichter links, um schräge Wände auszuprobieren.
import { system } from './systeme.js';
import { schiesse } from './geschosse.js';
import { lebende, neuerGegner } from './schaden.js';
import { leererRaum, setzeWelt } from './welt.js';
import { eckwand, ellipse } from './formen.js';

export function testraum() {
  const welt = leererRaum();
  const innen = ellipse(2080, 720, 330, 260), aussen = ellipse(2080, 720, 370, 300);
  innen.forEach((p, i) => {
    const j = (i + 1) % innen.length;
    if (Math.max(p.x, innen[j].x) < 1800) return;           // Eingang links
    welt.waende.push(eckwand([p, innen[j], aussen[j], aussen[i]]));
  });
  welt.waende.push(eckwand([{ x: 200, y: 640 }, { x: 800, y: 320 }, { x: 800, y: 280 }, { x: 200, y: 600 }]));
  welt.waende.push(eckwand([{ x: 200, y: 800 }, { x: 800, y: 1120 }, { x: 800, y: 1160 }, { x: 200, y: 840 }]));
  return welt;
}

export function schalteTesthilfeEin() {
  system({
    name: 'testhilfe',
    reihenfolge: 500,
    start(z) { setzeWelt(z, testraum()); },
    bei: {
      neueWelt(z) {
        const { x, y } = z.welt.start;
        for (const [dx, dy, schuetze] of [[-300, -200, false], [300, -200, false], [0, -280, true]]) {
          neuerGegner(z, { art: 'zielpuppe', x: x + dx, y: y + dy, radius: 28, leben: 100, schuetze });
        }
      },
    },
    schritt(z) {
      if (z.schritt % 60) return;
      for (const g of z.gegner) {
        if (!g.schuetze) continue;
        const abstand = (s) => Math.sqrt((s.x - g.x) ** 2 + (s.y - g.y) ** 2);
        const ziel = lebende(z.spieler).sort((a, b) => abstand(a) - abstand(b))[0];
        if (!ziel) continue;
        const d = abstand(ziel) || 1;
        schiesse(z, { x: g.x, y: g.y, richtung: { x: (ziel.x - g.x) / d, y: (ziel.y - g.y) / d }, team: 'gegner', schaden: 10, tempo: 420, radius: 6, farbe: '#ff4d5e', von: g.id });
      }
    },
    zeichnen: [{
      ebene: 30,
      male(ctx, z, bild) {
        for (const g of z.gegner) {
          if (g.art !== 'zielpuppe') continue;
          const { x, y } = bild.pos(g);
          ctx.fillStyle = g.schuetze ? '#a83240' : '#6b7789';
          ctx.beginPath(); ctx.arc(x, y, g.radius, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#05070b'; ctx.fillRect(x - 28, y - 44, 56, 7);
          ctx.fillStyle = '#ff5964'; ctx.fillRect(x - 28, y - 44, (56 * g.leben) / g.maxLeben, 7);
        }
      },
    }],
  });
}
