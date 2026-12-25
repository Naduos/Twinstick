// Geschosse von Spielern und Gegnern.
// Spieler treffen nur Gegner und Gegner nur Spieler, nie das eigene Team.
import { SICHT_B, TAKT } from './werte.js';
import { abprallrichtung, inWand, kreiseTreffen } from './kollision.js';
import { imBild, imKampfbereich } from './kamera.js';
import { melde } from './systeme.js';
import { schussAnEinrichtung, wandDazwischen } from './einrichtung.js';
import { durch, verstaerkt } from './herkunft.js';
import { malGruppe, raeumeGruppenAuf, sprenge } from './folgeknall.js';
import { neueId, verletze } from './schaden.js';
import { aendereSchuss } from './verbesserungen.js';
import { dreheZu, merkeStrahl, verfolgeStrahl } from './strahl.js';
import { BLITZWEITE, friereEin, springeUeber, zuendeAn } from './wirkungen.js';

const SUCHWEITE = SICHT_B;            // so weit sieht ein verfolgendes Geschoss
const SPLITTERTEMPO = 800;
const SPLITTERWINKEL = 0.5;           // seitlicher Abstand zwischen zwei Splittern
// Dreht um den goldenen Winkel (cos und sin fest ausgerechnet). So verteilen sich beliebig viele Splitter rundum.
const GOLDEN = { c: -0.7373688780783197, s: 0.6754902942615238 };
const GANZE_RUNDE = 6.283185307179586;
const BOMBENFLUG = 0.35;              // Sekunden, die eine kleine Bombe unterwegs ist

// richtung     {x, y}, Länge 1
// tempo        Pixel pro Sekunde
// reichweite   Pixel, null = unbegrenzt (bis zum Bildschirmrand, bei Spielern 200 Pixel weiter, siehe DRAUSSEN)
// durchWaende  true, wenn ein Modifier das erlaubt. Es fliegt dann auch durch Einrichtung
// zaehltAls    als wie viele Schüsse es bei Einrichtung zählt, zum Beispiel mehr bei Raketen
// aussehen     Name des Bildes, siehe geschossbild.js
//
// Besondere Fähigkeiten, alle freiwillig und beliebig kombinierbar:
// explosion    { radius, schaden }: explodiert beim Aufprall und am Ende der Reichweite.
//              Bei Spielern verletzt das nur Gegner. Getroffene bekommen schaden und explosion.schaden
//              Dazu passt, alles freiwillig:
//                dazu       { radius, schaden }: zweite Explosion zur gleichen Zeit am selben Ort
//                gedraenge  0.15 = 15 % mehr Schaden und Feuer für jeden weiteren, den dieselbe Explosion trifft
//                zieht      0.4 = zieht die Getroffenen 40 % des Wegs zur Mitte, zähe halb so weit, Bosse nicht
//                beben      [0.4, 0.5]: danach bebt es zweimal nach, erst mit 40, dann mit 50 % Schaden
//                bomben     { anzahl, anteil }: so viele kleine Bomben fliegen rundum, jede mit diesem Anteil vom Schaden
//                           und halbem Kreis. Auch sie ziehen und beben nach, werfen aber keine neuen Bomben
//                flaeche    { dauer, nachladen }: explodiert nicht, sondern lässt eine Fläche liegen, die dauer Schritte lang
//                           Schaden macht, siehe flaechen.js. Splitter, Blitze und Bomben kommen einmal, wenn sie entsteht
// bogen        true: fliegt über jede Einrichtung, aber nicht über Gegner und Wände. Braucht reichweite
// durchschlag  durch so viele Gegner fliegt es hindurch, jeden trifft es nur einmal. Mit explosion knallt es bei jedem,
//              am selben Gegner zählt aber nur die erste voll, jede weitere 25 %
// abprallen    so oft prallt es von Wänden ab
// verfolgen    wie stark es zum Gegner in Flugrichtung lenkt: 2 ist leicht, 8 ist stark. Hat es sich ohne Treffer einmal
//              ganz herumgedreht, fliegt es geradeaus weiter, sonst könnte es endlos um einen Gegner kreisen
// brennen      { schaden, dauer }: zündet Getroffene an, bei einer Explosion alle im Kreis, siehe wirkungen.js
//              { anteil, dauer }: das Feuer macht zusammen diesen Anteil vom Schaden des Treffers. Auch Splitter, Blitze,
//              Nachbeben und kleine Bomben zünden dann mit ihrem eigenen Schaden an
// frost        { anteil, dauer }: macht Getroffene langsamer, bei einer Explosion alle im Kreis
// splitter     { anzahl, anteil }: beim Treffer fliegen so viele Splitter weiter, jeder mit diesem Anteil vom Schaden.
//              Bei einer Explosion fliegen sie rundum, auch wenn sie niemanden trifft
//              brennen und frost geben sie weiter, jeder Treffer ist ein eigener Stapel Feuer.
//              Splitter und Blitz lösen nie neue aus, sonst gäbe es Endlosketten
// blitz        { anzahl, anteil }: vom Getroffenen springt ein Blitz auf so viele andere über, mit brennen und frost
// gruppe       eine neueId(z) für alle Geschosse eines Fächers: Nur das erste macht einem Ziel vollen Schaden und Feuer,
//              jedes weitere 25 %. Gilt auch für ihre Explosionen
// strahl       halbe Breite in Pixeln: Es wird ein Strahl, der sofort alles bis zur Wand trifft, siehe strahl.js.
//              Er geht durch alle Gegner, und jeder löst explosion, splitter und blitz aus. durchschlag zählt hier nur
//              Einrichtung. Mit explosion knallt es auch am Ende. radius, reichweite und bogen gelten nicht
// gedraenge    nur mit strahl: so viel mehr Schaden und Feuer für jeden weiteren, den der Strahl trifft
// woher        von welcher Waffe es kommt und was sie verstärkt, für die Statistik, siehe herkunft.js
// grundbreite  nur mit strahl: halbe Breite ohne die Erweiterung Größe, auch für die Statistik
export function schiesse(z, angaben) {
  const schuss = { ...angaben };
  aendereSchuss(z, schuss);
  if (schuss.explosion && schuss.durchschlag > 0) schuss.gruppe ??= neueId(z);
  return fliegeLos(z, schuss);
}

