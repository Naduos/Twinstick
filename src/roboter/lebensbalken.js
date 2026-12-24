// Große Lebensbalken am unteren Bildschirmrand: Spieler 1 links, Spieler 2 rechts.
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { PIXEL } from '../kern/pixel/bilder.js';
import { LEBENSREIHE, REIHEN, SPIELERREIHE, UMRISS } from '../kern/pixel/farben.js';
import { maleText } from '../kern/pixel/schrift.js';

const B = 112, H = 13, RAND = 9;      // in Bildpunkten

// Grün bei vollem Leben, dann Gelb, zuletzt Rot
export const balkenfarbe = (anteil) => LEBENSREIHE[Math.max(0, Math.min(5, Math.ceil(anteil * 6) - 1))];

export function maleLebensbalken(ctx, z) {
  if (z.phase === 'start') return;
  for (const s of z.spieler) {
    const x = s.platz ? SICHT_B / PIXEL - RAND - B : RAND, y = SICHT_H / PIXEL - RAND - H;
    const kasten = (dx, dy, b, h, farbe) => { ctx.fillStyle = farbe; ctx.fillRect((x + dx) * PIXEL, (y + dy) * PIXEL, b * PIXEL, h * PIXEL); };
    const spieler = REIHEN[SPIELERREIHE[s.platz]], anteil = s.leben / s.maxLeben;
    const voll = s.leben > 0 ? Math.max(1, Math.round((B - 4) * anteil)) : 0;
    kasten(-1, -1, B + 2, H + 2, UMRISS);
    kasten(0, 0, B, H, spieler[s.tot ? 1 : 3]);
    kasten(1, 1, B - 2, H - 2, UMRISS);
    kasten(2, 2, B - 4, H - 4, REIHEN.metall[0]);
    if (voll) {
      kasten(2, 2, voll, H - 4, balkenfarbe(anteil));
      ctx.globalAlpha = 0.3;
      kasten(2, 2, voll, 2, '#ffffff');              // Lichtkante oben
      kasten(2, H - 5, voll, 3, UMRISS);             // Schatten unten
      ctx.globalAlpha = 1;
    }
    maleText(ctx, `${Math.ceil(s.leben)} / ${s.maxLeben}`, (x + B / 2) * PIXEL, (y + H / 2) * PIXEL);
  }
}
