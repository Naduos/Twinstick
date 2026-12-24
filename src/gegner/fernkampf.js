// Was alle Fernkämpfer gemeinsam haben: heranfahren, Abstand halten, zurückweichen, zielen, schießen.
// Jede Art hat eine eigene Datei und ruft fernkaempfer({...}) mit diesen Werten auf (60 Schritte = eine Sekunde):
//   weite      bis auf diese Entfernung kommt er heran
//   zuNah      ist ein Spieler näher, weicht er zurück
//   zielen     so lange zielt er, dabei steht er still
//   fest       so viele Schritte vor dem Schuss dreht er sich nicht mehr mit: Zeit zum Ausweichen
//   schuesse   Schüsse hintereinander, takt = Schritte dazwischen
//   faecher    seitliche Abweichung jedes Geschosses, [0] = nur geradeaus
//   pause      Schritte bis zum nächsten Zielen
//   tempo      Pixel pro Sekunde, wucht = Schaden mal so viel, dicke = Radius des Geschosses
//   waffe(r)   Teile für das Pixelbild, linie: true zeigt eine Ziellinie
import { schiesse } from '../kern/geschosse.js';
import { zufallGanz } from '../kern/zufall.js';
import { gegnerArt } from '../kern/gegner/arten.js';
import { FERNKAMPF } from './staerken.js';
import { aufBildschirm, fahre, jage, wechsle } from '../kern/gegner/verhalten.js';
import { abstand, richtung, schussFrei, wegFrei } from '../kern/gegner/wegsuche.js';
import { maleFernkaempfer } from './fernbild.js';

const VORAUS = 50;         // so viele Pixel freier Weg gehören zum Zurückweichen
const INNEN = 40;          // so weit bleibt er vom Bildschirmrand weg, sonst verschwinden seine Schüsse
const SEITEN = [[1, 0], [0.7, 0.7], [0.7, -0.7], [0, 1], [0, -1]];   // gerade zurück, schräg, seitlich

function weiche(z, g, ziel) {
  const r = richtung(ziel, g);
  for (const [vor, quer] of SEITEN) {
    const weg = { x: r.x * vor - r.y * quer, y: r.y * vor + r.x * quer };
    const dort = { x: g.x + weg.x * VORAUS, y: g.y + weg.y * VORAUS };
    if (!aufBildschirm(z, dort, INNEN) || !wegFrei(z, g, dort, g.radius)) continue;
    fahre(z, g, weg, g.tempo);
    return;
  }
}

function feuere(z, g, a) {
  for (const ab of a.faecher) {
    const x = g.blick.x - g.blick.y * ab, y = g.blick.y + g.blick.x * ab;
    const l = Math.sqrt(x * x + y * y);
    schiesse(z, {
      x: g.x + g.blick.x * g.radius, y: g.y + g.blick.y * g.radius,
      richtung: { x: x / l, y: y / l },
      team: 'gegner', schaden: g.schaden * a.wucht, tempo: a.tempo, radius: a.dicke, farbe: '#ff4d5e', von: g.id,
    });
  }
}

function bewege(z, g, lage, a) {
  const drin = aufBildschirm(z, g, INNEN);
  if (!drin || !lage.frei || lage.weit > a.weite) jage(z, g, lage);
  else {
    g.blick = richtung(g, lage.ziel);
    if (z.schritt >= g.bis) {
      g.opfer = lage.ziel.id;
      wechsle(z, g, 'zielen', a.zielen);
    } else if (lage.weit < a.zuNah) weiche(z, g, lage.ziel);
  }
}

export function fernkaempfer(werte) {
  const a = { schuesse: 1, takt: 0, faecher: [0], wucht: 1, dicke: 5, linie: false, ...werte };
  // Etwas Zufall, damit eine Gruppe nicht im Gleichtakt schießt.
  const warte = (z, g, pause) => wechsle(z, g, 'bewegen', pause + zufallGanz(z.zufall, 0, 20));
  gegnerArt({
    name: a.name,
    staerken: FERNKAMPF,
    neu(z, g) { g.opfer = null; g.nochSchuesse = 0; wechsle(z, g, 'bewegen'); },
    handle(z, g, lage) {
      if (g.zustand === 'bewegen') { bewege(z, g, lage, a); return; }
      const opfer = lage.spieler.find((s) => s.id === g.opfer);
      if (!opfer) { warte(z, g, 0); return; }                     // tot: neues Ziel suchen
      // Mitdrehen, solange er den Spieler sieht. Kurz vor dem Schuss bleibt die Richtung fest.
      const dreht = g.zustand === 'zielen' ? z.schritt < g.bis - a.fest : z.schritt >= g.bis;
      if (dreht && abstand(g, opfer) > 1 && schussFrei(z, g, opfer, a.dicke)) g.blick = richtung(g, opfer);
      if (z.schritt < g.bis) return;
      if (g.zustand === 'zielen') g.nochSchuesse = a.schuesse;
      feuere(z, g, a);
      g.nochSchuesse--;
      if (g.nochSchuesse > 0) wechsle(z, g, 'feuern', a.takt);
      else warte(z, g, a.pause);
    },
    malePixel(ctx, z, g, x, y) { maleFernkaempfer(ctx, z, g, x, y, a); },
  });
}
