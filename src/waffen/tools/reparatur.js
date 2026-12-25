// Heilt schubweise: Nach je 5 getöteten Gegnern, egal welcher Spieler sie getötet hat.
import { gegenstand, werteVon } from '../../kern/gegenstaende.js';
import { PIXEL, figur, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { maleText } from '../../kern/pixel/schrift.js';
import { LEBEN, anteilFuer } from './leben.js';
import { verlaengereSchilde } from './schildgenerator.js';
import { verlaengereFlammen } from './flammenwerfer.js';
import { verkuerzeZeitstopp } from './zeitstopp.js';
import { verlaengereFlaechen } from '../../kern/flaechen.js';

const HOECHSTENS = 0.66;              // weiter als bis 66 % des maximalen Lebens heilt sie niemanden
const DAUER = 50;                     // Schritte, die man die Heilung sieht

gegenstand('reparatur', {
  name: 'Reparatur', art: 'ruecken',
  keywords: ['leben'],
  werte: { heilung: 20, gegner: 5, ...LEBEN },   // so viel Heilung nach je so vielen getöteten Gegnern
  besser: { heilung: 'mehr' },
  // 1 und 2: der Greifarm schweißt
  animation(z, s) {
    const a = s.repariert ? z.schritt - s.repariert.ab : DAUER;
    return a < DAUER ? 1 + (Math.floor(a / 5) % 2) : 0;
  },
  teile(nr = 0) {
    const arm = [3, -1, 1][nr], teile = [
      { form: 'kasten', x: 0.5, b: 5, h: 12, ecke: 1.2, farbe: 'metall', ton: 2 },
      { form: 'kasten', x: 0.9, y: -2.6, b: 1.4, h: 5, farbe: 'gruen', ton: nr ? 5 : 4, flach: true },
      { form: 'kasten', x: 0.9, y: -2.6, b: 4.4, h: 1.4, farbe: 'gruen', ton: nr ? 5 : 4, flach: true },
      { form: 'linie', x: -0.5, y: 5, x2: 2.4, y2: arm, dick: 1.6, farbe: 'gelb', ton: 3 },
      { form: 'kreis', x: -0.5, y: 5, r: 1.5, farbe: 'metall', ton: 4 },
    ];
    if (nr) teile.push({ form: 'kreis', x: 2.4, y: arm, r: nr === 1 ? 1.8 : 1.2, farbe: 'feuer', ton: 5, flach: true });
    return teile;
  },
});

// Haben beide eine Reparatur mit Teilen, kommen zwei Heilungen zugleich und zählen im Bild zusammen.
// Wer schon über der Grenze ist, behält sein Leben. Gezeigt wird nur, was wirklich dazukommt.
function heile(z, p, heilung) {
  const menge = Math.min(heilung, Math.round(p.maxLeben * HOECHSTENS - p.leben));
  if (menge <= 0) return;
  p.leben += menge;
  p.repariert = { ab: z.schritt, menge: menge + (p.repariert?.ab === z.schritt ? p.repariert.menge : 0) };
}

// von === ziel.id: Ein Explodierer hat sich selbst gesprengt, das zählt nicht.
// ziel.anteil: Manche kleinen Gegner zählen nur zum Teil, bei 0.2 sind fünf davon wie einer.
export function zaehleTote(z, { ziel, von }) {
  if (ziel.team !== 'gegner' || von === ziel.id) return;
  verlaengereSchilde(z, ziel.anteil ?? 1);
  verlaengereFlammen(z, ziel.anteil ?? 1);
  verlaengereFlaechen(z, ziel.anteil ?? 1);
  verkuerzeZeitstopp(z, ziel.anteil ?? 1);
  for (const s of z.spieler) {
    const g = s.slots.ruecken;
    if (s.tot || g?.sorte !== 'reparatur') continue;
    g.gezaehlt = Math.round(((g.gezaehlt ?? 0) + (ziel.anteil ?? 1)) * 100) / 100;
    const w = werteVon(g);
    if (g.gezaehlt < w.gegner) continue;
    g.gezaehlt = 0;
    for (const p of z.spieler) if (!p.tot) heile(z, p, Math.round(w.heilung * anteilFuer(w, s, p)));
  }
}

const plus = () => figur('heilplus', 9, 9, () => [
  { form: 'kasten', b: 7, h: 2.9, farbe: 'gruen', ton: 4, flach: true },
  { form: 'kasten', b: 2.9, h: 7, farbe: 'gruen', ton: 4, flach: true },
]);

export function maleHeilung(ctx, z, bild) {
  for (const s of z.spieler) {
    const a = s.repariert ? z.schritt - s.repariert.ab : DAUER;
    if (s.tot || a >= DAUER) continue;
    const { x, y } = bild.pos(s);
    maleSchein(ctx, x, y, 26, 'gruen', 0.6 * (1 - a / DAUER));
    maleFigur(ctx, plus(), x - 9 * PIXEL, y - 50 - a * 0.5);
    maleText(ctx, `${s.repariert.menge}`, x + 3 * PIXEL, y - 50 - a * 0.5, 'gruen');
  }
}
