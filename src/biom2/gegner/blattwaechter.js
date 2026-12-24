// Blattwächter: stellt sich zwischen die Spieler und andere Gegner. Seine großen Blätter halten Schüsse von vorne auf.
// Von vorne bekommt er 80 % weniger Schaden, egal womit. Von hinten und von der Seite ist er normal verwundbar.
// Ist er allein, greift er selbst an.
import { verletze } from '../../kern/schaden.js';
import { fahre, jage, wechsle } from '../../kern/gegner/verhalten.js';
import { abstand, richtung, schussFrei, wegFrei } from '../../kern/gegner/wegsuche.js';
import { melde } from '../../kern/systeme.js';
import { RUND, kreis, linie, vieleck } from '../formteile.js';
import { art, drehe } from './art.js';
import { augen, fuesse, maleFaecher, maleKoerper, schrittbild, stacheln, tonVon } from './bild.js';

export const KOMMT_DURCH = 0.2;                      // Anteil des Schadens von vorne
const VORNE = 0.4;                                   // steht der Angreifer so weit vor ihm, etwa 65 Grad nach jeder Seite
const HALB = 62, VORN = 34;                          // halbe Breite des Blattschilds und wie weit es vor ihm steht
const SCHUETZT = 520, DREHT = 0.07;
const AUSHOLEN = 32, SCHLAG = 9, PAUSE = 40, ARM = 40;

const HELFER = ['blattwaechter', 'pilzling', 'teilpilzKlein'];

function schuetzling(z, g, ziel) {
  let best = null;
  for (const o of z.gegner) {
    if (o === g || o.tot || !o.wach || o.zustand === 'getarnt' || HELFER.includes(o.art) || abstand(o, g) > SCHUETZT) continue;
    if (!best || abstand(o, ziel) < abstand(best, ziel)) best = o;
  }
  return best;
}

const teile = (g, r, lauf, arm) => {
  const ton = tonVon(g, 2), vor = arm > 0 ? r * 0.5 : arm < 0 ? -r * 0.25 : 0;
  // Ein großes Blatt, a ist seine Richtung
  const blatt = (a, lang, breit, t) => {
    const c = Math.cos(a), s = Math.sin(a), p = (x, y) => [r * 0.45 + vor + c * x - s * y, s * x + c * y];
    return [vieleck([p(0, 0), p(lang * 0.35, breit), p(lang * 0.75, breit * 0.8), p(lang, 0), p(lang * 0.75, -breit * 0.8), p(lang * 0.35, -breit)], 'gruen', t), linie(...p(2, 0), ...p(lang * 0.92, 0), 1.2, 'gruen', Math.min(5, t + 2), { flach: true })];
  };
  return [
    ...fuesse(r, lauf, 'kiste', 3), ...stacheln(g, r * 0.85), kreis(-r * 0.15, 0, r * 0.72, 'kiste', 1), kreis(-r * 0.15, 0, r * 0.62, 'kiste', ton + 1, RUND), kreis(-r * 0.4, 0, r * 0.26, 'pink', 3, RUND),
    ...[-1, 1].map((s) => linie(-r * 0.1, s * r * 0.55, r * 0.6 + vor, s * r * 0.8, r * 0.24, 'kiste', 2)),
    ...blatt(-1.28, r * 1.9, r * 0.5, ton - 1 < 0 ? 0 : ton - 1), ...blatt(1.28, r * 1.9, r * 0.5, ton - 1 < 0 ? 0 : ton - 1), ...blatt(-0.72, r * 1.3, r * 0.46, ton), ...blatt(0.72, r * 1.3, r * 0.46, ton), ...blatt(0, r * 0.95, r * 0.5, Math.min(4, ton + 1)),
    ...augen(r * 0.3 + vor * 0.5, r * 0.26, Math.max(0.9, r * 0.13)),
  ];
};

