// Malt die Türen der Türräume. Eine offene Tür steckt ganz in der Wand, man sieht sie also nicht.
import { PIXEL, figur, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { biomDaten } from './biome.js';
import { SCHIEBEN, raumVon } from './tueren.js';
import { tuerhaelfte } from './bilder/auftritte.js';

function maleTuer(ctx, t, zu, wieWeit) {
  const quer = t.seite % 2, lang = quer ? t.b : t.h, x = t.x + t.b / 2, y = t.y + t.h / 2;
  const b = Math.ceil(lang / 2 / PIXEL), weg = (1 - wieWeit) * (lang / 2);
  ctx.save();
  ctx.beginPath(); ctx.rect(t.x, t.y, t.b, t.h); ctx.clip();
  for (const s of [-1, 1]) {
    const v = s * ((b * PIXEL) / 2 + weg), viertel = (quer ? 0 : 1) + (s > 0 ? 2 : 0);
    const bild = figur(`tuerhaelfte/${b}/${zu}/${viertel}`, quer ? b : 15, quer ? 15 : b, () => tuerhaelfte(b, zu), viertel * (Math.PI / 2));
    maleFigur(ctx, bild, quer ? x + v : x, quer ? y : y + v);
  }
  ctx.restore();
  maleSchein(ctx, x, y, 30, zu ? 'rot' : 'mint', 0.4 * wieWeit);
}

export function maleTueren(ctx, z, bild) {
  const eigen = biomDaten(z).tuer;
  for (const raum of z.tuerraeume) {
    raumVon(z, raum.raum).tueren.forEach((t, i) => {
      const { zu, seit } = raum.tueren[i], teil = Math.min(1, (z.schritt - seit) / SCHIEBEN), wieWeit = zu ? teil : 1 - teil;
      if (wieWeit <= 0 || t.x > bild.links + SICHT_B || t.x + t.b < bild.links || t.y > bild.oben + SICHT_H || t.y + t.h < bild.oben) return;
      if (eigen) { ctx.save(); eigen(ctx, t, zu, wieWeit); ctx.restore(); } else maleTuer(ctx, t, zu, wieWeit);
    });
  }
}
