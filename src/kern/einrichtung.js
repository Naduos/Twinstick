// Einrichtung: feste Dinge auf der Map. Manche kann man zerschießen, manche explodieren.
// Sie steht in welt.einrichtung, jedes Ding ist reines JSON:
//   art        Name des Bildes, siehe einrichtungsbild.js
//   x, y       Mitte
//   b, h       Größe in der Welt, oder radius für runde Dinge
//   viertel    dreht das Bild um je 90 Grad (0 bis 3), b und h gelten für das gedrehte Ding
//   hoch       true: hält Schüsse auf. Über niedrige Dinge fliegen sie hinweg
//   haelt      'leicht', 'mittel' oder 'schwer', ohne Angabe unzerstörbar
//   explosiv   { schaden, radius }: blinkt erst und explodiert dann, zum Beispiel EXPLOSIVFASS
// Im Spiel liegt sie in z.einrichtung, Zerstörtes in z.truemmer.
import { haeltSchuss, inWand, naechsterPunkt } from './kollision.js';
import { durch, verstaerkt } from './herkunft.js';
import { neueId, verletze } from './schaden.js';
import { melde } from './systeme.js';
import { friereEin, zuendeAn } from './wirkungen.js';
import { EXPLOSIONSDAUER } from './werte.js';

export const HAELT = { leicht: 2, mittel: 5, schwer: 10 };        // Schüsse, egal wie viel Schaden sie machen
export const EXPLOSIVFASS = { schaden: 30, radius: 130 };
export const BLINKEN = 30;                                        // Schritte vom Zerschießen bis zum Knall

export function stelleEinrichtungAuf(z) {
  z.einrichtung = z.welt.einrichtung.map((d) => {
    const schuesse = d.haelt ? HAELT[d.haelt] : null;
    if (schuesse === undefined) throw new Error(`Einrichtung "${d.art}": haelt "${d.haelt}" gibt es nicht`);
    return { ...d, id: neueId(z), schuesse, rest: schuesse, getroffenAm: null, knalltAb: null };
  });
  z.truemmer = [];
  z.knalle = [];                                                  // laufende Explosionen, nur fürs Bild
}

// Explosives blinkt erst und steht solange noch, alles andere wird sofort zu Trümmern.
function zerstoere(z, ding, von) {
  if (ding.rest === null || ding.knalltAb !== null) return;
  ding.rest = 0;
  if (ding.explosiv) ding.knalltAb = z.schritt + BLINKEN;
  else raeumeWeg(z, ding, von);
}

function raeumeWeg(z, ding, von) {
  z.einrichtung = z.einrichtung.filter((d) => d !== ding);        // neues Array, damit die Kollision es merkt
  const { id, art, x, y, viertel } = ding;
  z.truemmer.push({ id, art, x, y, viertel });
  melde(z, 'einrichtungZerstoert', { ding, von });
}

// Ein Schuss trifft ein Ding. Nur Schüsse der Spieler beschädigen es.
export function beschaedige(z, ding, g) {
  if (g.team !== 'spieler' || !(ding.rest > 0)) return;
  ding.getroffenAm = z.schritt;
  ding.rest = Math.max(0, ding.rest - g.zaehltAls);
  if (ding.rest === 0) zerstoere(z, ding, g.von);
}

// Trifft ein Schuss ein hohes Ding?
export function schussAnEinrichtung(z, g) {
  const ding = haeltSchuss(z, g.x, g.y, g.radius);
  if (ding) beschaedige(z, ding, g);
  return !!ding;
}

export function wandDazwischen(z, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const teile = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / 8));
  for (let n = 1; n <= teile; n++) if (inWand(z, a.x + (dx * n) / teile, a.y + (dy * n) / teile, 4)) return true;
  return false;
}

const erreicht = (z, e, p, dazu) => (p.x - e.x) ** 2 + (p.y - e.y) ** 2 <= (e.radius + dazu) ** 2 && !wandDazwischen(z, e, p);

// Alle, die eine Explosion { x, y, radius, nurGegner } gerade treffen würde
export const werImKreis = (z, e) => (e.nurGegner ? z.gegner : [...z.spieler, ...z.gegner]).filter((o) => !o.tot && erreicht(z, e, o, o.radius));

// Schaden einer Explosion { x, y, radius, schaden, von, nurGegner }: überall im Kreis gleich, an Spielern und Gegnern.
// brennen: { schaden, dauer } oder { anteil, dauer } zündet alle Getroffenen an, frost: { anteil, dauer } macht sie langsamer. Beides freiwillig.
// mal: (ziel) => Zahl, mit der Schaden und Feuer dieses Ziels malgenommen wird, freiwillig.
// gedraenge: 0.15 = 15 % mehr Schaden und Feuer für jeden weiteren Getroffenen, freiwillig.
// woher: Herkunft für die Statistik, siehe herkunft.js. durch: Erweiterung, die diese Explosion macht, grundradius: so groß
// wäre sie ohne die Erweiterung Größe. Alles freiwillig.
// nurGegner: true verschont die Spieler, so ist es bei ihren eigenen Waffen.
// Zerstörbare Einrichtung geht immer ganz kaputt. Nur Wände schützen. Gibt alle Getroffenen zurück.
export function explosionsschaden(z, e) {
  const imKreis = werImKreis(z, e), getroffen = [];
  const mehr = 1 + (e.gedraenge ?? 0) * Math.max(0, imKreis.length - 1);
  const innen = verstaerkt(e.durch ? durch(e.woher, e.durch) : e.woher ?? null, 'gedraenge', mehr), aussen = durch(innen, 'groesse');
  for (const o of imKreis) {
    if (o.tot) continue;
    const woher = e.grundradius < e.radius && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 > (e.grundradius + o.radius) ** 2 ? aussen : innen;
    const mal = (e.mal?.(o) ?? 1) * mehr, zaehlt = verletze(z, o, e.schaden * mal, e.von, woher) || o.team === 'gegner';
    if (e.brennen && zaehlt) zuendeAn(z, o, e.brennen, e.von, mal, e.schaden * mal, woher);
    if (e.frost && zaehlt) friereEin(z, o, e.frost);
    getroffen.push(o);
  }
  for (const d of z.einrichtung) if (d.rest !== null && erreicht(z, e, naechsterPunkt(d, e.x, e.y), 0)) zerstoere(z, d, e.von);
  return getroffen;
}

// Explosion mit Bild und Schaden. Gibt alle Getroffenen zurück.
// bild: { sog, beben } malt sie anders, freiwillig, siehe pixel/sog.js.
export function explodiere(z, { id = neueId(z), bild = {}, ...e }) {
  z.knalle.push({ ...bild, id, x: e.x, y: e.y, radius: e.radius, ab: z.schritt });
  return explosionsschaden(z, e);
}

// Macht der Kern selbst, einmal pro Schritt.
export function rechneEinrichtung(z) {
  z.knalle = z.knalle.filter((k) => z.schritt < k.ab + EXPLOSIONSDAUER);
  for (const ding of z.einrichtung.filter((d) => d.knalltAb !== null && z.schritt >= d.knalltAb)) {
    const { x, y, id, explosiv: { schaden, radius } } = ding;
    raeumeWeg(z, ding, id);
    explodiere(z, { id, x, y, radius, schaden, von: id });
  }
}
