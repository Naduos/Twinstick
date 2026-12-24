// Geschosse von Spielern und Gegnern.
// Spieler treffen nur Gegner und Gegner nur Spieler, nie das eigene Team.
import { SICHT_B, SICHT_H, TAKT } from './werte.js';
import { abprallrichtung, inWand, kreiseTreffen } from './kollision.js';
import { melde } from './systeme.js';
import { explodiere, schussAnEinrichtung, wandDazwischen } from './einrichtung.js';
import { neueId, verletze } from './schaden.js';
import { aendereSchuss } from './verbesserungen.js';
import { zuendeAn } from './wirkungen.js';

const SUCHWEITE = 450;                // so weit sieht ein verfolgendes Geschoss

// richtung     {x, y}, Länge 1
// tempo        Pixel pro Sekunde
// reichweite   Pixel, null = unbegrenzt (aber nie über den Bildschirmrand hinaus)
// durchWaende  true, wenn ein Modifier das erlaubt. Es fliegt dann auch durch Einrichtung
// zaehltAls    als wie viele Schüsse es bei Einrichtung zählt, zum Beispiel mehr bei Raketen
// aussehen     Name des Bildes, siehe geschossbild.js
//
// Besondere Fähigkeiten, alle freiwillig und beliebig kombinierbar:
// explosion    { radius, schaden }: explodiert beim Aufprall und am Ende der Reichweite.
//              Bei Spielern verletzt das nur Gegner. Getroffene bekommen schaden und explosion.schaden
// bogen        true: fliegt über jede Einrichtung, aber nicht über Gegner und Wände. Braucht reichweite
// durchschlag  durch so viele Gegner fliegt es hindurch, jeden trifft es nur einmal
// abprallen    so oft prallt es von Wänden ab
// verfolgen    wie stark es zum nächsten Gegner lenkt: 2 ist leicht, 8 ist stark
// brennen      { schaden, dauer }: zündet Getroffene an, bei einer Explosion alle im Kreis, siehe wirkungen.js
export function schiesse(z, angaben) {
  const schuss = { ...angaben };
  aendereSchuss(z, schuss);
  const {
    x, y, richtung, team, schaden = 0, tempo, radius = 5, reichweite = null, durchWaende = false, zaehltAls = 1, farbe = '#ffffff', von = null,
    aussehen = 'schuss', explosion = null, bogen = false, durchschlag = 0, abprallen = 0, verfolgen = 0, brennen = null,
  } = schuss;
  if (bogen && reichweite === null) throw new Error('Ein Geschoss mit bogen braucht eine reichweite');
  const g = {
    id: neueId(z), x, y, altX: x, altY: y, richtung: { x: richtung.x, y: richtung.y },
    team, schaden, tempo, radius, rest: reichweite, weit: reichweite, durchWaende, zaehltAls, farbe, von, weg: false,
    aussehen, explosion, bogen, durchschlag, abprallen, verfolgen, brennen, schon: [],
  };
  z.geschosse.push(g);
  return g;
}

const imBild = (z, g) =>
  Math.abs(g.x - z.kamera.x) <= SICHT_B / 2 && Math.abs(g.y - z.kamera.y) <= SICHT_H / 2;

const zieleVon = (z, g) => (g.team === 'spieler' ? z.gegner : z.spieler);

function knalle(z, g, x, y) {
  if (g.explosion) explodiere(z, { x, y, ...g.explosion, brennen: g.brennen, von: g.von, nurGegner: g.team === 'spieler' });
}

// vorher: die letzte freie Stelle, damit nichts in der Wand explodiert oder von innen abprallt.
function trifftWand(z, g, vorher) {
  if (g.abprallen > 0) {
    g.abprallen--;
    g.richtung = abprallrichtung(z, g.x, g.y, g.radius, g.richtung);
    g.x = vorher.x; g.y = vorher.y;
    g.schon = [];
    return;
  }
  stoppe(z, g, vorher);
}

function stoppe(z, g, vorher) {
  g.weg = true;
  melde(z, 'geschossAnWand', { geschoss: g });
  knalle(z, g, vorher.x, vorher.y);
}

function trifftZiel(z, g, ziel) {
  if (g.durchschlag > 0) { g.durchschlag--; g.schon.push(ziel.id); }
  else g.weg = true;
  const zaehlt = verletze(z, ziel, g.schaden, g.von) || ziel.team === 'gegner';   // ein geschützter Spieler fängt kein Feuer
  if (g.brennen && zaehlt) zuendeAn(z, ziel, g.brennen, g.von);
  knalle(z, g, g.x, g.y);
}

function pruefe(z, g, vorher) {
  if (!imBild(z, g)) { g.weg = true; return; }
  if (!g.durchWaende) {
    if (inWand(z, g.x, g.y, g.radius)) { trifftWand(z, g, vorher); return; }
    if (!g.bogen && schussAnEinrichtung(z, g)) { stoppe(z, g, vorher); return; }
  }
  const ziel = zieleVon(z, g).find((o) => !o.tot && !g.schon.includes(o.id) && kreiseTreffen(g, o));
  if (ziel) trifftZiel(z, g, ziel);
}

// Lenkt zum nächsten Ziel, das vor dem Geschoss liegt und nicht hinter einer Wand steht.
function lenke(z, g) {
  let best = null;
  for (const o of zieleVon(z, g)) {
    if (o.tot || g.schon.includes(o.id)) continue;
    const dx = o.x - g.x, dy = o.y - g.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1 || d > SUCHWEITE || dx * g.richtung.x + dy * g.richtung.y <= 0 || (best && d >= best.d)) continue;
    if (!g.durchWaende && wandDazwischen(z, g, o)) continue;
    best = { d, x: dx / d, y: dy / d };
  }
  if (!best) return;
  const f = Math.min(1, g.verfolgen * TAKT), x = g.richtung.x + (best.x - g.richtung.x) * f, y = g.richtung.y + (best.y - g.richtung.y) * f;
  const l = Math.sqrt(x * x + y * y);
  g.richtung = { x: x / l, y: y / l };
}

export function bewegeGeschosse(z) {
  for (const g of z.geschosse) {
    let weg = g.tempo * TAKT;
    if (g.rest !== null) weg = Math.min(weg, g.rest);
    // In kleinen Stücken, damit schnelle Geschosse nichts überspringen.
    const teile = Math.max(1, Math.ceil(weg / Math.max(2, g.radius)));
    if (g.verfolgen > 0) lenke(z, g);
    pruefe(z, g, { x: g.x, y: g.y });
    for (let i = 0; i < teile && !g.weg; i++) {
      const vorher = { x: g.x, y: g.y };
      g.x += (g.richtung.x * weg) / teile;
      g.y += (g.richtung.y * weg) / teile;
      pruefe(z, g, vorher);
    }
    if (g.rest !== null && !g.weg) {
      g.rest -= weg;
      if (g.rest <= 0) { g.weg = true; knalle(z, g, g.x, g.y); }
    }
  }
  z.geschosse = z.geschosse.filter((g) => !g.weg);
}
