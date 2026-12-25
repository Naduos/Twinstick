// Kabelpaar: zwei Roboter an einem Stromkabel. Sie stellen sich links und rechts auf und ziehen das Kabel über die Spieler.
// Ist einer besiegt, schwingt der andere das lose Kabel im Kreis. Nebeneinander aufgestellt finden sich zwei von selbst.
import { wandDazwischen } from '../../../kern/einrichtung.js';
import { maleSchein } from '../../../kern/pixel/bilder.js';
import { artVon } from '../../../kern/gegner/arten.js';
import { fahre, jage, wechsle } from '../../../kern/gegner/verhalten.js';
import { abstand, richtung, wegFrei } from '../../../kern/gegner/wegsuche.js';
import { melde } from '../../../kern/systeme.js';
import { SICHT_B, SICHT_H } from '../../../kern/werte.js';
import { FLACH, kasten, kreis, linie, ring, vieleck } from '../../bilder/teile.js';
import { auge, maleGegner, maleStrom, vieleckig } from '../bild.js';
import { drehe, trifftLinie } from '../hilfen.js';
import { eigenerGegner } from '../werte.js';

const SUCHEN = 460;                    // so weit entfernt darf der Partner beim Aufstellen stehen
const VOR = 200;                       // so weit vor dem Spieler stellen sie sich auf
const NAH = 430;                       // ab hier stellen sie sich auf, vorher fahren sie nur heran
const GEDULD = 130, WARNEN = 30, ZIEHEN = 64, PAUSE = 60;
const SCHNELLER = 2.05;                // so viel schneller ziehen sie
const DICK = 5, WIRBEL = 0.075;        // Bogenmaß pro Schritt

const teile = ({ unten = [], oben = [] }) => [
  ...unten, kasten(-1, -7, 13, 4, 'kette', 3, { ecke: 1 }), kasten(-1, 7, 13, 4, 'kette', 3, { ecke: 1 }), vieleck(vieleckig(7.6), 'gegner', 3, { rost: 0.6 }),
  vieleck([[-6, -5], [0, -6.5], [1, -2], [-5, 0]], 'huelle', 3, { rost: 0.4 }), kreis(-2, 1, 4.6, 'kette', 1), ring(-2, 1, 3.3, 1.5, 'gelb', 3), kreis(-2, 1, 1.7, 'blau', 5, FLACH),
  linie(-6, 4, -11, 7, 1.6, 'metall', 3), ...oben, ...auge(4.6, 0, 1.3),
];

const partnerVon = (z, g) => (g.partner === null ? null : z.gegner.find((o) => o.id === g.partner && !o.tot) ?? null);
const beideSehen = (z, a, b, ziel) => [a, b].every((g) => wegFrei(z, g, ziel, 8));
const hatStrom = (z, a, b) => !wandDazwischen(z, a, b);

function schwinge(z, g, lage, lose) {
  g.schwung = drehe(g.schwung, WIRBEL);
  if (lage.weit > lose * 0.6 || !lage.frei) jage(z, g, lage); else g.blick = richtung(g, lage.ziel);
  trifftLinie(z, lage.spieler, g, { x: g.x + g.schwung.x * lose, y: g.y + g.schwung.y * lose }, DICK, g.schaden, g.id);
}

// Unterwegs bleiben sie auseinander, damit das Kabel lang ist
function spreize(z, a, b, weit, lang) {
  if (weit > lang * 0.6) return;
  const r = richtung(b, a);
  fahre(z, a, r, a.tempo * 0.7);
  fahre(z, b, { x: -r.x, y: -r.y }, b.tempo * 0.7);
}

