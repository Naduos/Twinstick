// Kurzes Aufblitzen mit Funken, wenn etwas eingebaut wird. In der Pause steht z.schritt still, es beginnt also erst danach.
import { PIXEL, figur, figurAus, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { baue } from '../kern/pixel/figur.js';
import { streu } from '../kern/pixel/farben.js';
import { SLOTORTE } from './slotteile.js';

const DAUER = 26;                     // Schritte
const BLITZ = 7;                      // so lange ist der Slot selbst hell
const FUNKEN = 9;

const punkt = (ton) => figur(`funke/${ton}`, 1, 1, () => [{ form: 'kasten', b: 2, h: 2, farbe: 'feuer', ton, flach: true }]);
const blitz = (r) => figurAus(`slotblitz/${r}`, () => baue(16, 16, [
  { form: 'vieleck', punkte: [[0, -r], [1.4, -1.4], [r, 0], [1.4, 1.4], [0, r], [-1.4, 1.4], [-r, 0], [-1.4, -1.4]], farbe: 'feuer', ton: 4, flach: true },
  { form: 'kreis', r: r * 0.42, farbe: 'feuer', ton: 5, flach: true },
], 0, false));

function maleEinen(ctx, x, y, seit, alter) {
  if (alter < BLITZ) {
    maleSchein(ctx, x, y, 14, 'feuer', 0.7);
    maleFigur(ctx, blitz(alter < 4 ? 7 : 4), x, y);
  }
  for (let i = 0; i < FUNKEN; i++) {
    const ende = DAUER * (0.5 + 0.5 * streu(i, seit, 1));
    if (alter >= ende) continue;
    const winkel = ((i + streu(i, seit, 2)) / FUNKEN) * 2 * Math.PI, anteil = alter / DAUER;
    const weit = (4 + 13 * streu(i, seit, 3)) * (1 - (1 - anteil) ** 2) * 1.4 + 3;
    const ton = alter < ende * 0.4 ? 5 : alter < ende * 0.75 ? 4 : 3;
    maleFigur(ctx, punkt(ton), x + Math.cos(winkel) * weit * PIXEL, y + Math.sin(winkel) * weit * PIXEL);
  }
}

export function maleSlotblitze(ctx, z, bild) {
  for (const s of z.spieler) {
    if (s.tot) continue;
    for (const [slot, seit] of Object.entries(s.slotBlitz)) {
      const alter = z.schritt - seit;
      if (alter < 1 || alter >= DAUER) continue;
      const { x, y } = bild.pos(s), ort = SLOTORTE[slot], a = ort.x * PIXEL, b = ort.y * PIXEL;
      maleEinen(ctx, x + s.ziel.x * a - s.ziel.y * b, y + s.ziel.y * a + s.ziel.x * b, seit, alter);
    }
  }
}
