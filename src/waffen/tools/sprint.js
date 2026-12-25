// Kurzer Satz in Fahrtrichtung: unverwundbar, durch Gegner hindurch, und wer gerammt wird, bekommt Schaden.
import { gegenstand } from '../../kern/gegenstaende.js';
import { bewegeKreis, kreiseTreffen } from '../../kern/kollision.js';
import { maleSchein } from '../../kern/pixel/bilder.js';
import { SPIELERREIHE } from '../../kern/pixel/farben.js';
import { loestSelbstAus } from '../erweiterungen/standardisierung.js';
import { SCHADEN, trefferWerte } from '../treffer.js';
import { triff } from './imzeitstopp.js';
import { bis, schultertool, seit, verbrauche } from './schulter.js';
import { legeSpur, maleFunken, rechneSpur } from './sprintspur.js';

const TEMPO = 21;                     // Pixel pro Schritt, gut dreimal so schnell wie Fahren

gegenstand('sprint', {
  name: 'Sprint', art: 'schulter',
  keywords: ['schaden', 'cooldown'],
  werte: { schaden: 25, schussrate: 1 / 4, strecke: 208, ladungen: 0, ...SCHADEN },
  besser: { schaden: 'mehr' },
  // 1 und 2: die Düsen feuern, 3: ausgeglüht
  animation(z, s, g) {
    const a = seit(z, g);
    return s.sprint || a < 10 ? 1 + (Math.floor(a / 2) % 2) : bis(z, g) > 0 ? 3 : 0;
  },
  teile(nr = 0) {
    const teile = [];
    if (nr === 1 || nr === 2) {
      const l = nr === 1 ? 13 : 10.5;
      teile.push(
        { form: 'vieleck', punkte: [[-6, -2.4], [-l, 0.6], [-6, 3.6]], farbe: 'feuer', ton: 3, flach: true },
        { form: 'vieleck', punkte: [[-6, -1], [-l + 3, 0.6], [-6, 2.2]], farbe: 'feuer', ton: 5, flach: true },
      );
    }
    teile.push(
      { form: 'vieleck', punkte: [[-3, -2.6], [4, -2.6], [6.6, 0.6], [4, 3.8], [-3, 3.8]], farbe: 'metall', ton: 3 },
      { form: 'kasten', x: -5, y: 0.6, b: 3.4, h: 6.6, farbe: 'metall', ton: 2 },
      { form: 'kasten', x: -6.2, y: 0.6, b: 1.4, h: 4.6, farbe: 'feuer', ton: [2, 5, 4, 0][nr], flach: true },
      { form: 'kasten', x: 0.6, y: 1.8, b: 4.6, h: 1.4, farbe: 'orange', ton: 4, flach: true },
    );
    return teile;
  },
});

schultertool('sprint', {
  druecke(z, s, g, w) {
    if (s.sprint || s.tank) return;   // der andere Sprint läuft noch, und ein Panzer sprintet nicht
    const { x, y } = loestSelbstAus(g) ? s.ziel : s.fahrt;
    verbrauche(z, g, w);
    s.sprint = { rest: w.strecke, x, y, schaden: w.schaden, wirkung: trefferWerte(w), woher: w.woher, schon: [] };
  },
});

export function rechneSprint(z, s) {
  const p = s.sprint;
  rechneSpur(z, s);
  if (!p) return;
  legeSpur(z, s, p.wirkung);
  const weg = Math.min(TEMPO, p.rest);
  s.x = s.altX; s.y = s.altY;         // der Sprint ersetzt das normale Fahren
  bewegeKreis(z, s, p.x * weg, p.y * weg);
  p.rest -= weg;
  s.schonBis = Math.max(s.schonBis, z.schritt + 1);
  for (const g of [...z.gegner]) {
    if (g.tot || p.schon.includes(g.id) || !kreiseTreffen(s, g)) continue;
    p.schon.push(g.id);
    triff(z, s, g, p.schaden, p.wirkung, p.woher);
  }
  if (p.rest <= 0) s.sprint = null;
}

export function maleSprint(ctx, z, bild) {
  for (const s of z.spieler) {
    if (s.tot || !s.sprint) continue;
    const { x, y } = bild.pos(s), farbe = SPIELERREIHE[s.platz];
    for (let i = 1; i <= 4; i++) maleSchein(ctx, x - s.sprint.x * i * 18, y - s.sprint.y * i * 18, 18 - i * 2, i < 3 ? farbe : 'feuer', 0.6 - i * 0.1);
    maleFunken(ctx, z, s, { x, y });
  }
}
