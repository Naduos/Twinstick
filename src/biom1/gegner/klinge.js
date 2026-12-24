// Der Klingenhieb der Fangarme: trifft alles, was dicht vor dem Insekt steht. Der Bogen in der Luft ist nur fürs Bild.
import { wandDazwischen } from '../../kern/einrichtung.js';
import { abstand, richtung } from '../../kern/gegner/wegsuche.js';
import { verletze } from '../../kern/schaden.js';
import { melde } from '../../kern/systeme.js';
import { punkt } from './bild.js';

export const HIEB = 14;                // Schritte, die der Bogen zu sehen ist
const VORN = 0.35;                     // 1 = nur genau vor ihm, 0 = auch genau seitlich

export function hiebe(z, g, spieler, weite) {
  g.hiebAb = z.schritt;
  melde(z, 'geraeusch', { name: 'biom1-klinge', x: g.x, y: g.y });
  for (const s of spieler) {
    const r = richtung(g, s);
    if (abstand(g, s) < weite + s.radius && r.x * g.blick.x + r.y * g.blick.y > VORN && !wandDazwischen(z, g, s)) verletze(z, s, g.schaden, g.id);
  }
}
export const schlaegtZu = (z, g) => z.schritt - (g.hiebAb ?? -HIEB) < HIEB;

export function maleHieb(ctx, z, g, x, y, weite) {
  if (!schlaegtZu(z, g)) return;
  const t = (z.schritt - g.hiebAb) / HIEB, mitte = Math.atan2(g.blick.y, g.blick.x), bis = -1.1 + 2.2 * Math.min(1, t * 2.2), von = -1.1 + 2.2 * Math.max(0, t * 2.2 - 1.2);
  for (let w = von; w < bis; w += 0.03) {
    const dick = 9 * Math.sin(((w - von) / (bis - von)) * Math.PI);
    for (let d = 0; d < dick; d += 2.6) punkt(ctx, x + Math.cos(mitte + w) * (weite - d), y + Math.sin(mitte + w) * (weite - d), 'biom1-knochen', d < 4 ? 5 : 4);
  }
}
