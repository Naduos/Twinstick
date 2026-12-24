// Geschosse von Spielern und Gegnern.
// Spieler treffen nur Gegner und Gegner nur Spieler, nie das eigene Team.
import { SICHT_B, SICHT_H, TAKT } from './werte.js';
import { inWand, kreiseTreffen } from './kollision.js';
import { melde } from './systeme.js';
import { schussAnEinrichtung } from './einrichtung.js';
import { neueId, verletze } from './schaden.js';

// richtung     {x, y}, Länge 1
// tempo        Pixel pro Sekunde
// reichweite   Pixel, null = unbegrenzt (aber nie über den Bildschirmrand hinaus)
// durchWaende  true, wenn ein Modifier das erlaubt. Es fliegt dann auch durch Einrichtung
// zaehltAls    als wie viele Schüsse es bei Einrichtung zählt, zum Beispiel mehr bei Raketen
export function schiesse(z, { x, y, richtung, team, schaden, tempo, radius = 5, reichweite = null, durchWaende = false, zaehltAls = 1, farbe = '#ffffff', von = null }) {
  const g = {
    id: neueId(z), x, y, altX: x, altY: y, richtung: { x: richtung.x, y: richtung.y },
    team, schaden, tempo, radius, rest: reichweite, durchWaende, zaehltAls, farbe, von, weg: false,
  };
  z.geschosse.push(g);
  return g;
}

const imBild = (z, g) =>
  Math.abs(g.x - z.kamera.x) <= SICHT_B / 2 && Math.abs(g.y - z.kamera.y) <= SICHT_H / 2;

function pruefe(z, g, ziele) {
  if (!imBild(z, g)) { g.weg = true; return; }
  if (!g.durchWaende && (inWand(z, g.x, g.y, g.radius) || schussAnEinrichtung(z, g))) {
    g.weg = true;
    melde(z, 'geschossAnWand', { geschoss: g });
    return;
  }
  const ziel = ziele.find((o) => !o.tot && kreiseTreffen(g, o));
  if (ziel) {
    g.weg = true;
    verletze(z, ziel, g.schaden, g.von);
  }
}

export function bewegeGeschosse(z) {
  for (const g of z.geschosse) {
    const ziele = g.team === 'spieler' ? z.gegner : z.spieler;
    let weg = g.tempo * TAKT;
    if (g.rest !== null) weg = Math.min(weg, g.rest);
    // In kleinen Stücken, damit schnelle Geschosse nichts überspringen.
    const teile = Math.max(1, Math.ceil(weg / Math.max(2, g.radius)));
    pruefe(z, g, ziele);
    for (let i = 0; i < teile && !g.weg; i++) {
      g.x += (g.richtung.x * weg) / teile;
      g.y += (g.richtung.y * weg) / teile;
      pruefe(z, g, ziele);
    }
    if (g.rest !== null && !g.weg) {
      g.rest -= weg;
      if (g.rest <= 0) g.weg = true;
    }
  }
  z.geschosse = z.geschosse.filter((g) => !g.weg);
}