function fliegeLos(z, schuss) {
  const {
    x, y, richtung, team, schaden = 0, tempo, radius = 5, reichweite = null, durchWaende = false, zaehltAls = 1, farbe = '#ffffff', von = null,
    aussehen = 'schuss', explosion = null, bogen = false, durchschlag = 0, abprallen = 0, verfolgen = 0, brennen = null,
    frost = null, splitter = null, blitz = null, gruppe = null, strahl = null, gedraenge = 0, teil = '', ueberAlle = false,
    woher = null, grundbreite = strahl,
  } = schuss;
  if (bogen && reichweite === null) throw new Error('Ein Geschoss mit bogen braucht eine reichweite');
  const g = {
    id: neueId(z), x, y, altX: x, altY: y, richtung: { x: richtung.x, y: richtung.y },
    team, schaden, tempo, radius, rest: reichweite, weit: reichweite, durchWaende, zaehltAls, farbe, von, weg: false,
    aussehen, explosion, bogen, durchschlag, abprallen, verfolgen, brennen, frost, splitter, blitz, gruppe, strahl, gedraenge, teil, ueberAlle, schon: [], gedreht: 0,
    woher, grundbreite, weiterer: false,
  };
  z.geschosse.push(g);
  return g;
}

// Nur Spieler treffen auch jemanden neben dem Bildschirm. Schützen müssen dafür erst ins Bild kommen.
const nochDa = (z, g) => (g.team === 'spieler' ? imKampfbereich(z, g) : imBild(z, g));

const zieleVon = (z, g) => (g.team === 'spieler' ? z.gegner : z.spieler);

// Fliegt es nach dem ersten Treffer weiter, gehört jeder weitere zu Durchschlag. Beim Strahl steht das schon in woher.
const herkunft = (g) => (g.weiterer ? durch(g.woher, 'durchschlag') : g.woher);

function zersplittere(z, g, schaden, ohne, rundum, woher) {
  const { anzahl, anteil } = g.splitter;
  let r = g.richtung;
  for (let i = 0; i < anzahl; i++) {
    if (rundum) r = { x: r.x * GOLDEN.c - r.y * GOLDEN.s, y: r.x * GOLDEN.s + r.y * GOLDEN.c };
    else {
      const ab = (i - (anzahl - 1) / 2) * SPLITTERWINKEL, x = g.richtung.x - g.richtung.y * ab, y = g.richtung.y + g.richtung.x * ab;
      const l = Math.sqrt(x * x + y * y);
      r = { x: x / l, y: y / l };
    }
    const s = fliegeLos(z, { x: g.x, y: g.y, richtung: r, team: g.team, schaden: schaden * anteil, tempo: SPLITTERTEMPO, radius: 4, farbe: g.farbe, von: g.von, aussehen: 'splitter', brennen: g.brennen, frost: g.frost, woher: durch(woher, 'splitter') });
    s.schon = [...ohne];
  }
}

