// Was alle Gegner des Bioms gemeinsam haben: anmelden, Tarnung und Abstand halten.
// Eine Art: { name, auftritt, tarnung, neu(z, g), handle(z, g, lage), warne(...), male(ctx, z, g, x, y) }
//   auftritt   'erde': wächst aus dem Boden, 'dickicht': springt aus dem Dickicht am Rand
//   tarnung    Name eines Bildes aus bilder.js, so sieht sie aus, solange sie sich versteckt
//   klein      true: entsteht nur durch andere Gegner und lässt nichts fallen
// Jede Art beginnt im Zustand 'jagen'.
import { gegnerArt } from '../../kern/gegner/arten.js';
import { aufBildschirm, fahre, jage, wechsle } from '../../kern/gegner/verhalten.js';
import { richtung, wegFrei } from '../../kern/gegner/wegsuche.js';
import { melde } from '../../kern/systeme.js';
import { maleTarnung } from './bild.js';
import { WERTE } from './werte.js';

const WECKT = 220, ERWACHEN = 28;                    // so nah darf man heran, und so viele Schritte rüttelt er sich wach
const INNEN = 40;                                    // so weit bleibt er vom Bildschirmrand weg
const VORAUS = 50;
const SEITEN = [[1, 0], [0.7, 0.7], [0.7, -0.7], [0, 1], [0, -1]];

const platzVon = (z, g) => (z.welt.gegnerplaetze ?? []).find((p) => p.x === g.x && p.y === g.y && p.art === g.art);

export function art(a) {
  gegnerArt({
    name: a.name, biom: a.klein ? 'biom2/klein' : 'biom2', auftritt: [a.auftritt ?? 'erde'], staerken: WERTE[a.name],
    neu(z, g) {
      const p = platzVon(z, g);
      if (p?.haus) g.haus = true;                    // er wartet noch im Haus, siehe haeuser.js
      if (a.klein) { g.groesse = g.staerke; g.staerke = 'klein'; g.heilungschance = 0; }
      wechsle(z, g, p?.getarnt ? 'getarnt' : 'jagen');
      a.neu?.(z, g);
    },
    handle(z, g, lage) {
      if (g.zustand === 'getarnt') {
        if (lage.weit > WECKT && g.leben === g.maxLeben) return;
        wechsle(z, g, 'erwacht', ERWACHEN);
        melde(z, 'geraeusch', { name: 'erwacht', x: g.x, y: g.y });
      } else if (g.zustand === 'erwacht') {
        if (z.schritt >= g.bis) wechsle(z, g, 'jagen');
      } else a.handle(z, g, lage);
    },
    warne(ctx, z, g, x, y) { a.warne?.(ctx, z, g, x, y); },
    malePixel(ctx, z, g, x, y) {
      if (g.zustand === 'getarnt') maleTarnung(ctx, z, g, x, y, a.tarnung);
      else a.male(ctx, z, g, x + (g.zustand === 'erwacht' ? ((z.schritt >> 1) % 2) * 4 - 2 : 0), y);
    },
  });
}

// Kommt bis auf weite heran und weicht zurück, wenn jemand näher als zuNah ist. true, wenn er freie Bahn hat und angreifen kann.
export function halteWeite(z, g, lage, weite, zuNah) {
  if (!aufBildschirm(z, g, INNEN) || !lage.frei || lage.weit > weite) { jage(z, g, lage); return false; }
  g.blick = richtung(g, lage.ziel);
  if (lage.weit < zuNah) weiche(z, g, lage.ziel);
  return true;
}

export function weiche(z, g, ziel) {
  const r = richtung(ziel, g);
  for (const [vor, quer] of SEITEN) {
    const weg = { x: r.x * vor - r.y * quer, y: r.y * vor + r.x * quer }, dort = { x: g.x + weg.x * VORAUS, y: g.y + weg.y * VORAUS };
    if (!aufBildschirm(z, dort, INNEN) || !wegFrei(z, g, dort, g.radius)) continue;
    fahre(z, g, weg, g.tempo);
    return;
  }
}

// Dreht den Blick langsam zu r, teil von 0 bis 1
export function drehe(g, r, teil) {
  const x = g.blick.x + (r.x - g.blick.x) * teil, y = g.blick.y + (r.y - g.blick.y) * teil, l = Math.sqrt(x * x + y * y);
  if (l > 0.01) g.blick = { x: x / l, y: y / l };
}

// Stellt einen Kleinen neben g auf. (x, y) muss frei sein. Er ist sofort wach.
export function stelleKleinen(z, g, name, x, y) {
  const vorher = z.gegner.length;
  melde(z, 'stelleGegnerAuf', { x, y, art: name, staerke: g.staerke });
  const neu = z.gegner[vorher];
  if (neu) { neu.wach = true; neu.von = g.id; neu.blick = { ...g.blick }; }
  return neu;
}
