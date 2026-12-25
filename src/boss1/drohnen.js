// Die Wachdrohnen kreisen um den Boss. Jede schießt eine Weile und heilt ihn dann kurz.
// Ihr Laser geht wie der des Bosses, nur schmal: Die Bahn folgt, steht dann fest, und der Strahl geht bis zur Wand.
// Solange bleibt die Drohne auf der Stelle. Wer sie abschießt, verhindert den Schuss.
//   nr        Platz im Kreis
//   heilt     true, solange ihr Strahl den Boss heilt
//   laser     { feuerAb, bis, ziel, r, schon } wie beim Boss, sonst null
//   geht      true: überzählig, weil online einer weg ist, sie fliegt durch ein Tor davon
import { lebende, neuerGegner } from '../kern/schaden.js';
import { TAKT } from '../kern/werte.js';
import { waehle } from '../kern/zufall.js';
import { DROHNEN, DROHNENLASER, PHASE_2 } from './zahlen.js';
import { TORE, imHangar } from './hangar.js';
import { folge, verbrenne } from './laser.js';
import { DROHNE, FORT, abstand, drohnen, richtung, richtungNr, setzeHin } from './zustand.js';

const FLIEGT = 460, KREISEN = 0.16;           // Pixel pro Sekunde, und Schritte auf dem Kreis (128 sind eine Runde)

export const hoechstens = (z) => (z.spieler.length > 1 ? DROHNEN.zuZweit : DROHNEN.allein);

function neueDrohne(z, wo) {
  const belegt = drohnen(z).map((g) => g.nr);
  let nr = 0;
  while (belegt.includes(nr)) nr++;
  return neuerGegner(z, { art: DROHNE, ...wo, radius: DROHNEN.radius, leben: DROHNEN.leben, heilungschance: DROHNEN.heilungsfund, nr, heilt: false, laser: null, geht: false });
}

const platzVon = (z, b, g) => {
  const n = hoechstens(z), r = richtungNr((g.nr * 128) / n + z.schritt * KREISEN), weit = 172 + (g.nr % 2) * 24;
  return imHangar({ x: b.ort.x + r.x * weit * 1.1, y: b.ort.y + r.y * weit * 0.95 }, 34);
};

export function rufeAlle(z, b) { while (drohnen(z).length < hoechstens(z)) neueDrohne(z, { x: FORT, y: FORT }); }
export function setzeUmDenBoss(z, b) { for (const g of drohnen(z)) setzeHin(g, platzVon(z, b, g)); }

export function drohneWeg(z, b, g) { if (!g.geht) b.neueDrohnen.push(z.schritt + wiederNach(b)); }
// In der zweiten Phase kommen sie schneller nach, auch die, auf die er schon wartet.
const wiederNach = (b) => (b.wut ? DROHNEN.wiederNachWut : DROHNEN.wiederNach);
export function beeileNachschub(z, b) { b.neueDrohnen = b.neueDrohnen.map((s) => Math.min(s, z.schritt + wiederNach(b))); }

// Nach einem Online-Abbruch sind es weniger. Die mit den höchsten Nummern fliegen davon.
export function schickeWeg(z, b) {
  const da = drohnen(z).sort((a, c) => a.nr - c.nr), n = hoechstens(z);
  da.slice(n).forEach((g) => { g.geht = true; g.laser = null; });
  da.slice(0, n).forEach((g, i) => { g.nr = i; });
  b.neueDrohnen = b.neueDrohnen.slice(0, Math.max(0, n - da.length));
}

function fliege(g, nach) {
  const d = abstand(g, nach), weg = Math.min(d, FLIEGT * TAKT), r = richtung(g, nach);
  g.x += r.x * weg; g.y += r.y * weg;
  return d - weg;
}

function ladeLaser(z, g) {
  const ziel = waehle(z.zufall, lebende(z.spieler)), feuerAb = z.schritt + DROHNENLASER.laden;
  g.laser = { feuerAb, bis: feuerAb + DROHNENLASER.feuer, ziel: ziel.id, r: richtung(g, ziel), schon: [] };
}
function rechneStrahl(z, g) {
  const l = g.laser;
  folge(z, l, g, DROHNENLASER.fest);
  if (z.schritt >= l.feuerAb) verbrenne(z, l, g, DROHNENLASER, g.id);
  if (z.schritt >= l.bis) g.laser = null;
}

export const heilgrenze = (b, g) => (b.wut ? g.maxLeben * PHASE_2 : g.maxLeben);

export function rechneDrohnen(z, b, boss) {
  // Nachschub kommt abwechselnd durch die beiden Tore, aber nicht, während der Boss in der Luft ist.
  const faellig = b.neueDrohnen.filter((s) => z.schritt >= s);
  b.neueDrohnen = b.neueDrohnen.filter((s) => z.schritt < s);
  for (const s of faellig) {
    if (drohnen(z).filter((g) => !g.geht).length < hoechstens(z)) setzeHin(neueDrohne(z, TORE[s % 2]), TORE[s % 2]);
  }
  const runde = DROHNEN.schiessen + DROHNEN.heilen, n = hoechstens(z);
  let heilen = 0, uebrig = DROHNEN.zusammen;
  for (const g of drohnen(z)) {
    g.heilt = false;
    if (g.geht) {
      const tor = TORE[g.x < TORE[0].x + TORE[1].x - g.x ? 0 : 1];
      if (fliege(g, tor) < 1) z.gegner = z.gegner.filter((o) => o !== g);
      continue;
    }
    const kaempft = b.zustand === 'steht' || b.zustand === 'decke';
    if (!kaempft) g.laser = null;
    if (g.laser) { rechneStrahl(z, g); continue; }
    const daran = fliege(g, platzVon(z, b, g)) < 40;
    if (!kaempft) continue;
    const t = (z.schritt + Math.floor((g.nr * runde) / n)) % runde;
    if (t >= DROHNEN.schiessen && daran && heilen < DROHNEN.zugleich && b.zustand === 'steht' && boss.leben < heilgrenze(b, boss)) {
      g.heilt = true; heilen++;
      const teil = Math.min(DROHNEN.heilt, uebrig);
      uebrig -= teil;
      boss.leben = Math.min(heilgrenze(b, boss), boss.leben + Math.max(DROHNEN.heiltWenig, teil * b.schaden) * TAKT);
      continue;
    }
    const laden = drohnen(z).filter((o) => o.laser).length;
    if (t % DROHNEN.takt === 60 && daran && laden < DROHNENLASER.zugleich && lebende(z.spieler).length) ladeLaser(z, g);
  }
}
