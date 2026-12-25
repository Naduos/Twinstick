// Speed-Boost: fährt dauerhaft schneller.
import { verbesserung } from '../../kern/verbesserungen.js';
import { bewegeKreis } from '../../kern/kollision.js';
import { TAKT } from '../../kern/werte.js';
import { maleSchein } from '../../kern/pixel/bilder.js';

export const MEHR = 0.25;                    // 25 % schneller
const TEMPO = 380;                           // so schnell fährt ein Roboter sonst, steht in src/roboter/fahren.js
const AB = 2;                                // Pixel pro Schritt, ab denen man die Düsen sieht

const winkel = (x) => ({ form: 'vieleck', punkte: [[x - 5, -9], [x, -9], [x + 6, 0], [x, 9], [x - 5, 9], [x + 1, 0]], farbe: 'blau' });

verbesserung('speedboost', {
  name: 'Speed-Boost', farbe: 'blau',
  text: 'Du fährst dauerhaft 25 Prozent schneller.',
  bild: () => [{ ...winkel(-6), ton: 2 }, { ...winkel(0), ton: 3 }, { ...winkel(6), ton: 4 }],
  schritt(z, s, v, eingabe) {
    if (!eingabe || s.sprint) return;        // ein Sprint hat sein eigenes Tempo
    const { x, y } = eingabe.bewegen, dazu = TEMPO * MEHR * (s.tank?.tempo ?? 1) * TAKT;       // im Tankmode auch langsamer
    if (dazu && (x || y)) bewegeKreis(z, s, x * dazu, y * dazu);
  },
});

// Blaues Licht hinter dem Roboter, solange er fährt
export function maleFahrtwind(ctx, z, bild) {
  for (const s of z.spieler) {
    if (s.tot || !s.verbesserungen.some((k) => k.sorte === 'speedboost')) continue;
    const dx = s.x - s.altX, dy = s.y - s.altY;
    if (dx * dx + dy * dy < AB * AB) continue;
    const { x, y } = bild.pos(s);
    for (let i = 1; i <= 3; i++) maleSchein(ctx, x - s.fahrt.x * (14 + i * 13), y - s.fahrt.y * (14 + i * 13), 13 - i * 2, 'blau', 0.75 - i * 0.17);
  }
}
