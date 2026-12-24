// Gehört zur Testhilfe (#test): alle besonderen Geschosse, der Schild, die Aufheben-Taste und die Pause.
import { schiesse } from './geschosse.js';
import { gibSchild } from './schaden.js';
import { haltAn, weiter } from './lauf.js';
import { FARBEN, SICHT_B } from './werte.js';
import { figur, maleFigur, maleSchein } from './pixel/bilder.js';
import { maleText } from './pixel/schrift.js';
import { maleTaste } from './pixel/tasten.js';

const KNALL = { radius: 110, schaden: 40 };
const PROBEN = [
  ['Rakete', { aussehen: 'rakete', tempo: 620, zaehltAls: 5, explosion: KNALL }],
  ['Granate', { aussehen: 'granate', tempo: 460, reichweite: 420, bogen: true, explosion: KNALL }],
  ['Durchschlagen', { tempo: 800, schaden: 10, durchschlag: 5 }],
  ['Abprallen', { tempo: 800, schaden: 10, abprallen: 4 }],
  ['Verfolgen', { tempo: 500, schaden: 10, verfolgen: 6 }],
  ['Brennen', { tempo: 700, schaden: 5, brennen: { schaden: 8, dauer: 240 } }],
  ['Splitter', { tempo: 700, schaden: 10, splitter: { anzahl: 4, anteil: 0.3 } }],
  ['Kettenblitz', { tempo: 700, schaden: 10, blitz: { anzahl: 3, anteil: 0.4 } }],
  ['Frost', { tempo: 700, schaden: 5, frost: { anteil: 0.35, dauer: 120 } }],
];
const NAEHE = 80;
const nahe = (s, f) => !s.tot && (s.x - f.x) ** 2 + (s.y - f.y) ** 2 < NAEHE ** 2;

export const proben = {
  name: 'testproben',
  reihenfolge: 500,
  start(z) { z.testfund = []; },
  neuerSpieler(z, s) { s.probe = 0; },
  bei: {
    neueWelt(z) { z.testfund = [{ x: z.welt.start.x, y: z.welt.start.y + 340 }]; },
  },
  schritt(z) {
    for (const s of z.spieler) {
      const neu = z.neu[s.platz];
      if (s.tot) continue;
      if (neu.schulterL) {
        s.probe++;
        schiesse(z, { x: s.x + s.ziel.x * 38, y: s.y + s.ziel.y * 38, richtung: s.ziel, team: 'spieler', farbe: FARBEN[s.platz], von: s.id, ...PROBEN[(s.probe - 1) % PROBEN.length][1] });
      }
      if (neu.schulterR) gibSchild(z, s, { leben: 30, dauer: 480 });
      if (neu.aufheben && z.testfund.some((f) => nahe(s, f))) haltAn(z, s.platz);
    }
  },
  pause(z) {
    if (!z.pause.taste && z.neu[z.pause.platz].aufheben) weiter(z);
  },
  zeichnen: [
    {
      ebene: 20,
      male(ctx, z) {
        for (const f of z.testfund) {
          maleSchein(ctx, f.x, f.y, 14, 'violett', 0.4);
          maleFigur(ctx, figur('testfund', 16, 14, () => [
            { form: 'kasten', b: 12, h: 8, ecke: 1, farbe: 'violett', ton: 2 },
            { form: 'kasten', b: 4, h: 4, farbe: 'violett', ton: 5, flach: true },
          ]), f.x, f.y, 2);
        }
      },
    },
    {
      ebene: 60,
      male(ctx, z, bild) {
        for (const f of z.testfund) {
          const s = z.spieler.find((p) => nahe(p, f));
          if (s) maleTaste(ctx, 'aufheben', s.platz, f.x, f.y - 38);
        }
        for (const s of z.spieler) {
          if (s.tot) continue;
          const { x, y } = bild.pos(s);
          maleText(ctx, PROBEN[s.probe % PROBEN.length][0], x, y + 52, 'metall');
        }
      },
    },
    { ebene: 96, fest: true, male(ctx, z) { if (z.pause && !z.pause.taste) maleText(ctx, 'Pause', SICHT_B / 2, 200, 'gelb', 4); } },
  ],
};
