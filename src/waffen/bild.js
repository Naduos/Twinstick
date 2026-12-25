// Mündungsfeuer der Standardwaffe
import { gedreht, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { SPIELERREIHE } from '../kern/pixel/farben.js';
import { werteVon } from '../kern/gegenstaende.js';
import { MUENDUNG } from './standardwaffe.js';

const DAUER = 4;                      // Schritte

function maleFeuer(ctx, z, farbe, { zuletzt }, x, y, richtung) {
  const alter = z.schritt - zuletzt;
  if (zuletzt === null || alter >= DAUER) return;
  const l = alter < 2 ? 9 : 5;
  maleSchein(ctx, x, y, 16, farbe, 0.5);
  maleFigur(ctx, gedreht(`muendung/${farbe}/${l}`, 24, richtung, () => [
    { form: 'vieleck', punkte: [[0, -2.6], [l * 0.5, -4], [l * 0.45, -1.6], [l + 1, 0], [l * 0.45, 1.6], [l * 0.5, 4], [0, 2.6]], farbe, ton: 4, flach: true },
    { form: 'vieleck', punkte: [[-1, -1.6], [l * 0.7, 0], [-1, 1.6]], farbe, ton: 5, flach: true },
  ], false), x, y);
}

export function maleMuendungsfeuer(ctx, z, bild) {
  for (const s of z.spieler) {
    if (s.tot) continue;
    const { x, y } = bild.pos(s), farbe = SPIELERREIHE[s.platz], d = s.drohne, r = s.drohnenfeuer.richtung;
    maleFeuer(ctx, z, farbe, s.feuer, x + s.ziel.x * MUENDUNG, y + s.ziel.y * MUENDUNG, s.ziel);
    const waffe = s.slots.standardwaffe, hinten = { x: -s.ziel.x, y: -s.ziel.y };
    if (waffe && werteVon(waffe).spiegeln) maleFeuer(ctx, z, farbe, s.feuer, x + hinten.x * MUENDUNG, y + hinten.y * MUENDUNG, hinten);
    if (d && r) maleFeuer(ctx, z, farbe, s.drohnenfeuer, x + d.x - s.x + r.x * d.rohr, y + d.y - s.y + r.y * d.rohr, r);
  }
}
