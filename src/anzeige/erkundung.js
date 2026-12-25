// Merkt sich, was die Spieler schon gesehen haben. Steht in z.minimap:
//   raeume   Nummern der Räume, in denen schon jemand war
//   gaenge   { Nummer: [Anfang, Ende] }, true = an diesem Ende war schon jemand.
//            Gänge, in denen noch niemand war, fehlen.
import { gebieteBei, imGebiet } from '../kern/gebiete.js';
import { lebende } from '../kern/schaden.js';

const DANEBEN = 60;                    // so knapp neben einem Gebiet gehört ein Spieler noch dazu, etwa in einer Tür

export const neueErkundung = () => ({ raeume: [], gaenge: {} });

export function erkunde(z) {
  const { raeume, gaenge } = z.minimap;
  for (const s of lebende(z.spieler)) {
    for (const r of z.welt.raeume ?? []) if (imGebiet(r, s) && !raeume.includes(r.id)) raeume.push(r.id);
    for (const g of z.welt.gaenge ?? []) {
      if (!imGebiet(g, s)) continue;
      const enden = (gaenge[g.id] ??= [false, false]);
      // Die letzten beiden Stücke eines Gangs sind seine zwei Enden.
      g.stuecke.slice(-2).forEach((t, i) => { if (imGebiet(t, s)) enden[i] = true; });
    }
  }
}

// Alle lebenden Gegner in den Räumen und Gängen, in denen gerade ein lebender Spieler ist.
// Jeder Gegner gehört zu einem Gebiet, notfalls zum nächsten, damit keiner auf der Karte fehlt.
export function gegnerInSicht(z) {
  const hier = new Set(lebende(z.spieler).flatMap((s) => gebieteBei(z.welt, s, DANEBEN)));
  return hier.size ? lebende(z.gegner).filter((g) => gebieteBei(z.welt, g).some((r) => hier.has(r))) : [];
}

// 'hell' = ganz durchgefahren, 'dunkel' = bekannt, null = noch nicht zu sehen.
// Bekannt ist ein Gang, wenn er aus einem besuchten Raum führt, aus einem befahrenen
// Gang abzweigt oder wenn schon jemand darin war.
export function gangZustand({ raeume, gaenge }, g) {
  if (gaenge[g.id]?.every(Boolean)) return 'hell';
  const bekannt = gaenge[g.id] || g.enden.some((e) => (e.raum === undefined ? gaenge[e.gang] : raeume.includes(e.raum)));
  return bekannt ? 'dunkel' : null;
}
