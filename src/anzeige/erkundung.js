// Merkt sich, was die Spieler schon gesehen haben. Steht in z.minimap:
//   raeume   Nummern der Räume, in denen schon jemand war
//   gaenge   { Nummer: [Anfang, Ende] }, true = an diesem Ende war schon jemand.
//            Gänge, in denen noch niemand war, fehlen.
import { gebieteBei, imGebiet, stueckeVon } from '../kern/gebiete.js';
import { lebende } from '../kern/schaden.js';
import { DRAUSSEN, SICHT_B, SICHT_H } from '../kern/werte.js';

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

// Räume, die ohne Gang und ohne Wand ineinander übergehen, etwa zwei Schluchten: Raum -> Räume direkt daneben
const nachbarn = new WeakMap();        // Map -> Nachbarn, nur Zwischenspeicher
const beruehrt = (p, q) => p.x <= q.x + q.b && q.x <= p.x + p.b && p.y <= q.y + q.h && q.y <= p.y + p.h;
function offeneNachbarn(welt) {
  if (!nachbarn.has(welt)) {
    nachbarn.set(welt, new Map((welt.raeume ?? []).map((r) => [r, welt.raeume.filter((o) => o !== r
      && stueckeVon(r).some((p) => stueckeVon(o).some((q) => beruehrt(p, q))))])));
  }
  return nachbarn.get(welt);
}

const imKampf = (z, g) => Math.abs(g.x - z.kamera.x) <= SICHT_B / 2 + DRAUSSEN && Math.abs(g.y - z.kamera.y) <= SICHT_H / 2 + DRAUSSEN;

// Die meisten Gegner stehen still, darum merkt sich die Karte ihr Gebiet, bis sie sich bewegen
const gemerkt = new WeakMap();         // Gegner -> { welt, x, y, seine }, nur Zwischenspeicher
function gebieteVon(welt, g) {
  const alt = gemerkt.get(g);
  if (alt && alt.welt === welt && alt.x === g.x && alt.y === g.y) return alt.seine;
  const seine = gebieteBei(welt, g);
  gemerkt.set(g, { welt, x: g.x, y: g.y, seine });
  return seine;
}

// Alle lebenden Gegner in den Räumen und Gängen, in denen gerade ein lebender Spieler ist.
// Jeder Gegner gehört zu einem Gebiet, notfalls zum nächsten, damit keiner auf der Karte fehlt.
// Geht ein Raum offen in den nächsten über, sieht man die Grenze im Spiel nicht. Dann zählen auch die Gegner von
// nebenan, die im Bild oder knapp daneben sind.
export function gegnerInSicht(z) {
  const hier = new Set(lebende(z.spieler).flatMap((s) => gebieteBei(z.welt, s, DANEBEN)));
  if (!hier.size) return [];
  const offen = offeneNachbarn(z.welt), nebenan = new Set([...hier].flatMap((r) => offen.get(r) ?? []));
  return lebende(z.gegner).filter((g) => {
    const seine = gebieteVon(z.welt, g);
    return seine.some((r) => hier.has(r)) || (seine.some((r) => nebenan.has(r)) && imKampf(z, g));
  });
}

// 'hell' = ganz durchgefahren, 'dunkel' = bekannt, null = noch nicht zu sehen.
// Bekannt ist ein Gang, wenn er aus einem besuchten Raum führt, aus einem befahrenen
// Gang abzweigt oder wenn schon jemand darin war.
export function gangZustand({ raeume, gaenge }, g) {
  if (gaenge[g.id]?.every(Boolean)) return 'hell';
  const bekannt = gaenge[g.id] || g.enden.some((e) => (e.raum === undefined ? gaenge[e.gang] : raeume.includes(e.raum)));
  return bekannt ? 'dunkel' : null;
}
