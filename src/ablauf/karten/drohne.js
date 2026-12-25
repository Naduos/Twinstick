// Drohne: kreist um den Roboter und zielt selbst auf den nächsten Gegner, den sie sieht.
// Sie schießt wie die Hauptwaffe ihres Spielers. Das macht der Bereich waffen, hier steht in s.drohne nur, von wo und wohin.
// v.wo = Richtung vom Roboter zur Drohne (Länge 1), v.ziel = wohin sie zuletzt gezielt hat
import { verbesserung } from '../../kern/verbesserungen.js';
import { wandDazwischen } from '../../kern/einrichtung.js';
import { gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { SPIELERREIHE } from '../../kern/pixel/farben.js';
import { SICHT_B, SICHT_H } from '../../kern/werte.js';

const SCHADEN = 0.5, SCHUSSRATE = 0.5;      // Anteil von der Hauptwaffe
const REICHWEITE = SICHT_B / 2;              // so weit sieht sie Gegner
const ABSTAND = 56, ROHR = 16;
const COS = 0.99966, SIN = 0.02618;          // 1,5 Grad pro Schritt, eine Runde in 4 Sekunden

const drohnenteile = (farbe) => [
  { form: 'linie', x: -5, y: -5, x2: 5, y2: 5, dick: 1.8, farbe: 'metall', ton: 2 },
  { form: 'linie', x: -5, y: 5, x2: 5, y2: -5, dick: 1.8, farbe: 'metall', ton: 2 },
  ...[[-5, -5], [5, -5], [-5, 5], [5, 5]].map(([x, y]) => ({ form: 'kreis', x, y, r: 2.4, farbe: 'metall', ton: 3 })),
  { form: 'kasten', x: 5, b: 6, h: 1.8, farbe: 'metall', ton: 4 },
  { form: 'kreis', r: 3.8, farbe: 'metall', ton: 3, rund: true },
  { form: 'kreis', r: 1.8, farbe, ton: 4, flach: true },
];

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
  text: 'Kreist um dich und feuert selbst wie deine Hauptwaffe: halb so stark und halb so oft.',
  bild: () => drohnenteile('mint').map((t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, typeof v === 'number' && k !== 'ton' ? v * 1.5 : v]))),
  neu(z, s, v) { v.wo = { x: 1, y: 0 }; v.ziel = { x: 0, y: -1 }; },
  schritt(z, s, v) {
    const x = v.wo.x * COS - v.wo.y * SIN, y = v.wo.x * SIN + v.wo.y * COS, l = Math.sqrt(x * x + y * y);
    v.wo = { x: x / l, y: y / l };
    let von = { x: s.x + v.wo.x * ABSTAND, y: s.y + v.wo.y * ABSTAND };
    if (wandDazwischen(z, s, von)) von = { x: s.x, y: s.y };       // sie schwebt gerade über einer Wand
    const g = naechsterGegner(z, von);
    if (g) {
      const dx = g.x - von.x, dy = g.y - von.y, d = Math.sqrt(dx * dx + dy * dy);
      v.ziel = { x: dx / d, y: dy / d };
    }
    s.drohne = { ...von, ziel: g ? v.ziel : null, rohr: ROHR, schaden: SCHADEN, schussrate: SCHUSSRATE };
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
