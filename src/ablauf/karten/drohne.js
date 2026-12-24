// Drohne: kreist um den Roboter und schießt selbst auf den nächsten Gegner, den sie sieht.
// v.wo = Richtung vom Roboter zur Drohne (Länge 1), v.ziel = wohin sie zuletzt gezielt hat, v.bereitAb = nächster Schuss
import { verbesserung } from '../../kern/verbesserungen.js';
import { schiesse } from '../../kern/geschosse.js';
import { geschossbild } from '../../kern/geschossbild.js';
import { wandDazwischen } from '../../kern/einrichtung.js';
import { gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { SPIELERREIHE } from '../../kern/pixel/farben.js';
import { FARBEN, SICHT_B, SICHT_H } from '../../kern/werte.js';

export const SCHADEN = 5, PAUSE = 30, REICHWEITE = SICHT_B / 2;
const ABSTAND = 56, TEMPO = 900;
const COS = 0.99966, SIN = 0.02618;          // 1,5 Grad pro Schritt, eine Runde in 4 Sekunden

const drohnenteile = (farbe) => [
  { form: 'linie', x: -5, y: -5, x2: 5, y2: 5, dick: 1.8, farbe: 'metall', ton: 2 },
  { form: 'linie', x: -5, y: 5, x2: 5, y2: -5, dick: 1.8, farbe: 'metall', ton: 2 },
  ...[[-5, -5], [5, -5], [-5, 5], [5, 5]].map(([x, y]) => ({ form: 'kreis', x, y, r: 2.4, farbe: 'metall', ton: 3 })),
  { form: 'kasten', x: 5, b: 6, h: 1.8, farbe: 'metall', ton: 4 },
  { form: 'kreis', r: 3.8, farbe: 'metall', ton: 3, rund: true },
  { form: 'kreis', r: 1.8, farbe, ton: 4, flach: true },
];

geschossbild('drohne', {
  groesse: 12, umriss: false,
  teile: (farbe) => [
    { form: 'linie', x: -4, y: 0, x2: 2, y2: 0, dick: 2.2, farbe, ton: 3, flach: true },
    { form: 'linie', x: -1, y: 0, x2: 2, y2: 0, dick: 1.4, farbe, ton: 5, flach: true },
  ],
});

const imBild = (z, g) => Math.abs(g.x - z.kamera.x) <= SICHT_B / 2 && Math.abs(g.y - z.kamera.y) <= SICHT_H / 2;

function naechsterGegner(z, von) {
  const nahe = [];
  for (const g of z.gegner) {
    const d = (g.x - von.x) ** 2 + (g.y - von.y) ** 2;
    if (!g.tot && d > 0 && d <= REICHWEITE ** 2 && imBild(z, g)) nahe.push({ g, d });
  }
  nahe.sort((a, b) => a.d - b.d || a.g.id - b.g.id);
  return nahe.find(({ g }) => !wandDazwischen(z, von, g))?.g;
}

verbesserung('drohne', {
  name: 'Drohne', farbe: 'mint',
  text: 'Eine kleine Drohne kreist um dich und feuert selbst auf den nächsten Gegner.',
  bild: () => drohnenteile('mint').map((t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, typeof v === 'number' && k !== 'ton' ? v * 1.5 : v]))),
  neu(z, s, v) { v.wo = { x: 1, y: 0 }; v.ziel = { x: 0, y: -1 }; v.bereitAb = 0; },
  schritt(z, s, v) {
    const x = v.wo.x * COS - v.wo.y * SIN, y = v.wo.x * SIN + v.wo.y * COS, l = Math.sqrt(x * x + y * y);
    v.wo = { x: x / l, y: y / l };
    if (z.schritt < v.bereitAb) return;
    let von = { x: s.x + v.wo.x * ABSTAND, y: s.y + v.wo.y * ABSTAND };
    if (wandDazwischen(z, s, von)) von = { x: s.x, y: s.y };       // sie schwebt gerade über einer Wand
    const g = naechsterGegner(z, von);
    if (!g) return;
    const dx = g.x - von.x, dy = g.y - von.y, d = Math.sqrt(dx * dx + dy * dy);
    v.ziel = { x: dx / d, y: dy / d };
    v.bereitAb = z.schritt + PAUSE;
    schiesse(z, { ...von, richtung: v.ziel, team: 'spieler', schaden: SCHADEN, tempo: TEMPO, radius: 4, reichweite: REICHWEITE, farbe: FARBEN[s.platz], von: s.id, aussehen: 'drohne' });
  },
});

export function maleDrohnen(ctx, z, bild) {
  for (const s of z.spieler) {
    const v = s.verbesserungen.find((k) => k.sorte === 'drohne');
    if (!v || s.tot) continue;
    const p = bild.pos(s), x = p.x + v.wo.x * ABSTAND, y = p.y + v.wo.y * ABSTAND, farbe = SPIELERREIHE[s.platz];
    maleSchein(ctx, x, y, 9, farbe, 0.3);
    maleFigur(ctx, gedreht(`drohne/${farbe}`, 20, v.ziel, () => drohnenteile(farbe)), x, y, 5);
  }
}
