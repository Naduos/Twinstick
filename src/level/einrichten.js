// Verteilt die Raumtypen und richtet Räume und breite Gänge ein.
import { waehle, zufall, zufallGanz } from '../kern/zufall.js';
import { gruppe, reihe } from './gruppen.js';
import { neuerEinrichter, uebernimm } from './einrichter.js';
import { lager } from './raumtypen/lager.js';
import { computer } from './raumtypen/computer.js';
import { fabrik } from './raumtypen/fabrik.js';
import { kommando } from './raumtypen/kommando.js';
import { waffenlager } from './raumtypen/waffenlager.js';
import { schatzraum } from './raumtypen/schatzraum.js';
import { aussicht, passtAussicht } from './raumtypen/aussicht.js';
import { gefaengnis } from './raumtypen/gefaengnis.js';

const TYPEN = { lager, computer, fabrik, kommando, waffenlager, schatzraum, aussicht };
const HAEUFIG = ['lager', 'computer', 'waffenlager'];            // dazu die Fabrik, aber nur in großen Räumen
// Kleines für Räume, in die von den großen Gruppen kaum etwas passt, zum Beispiel schmale Trichter
const KLEIN = {
  lager: ['kiste'], computer: ['serverschrank', 'serverschrank'], waffenlager: ['waffenstaender'], fabrik: ['tank'],
  kommando: ['konsole'], schatzraum: ['kiste'], aussicht: ['sessel'],
};
const WENIG = 8;                                                  // Dinge in einem Raum
const BILD = 1280 * 720;
const FABRIK_AB = 1.05 * BILD, KOMMANDO_AB = 0.75 * BILD;
const BREITER_GANG = 200;

function mische(q, liste) {
  const neu = liste.slice();
  for (let i = neu.length - 1; i > 0; i--) { const j = zufallGanz(q, 0, i); [neu[i], neu[j]] = [neu[j], neu[i]]; }
  return neu;
}

// Schatzraum, Kommandozentrale und Aussichtsplattform je einmal, alle anderen mehrfach.
// Gibt false zurück, wenn für einen kein passender Raum da ist.
function verteileTypen(q, welt) {
  let offen = mische(q, welt.raeume.filter((r) => !r.typ));
  const nimm = (typ, passt) => {
    const r = offen.find(passt);
    if (!r) return false;
    r.typ = typ;
    offen = offen.filter((o) => o !== r);
    return true;
  };
  if (!nimm('schatzraum', (r) => !r.hauptweg)) return false;
  if (!nimm('aussicht', (r) => passtAussicht(neuerEinrichter(q, welt, r)))) return false;
  if (!nimm('kommando', (r) => r.flaeche >= KOMMANDO_AB)) return false;
  // Sechs Räume bleiben übrig, damit auch Lager, Computerraum und Waffenlager je zweimal vorkommen.
  for (let n = Math.min(zufallGanz(q, 2, 3), offen.length - 2 * HAEUFIG.length), i = 0; i < n; i++) if (!nimm('fabrik', (r) => r.flaeche >= FABRIK_AB) && i < 2) return false;
  offen.forEach((r, i) => { r.typ = HAEUFIG[i % HAEUFIG.length]; });
  return true;
}

const IM_GANG = [
  [['kiste', 0, 0]], [['kiste', 0, 0], ['kiste', 58, 2]], [['fass', 0, 0], ['fass', 43, 0]], [['kiste', 0, 0], ['fass', 52, -5]], [['explosivfass', 0, 0]],
];

// In breiten Gängen steht ab und zu etwas am Rand, aber nicht an Einmündungen.
function richteGangEin(q, welt, g) {
  const oeffnungen = welt.gaenge.flatMap((a) => (a === g ? [] : a.stuecke));
  for (const s of g.stuecke) {
    if (Math.max(s.b, s.h) < 1.5 * g.breite || zufall(q) < 0.4) continue;
    const e = neuerEinrichter(q, welt, { ...s, tueren: [], flaeche: s.b * s.h });
    const rand = 60, nah = (o) => ({ x: o.x - rand, y: o.y - rand, b: o.b + 2 * rand, h: o.h + 2 * rand });
    e.sperren.push(...oeffnungen.map(nah), ...welt.raeume.flatMap((r) => r.tueren).map(nah), ...g.stuecke.filter((a) => a !== s).map(nah));
    for (let n = zufallGanz(q, 1, 2); n > 0; n--) e.anWand(gruppe(waehle(q, IM_GANG)));
    uebernimm(e, false);
  }
}

// Gibt false zurück, wenn die Map nicht passt.
export function richteEin(q, welt, mitGefaengnis) {
  welt.einrichtung = [];
  welt.foerderbaender = [];
  if (mitGefaengnis) {
    const r = welt.raeume[0], e = neuerEinrichter(q, welt, r);
    r.typ = 'gefaengnis';
    if (!gefaengnis(e)) return false;
    uebernimm(e, false);             // in verschlossene Zellen soll man nicht kommen
  }
  if (!verteileTypen(q, welt)) return false;
  for (const r of welt.raeume) {
    if (!TYPEN[r.typ]) continue;
    const e = neuerEinrichter(q, welt, r);
    TYPEN[r.typ](e);
    for (let n = 0; n < WENIG && e.gestellt.flatMap((k) => k.dinge).length < WENIG; n++) e[n % 2 ? 'anWand' : 'frei'](reihe(KLEIN[r.typ]), 60);
    uebernimm(e);
  }
  for (const g of welt.gaenge) if (g.breite >= BREITER_GANG) richteGangEin(q, welt, g);
  return true;
}
