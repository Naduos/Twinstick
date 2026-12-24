// Geworfenes fliegt im hohen Bogen über alles hinweg und landet dort, wo der Kreis am Boden ist.
// z.biom1.wuerfe: { sorte, vonX, vonY, x, y, ab, dauer, radius, schaden, von }, dazu alles Weitere, was die Sorte braucht
import { PIXEL, figur, maleFigur } from '../../kern/pixel/bilder.js';

const sorten = new Map();
const DREHUNGEN = 8;

// lande(z, w): was beim Aufprall passiert. warne(ctx, w, t, z): der Kreis am Boden
// unsichtbar: true zeigt nur den Kreis am Boden
// groesse, teile(): Bild des fliegenden Dings, hoch: Höhe in Pixeln
export const wurfsorte = (name, s) => sorten.set(name, { hoch: 120, groesse: 24, ...s });

export function wirf(z, g, sorte, ziel, { dauer, radius, schaden = g.schaden, vorn = g.radius, ...mehr }) {
  z.biom1.wuerfe.push({
    ...mehr, sorte, vonX: g.x + g.blick.x * vorn, vonY: g.y + g.blick.y * vorn, x: ziel.x, y: ziel.y, ab: z.schritt, dauer, radius, schaden, von: g.id,
  });
}

export function rechneWuerfe(z) {
  const b = z.biom1, fertig = b.wuerfe.filter((w) => z.schritt >= w.ab + w.dauer);
  if (!fertig.length) return;
  b.wuerfe = b.wuerfe.filter((w) => !fertig.includes(w));
  for (const w of fertig) sorten.get(w.sorte).lande(z, w);
}

const fortschritt = (z, w) => Math.min(1, (z.schritt - w.ab) / w.dauer);

export function maleWurfkreise(ctx, z) {
  for (const w of z.biom1.wuerfe) sorten.get(w.sorte).warne(ctx, w, fortschritt(z, w), z);
}

export function maleWuerfe(ctx, z, bild) {
  for (const w of z.biom1.wuerfe) {
    if (sorten.get(w.sorte).unsichtbar) continue;
    const s = sorten.get(w.sorte), t = Math.min(1, fortschritt(z, w) + (bild.zeit * 60 - z.schritt) / w.dauer), n = Math.floor(z.schritt / 4) % DREHUNGEN;
    const x = w.vonX + (w.x - w.vonX) * t, y = w.vonY + (w.y - w.vonY) * t, h = 4 * t * (1 - t) * s.hoch + 14 * (1 - t);
    ctx.globalAlpha = 0.4; ctx.fillStyle = '#000';
    ctx.fillRect(x - 4 * PIXEL, y - PIXEL, 8 * PIXEL, 3 * PIXEL);
    ctx.globalAlpha = 1;
    maleFigur(ctx, figur(`biom1/wurf/${w.sorte}/${n}`, s.groesse, s.groesse, s.teile, (n / DREHUNGEN) * 2 * Math.PI), x, y - h);
  }
}
