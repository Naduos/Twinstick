// Baut die Map eines Levels: Plan, Wände, Einrichtung, Gegner, und prüft am Ende, dass man überall hinkommt.
import { zufallGanz } from '../../kern/zufall.js';
import { ding } from '../dinge/arten.js';
import { richteLevel1 } from '../dinge/level1.js';
import { richteLevel2 } from '../dinge/level2.js';
import { richteLevel3 } from '../dinge/level3.js';
import { neuerSteller } from '../dinge/steller.js';
import { umfang, verteileGegner } from './gegner.js';
import { planeHoefe } from './hoefe.js';
import { planeKammern } from './kammern.js';
import { planeSchluchten } from './schluchten.js';
import { merkeMitte, neueWelt, rueckeZurecht } from './welt.js';

const LEVEL = { 1: [planeHoefe, richteLevel1], 2: [planeSchluchten, richteLevel2], 3: [planeKammern, richteLevel3] };
const TRUHEN = [[0, 0], [150, 0], [75, 130]];          // drei in der Mitte, zwei weitere am Rand

export function neueMap(z, station, hilfe) {
  const [plane, richte] = LEVEL[station.level];
  for (let versuch = 0; versuch < 400; versuch++) {
    const p = plane(z.zufall), welt = p && baue(z.zufall, p, richte, station.levelImRun, hilfe);
    if (!welt) continue;
    welt.ankunft = z.welt?.loch ? 'loch' : 'tor';     // nach dem Kerkermeister kommen sie durch das Loch in der Wand
    return welt;
  }
  throw new Error(`Keine Map für Level ${station.level} gefunden`);
}

function baue(q, p, richte, level, hilfe) {
  p.plan.saat = zufallGanz(q, 1, 90000);
  const { plan, dazu } = rueckeZurecht(p.plan, {
    aufzuege: p.aufzuege, frei: p.frei, mitten: p.mitten, tueren: p.tueren ?? p.raeume.map(() => []),
    vorn: (p.gaenge ?? []).map((g) => g.vorn), hinten: (p.gaenge ?? []).map((g) => g.hinten),
  });
  const welt = neueWelt(plan, {
    aufzuege: dazu.aufzuege, raeume: p.raeume.map((r, i) => ({ ...r, mitte: dazu.mitten[i], tueren: dazu.tueren[i] })),
    gaenge: (p.gaenge ?? []).map((g, i) => ({ ...g, vorn: dazu.vorn[i], hinten: dazu.hinten[i] })),
  });
  if ([...welt.raeume, ...welt.gaenge].some((g) => !g.stuecke.length)) return null;
  for (const g of [...welt.raeume, ...welt.gaenge]) Object.assign(g, umfang(g.stuecke));
  if (!planeTueren(welt)) return null;

  const e = neuerSteller(q, welt, dazu.frei);
  for (const r of welt.raeume) if (r.schatz && !stelleTruhen(q, e, welt, r)) return null;
  richte(e, welt);
  if (!allesErreichbar(welt, hilfe)) return null;
  for (const r of welt.raeume) {
    if (r.tueren.length) continue;
    const m = merkeMitte(welt, r);
    if (m) r.tueren.push(m);
  }
  return verteileGegner(q, welt, hilfe, level) ? welt : null;
}

// Beutekammern sind Türräume. Offen ist zuerst die Tür, die vom Anfang her kommt.
function planeTueren(welt) {
  const stufe = (id) => welt.raeume.find((r) => r.id === id).stufe;
  for (const r of welt.raeume.filter((o) => o.art === 'beute')) {
    if (!r.tueren.length) return false;
    const vonWo = r.tueren.map((t) => stufe(welt.gaenge.find((g) => g.id === t.gang).enden.find((e) => e.raum !== r.id).raum));
    welt.tuerraeume.push({ raum: r.id, eingang: vonWo.indexOf(Math.min(...vonWo)), luken: [], wellen: [] });
  }
  return true;
}

function stelleTruhen(q, e, welt, r) {
  let anzahl = 0;
  for (let v = 0; v < 30 && !anzahl; v++) {
    const x = r.mitte.x + (v ? zufallGanz(q, -160, 160) : 0) - 75, y = r.mitte.y + (v ? zufallGanz(q, -120, 120) : 0) - 60;
    const vorher = welt.einrichtung;
    if (TRUHEN.every(([a, b]) => e.genau('truhe', x + a, y + b))) anzahl = 3; else welt.einrichtung = vorher;
  }
  for (let n = 0; n < 2; n++) if (e.irgendwo('truhe', r, 'wand', 80)) anzahl++;
  for (const d of welt.einrichtung) if (d.art === ding('truhe', 0, 0).art) e.sperre(d.x, d.y, 100);      // davor bleibt Platz zum Öffnen
  return anzahl >= 4;
}

function allesErreichbar(welt, hilfe) {
  const { naechster } = hilfe.messeWege(welt, 20, 30);
  return [...welt.raeume.flatMap((r) => [r.tueren, r.stuecke.filter((s) => s.b >= 200 && s.h >= 80)].flat()), ...welt.raeume.map((r) => ({ x: r.mitte.x - 150, y: r.mitte.y - 150, b: 300, h: 300 })), welt.aufzuege.at(-1)]
    .every((r) => naechster(r, r.x + r.b / 2, r.y + r.h / 2) >= 0);
}
