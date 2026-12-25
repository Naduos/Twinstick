// Geschosse von Spielern und Gegnern.
// Spieler treffen nur Gegner und Gegner nur Spieler, nie das eigene Team.
import { SICHT_B, SICHT_H, TAKT } from './werte.js';
import { abprallrichtung, inWand, kreiseTreffen } from './kollision.js';
import { melde } from './systeme.js';
import { explodiere, schussAnEinrichtung, wandDazwischen } from './einrichtung.js';
import { neueId, verletze } from './schaden.js';
import { aendereSchuss } from './verbesserungen.js';
import { dreheZu, merkeStrahl, verfolgeStrahl } from './strahl.js';
import { BLITZWEITE, friereEin, springeUeber, zuendeAn } from './wirkungen.js';

const SUCHWEITE = SICHT_B;            // so weit sieht ein verfolgendes Geschoss
const NOCH_EIN_TREFFER = 0.25;        // so viel Schaden macht jedes weitere Geschoss einer gruppe am selben Ziel
const SPLITTERTEMPO = 800;
const SPLITTERWINKEL = 0.5;           // seitlicher Abstand zwischen zwei Splittern
// Dreht um den goldenen Winkel (cos und sin fest ausgerechnet). So verteilen sich beliebig viele Splitter rundum.
const GOLDEN = { c: -0.7373688780783197, s: 0.6754902942615238 };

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
// verfolgen    wie stark es zum Gegner in Flugrichtung lenkt: 2 ist leicht, 8 ist stark
// brennen      { schaden, dauer }: zündet Getroffene an, bei einer Explosion alle im Kreis, siehe wirkungen.js
// frost        { anteil, dauer }: macht Getroffene langsamer, bei einer Explosion alle im Kreis
// splitter     { anzahl, anteil }: beim Treffer fliegen so viele Splitter weiter, jeder mit diesem Anteil vom Schaden.
//              Bei einer Explosion fliegen sie rundum, auch wenn sie niemanden trifft
//              brennen und frost geben sie voll weiter, jeder Treffer ist ein eigener Stapel Feuer.
//              Splitter und Blitz lösen nie neue aus, sonst gäbe es Endlosketten
// blitz        { anzahl, anteil }: vom Getroffenen springt ein Blitz auf so viele andere über, mit brennen und frost
// gruppe       eine neueId(z) für alle Geschosse eines Fächers: Nur das erste macht einem Ziel vollen Schaden und Feuer,
//              jedes weitere 25 %. Gilt auch für ihre Explosionen
// strahl       halbe Breite in Pixeln: Es wird ein Strahl, der sofort alles bis zur Wand trifft, siehe strahl.js.
//              Er geht durch alle Gegner, und jeder löst explosion, splitter und blitz aus. durchschlag zählt hier nur
//              Einrichtung. Mit explosion knallt es auch am Ende. radius, reichweite und bogen gelten nicht
export function schiesse(z, angaben) {
  const schuss = { ...angaben };
  aendereSchuss(z, schuss);
  return fliegeLos(z, schuss);
}

function fliegeLos(z, schuss) {
  const {
    x, y, richtung, team, schaden = 0, tempo, radius = 5, reichweite = null, durchWaende = false, zaehltAls = 1, farbe = '#ffffff', von = null,
    aussehen = 'schuss', explosion = null, bogen = false, durchschlag = 0, abprallen = 0, verfolgen = 0, brennen = null,
    frost = null, splitter = null, blitz = null, gruppe = null, strahl = null,
  } = schuss;
  if (bogen && reichweite === null) throw new Error('Ein Geschoss mit bogen braucht eine reichweite');
  const g = {
    id: neueId(z), x, y, altX: x, altY: y, richtung: { x: richtung.x, y: richtung.y },
    team, schaden, tempo, radius, rest: reichweite, weit: reichweite, durchWaende, zaehltAls, farbe, von, weg: false,
    aussehen, explosion, bogen, durchschlag, abprallen, verfolgen, brennen, frost, splitter, blitz, gruppe, strahl, schon: [],
  };
  z.geschosse.push(g);
  return g;
}

const imBild = (z, g) =>
  Math.abs(g.x - z.kamera.x) <= SICHT_B / 2 && Math.abs(g.y - z.kamera.y) <= SICHT_H / 2;

const zieleVon = (z, g) => (g.team === 'spieler' ? z.gegner : z.spieler);

// Hat schon ein anderes Geschoss derselben Gruppe dieses Ziel getroffen? Merkt sich den Treffer.
function malGruppe(z, gruppe, ziel) {
  if (gruppe === null) return 1;
  let eintrag = z.treffgruppen.find((e) => e.gruppe === gruppe);
  if (!eintrag) z.treffgruppen.push(eintrag = { gruppe, getroffen: [] });
  if (eintrag.getroffen.includes(ziel.id)) return NOCH_EIN_TREFFER;
  eintrag.getroffen.push(ziel.id);
  return 1;
}