// ziel: wen das Geschoss direkt getroffen hat, sonst null. Gibt die ids aller Getroffenen zurück
function knalle(z, g, x, y, ziel = null, woher = herkunft(g)) {
  if (!g.explosion) return [];
  const { bomben, ...explosion } = g.explosion, { radius } = explosion, schaden = Math.max(g.schaden, explosion.schaden);
  const getroffen = sprenge(z, { ...explosion, x, y, brennen: g.brennen, frost: g.frost, von: g.von, nurGegner: g.team === 'spieler', gruppe: g.gruppe, teil: g.teil, woher });
  g.x = x; g.y = y;                    // Splitter und Bomben starten nie in einer Wand
  if (bomben) streue(z, g, bomben, woher);
  if (g.splitter) zersplittere(z, g, schaden, ziel ? [ziel.id] : [], true, woher);
  if (g.blitz && getroffen.length) blitze(z, g, { x, y }, schaden, getroffen, radius + BLITZWEITE, woher);
  return getroffen;
}

// Dreht eine Richtung um 1/n eines Kreises. Kosinus und Sinus als Reihe, denn Math.cos rundet je nach Browser anders.
function drehung(n) {
  const w = 6.283185307179586 / n;
  let c = 1, s = w, a = 1, b = w;
  for (let i = 1; i < 16; i++) { a *= -(w * w) / ((2 * i - 1) * 2 * i); b *= -(w * w) / (2 * i * (2 * i + 1)); c += a; s += b; }
  return { c, s };
}

// Kleine Bomben fliegen gleichmäßig rundum über alle Gegner hinweg und landen am Rand der Explosion.
function streue(z, g, { anzahl, anteil }, woher) {
  const { bomben, dazu, radius, grundradius = radius, schaden, ...rest } = g.explosion, { c, s } = drehung(anzahl);
  const explosion = { ...rest, radius: radius / 2, grundradius: grundradius / 2, schaden: (schaden + (dazu?.schaden ?? 0)) * anteil };
  let r = g.richtung;
  for (let i = 0; i < anzahl; i++) {
    fliegeLos(z, {
      x: g.x, y: g.y, richtung: r, team: g.team, tempo: radius / BOMBENFLUG, radius: 6, reichweite: radius, bogen: true, ueberAlle: true,
      farbe: g.farbe, von: g.von, aussehen: 'bombe', explosion, brennen: g.brennen, frost: g.frost, gruppe: g.gruppe, teil: `${g.teil}s${i}`,
      woher: durch(woher, 'streubombe'),
    });
    r = { x: r.x * c - r.y * s, y: r.x * s + r.y * c };
  }
}

function blitze(z, g, ort, schaden, ohne, weite, woher) {
  springeUeber(z, ort, { ziele: zieleVon(z, g), anzahl: g.blitz.anzahl, schaden: schaden * g.blitz.anteil, von: g.von, ohne, weite, brennen: g.brennen, frost: g.frost, woher });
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
  const woher = herkunft(g);
  if (g.durchschlag > 0) { g.durchschlag--; g.schon.push(ziel.id); g.gedreht = 0; g.weiterer = true; }
  else g.weg = true;
  // Steckt der Schaden ganz in der Explosion, zählt erst sie als Treffer.
  const mal = g.schaden > 0 || !g.explosion ? malGruppe(z, g.gruppe, g.teil, ziel) * (g.staerker ?? 1) : 1;
  const zaehlt = verletze(z, ziel, g.schaden * mal, g.von, woher) || ziel.team === 'gegner';   // ein geschützter Spieler fängt kein Feuer
  if (g.frost && zaehlt) friereEin(z, ziel, g.frost);
  const imKnall = knalle(z, g, g.x, g.y, ziel, woher);      // sie zündet selbst an, festes Feuer gäbe sonst zwei Stapel
  if (g.brennen && zaehlt && (g.brennen.anteil || !imKnall.includes(ziel.id))) zuendeAn(z, ziel, g.brennen, g.von, mal, g.schaden * mal, woher);
  if (g.explosion) return;
  if (g.splitter) zersplittere(z, g, g.schaden, [ziel.id], false, woher);
  if (g.blitz) blitze(z, g, { x: ziel.x, y: ziel.y }, g.schaden, [ziel.id], BLITZWEITE, woher);
}

// Wen es in diesem Schritt überhaupt erreichen kann. LUFT, weil ein Treffer jemanden verschieben kann.
const LUFT = 100;
function inReichweite(z, g, weg) {
  const da = [];
  for (const o of zieleVon(z, g)) {
    const r = weg + g.radius + o.radius + LUFT;
    if (Math.abs(o.x - g.x) < r && Math.abs(o.y - g.y) < r) da.push(o);
  }
  return da;
}

