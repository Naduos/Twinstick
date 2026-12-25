// Was eine Explosion noch auslösen kann: ein zweiter Knall am selben Ort, Nachbeben und Sog zur Mitte.
// Kleine Bomben fliegen als Geschosse weiter, siehe geschosse.js.
import { explodiere, werImKreis } from './einrichtung.js';
import { legeFlaeche } from './flaechen.js';
import { durch, zaehle } from './herkunft.js';
import { bewegeKreis } from './kollision.js';
import { neueId } from './schaden.js';

const NOCH_EIN_TREFFER = 0.25;        // so viel Schaden macht jedes weitere Geschoss einer gruppe am selben Ziel
export const BEBENPAUSE = 30;         // Schritte bis zum ersten Nachbeben und zwischen zweien
export const ZUGDAUER = 12;           // so viele Schritte lang wird ein Gegner gezogen
const ZAEH = 0.5;                     // zähe Gegner werden nur halb so weit gezogen

// Hat schon ein anderes Geschoss derselben Gruppe dieses Ziel getroffen? Merkt sich den Treffer.
// teil: direkte Treffer, Explosionen, jedes Nachbeben und jede kleine Bombe zählen für sich.
export function malGruppe(z, gruppe, teil, ziel) {
  if (gruppe === null) return 1;
  let eintrag = z.treffgruppen.find((e) => e.gruppe === gruppe && e.teil === teil);
  if (!eintrag) z.treffgruppen.push(eintrag = { gruppe, teil, getroffen: [] });
  if (eintrag.getroffen.includes(ziel.id)) return NOCH_EIN_TREFFER;
  eintrag.getroffen.push(ziel.id);
  return 1;
}

// Macht der Kern selbst: Gruppen vergessen, von denen nichts mehr unterwegs ist.
export function raeumeGruppenAuf(z) {
  if (!z.treffgruppen.length) return;
  const da = new Set([...z.geschosse, ...z.folgeknalle].map((o) => o.gruppe));
  z.treffgruppen = z.treffgruppen.filter((e) => da.has(e.gruppe));
}

// e: { x, y, radius, schaden, von, nurGegner, brennen, frost, gruppe, teil } und freiwillig dazu, gedraenge, zieht, beben,
// flaeche, woher,
// beschrieben in geschosse.js bei explosion. Gibt die ids aller Getroffenen zurück.
export function sprenge(z, { dazu = null, zieht = 0, beben = [], gruppe = null, teil = '', ...e }, bild = {}) {
  if (e.flaeche) return [e, ...(dazu ? [{ ...e, ...dazu }] : [])].flatMap((f) => beginneFlaeche(z, { ...f, zieht, folgen: beben }));
  const gemerkt = new Map();          // beide Explosionen zusammen sind ein Treffer der Gruppe
  const mal = (o) => {
    if (!gemerkt.has(o.id)) gemerkt.set(o.id, malGruppe(z, gruppe, `${teil}k`, o));
    return gemerkt.get(o.id);
  };
  const getroffen = explodiere(z, { ...e, mal, bild: { ...bild, sog: zieht > 0 } });
  if (dazu) {                         // Festes Feuer und Frost gibt die erste schon weiter, Feuer als Anteil gehört zu jedem Schaden
    const brennen = e.brennen?.anteil ? e.brennen : null;
    const ids = getroffen.map((o) => o.id);
    getroffen.push(...explodiere(z, { ...e, ...dazu, brennen, frost: null, mal, bild }).filter((o) => !ids.includes(o.id)));
  }
  if (zieht > 0) for (const o of getroffen) ziehe(o, e, zieht);
  beben.forEach((anteil, i) => z.folgeknalle.push({
    ...e, woher: durch(e.woher, 'nachbeben'), schaden: e.schaden * anteil, dazu: dazu && { ...dazu, schaden: dazu.schaden * anteil }, zieht,
    gruppe, teil: `${teil}b${i}`, seit: z.schritt, ab: z.schritt + (i + 1) * BEBENPAUSE,
  }));
  return getroffen.map((o) => o.id);
}

// Statt der Explosion eine Fläche. Gruppen zählen hier nicht, jede Fläche macht vollen Schaden.
// Ein Sog zieht einmal, wenn sie entsteht. Gibt die ids aller zurück, die dann darin stehen.
export function beginneFlaeche(z, f) {
  const darin = werImKreis(z, f);
  legeFlaeche(z, { ...f, id: neueId(z) });
  merkeExplosion(z, f, darin);
  if (f.zieht > 0) for (const o of darin) ziehe(o, f, f.zieht);
  return darin.map((o) => o.id);
}

// Statistik: Ohne Kernschmelze hätte es hier einmal geknallt. So viel bekommt die Waffe, und die Fläche gibt es ab.
function merkeExplosion(z, f, darin) {
  const s = f.woher && z.spieler.find((p) => p.id === f.von), woher = f.durch ? durch(f.woher, f.durch) : f.woher;
  if (!s) return;
  for (const o of darin) {
    const menge = Math.min(o.leben, f.schaden);
    zaehle(s, woher, menge);
    zaehle(s, durch(woher, 'kernschmelze'), -menge);
  }
}

// anteil: 0.4 = 40 % des Wegs zur Mitte. Bosse haben kein friert und bleiben stehen.
// Das Feld heißt gezogen: Gegner haben eigene Felder, und zug gehört schon dem Kabelpaar aus biom1.
function ziehe(o, mitte, anteil) {
  if (o.tot || !o.friert) return;
  const f = (Math.min(1, anteil) * (o.staerke === 'zaeh' ? ZAEH : 1)) / ZUGDAUER;
  o.gezogen = { x: (mitte.x - o.x) * f, y: (mitte.y - o.y) * f, rest: ZUGDAUER };
}

export function rechneFolgeknalle(z) {
  const faellig = z.folgeknalle.filter((k) => z.schritt >= k.ab);
  if (faellig.length) z.folgeknalle = z.folgeknalle.filter((k) => z.schritt < k.ab);
  for (const { ab, seit, ...k } of faellig) sprenge(z, k, { beben: true });
}

// Der Gegner macht dabei weiter, was er gerade tut. Wände und Einrichtung halten ihn auf.
export function rechneZug(z) {
  for (const o of z.gegner) {
    if (!o.gezogen) continue;
    if (!o.tot) bewegeKreis(z, o, o.gezogen.x, o.gezogen.y);
    if (--o.gezogen.rest <= 0 || o.tot) o.gezogen = null;
  }
}
