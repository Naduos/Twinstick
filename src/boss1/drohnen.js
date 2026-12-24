// Die Wachdrohnen kreisen um den Boss. Jede schießt eine Weile und heilt ihn dann kurz.
//   nr        Platz im Kreis
//   heilt     true, solange ihr Strahl den Boss heilt
//   geht      true: überzählig in der zweiten Phase, sie fliegt durch ein Tor davon
import { schiesse } from '../kern/geschosse.js';
import { lebende, neuerGegner } from '../kern/schaden.js';
import { TAKT } from '../kern/werte.js';
import { DROHNEN, PHASE_2 } from './zahlen.js';
import { TORE, imHangar } from './hangar.js';
import { DROHNE, FORT, abstand, drohnen, richtung, richtungNr, setzeHin } from './zustand.js';

const FLIEGT = 460, KREISEN = 0.16;           // Pixel pro Sekunde, und Schritte auf dem Kreis (128 sind eine Runde)

export const hoechstens = (z, b) => {
  const zwei = z.spieler.length > 1;
  return b.wut ? (zwei ? DROHNEN.zuZweitWut : DROHNEN.alleinWut) : zwei ? DROHNEN.zuZweit : DROHNEN.allein;
};

function neueDrohne(z, wo) {
  const belegt = drohnen(z).map((g) => g.nr);
  let nr = 0;
  while (belegt.includes(nr)) nr++;
  return neuerGegner(z, { art: DROHNE, ...wo, radius: DROHNEN.radius, leben: DROHNEN.leben, heilungschance: DROHNEN.heilungsfund, nr, heilt: false, geht: false });
}

const platzVon = (z, b, g) => {
  const n = hoechstens(z, b), r = richtungNr((g.nr * 128) / n + z.schritt * KREISEN), weit = 172 + (g.nr % 2) * 24;
  return imHangar({ x: b.ort.x + r.x * weit * 1.1, y: b.ort.y + r.y * weit * 0.95 }, 34);
};

export function rufeAlle(z, b) { while (drohnen(z).length < hoechstens(z, b)) neueDrohne(z, { x: FORT, y: FORT }); }
export function setzeUmDenBoss(z, b) { for (const g of drohnen(z)) setzeHin(g, platzVon(z, b, g)); }

export function drohneWeg(z, b, g) { if (!g.geht) b.neueDrohnen.push(z.schritt + DROHNEN.wiederNach); }

// In der zweiten Phase sind es weniger. Die mit den höchsten Nummern fliegen davon.
export function schickeWeg(z, b) {
  const da = drohnen(z).sort((a, c) => a.nr - c.nr), n = hoechstens(z, b);
  da.slice(n).forEach((g) => { g.geht = true; });
  da.slice(0, n).forEach((g, i) => { g.nr = i; });
  b.neueDrohnen = b.neueDrohnen.slice(0, Math.max(0, n - da.length));
}

function fliege(g, nach) {
  const d = abstand(g, nach), weg = Math.min(d, FLIEGT * TAKT), r = richtung(g, nach);
  g.x += r.x * weg; g.y += r.y * weg;
  return d - weg;
}

export const heilgrenze = (b, g) => (b.wut ? g.maxLeben * PHASE_2 : g.maxLeben);

export function rechneDrohnen(z, b, boss) {
  // Nachschub kommt abwechselnd durch die beiden Tore, aber nicht, während der Boss in der Luft ist.
  const faellig = b.neueDrohnen.filter((s) => z.schritt >= s);
  b.neueDrohnen = b.neueDrohnen.filter((s) => z.schritt < s);
  for (const s of faellig) {
    if (drohnen(z).filter((g) => !g.geht).length < hoechstens(z, b)) setzeHin(neueDrohne(z, TORE[s % 2]), TORE[s % 2]);
  }
  const da = lebende(z.spieler), runde = DROHNEN.schiessen + DROHNEN.heilen, n = hoechstens(z, b);
  let heilen = 0;
  for (const g of drohnen(z)) {
    g.heilt = false;
    if (g.geht) {
      const tor = TORE[g.x < TORE[0].x + TORE[1].x - g.x ? 0 : 1];
      if (fliege(g, tor) < 1) z.gegner = z.gegner.filter((o) => o !== g);
      continue;
    }
    const daran = fliege(g, platzVon(z, b, g)) < 40;
    if (b.zustand !== 'steht' && b.zustand !== 'decke') continue;
    const t = (z.schritt + Math.floor((g.nr * runde) / n)) % runde;
    if (t >= DROHNEN.schiessen && daran && heilen < DROHNEN.zugleich && b.zustand === 'steht' && boss.leben < heilgrenze(b, boss)) {
      g.heilt = true; heilen++;
      boss.leben = Math.min(heilgrenze(b, boss), boss.leben + Math.max(DROHNEN.heiltWenig, DROHNEN.heilt * b.schaden) * TAKT);
      continue;
    }
    if (t % DROHNEN.takt !== 60 || !da.length) continue;
    const ziel = da.reduce((a, s) => (abstand(s, g) < abstand(a, g) ? s : a));
    schiesse(z, { x: g.x, y: g.y, richtung: richtung(g, ziel), team: 'gegner', schaden: DROHNEN.schaden, tempo: DROHNEN.tempo, radius: 7, von: g.id });
  }
}
