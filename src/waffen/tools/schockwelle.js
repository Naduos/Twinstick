// Ein Ring läuft vom Roboter aus nach außen und trifft jeden Gegner im Kreis einmal.
// Er bleibt dort, wo er gestartet ist. Wände halten ihn auf, Einrichtung geht kaputt wie bei einer Explosion.
import { gegenstand } from '../../kern/gegenstaende.js';
import { beschaedige, wandDazwischen } from '../../kern/einrichtung.js';
import { durch, verstaerkt } from '../../kern/herkunft.js';
import { naechsterPunkt } from '../../kern/kollision.js';
import { BLITZWEITE, springeUeber } from '../../kern/wirkungen.js';
import { FLAECHE, SCHADEN, trefferWerte, triffGegner } from '../treffer.js';
import { klinge } from './imzeitstopp.js';
import { bis, schultertool, seit, verbrauche } from './schulter.js';

export const DAUER = 24;              // Schritte, bis der Ring ganz außen ist (0,4 s)

gegenstand('schockwelle', {
  name: 'Schockwelle', art: 'schulter',
  keywords: ['schaden', 'cooldown', 'flaeche'],
  werte: { schaden: 40, schussrate: 1 / 6, wellenradius: 160, ladungen: 0, ...SCHADEN, ...FLAECHE },
  besser: { schaden: 'mehr' },
  // 1 und 2: entlädt sich, 3 bis 5: lädt sich wieder auf
  animation(z, s, g) {
    const a = seit(z, g), rest = bis(z, g);
    if (a < DAUER) return 1 + (Math.floor(a / 4) % 2);
    return rest > 0 ? 3 + Math.min(2, Math.floor((a / (a + rest)) * 3)) : 0;
  },
  teile(nr = 0) {
    const kern = [4, 5, 5, 0, 1, 3][nr], windung = [3, 5, 4, 1, 2, 3][nr];
    const teile = [
      { form: 'kasten', x: 0, y: 0.6, b: 13, h: 3.4, ecke: 1, farbe: 'metall', ton: 2 },
      { form: 'kreis', y: 0.6, r: 5.4, farbe: 'metall', ton: 3 },
      { form: 'kreis', y: 0.6, r: 4.4, farbe: 'kette', ton: 1, flach: true },
      { form: 'ring', y: 0.6, r: 3.7, dick: 1.3, farbe: 'orange', ton: windung, flach: true },
      { form: 'kreis', y: 0.6, r: 2.1, farbe: 'blau', ton: kern, flach: true },
    ];
    if (nr !== 3) teile.push({ form: 'kreis', y: 0.6, r: 1, farbe: 'blau', ton: Math.min(5, kern + 1), flach: true });
    if (nr === 1 || nr === 2) teile.push({ form: 'ring', y: 0.6, r: nr === 1 ? 5.4 : 6.8, dick: 1, farbe: 'blau', ton: 5, flach: true });
    return teile;
  },
});

schultertool('schockwelle', {
  druecke(z, s, g, w) {
    verbrauche(z, g, w);
    // Gedränge zählt gleich beim Auslösen alle im Kreis, damit jeder denselben Schaden bekommt.
    const imKreis = z.gegner.filter((o) => !o.tot && (o.x - s.x) ** 2 + (o.y - s.y) ** 2 <= (w.wellenradius + o.radius) ** 2 && !wandDazwischen(z, s, o)).length;
    const mehr = 1 + w.gedraenge * Math.max(0, imKreis - 1), wirkung = trefferWerte(w);
    s.wellen.push({ ab: z.schritt, x: s.x, y: s.y, radius: w.wellenradius, schaden: w.schaden * mehr, wirkung, schon: [], woher: verstaerkt(w.woher, 'gedraenge', mehr), grundradius: w.ohne?.wellenradius ?? w.wellenradius });
    klinge(z, s, 'schockwelle');
  },
});

// So weit ist der Ring gerade, in Pixeln
export const ringweite = (z, welle) => welle.radius * Math.min(1, (z.schritt - welle.ab + 1) / DAUER);

function breiteAus(z, s, welle) {
  const weit = ringweite(z, welle), { x, y, schon, schaden, wirkung, woher, grundradius } = welle;
  const erreicht = (p, dazu) => (p.x - x) ** 2 + (p.y - y) ** 2 <= (weit + dazu) ** 2 && !wandDazwischen(z, welle, p);
  for (const g of [...z.gegner]) {
    if (g.tot || schon.includes(g.id) || !erreicht(g, g.radius)) continue;
    schon.push(g.id);
    const aussen = (g.x - x) ** 2 + (g.y - y) ** 2 > (grundradius + g.radius) ** 2;
    triffGegner(z, g, schaden, { ...wirkung, blitz: null }, s.id, aussen ? durch(woher, 'groesse') : woher);
  }
  for (const d of z.einrichtung) {
    if (d.rest > 0 && erreicht(naechsterPunkt(d, x, y), 0)) beschaedige(z, d, { team: 'spieler', zaehltAls: d.rest, von: s.id });
  }
}

// Kettenblitz: einer pro Welle, wenn sie ganz außen ist, auf Gegner, die sie nicht getroffen hat. Wie bei Rakete und Granate.
function blitze(z, s, { x, y, radius, schaden, schon, woher, wirkung: { blitz, brennen, frost } }) {
  if (!blitz || !schon.length) return;
  springeUeber(z, { x, y }, { ziele: z.gegner, anzahl: blitz.anzahl, schaden: schaden * blitz.anteil, von: s.id, ohne: schon, weite: radius + BLITZWEITE, brennen, frost, woher });
}

export function rechneSchockwellen(z, s) {
  for (const welle of s.wellen) {
    breiteAus(z, s, welle);
    if (z.schritt - welle.ab + 1 >= DAUER) blitze(z, s, welle);
  }
  s.wellen = s.wellen.filter((welle) => z.schritt - welle.ab + 1 < DAUER);
}
