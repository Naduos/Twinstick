// Mündungsfeuer der Standardwaffe
import { gedreht, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { SPIELERREIHE } from '../kern/pixel/farben.js';
import { MUENDUNG } from './standardwaffe.js';

const DAUER = 4;                      // Schritte

export function maleMuendungsfeuer(ctx, z, bild) {
  for (const s of z.spieler) {
    const { zuletzt } = s.feuer, alter = z.schritt - zuletzt;
    if (s.tot || zuletzt === null || alter >= DAUER) continue;
    const { x, y } = bild.pos(s), farbe = SPIELERREIHE[s.platz], l = alter < 2 ? 9 : 5;
    const mx = x + s.ziel.x * MUENDUNG, my = y + s.ziel.y * MUENDUNG;
    maleSchein(ctx, mx, my, 16, farbe, 0.5);
    maleFigur(ctx, gedreht(`muendung/${farbe}/${l}`, 24, s.ziel, () => [
      { form: 'vieleck', punkte: [[0, -2.6], [l * 0.5, -4], [l * 0.45, -1.6], [l + 1, 0], [l * 0.45, 1.6], [l * 0.5, 4], [0, 2.6]], farbe, ton: 4, flach: true },
      { form: 'vieleck', punkte: [[-1, -1.6], [l * 0.7, 0], [-1, 1.6]], farbe, ton: 5, flach: true },
    ], false), mx, my);
  }
}
