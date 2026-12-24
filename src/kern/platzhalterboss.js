// Steht in der Arena, solange es noch keinen passenden echten Boss gibt.
// Er bewegt sich nicht und schießt jede Sekunde auf den nächsten Spieler.
// "#boss1" hinter der Adresse führt direkt zum Boss mit nummer 1, "#endboss1" zum Endboss mit nummer 1.
import { boss, bossMitNummer, neueArena, PLATZHALTER } from './bosse.js';
import { STATIONEN, bossStation } from './run.js';
import { schiesse } from './geschosse.js';
import { lebende, neuerGegner } from './schaden.js';
import { system } from './systeme.js';
import { leererRaum, setzeWelt } from './welt.js';
import { figur, maleFigur } from './pixel/bilder.js';

const ART = 'platzhalterboss', LEBEN = 600;

boss(PLATZHALTER, {
  name: 'Platzhalter',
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
      }
    },
  }],
});

export function schalteBosstestEin(nummer, endboss = false) {
  system({
    name: 'bosstest',
    reihenfolge: 500,
    start(z) {
      const sorte = bossMitNummer(nummer, endboss), abschnitt = nummer === 1 ? 1 : 2;
      if (endboss) z.run.endboss = sorte;
      else z.run.bosse[abschnitt - 1] = sorte;
      z.run.nummer = (endboss ? STATIONEN : bossStation(abschnitt)) - 1;
      setzeWelt(z, neueArena(z));
    },
  });
}