art({
  name: 'blattwaechter', tarnung: 'blattpflanze',
  handle(z, g, lage) {
    if (g.zustand === 'jagen') {
      const o = schuetzling(z, g, lage.ziel);
      if (!o) {
        const vorher = g.blick;
        jage(z, g, lage);
        const soll = g.blick; g.blick = vorher; drehe(g, soll, DREHT * 2);
        if (lage.frei && lage.weit < g.radius + lage.ziel.radius + 20) wechsle(z, g, 'ausholen', AUSHOLEN);
        return;
      }
      const vor = richtung(o, lage.ziel), weit = Math.min(o.radius + g.radius + 26, abstand(o, lage.ziel) * 0.6), platz = { x: o.x + vor.x * weit, y: o.y + vor.y * weit };
      if (abstand(g, platz) > 8) {
        if (wegFrei(z, g, platz, g.radius * 0.8)) fahre(z, g, richtung(g, platz), Math.min(g.tempo * 1.15, abstand(g, platz) * 60));
        else { const b = g.blick; jage(z, g, lage); g.blick = b; }
      }
      drehe(g, richtung(g, lage.ziel), DREHT);
    } else if (z.schritt >= g.bis) {
      if (g.zustand === 'ausholen') {
        for (const s of lage.spieler) {
          const r = richtung(g, s);
          if (abstand(g, s) < g.radius + s.radius + ARM && r.x * g.blick.x + r.y * g.blick.y > 0.3 && schussFrei(z, g, s, 4)) verletze(z, s, g.schaden, g.id);
        }
        wechsle(z, g, 'schlagen', SCHLAG);
      } else if (g.zustand === 'schlagen') wechsle(z, g, 'pause', PAUSE); else wechsle(z, g, 'jagen');
    }
  },
  warne(ctx, z, g, x, y) { if (g.zustand === 'ausholen' || g.zustand === 'schlagen') maleFaecher(ctx, g, x, y, g.radius + ARM + 12, 1.26, g.zustand === 'schlagen'); },
  male(ctx, z, g, x, y) {
    const arm = g.zustand === 'ausholen' ? -1 : g.zustand === 'schlagen' ? 1 : 0, lauf = arm ? 0 : schrittbild(z, g), wackelt = z.schritt - (g.abgefangenAm ?? -99) < 6 ? ((z.schritt >> 1) % 2) * 4 - 2 : 0;
    maleKoerper(ctx, g, x - g.blick.x * wackelt, y - g.blick.y * wackelt, `${arm}/${lauf}`, (r) => teile(g, r, lauf, arm), { weit: 2.5 });
  },
});

// Wird bei jedem Treffer gerufen, bevor der Kern nachsieht, ob das Ziel tot ist: Von vorne zählt nur ein Teil.
// Es kommt darauf an, wo der Spieler steht. So gilt es auch für Strahlen, Raketen und Explosionen.
let schonGerechnet = false;
export function schuetzeVonVorne(z, { ziel, menge, weg, von }) {
  if (schonGerechnet || ziel.art !== 'blattwaechter' || ziel.zustand === 'getarnt' || ziel.zustand === 'erwacht') return;
  const s = z.spieler.find((o) => o.id === von);
  if (!s) return;
  const r = richtung(ziel, s);
  if (r.x * ziel.blick.x + r.y * ziel.blick.y < VORNE) return;
  ziel.leben = Math.max(0, ziel.leben + weg - menge * KOMMT_DURCH);
  ziel.abgefangenAm = z.schritt;
}

// Läuft jeden Schritt für alle Schüsse der Spieler.
export function fangeSchuesseAb(z) {
  const waechter = z.gegner.filter((g) => g.art === 'blattwaechter' && g.wach && !g.tot && g.zustand !== 'getarnt' && g.zustand !== 'erwacht');
  if (!waechter.length) return;
  for (const s of z.geschosse) {
    if (s.team !== 'spieler' || s.weg || s.bogen || s.explosion || s.durchWaende) continue;
    for (const g of waechter) {
      const dx = s.x - g.x, dy = s.y - g.y, vor = dx * g.blick.x + dy * g.blick.y, quer = Math.abs(dy * g.blick.x - dx * g.blick.y);
      if (g.tot || vor < g.radius * 0.5 || vor > g.radius + VORN || quer > HALB * (g.radius / 24) || s.richtung.x * g.blick.x + s.richtung.y * g.blick.y > -0.2) continue;
      s.weg = true;
      g.abgefangenAm = z.schritt;
      schonGerechnet = true;
      verletze(z, g, s.schaden * KOMMT_DURCH, s.von);
      schonGerechnet = false;
      melde(z, 'geraeusch', { name: 'blattschild', x: s.x, y: s.y, wer: g.id });
      break;
    }
  }
  z.geschosse = z.geschosse.filter((s) => !s.weg);
}
