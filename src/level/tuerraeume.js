// Wählt die Türräume einer Map aus und legt fest, wer dort in welcher Welle auftaucht.
// Ergebnis in welt.tuerraeume: { raum, eingang (Nummer in raum.tueren), luken: [{x, y}],
//   wellen: [[{ x, y, art, staerke, wie: 'teleport' | 'luke' | 'decke' }, ...], ...] }
import { waehle, zufallGanz } from '../kern/zufall.js';
import { UNTEREINANDER, belegt, gegnerzahl, sucheStellen, vermehre, weitGenug } from './gegnerplaetze.js';
import { messeWege } from './wege.js';

// So taucht jede Gegnerart der Basis auf, dasselbe wie auftritt in ihrer Anmeldung. Es steht hier noch einmal, damit eine
// Map auch ohne den Bereich "gegner" entstehen kann. Ein Test vergleicht beides. Andere Biome nehmen auftritt direkt.
export const AUFTRITT = {
  einzelschuetze: ['teleport'], salvenschuetze: ['teleport'], faecherschuetze: ['teleport'], scharfschuetze: ['teleport'],
  schlaeger: ['luke'], springer: ['decke'], explodierer: ['luke', 'decke'],
};
const STAERKEN = ['schwach', 'mittel', 'zaeh'];
const PLATZ_LUKE = 58, ZUR_TUER = 150;               // Luken brauchen mehr Platz und liegen nicht direkt vor einer Tür

const mitte = (r) => ({ x: r.x + r.b / 2, y: r.y + r.h / 2 });

function waehleRaeume(q, welt) {
  const immer = welt.raeume.filter((r) => r.typ === 'schatzraum' || r.id === welt.aufzuege.at(-1).raum);
  // Im ersten Raum stehen die Gegner schon, wenn der Aufzug ankommt.
  let offen = welt.raeume.filter((r) => r.id !== 0 && !immer.includes(r));
  for (let n = zufallGanz(q, 0, 1); n > 0; n--) {
    const r = waehle(q, offen);
    immer.push(r);
    offen = offen.filter((o) => o !== r);
  }
  return immer;
}

// Eine Welle aus arten { name: [wie, ...] }: erst wer kommt und wie, dann wo. Gibt null zurück, wenn zu wenig Platz ist.
export function neueWelle(q, r, anzahl, luken, frei, arten = AUFTRITT) {
  const wer = [], freieLuken = luken.slice();
  const nurLuken = Object.values(arten).flat().every((wie) => wie === 'luke');
  while (wer.length < anzahl && !(nurLuken && !freieLuken.length)) {
    const art = waehle(q, Object.keys(arten)), wie = waehle(q, arten[art]);
    if (wie === 'luke' && !freieLuken.length) continue;
    const g = { art, staerke: waehle(q, STAERKEN), wie };
    if (wie === 'luke') Object.assign(g, freieLuken.splice(zufallGanz(q, 0, freieLuken.length - 1), 1)[0]);
    wer.push(g);
  }
  const ohne = wer.filter((g) => g.wie !== 'luke');
  const stellen = sucheStellen(q, r, ohne.length, (p) => frei(p) && luken.every((l) => weitGenug(l, p, UNTEREINANDER)));
  ohne.forEach((g, i) => Object.assign(g, stellen[i]));
  const da = wer.filter((g) => g.x !== undefined);
  return da.length < 2 ? null : da;
}

// Gibt null zurück, wenn die Map nicht passt.
export function planeTuerraeume(q, welt, mehr = 1) {
  const wege = messeWege(welt, 20, 26), liste = [];
  const weite = (p) => { const k = wege.naechster({ x: p.x - 20, y: p.y - 20, b: 40, h: 40 }, p.x, p.y); return k < 0 ? Infinity : wege.weit[k]; };
  // Nur wo ein Spieler hinkommt, sonst gingen die Türen vielleicht nie wieder auf.
  const frei = (p, platz) => !belegt(welt, p.x, p.y, platz) && weite(p) < Infinity;
  for (const r of waehleRaeume(q, welt)) {
    const wegeZurTuer = r.tueren.map((t) => (t.aufzug ? Infinity : weite(mitte(t))));
    const eingang = wegeZurTuer.indexOf(Math.min(...wegeZurTuer));
    const luken = sucheStellen(q, r, zufallGanz(q, 2, 3), (p) => frei(p, PLATZ_LUKE) && r.tueren.every((t) => weitGenug(mitte(t), p, ZUR_TUER)));
    const wellen = Array.from({ length: r.typ === 'schatzraum' ? zufallGanz(q, 2, 4) : zufallGanz(q, 1, 3) }, () => neueWelle(q, r, vermehre(q, gegnerzahl(r), mehr), luken, (p) => frei(p)));
    if (wellen.includes(null)) return null;
    liste.push({ raum: r.id, eingang, luken, wellen });
  }
  return liste;
}