// a lenkt beide zusammen
function fuehre(z, a, b, spieler, lang) {
  const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, ziel = spieler.reduce((v, s) => (abstand(m, s) < abstand(m, v) ? s : v)), weit = abstand(a, b);
  if (hatStrom(z, a, b)) trifftLinie(z, spieler, a, b, DICK, a.schaden, a.id);
  const beide = (tu) => { tu(a); tu(b); };
  if (a.zustand === 'heran' || a.zustand === 'aufstellen') {
    if (weit > lang) { beide((g) => fahre(z, g, richtung(g, g === a ? b : a), g.tempo * 0.6)); }       // das Kabel ist gespannt
    const sieht = beideSehen(z, a, b, ziel);
    if (!sieht || abstand(m, ziel) > NAH) { beide((g) => jage(z, g, { ziel, frei: wegFrei(z, g, ziel, g.radius) })); spreize(z, a, b, weit, lang); wechsle(z, a, 'heran'); return; }
    if (a.zustand === 'heran') wechsle(z, a, 'aufstellen', GEDULD);
    const d = richtung(m, ziel), seite = (a.x - m.x) * -d.y + (a.y - m.y) * d.x >= 0 ? 1 : -1;
    let da = true;
    beide((g) => {
      const s = g === a ? seite : -seite, q = lang * 0.45, p = { x: ziel.x - d.x * VOR - d.y * q * s, y: ziel.y - d.y * VOR + d.x * q * s }, w = abstand(g, p);
      if (w > 14) fahre(z, g, richtung(g, p), g.tempo * Math.min(1, w / 30));
      if (w > 50) da = false;
      g.blick = richtung(g, ziel);
    });
    if (da || z.schritt >= a.bis) { a.zug = d; wechsle(z, a, 'warnen', WARNEN); melde(z, 'geraeusch', { name: 'biom1-strom', x: m.x, y: m.y }); }
  } else if (a.zustand === 'ziehen') {
    beide((g) => { g.blick = a.zug; fahre(z, g, a.zug, g.tempo * SCHNELLER); });
    if (z.schritt >= a.bis) wechsle(z, a, 'ruhen', PAUSE);
  } else if (z.schritt >= a.bis) {
    if (a.zustand === 'warnen') wechsle(z, a, 'ziehen', ZIEHEN); else wechsle(z, a, 'heran');
  }
}
// lang: so lang ist das Kabel, lose: so lang ist es, wenn nur noch einer lebt
export const kabelpaar = ({ lang, lose, adern = 2, dazu = {}, ...werte }) => eigenerGegner({
  radius: 22,
  neu(z, g) {
    const p = z.gegner.findLast((o) => o !== g && o.art === g.art && !o.tot && o.partner === null && abstand(o, g) < SUCHEN);
    g.partner = p?.id ?? null; g.schwung = { x: 1, y: 0 }; g.zug = null;
    if (p) p.partner = g.id;
    wechsle(z, g, 'heran');
  },
  handle(z, g, lage) {
    const p = partnerVon(z, g);
    if (!p) schwinge(z, g, lage, lose);
    else if (!p.wach) p.wach = true;
    else if (g.id < p.id) fuehre(z, g, p, lage.spieler, lang);
  },
  malePixel(ctx, z, g, x, y) {
    maleGegner(ctx, g, x, y, 'steht', 40, () => teile(dazu));
    if (g.zustand === 'warnen' || partnerVon(z, g)?.zustand === 'warnen') maleSchein(ctx, x, y, 22, 'blau', z.schritt % 8 < 4 ? 0.9 : 0.4);
  },
  kabel: { lose, adern },
  ...werte,
});

kabelpaar({ name: 'biom1-kabelpaar', level: 1, leben: 110, schaden: 15, tempo: 225, lang: 330, lose: 150 });

const UM = 60;                         // so weit zuckt der Strom höchstens zur Seite
const imBild = (a, b, { links, oben }) => Math.max(a.x, b.x) > links - UM && Math.min(a.x, b.x) < links + SICHT_B + UM && Math.max(a.y, b.y) > oben - UM && Math.min(a.y, b.y) < oben + SICHT_H + UM;

export function maleKabel(ctx, z, bild) {
  for (const g of z.gegner) {
    const kabel = artVon(g)?.kabel;
    if (!kabel || g.tot) continue;
    const a = bild.pos(g), p = partnerVon(z, g);
    if (p && !imBild(a, bild.pos(p), bild)) continue;
    if (p && g.id < p.id) maleStrom(ctx, z, a, bild.pos(p), g.id, { ...kabel, an: hatStrom(z, g, p) });
    else if (!p && g.wach) maleStrom(ctx, z, a, { x: a.x + g.schwung.x * kabel.lose, y: a.y + g.schwung.y * kabel.lose }, g.id, kabel);
  }
}
