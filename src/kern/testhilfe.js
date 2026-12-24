// Nur zum Testen: hinter die Adresse "#test" schreiben, z. B. dist/index.html#test
// Stellt Zielpuppen auf. Die rote schießt jede Sekunde auf den nächsten Spieler.
// Dazu Kisten, Pritschen und Fässer zum Zerschießen und eigene Startplätze.
// L1 (Tastatur Q) schießt reihum mit allen neuen Geschossen, R1 (E) gibt einen Schild.
// Am Fundstück zeigt sich die Aufheben-Taste, damit hält das Spiel an und läuft wieder weiter.
// Dazu ein runder Raum rechts und ein Trichter links, um schräge Wände auszuprobieren.
import { system } from './systeme.js';
import { proben } from './testproben.js';
import { schiesse } from './geschosse.js';
import { lebende, neuerGegner } from './schaden.js';
import { leererRaum, setzeWelt } from './welt.js';
import { EXPLOSIVFASS } from './einrichtung.js';
import { einrichtungsbild } from './einrichtungsbild.js';
import { eckwand, ellipse } from './formen.js';

export function testraum() {
  const welt = leererRaum();
  const innen = ellipse(2080, 720, 330, 260), aussen = ellipse(2080, 720, 370, 300);
  innen.forEach((p, i) => {
    const j = (i + 1) % innen.length;
    if (Math.max(p.x, innen[j].x) < 1800) return;           // Eingang links
    welt.waende.push(eckwand([p, innen[j], aussen[j], aussen[i]]));
  });
  welt.waende.push(eckwand([{ x: 200, y: 710 }, { x: 800, y: 320 }, { x: 800, y: 280 }, { x: 200, y: 670 }]));
  welt.waende.push(eckwand([{ x: 200, y: 730 }, { x: 800, y: 1120 }, { x: 800, y: 1160 }, { x: 200, y: 770 }]));
  welt.startplaetze = [{ x: 1080, y: 900 }, { x: 1480, y: 900 }];
  const kiste = (x, y, haelt) => ({ art: 'testkiste', x, y, b: 56, h: 56, hoch: true, haelt });
  const fass = (x, y) => ({ art: 'testfass', x, y, radius: 21, hoch: true, haelt: 'leicht', explosiv: EXPLOSIVFASS });
  welt.einrichtung = [
    kiste(1000, 700, 'leicht'), kiste(1070, 700, 'mittel'), kiste(1140, 700, 'schwer'), kiste(1210, 700),
    { art: 'testpritsche', x: 1300, y: 960, b: 108, h: 50, viertel: 1, haelt: 'mittel' },
    fass(1400, 700), fass(1500, 720), fass(1600, 690), kiste(1470, 640, 'schwer'),
  ];
  return welt;
}

function meldeTestbilderAn() {
  einrichtungsbild('testkiste', { b: 24, h: 24, teile: () => [
    { form: 'kasten', b: 20, h: 20, farbe: 'kiste', ton: 3, rost: 0.4 },
    { form: 'kasten', x: -7, b: 3, h: 21, farbe: 'metall', ton: 2 },
    { form: 'kasten', x: 7, b: 3, h: 21, farbe: 'metall', ton: 2 },
  ] });
  einrichtungsbild('testfass', { b: 18, h: 18, teile: () => [
    { form: 'kreis', r: 7.6, farbe: 'rot', ton: 2 },
    { form: 'kreis', r: 5.8, farbe: 'rot', ton: 3, rost: 0.2 },
    { form: 'vieleck', punkte: [[0, -4], [4, 3], [-4, 3]], farbe: 'gelb', ton: 4, flach: true },
  ] });
  einrichtungsbild('testpritsche', { b: 22, h: 44, teile: () => [
    { form: 'kasten', b: 18, h: 40, ecke: 1, farbe: 'metall', ton: 2, rost: 0.5 },
    { form: 'kasten', y: 1, b: 14, h: 35, ecke: 2, farbe: 'oliv', ton: 2 },
  ] });
}

export function schalteTesthilfeEin() {
  meldeTestbilderAn();
  system(proben);
  system({
    name: 'testhilfe',
    reihenfolge: 500,
    start(z) { setzeWelt(z, testraum()); },
    bei: {
      neueWelt(z) {
        const { x, y } = z.welt.start;
        for (const [dx, dy, schuetze] of [[-300, -200, false], [300, -200, false], [0, -280, true]]) {
          neuerGegner(z, { art: 'zielpuppe', x: x + dx, y: y + dy, radius: 28, leben: 100, schuetze, friert: true });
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