function pruefe(z, g, vorher, ziele) {
  if (!nochDa(z, g)) { g.weg = true; return; }
  if (!g.durchWaende) {
    if (inWand(z, g.x, g.y, g.radius)) { trifftWand(z, g, vorher); return; }
    if (!g.bogen && schussAnEinrichtung(z, g)) { stoppe(z, g, vorher); return; }
  }
  if (g.ueberAlle) return;
  for (const o of ziele) {             // zuerst der Abstand: Das läuft für jedes Stück jedes Geschosses
    if (!kreiseTreffen(g, o) || o.tot || g.schon.includes(o.id)) continue;
    trifftZiel(z, g, o);
    return;
  }
}

// Lenkt zu dem Ziel, das am genauesten in Flugrichtung liegt und nicht hinter einer Wand steht.
// Nicht zum nächsten: Sonst zieht ein naher Gegner am Rand die Schüsse von dem weg, auf den man zielt.
function sucheZiel(z, g) {
  const da = [];
  for (const o of zieleVon(z, g)) {
    if (o.tot || g.schon.includes(o.id)) continue;
    const dx = o.x - g.x, dy = o.y - g.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1 || d > SUCHWEITE) continue;
    const genau = (dx * g.richtung.x + dy * g.richtung.y) / d;       // 1 = genau voraus, 0 = seitlich
    if (genau > 0) da.push({ genau, ziel: o });
  }
  da.sort((a, b) => b.genau - a.genau);              // der Blick auf die Wände kostet am meisten, darum vom besten an
  return da.find(({ ziel }) => g.durchWaende || !wandDazwischen(z, g, ziel))?.ziel ?? null;
}

// Alle Treffer eines Strahls auf einmal. Erst steht der ganze Weg fest, dann kommt der Schaden:
// So löst auch jemand noch seine Explosion aus, den schon die Explosion vor ihm zerstört hat.
function strahle(z, g) {
  g.weg = true;
  const weg = verfolgeStrahl(z, g, { ziele: zieleVon(z, g), suche: () => sucheZiel(z, g), nochDa: (o) => nochDa(z, o) });
  merkeStrahl(z, g, weg);
  if (g.explosion) g.gruppe ??= neueId(z);        // mehrere Explosionen am selben Ziel: nur die erste zählt voll
  const staerker = 1 + g.gedraenge * Math.max(0, weg.treffer.length - 1);
  const verstaerker = verstaerkt(g.woher, 'gedraenge', staerker);
  weg.treffer.forEach(({ ziel, richtung, durchDing, aussen }, i) => {
    let woher = i ? durch(verstaerker, 'strahl') : verstaerker;            // ein Schuss wäre beim Ersten stecken geblieben
    if (durchDing) woher = durch(woher, 'durchschlag');
    if (aussen) woher = durch(woher, 'groesse');
    trifftZiel(z, { ...g, x: ziel.x, y: ziel.y, richtung, durchschlag: 0, staerker, woher }, ziel);
  });
  if (weg.treffer.length) g.woher = durch(g.woher, 'strahl');
  if (weg.ende) stoppe(z, g, weg.ende);
}

export function bewegeGeschosse(z) {
  for (const g of z.geschosse) {
    if (g.strahl) { strahle(z, g); continue; }
    let weg = g.tempo * TAKT;
    if (g.rest !== null) weg = Math.min(weg, g.rest);
    // In kleinen Stücken, damit schnelle Geschosse nichts überspringen.
    const teile = Math.max(1, Math.ceil(weg / Math.max(2, g.radius)));
    const ziel = g.verfolgen > 0 && g.gedreht < GANZE_RUNDE && sucheZiel(z, g);
    if (ziel) {
      const { x, y } = g.richtung;
      dreheZu(g, ziel, Math.min(1, g.verfolgen * TAKT));
      g.gedreht += Math.sqrt((g.richtung.x - x) ** 2 + (g.richtung.y - y) ** 2);
    }
    let ziele = inReichweite(z, g, weg), alle = zieleVon(z, g).length;
    pruefe(z, g, { x: g.x, y: g.y }, ziele);
    for (let i = 0; i < teile && !g.weg; i++) {
      const vorher = { x: g.x, y: g.y };
      g.x += (g.richtung.x * weg) / teile;
      g.y += (g.richtung.y * weg) / teile;
      if (zieleVon(z, g).length !== alle) { ziele = inReichweite(z, g, weg); alle = zieleVon(z, g).length; }       // ein Treffer kann neue Gegner rufen
      pruefe(z, g, vorher, ziele);
    }
    if (g.rest !== null && !g.weg) {
      g.rest -= weg;
      if (g.rest <= 0) { g.weg = true; knalle(z, g, g.x, g.y); }
    }
  }
  z.geschosse = z.geschosse.filter((g) => !g.weg);
  raeumeGruppenAuf(z);
}
