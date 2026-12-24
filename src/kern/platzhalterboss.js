// Steht in der Arena, solange es für den Abschnitt noch keinen echten Boss gibt.
// Er bewegt sich nicht und schießt jede Sekunde auf den nächsten Spieler.
// "#boss1" und "#boss2" hinter der Adresse führen direkt in die Arena des Abschnitts, auch bei echten Bossen.
import { boss, neueArena, PLATZHALTER } from './bosse.js';
import { bossStation } from './run.js';
import { schiesse } from './geschosse.js';
import { lebende, neuerGegner } from './schaden.js';
import { system } from './systeme.js';
import { leererRaum, setzeWelt } from './welt.js';
import { figur, maleFigur } from './pixel/bilder.js';
import { maleText } from './pixel/schrift.js';

const ART = 'platzhalterboss', LEBEN = 600;

boss(PLATZHALTER, {
  name: 'Platzhalter',
  abschnitt: null,
  arena() {
    const welt = leererRaum();
    return { ...welt, start: { x: welt.breite / 2, y: welt.hoehe / 2 + 340 } };
  },
  aufstellen: (z) => neuerGegner(z, { art: ART, x: z.welt.breite / 2, y: z.welt.hoehe / 2, radius: 60, leben: LEBEN }),
});

system({
  name: 'platzhalterboss',
  schritt(z) {
    if (z.schritt % 60) return;
    for (const g of z.gegner) {
      if (g.art !== ART) continue;
      const abstand = (s) => Math.sqrt((s.x - g.x) ** 2 + (s.y - g.y) ** 2);
      const ziel = lebende(z.spieler).sort((a, b) => abstand(a) - abstand(b))[0], d = ziel && abstand(ziel);
      if (d) schiesse(z, { x: g.x, y: g.y, richtung: { x: (ziel.x - g.x) / d, y: (ziel.y - g.y) / d }, team: 'gegner', schaden: 10, tempo: 420, radius: 8, farbe: '#ff4d5e', von: g.id });
    }
  },
  zeichnen: [{
    ebene: 30,
    male(ctx, z, bild) {
      for (const g of z.gegner) {
        if (g.art !== ART) continue;
        const { x, y } = bild.pos(g);
        maleFigur(ctx, figur(ART, 52, 52, () => [
          { form: 'kreis', r: 22, farbe: 'metall', ton: 1 },
          { form: 'kreis', r: 17, farbe: 'metall', ton: 2, rost: 0.4 },
          { form: 'kreis', r: 7, farbe: 'rot', ton: 2 },
          { form: 'kreis', r: 3, farbe: 'rot', ton: 5, flach: true },
        ]), x, y, 3);
        maleText(ctx, `Platzhalter: ${Math.ceil(g.leben)}`, x, y - 90, 'rot');
      }
    },
  }],
});

export function schalteBosstestEin(abschnitt) {
  system({
    name: 'bosstest',
    reihenfolge: 500,
    start(z) { z.run.nummer = bossStation(abschnitt) - 1; setzeWelt(z, neueArena(z, abschnitt)); },
  });
}