function zersplittere(z, g, schaden, ohne, rundum) {
  const { anzahl, anteil } = g.splitter;
  let r = g.richtung;
  for (let i = 0; i < anzahl; i++) {
    if (rundum) r = { x: r.x * GOLDEN.c - r.y * GOLDEN.s, y: r.x * GOLDEN.s + r.y * GOLDEN.c };
    else {
      const ab = (i - (anzahl - 1) / 2) * SPLITTERWINKEL, x = g.richtung.x - g.richtung.y * ab, y = g.richtung.y + g.richtung.x * ab;
      const l = Math.sqrt(x * x + y * y);
      r = { x: x / l, y: y / l };
    }
    const s = fliegeLos(z, { x: g.x, y: g.y, richtung: r, team: g.team, schaden: schaden * anteil, tempo: SPLITTERTEMPO, radius: 4, farbe: g.farbe, von: g.von, aussehen: 'splitter', brennen: g.brennen, frost: g.frost });
    s.schon = [...ohne];
  }
}

// ziel: wen das Geschoss direkt getroffen hat, sonst null. Gibt die ids aller Getroffenen zurück
function knalle(z, g, x, y, ziel = null) {
  if (!g.explosion) return [];
  const { radius, schaden } = g.explosion;
  const getroffen = explodiere(z, {
    x, y, radius, schaden, brennen: g.brennen, frost: g.frost, von: g.von, nurGegner: g.team === 'spieler', mal: (o) => malGruppe(z, g.gruppe, o),
  }).map((o) => o.id);
  g.x = x; g.y = y;                    // Splitter starten nie in einer Wand
  if (g.splitter) zersplittere(z, g, schaden, ziel ? [ziel.id] : [], true);
  if (g.blitz && getroffen.length) blitze(z, g, { x, y }, schaden, getroffen, radius + BLITZWEITE);
  return getroffen;
}

function blitze(z, g, ort, schaden, ohne, weite) {
  springeUeber(z, ort, { ziele: zieleVon(z, g), anzahl: g.blitz.anzahl, schaden: schaden * g.blitz.anteil, von: g.von, ohne, weite, brennen: g.brennen, frost: g.frost });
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
  // Steckt der Schaden ganz in der Explosion, zählt erst sie als Treffer.
  const mal = g.schaden > 0 || !g.explosion ? malGruppe(z, g.gruppe, ziel) : 1;
  const zaehlt = verletze(z, ziel, g.schaden * mal, g.von) || ziel.team === 'gegner';   // ein geschützter Spieler fängt kein Feuer
  if (g.frost && zaehlt) friereEin(z, ziel, g.frost);
  const imKnall = knalle(z, g, g.x, g.y, ziel);      // die Explosion zündet selbst an, sonst gäbe ein Treffer zwei Stapel
  if (g.brennen && zaehlt && !imKnall.includes(ziel.id)) zuendeAn(z, ziel, g.brennen, g.von, mal);
  if (g.explosion) return;
  if (g.splitter) zersplittere(z, g, g.schaden, [ziel.id], false);
  if (g.blitz) blitze(z, g, { x: ziel.x, y: ziel.y }, g.schaden, [ziel.id], BLITZWEITE);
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

// Lenkt zu dem Ziel, das am genauesten in Flugrichtung liegt und nicht hinter einer Wand steht.
// Nicht zum nächsten: Sonst zieht ein naher Gegner am Rand die Schüsse von dem weg, auf den man zielt.
function sucheZiel(z, g) {
  let best = null;
  for (const o of zieleVon(z, g)) {
    if (o.tot || g.schon.includes(o.id)) continue;
    const dx = o.x - g.x, dy = o.y - g.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1 || d > SUCHWEITE) continue;
    const genau = (dx * g.richtung.x + dy * g.richtung.y) / d;       // 1 = genau voraus, 0 = seitlich
    if (genau <= 0 || (best && genau <= best.genau)) continue;
    if (!g.durchWaende && wandDazwischen(z, g, o)) continue;
    best = { genau, ziel: o };
  }
  return best?.ziel ?? null;
}

// Alle Treffer eines Strahls auf einmal. Erst steht der ganze Weg fest, dann kommt der Schaden:
// So löst auch jemand noch seine Explosion aus, den schon die Explosion vor ihm zerstört hat.
function strahle(z, g) {
  g.weg = true;
  const weg = verfolgeStrahl(z, g, { ziele: zieleVon(z, g), suche: () => sucheZiel(z, g), imBild: (o) => imBild(z, o) });
  merkeStrahl(z, g, weg);
  if (g.explosion) g.gruppe ??= neueId(z);        // mehrere Explosionen am selben Ziel: nur die erste zählt voll
  for (const { ziel, richtung } of weg.treffer) trifftZiel(z, { ...g, x: ziel.x, y: ziel.y, richtung, durchschlag: 0 }, ziel);
  if (weg.ende) stoppe(z, g, weg.ende);
}

export function bewegeGeschosse(z) {
  for (const g of z.geschosse) {
    if (g.strahl) { strahle(z, g); continue; }
    let weg = g.tempo * TAKT;
    if (g.rest !== null) weg = Math.min(weg, g.rest);
    // In kleinen Stücken, damit schnelle Geschosse nichts überspringen.
    const teile = Math.max(1, Math.ceil(weg / Math.max(2, g.radius)));
    const ziel = g.verfolgen > 0 && sucheZiel(z, g);
    if (ziel) dreheZu(g, ziel, Math.min(1, g.verfolgen * TAKT));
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
  if (z.treffgruppen.length) z.treffgruppen = z.treffgruppen.filter((e) => z.geschosse.some((g) => g.gruppe === e.gruppe));
}
