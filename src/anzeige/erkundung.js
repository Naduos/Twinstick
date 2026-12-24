// Merkt sich, was die Spieler schon gesehen haben. Steht in z.minimap:
//   raeume   Nummern der Räume, in denen schon jemand war
//   gaenge   { Nummer: [Anfang, Ende] }, true = an diesem Ende war schon jemand.
//            Gänge, in denen noch niemand war, fehlen.
import { lebende } from '../kern/schaden.js';

export const neueErkundung = () => ({ raeume: [], gaenge: {} });

const drin = (r, p) => p.x >= r.x && p.y >= r.y && p.x < r.x + r.b && p.y < r.y + r.h;

export function erkunde(z) {
  const { raeume, gaenge } = z.minimap;
  for (const s of lebende(z.spieler)) {
    for (const r of z.welt.raeume ?? []) if (drin(r, s) && !raeume.includes(r.id)) raeume.push(r.id);
    for (const g of z.welt.gaenge ?? []) {
      if (!g.stuecke.some((t) => drin(t, s))) continue;
      const enden = (gaenge[g.id] ??= [false, false]);
      // Die letzten beiden Stücke eines Gangs sind seine zwei Enden.
      g.stuecke.slice(-2).forEach((t, i) => { if (drin(t, s)) enden[i] = true; });
    }
  }
}

// Alle lebenden Gegner in Räumen, in denen gerade ein lebender Spieler ist
export function gegnerInSicht(z) {
  const raeume = z.welt.raeume.filter((r) => lebende(z.spieler).some((s) => drin(r, s)));
  return lebende(z.gegner).filter((g) => raeume.some((r) => drin(r, g)));
}

// 'hell' = ganz durchgefahren, 'dunkel' = bekannt, null = noch nicht zu sehen.
// Bekannt ist ein Gang, wenn er aus einem besuchten Raum führt, aus einem befahrenen
// Gang abzweigt oder wenn schon jemand darin war.
export function gangZustand({ raeume, gaenge }, g) {
  if (gaenge[g.id]?.every(Boolean)) return 'hell';
  const bekannt = gaenge[g.id] || g.enden.some((e) => (e.raum === undefined ? gaenge[e.gang] : raeume.includes(e.raum)));
  return bekannt ? 'dunkel' : null;
}
