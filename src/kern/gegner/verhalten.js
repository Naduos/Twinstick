// Was alle Gegner gemeinsam haben: aufwachen, Ziel suchen, hinfahren, Abstand halten.
import { SICHT_B, SICHT_H, TAKT } from '../werte.js';
import { gebieteBei } from '../gebiete.js';
import { imKampfbereich } from '../kamera.js';
import { bewegeKreis } from '../kollision.js';
import { lebende } from '../schaden.js';
import { tempofaktor } from '../wirkungen.js';
import { abstand, wegFrei, merkeZiele, richtung, wegZumSpieler } from './wegsuche.js';
import { artVon } from './arten.js';

// rand: so viele Pixel muss er mindestens vom Bildschirmrand weg sein
export const aufBildschirm = (z, g, rand = 0) =>
  Math.abs(g.x - z.kamera.x) < SICHT_B / 2 - rand && Math.abs(g.y - z.kamera.y) < SICHT_H / 2 - rand;

// Bewegt einen Gegner, er gleitet dabei an Wänden entlang. Gibt true zurück, wenn er eine berührt.
// Mit Frost ist er langsamer. Das gilt nur fürs Fahren, nicht für seine Schüsse.
export function fahre(z, g, r, tempo) {
  const weg = tempo * tempofaktor(z, g) * TAKT;
  return bewegeKreis(z, g, r.x * weg, r.y * weg);
}

// Fährt zum Ziel: geradeaus, wenn der Weg frei ist, sonst um die Wände herum.
export function jage(z, g, lage) {
  g.blick = lage.frei ? richtung(g, lage.ziel) : wegZumSpieler(z, g) ?? richtung(g, lage.ziel);
  fahre(z, g, g.blick, g.tempo);
}

export function wechsle(z, g, zustand, dauer = 0) {
  g.zustand = zustand;
  g.bis = z.schritt + dauer;
}

// Gegner schieben sich auseinander, damit sie nicht alle aufeinander stehen.
function halteAbstand(z, liste) {
  for (let i = 0; i < liste.length; i++) {
    for (let j = i + 1; j < liste.length; j++) {
      const a = liste[i], b = liste[j];
      const min = a.radius + b.radius + 4;
      if (Math.abs(a.x - b.x) >= min || Math.abs(a.y - b.y) >= min) continue;
      const d = abstand(a, b);
      if (d >= min) continue;
      const r = richtung(a, b), weg = Math.min(2, (min - d) / 2);
      bewegeKreis(z, a, -r.x * weg, -r.y * weg);
      bewegeKreis(z, b, r.x * weg, r.y * weg);
    }
  }
}

const DANEBEN = 60;       // so knapp neben einem Gebiet gehört ein Spieler noch dazu, etwa in einer Tür

// Wer im Bild ist, wacht auf. Knapp daneben nur, wenn ein Spieler in seinem Gebiet ist. Ein Treffer weckt immer.
function weckeAuf(z, meine, spieler) {
  let hier = null;
  for (const g of meine) {
    if (g.wach) continue;
    if (aufBildschirm(z, g) || g.leben < g.maxLeben) { g.wach = true; continue; }
    if (!imKampfbereich(z, g)) continue;
    hier ??= new Set(spieler.flatMap((s) => gebieteBei(z.welt, s, DANEBEN)));
    if (gebieteBei(z.welt, g).some((r) => hier.has(r))) g.wach = true;
  }
}

export function bewegeGegner(z) {
  const spieler = lebende(z.spieler);
  const meine = z.gegner.filter((g) => artVon(g) && !g.tot);
  if (spieler.length) weckeAuf(z, meine, spieler);
  const wach = meine.filter((g) => g.wach);
  if (!spieler.length || !wach.length) return;
  merkeZiele(z, spieler);
  for (const g of wach) {
    if (g.tot) continue;
    const da = lebende(spieler);
    if (!da.length) break;
    const ziel = da.reduce((a, b) => (abstand(g, b) < abstand(g, a) ? b : a));
    if ((z.schritt + g.id) % 6 === 0) g.frei = wegFrei(z, g, ziel, g.radius);
    // lage: nächster lebender Spieler, Abstand der Mittelpunkte, gerader Weg frei?
    artVon(g).handle(z, g, { ziel, weit: abstand(g, ziel), frei: g.frei, spieler: da });
  }
  halteAbstand(z, wach);
}
