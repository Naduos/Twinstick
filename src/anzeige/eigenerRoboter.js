// Online steht am Anfang des Runs kurz "Du" über dem Roboter, den man selbst steuert.
import { onlineStand } from '../kern/netz/sitzung.js';
import { PIXEL } from '../kern/pixel/bilder.js';
import { REIHEN, SPIELERREIHE, UMRISS } from '../kern/pixel/farben.js';
import { maleText } from '../kern/pixel/schrift.js';

const AB = 140, DAUER = 240;          // Schritte: erst wenn "Level 1" nicht mehr groß im Bild steht

export const zeigtDu = (z) => z.phase === 'laeuft' && z.run.nummer === 1 && z.schritt >= AB && z.schritt < AB + DAUER;

export function maleDu(ctx, z, bild) {
  const online = onlineStand();
  if (!online || !zeigtDu(z)) return;
  const s = z.spieler.find((p) => p.platz === online.platz);
  if (!s || s.tot) return;
  const { x, y } = bild.pos(s), reihe = SPIELERREIHE[s.platz], px = Math.round(x / PIXEL), spitze = Math.round(y / PIXEL) - 20;
  maleText(ctx, 'Du', px * PIXEL, (spitze - 13) * PIXEL, reihe, 2);
  for (const [farbe, rand] of [[UMRISS, 1], [REIHEN[reihe][4], 0]]) {
    ctx.fillStyle = farbe;
    for (let i = 0; i < 5; i++) ctx.fillRect((px - 4 + i - rand) * PIXEL, (spitze - 4 + i - rand) * PIXEL, (8 - 2 * i + 2 * rand) * PIXEL, (1 + 2 * rand) * PIXEL);
  }
}
