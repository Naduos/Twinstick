// Was alle Schützen dieses Bioms gemeinsam haben: heranfahren, Abstand halten, zurückweichen, zielen, schießen.
//   weite, zuNah   bis auf weite kommt er heran, näher als zuNah weicht er zurück
//   zielen, fest   Schritte zum Zielen, fest davon dreht er sich am Ende nicht mehr mit
//   schuesse, takt, pause   Schüsse hintereinander, Schritte dazwischen und danach. takt kann auch (nr) => Schritte sein
//   feuere(z, g, opfer, nr)
import { zufallGanz } from '../../kern/zufall.js';
import { schiesse } from '../../kern/geschosse.js';
import { aufBildschirm, jage, wechsle } from '../../kern/gegner/verhalten.js';
import { abstand, richtung, schussFrei } from '../../kern/gegner/wegsuche.js';
import { INNEN, weiche } from './hilfen.js';

// Ein Schuss aus dem Lauf, quer = seitlich versetzt
export function schuss(z, g, { blick = g.blick, quer = 0, vorn = g.radius, ...angaben }) {
  return schiesse(z, {
    x: g.x + g.blick.x * vorn - g.blick.y * quer, y: g.y + g.blick.y * vorn + g.blick.x * quer,
    richtung: blick, team: 'gegner', schaden: g.schaden, tempo: 480, radius: 5, farbe: '#ff4d5e', von: g.id, ...angaben,
  });
}

export function fernkampf(werte) {
  const a = { schuesse: 1, takt: 0, zielen: 40, fest: 12, pause: 60, ...werte };
  const warte = (z, g, pause) => wechsle(z, g, 'bewegen', pause + zufallGanz(z.zufall, 0, 25));
  function bewege(z, g, lage) {
    const sieht = lage.frei || (lage.weit < a.weite && schussFrei(z, g, lage.ziel, 8));      // auch wenn der Spieler dicht an etwas steht
    if (!aufBildschirm(z, g, INNEN) || !sieht || lage.weit > a.weite) { jage(z, g, lage); return; }
    g.blick = richtung(g, lage.ziel);
    if (z.schritt >= g.bis) { g.opfer = lage.ziel.id; wechsle(z, g, 'zielen', a.zielen); } else if (lage.weit < a.zuNah) weiche(z, g, lage.ziel);
  }
  return {
    neu(z, g) { g.opfer = null; g.nr = 0; warte(z, g, 0); },
    handle(z, g, lage) {
      if (g.zustand === 'bewegen') { bewege(z, g, lage); return; }
      const opfer = lage.spieler.find((s) => s.id === g.opfer);
      if (!opfer) { warte(z, g, 0); return; }
      const dreht = g.zustand === 'zielen' ? z.schritt < g.bis - a.fest : z.schritt >= g.bis;
      if (dreht && abstand(g, opfer) > 1 && schussFrei(z, g, opfer, 5)) g.blick = richtung(g, opfer);
      if (z.schritt < g.bis) return;
      if (g.zustand === 'zielen') g.nr = 0;
      a.feuere(z, g, opfer, g.nr++);
      if (g.nr < a.schuesse) wechsle(z, g, 'feuern', typeof a.takt === 'function' ? a.takt(g.nr) : a.takt);
      else warte(z, g, a.pause);
    },
  };
}
export const zieltGerade = (g) => g.zustand === 'zielen' || g.zustand === 'feuern';
