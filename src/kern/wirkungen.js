// Wirkungen, die eine Weile anhalten: Brennen und Schilde. Rechnet der Kern selbst, einmal pro Schritt.
import { entferneSchild, verletze } from './schaden.js';

export const BRENNTAKT = 30;          // alle halbe Sekunde ein kleiner Schaden

// Zündet ein Ziel an. schaden: pro Sekunde, dauer: in Schritten.
// Brennt es schon, zählt der stärkere Schaden und die längere Zeit.
export function zuendeAn(z, ziel, { schaden, dauer }, von = null) {
  if (ziel.tot) return;
  const alt = ziel.brennt;
  ziel.brennt = {
    schaden: Math.max(schaden, alt?.schaden ?? 0), bis: Math.max(z.schritt + dauer, alt?.bis ?? 0),
    naechster: alt?.naechster ?? z.schritt + BRENNTAKT, von,
  };
}

export function rechneBrennen(z) {
  for (const o of [...z.spieler, ...z.gegner]) {
    const b = o.brennt;
    if (!b) continue;
    if (!o.tot && z.schritt >= b.naechster) {
      b.naechster += BRENNTAKT;
      verletze(z, o, (b.schaden * BRENNTAKT) / 60, b.von);
    }
    if (o.tot || z.schritt >= b.bis) o.brennt = null;
  }
}

export function rechneSchilde(z) {
  for (const o of [...z.spieler, ...z.gegner]) if (o.schild && (o.tot || z.schritt >= o.schild.bis)) entferneSchild(z, o);
}
