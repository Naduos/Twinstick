import { SICHT_B, SICHT_H } from '../kern/werte.js';
import { biomDaten } from './biome.js';
import { maleEinrichtung } from './bilder/index.js';

export function maleAufzuege(ctx, z, bild) {
  const eigen = biomDaten(z).uebergang?.boden;
  for (const a of z.welt.aufzuege ?? []) {
    if (a.loch) continue;
    if (a.x > bild.links + SICHT_B || a.x + a.b < bild.links || a.y > bild.oben + SICHT_H || a.y + a.h < bild.oben) continue;
    if (eigen) { ctx.save(); eigen(ctx, z, a); ctx.restore(); } else maleEinrichtung(ctx, a.zweck === 'ausgang' ? 'aufzug' : 'aufzugStart', a.x + a.b / 2, a.y + a.h / 2);
  }
}
