// Gänge: suchen einen Weg zwischen zwei Anschlüssen und bekommen Kurven, Winkel und Kreuzungen.
import { zufall, zufallGanz } from '../kern/zufall.js';
import { eckwand, ellipse } from '../kern/formen.js';
import {
  ABSTAND, FELD, GANG_X, GANG_Y, GESPERRT, GROESSE, LEER, RAND_RAUM, RAND_X, RAND_Y, RICHTUNGEN,
  alleSind, fuelle, sperre,
} from './raster.js';
import { tuerBereich, viertel } from './raeume.js';

// Breite in Feldern: 2 = nur hintereinander, 7 = fünf Roboter nebeneinander
export const BREITEN = [2, 2, 3, 3, 4, 5, 6, 7, 7];

export const LAENGSTER = 34;       // Felder, gut ein Bildschirm

// Ein Anschluss ist die Stelle, an der ein Gang beginnt: das Quadrat (x, y, w) direkt hinter
// dem Stummel, der durch die Wand führt. d = Richtung nach außen.
function anschluss(plan, kante, laengs, d, w, erlaubt) {
  const { x: dx, y: dy } = RICHTUNGEN[d];
  const quer = d % 2;
  // Stummel: ABSTAND Felder tief, w Felder breit
  const sx = quer ? laengs : dx > 0 ? kante : kante - ABSTAND;
  const sy = quer ? (dy > 0 ? kante : kante - ABSTAND) : laengs;
  const stummel = { x: sx, y: sy, b: quer ? w : ABSTAND, h: quer ? ABSTAND : w };
  const x = quer ? laengs : dx > 0 ? kante + ABSTAND : kante - ABSTAND - w;
  const y = quer ? (dy > 0 ? kante + ABSTAND : kante - ABSTAND - w) : laengs;
  if (!alleSind(plan, stummel.x, stummel.y, stummel.b, stummel.h, erlaubt)) return null;
  if (!alleSind(plan, x, y, w, w, LEER)) return null;
  return { x, y, w, d, stummel };
}

export function raumAnschluesse(plan, r, w) {
  const liste = [];
  for (let seite = 0; seite < 4; seite++) {
    const bereich = tuerBereich(r, seite, w);
    if (!bereich) continue;
    const kante = [r.x + r.b, r.y + r.h, r.x, r.y][seite];
    for (let pos = bereich[0]; pos <= bereich[1]; pos++) {
      const a = anschluss(plan, kante, (seite % 2 ? r.x : r.y) + pos, seite, w, RAND_RAUM);
      if (a) liste.push({ ...a, raum: r.id, seite, pos });
    }
  }
  return liste;
}

// Abzweigungen von einem geraden Stück Gang. beide = gegenüber ist auch Platz, ergibt eine echte Kreuzung.
export function gangAnschluesse(plan, s, w) {
  const liste = [], [g, rand] = s.quer ? [GANG_Y, RAND_Y] : [GANG_X, RAND_X];
  for (let l = s.von; l + w <= s.bis; l++) {
    const mitteFrei = s.quer ? alleSind(plan, s.kante, l, s.w, w, g) : alleSind(plan, l, s.kante, w, s.w, g);
    if (!mitteFrei) continue;
    const [vor, zurueck] = s.quer ? [0, 2] : [1, 3];
    const a = anschluss(plan, s.kante + s.w, l, vor, w, rand), b = anschluss(plan, s.kante, l, zurueck, w, rand);
    const mitte = s.quer ? { x: s.kante, y: l, b: s.w, h: w } : { x: l, y: s.kante, b: w, h: s.w };
    if (a) liste.push({ ...a, gang: s.gang, mitte, beide: b });
    if (b) liste.push({ ...b, gang: s.gang, mitte, beide: a });
  }
  return liste;
}

// Kürzester Weg für ein Quadrat w x w vom Anschluss a zum Anschluss b.
// Andere Gänge darf er nur gerade und quer kreuzen. Gibt die Eckpunkte zurück oder null.
export function sucheWeg(plan, a, b, eckenPreis) {
  const w = a.w, RAUM_UM = 20;
  const x0 = Math.max(8, Math.min(a.x, b.x) - RAUM_UM), y0 = Math.max(8, Math.min(a.y, b.y) - RAUM_UM);
  const x1 = Math.min(GROESSE - 8 - w, Math.max(a.x, b.x) + RAUM_UM), y1 = Math.min(GROESSE - 8 - w, Math.max(a.y, b.y) + RAUM_UM);
  const breite = x1 - x0 + 1, hoehe = y1 - y0 + 1;
  const kosten = new Int32Array(breite * hoehe * 4).fill(0x3fffffff), vorher = new Int32Array(breite * hoehe * 4).fill(-1);
  const eimer = [];
  const rest = (x, y) => Math.abs(x - b.x) + Math.abs(y - b.y);      // so weit ist es mindestens noch
  const lege = (x, y, d, k, von) => {
    const n = ((y - y0) * breite + x - x0) * 4 + d;
    if (k >= kosten[n]) return;
    kosten[n] = k; vorher[n] = von;
    (eimer[k + rest(x, y)] ??= []).push(n);
  };
  const { was } = plan;
  // Was liegt in der Reihe, in die sich das Quadrat als Nächstes schiebt? -1 = gemischt
  const reihe = (x, y, d) => {
    let art = -1;
    for (let i = 0; i < w; i++) {
      const fx = d === 0 ? x + w - 1 : d === 2 ? x : x + i, fy = d === 1 ? y + w - 1 : d === 3 ? y : y + i;
      const f = was[fy * GROESSE + fx];
      if (i && f !== art) return -1;
      art = f;
    }
    return art;
  };
  const innen = (x, y) => x >= x0 && y >= y0 && x <= x1 && y <= y1;
  lege(a.x, a.y, a.d, 0, -1);
  for (let e = 0; e < eimer.length; e++) {
    for (const n of eimer[e] ?? []) {
      const d = n % 4, m = (n - d) / 4, x = (m % breite) + x0, y = Math.floor(m / breite) + y0, k = kosten[n];
      if (k + rest(x, y) !== e) continue;
      if (x === b.x && y === b.y && d !== b.d) {
        const punkte = ecken(n, vorher, breite, x0, y0);
        return laenge(punkte) > LAENGSTER || beruehrtSichSelbst(punkte, w) ? null : punkte;
      }
      for (const nd of [d, (d + 1) % 4, (d + 3) % 4]) {
        const r = RICHTUNGEN[nd];
        // Nach einer Ecke erst ein Stück geradeaus, damit Kurven Platz haben.
        const mindestens = nd === d ? 1 : w + 2;
        let nx = x, ny = y, ok = true;
        for (let i = 0; i < mindestens && ok; i++) {
          nx += r.x; ny += r.y;
          ok = innen(nx, ny) && reihe(nx, ny, nd) === LEER;
        }
        if (ok) { lege(nx, ny, nd, k + mindestens + (nd === d ? 0 : eckenPreis), n); continue; }
        if (nd !== d) continue;
        // Anderen Gang quer kreuzen: geradeaus, bis das Quadrat ganz dahinter liegt.
        const [gang, rand] = nd % 2 ? [GANG_X, RAND_X] : [GANG_Y, RAND_Y];
        let frei = 0, schritte = 0;
        nx = x; ny = y;
        while (frei < w) {
          nx += r.x; ny += r.y; schritte++;
          if (!innen(nx, ny)) break;
          const art = reihe(nx, ny, nd);
          if (art === LEER) frei++;
          else if (art === gang || art === rand) frei = 0;
          else break;
        }
        if (frei >= w) lege(nx, ny, nd, k + schritte, n);
      }
    }
  }
  return null;
}

function ecken(n, vorher, breite, x0, y0) {
  const weg = [];
  for (let m = n; m >= 0; m = vorher[m]) {
    const d = m % 4, p = (m - d) / 4;
    weg.push({ x: (p % breite) + x0, y: Math.floor(p / breite) + y0, d });
  }
  weg.reverse();
  // Nur Anfang, Ende und die Stellen, an denen die Richtung wechselt.
  return weg.filter((p, i) => i === 0 || i === weg.length - 1 || p.d !== weg[i + 1].d);
}

// Länge samt der beiden Stummel an den Enden
const laenge = (punkte) => 2 * ABSTAND + punkte.slice(1).reduce((s, p, i) => s + Math.abs(p.x - punkte[i].x) + Math.abs(p.y - punkte[i].y), 0);

function beruehrtSichSelbst(punkte, w) {
  const stuecke = punkte.slice(1).map((p, i) => rechteck(punkte[i], p, w));
  const nah = (r, s) => r.x < s.x + s.b + ABSTAND && s.x < r.x + r.b + ABSTAND && r.y < s.y + s.h + ABSTAND && s.y < r.y + r.h + ABSTAND;
  return stuecke.some((r, i) => stuecke.some((s, j) => j > i + 1 && nah(r, s)));
}

const rechteck = (p, q, w) => ({
  x: Math.min(p.x, q.x), y: Math.min(p.y, q.y),
  b: Math.abs(p.x - q.x) + w, h: Math.abs(p.y - q.y) + w,
});

// Baut den Gang: Boden öffnen, Ecken runden, Felder für spätere Gänge markieren.
export function baueGang(q, plan, a, b, punkte) {
  const w = a.w, id = plan.gaenge.length;
  const rund = zufall(q) < 0.5;                     // ein Gang hat entweder runde Kurven oder eckige Winkel
  const gang = { id, w, laenge: laenge(punkte), stuecke: [], kurven: [], winkel: 0, kreuzungen: 0, enden: [a, b].map((e) => (e.raum === undefined ? { gang: e.gang } : { raum: e.raum })) };
  plan.gaenge.push(gang);
  const oeffne = (r) => { fuelle(plan.offen, r.x, r.y, r.b, r.h, 1); gang.stuecke.push(r); };

  const eckig = [];                                 // Bereiche, in denen später nichts abzweigen darf
  const seiten = punkte.map(() => 0);               // so viel eines geraden Stücks gehört schon zur Kurve
  const biegung = (i) => {
    const p = punkte[i];
    const rein = i === 0 ? a.d : i === punkte.length - 1 ? richtungVon(punkte[i - 1], p, a.d) : p.d;
    const raus = i === punkte.length - 1 ? (b.d + 2) % 4 : richtungVon(p, punkte[i + 1], a.d);
    return rein === raus ? null : { rein, raus };
  };
  punkte.forEach((p, i) => {
    const k = biegung(i);
    if (!k) return;
    let ri = 0;
    if (rund) {
      const platz = (j) => (j < 0 || j >= punkte.length - 1 ? 0 : Math.abs(punkte[j].x - punkte[j + 1].x) + Math.abs(punkte[j].y - punkte[j + 1].y) - w);
      const max = Math.min(5, Math.floor(platz(i - 1) / 2), Math.floor(platz(i) / 2));
      for (ri = Math.max(0, max); ri > 0; ri--) if (alleSind(plan, ...innenfeld(p, k, w, ri), LEER)) break;
    }
    if (rund) {
      const [ix, iy, ib, ih] = innenfeld(p, k, w, ri);
      const feld = { x: Math.min(ix, p.x), y: Math.min(iy, p.y), b: w + ri, h: w + ri };
      gang.kurven.push({ p, k, ri, feld });
      eckig.push(feld);
    } else {
      gang.winkel++;
      eckig.push({ x: p.x, y: p.y, b: w, h: w });
    }
  });

  const inEcke = (x, y) => eckig.some((e) => !e.kreuz && x >= e.x && y >= e.y && x < e.x + e.b && y < e.y + e.h);

  // Gerade Stücke
  for (let i = 0; i + 1 < punkte.length; i++) {
    const s = rechteck(punkte[i], punkte[i + 1], w);
    if (s.b === w && s.h === w) continue;
    const quer = s.b === w;                         // senkrecht
    for (let y = s.y; y < s.y + s.h; y++) {
      for (let x = s.x; x < s.x + s.b; x++) if (plan.was[y * GROESSE + x] === (quer ? GANG_X : GANG_Y) && !inEcke(x, y)) eckig.push({ x, y, b: 1, h: 1, kreuz: true });
    }
    oeffne(s);
    fuelle(plan.was, s.x, s.y, s.b, s.h, quer ? GANG_Y : GANG_X);
    const nurLeer = (f) => f === LEER;
    if (quer) {
      fuelle(plan.was, s.x - ABSTAND, s.y, ABSTAND, s.h, RAND_Y, nurLeer); fuelle(plan.was, s.x + w, s.y, ABSTAND, s.h, RAND_Y, nurLeer);
      plan.strecken.push({ gang: id, quer: true, kante: s.x, von: s.y, bis: s.y + s.h, w });
    } else {
      fuelle(plan.was, s.x, s.y - ABSTAND, s.b, ABSTAND, RAND_X, nurLeer); fuelle(plan.was, s.x, s.y + w, s.b, ABSTAND, RAND_X, nurLeer);
      plan.strecken.push({ gang: id, quer: false, kante: s.y, von: s.x, bis: s.x + s.b, w });
    }
  }
  if (punkte.length === 1 || !gang.stuecke.length) oeffne({ x: a.x, y: a.y, b: w, h: w });
  for (const k of gang.kurven) fuelle(plan.offen, k.feld.x, k.feld.y, k.feld.b, k.feld.h, 1);
  if (eckig.some((e) => e.kreuz)) gang.kreuzungen++;
  for (const e of eckig) sperre(plan, e.x, e.y, e.b, e.h);

  for (const e of [a, b]) {
    oeffne(e.stummel);
    sperre(plan, e.stummel.x, e.stummel.y, e.stummel.b, e.stummel.h);
    sperre(plan, e.x, e.y, w, w);
    if (e.raum !== undefined) plan.raeume[e.raum].tueren.push({ seite: e.seite, pos: e.pos, w, gang: id });
    else { gang.kreuzungen++; sperre(plan, e.mitte.x, e.mitte.y, e.mitte.b, e.mitte.h); if (e.beide) plan.kreuzungen.push({ ...e.beide, gang: e.gang, mitte: e.mitte }); }
  }
  return gang;
}

const richtungVon = (p, q, sonst) => (q.x > p.x ? 0 : q.x < p.x ? 2 : q.y > p.y ? 1 : q.y < p.y ? 3 : sonst);

// Zusätzliches Quadrat innen an der Kurve: [x, y, b, h]
function innenfeld(p, { rein, raus }, w, ri) {
  const a = RICHTUNGEN[(rein + 2) % 4], b = RICHTUNGEN[raus];
  const x = a.x + b.x, y = a.y + b.y;               // zeigt von der Ecke nach innen
  return [x > 0 ? p.x + w : p.x - ri, y > 0 ? p.y + w : p.y - ri, ri, ri];
}

// Runde Wände einer Kurve, in Pixeln: innen eine Viertelscheibe, außen die weggerundete Ecke.
export function kurvenWaende({ p, k, ri, feld }, w) {
  const [ix, iy] = innenfeld(p, k, w, ri);
  const sx = ix > p.x ? -1 : 1, sy = iy > p.y ? -1 : 1;                  // von der Kurvenmitte zum Gang
  const mx = (sx > 0 ? feld.x : feld.x + feld.b) * FELD, my = (sy > 0 ? feld.y : feld.y + feld.h) * FELD;
  const r = ri * FELD, R = (w + ri) * FELD;
  const aussen = viertel(mx, my, R, R, sx, sy);
  if (!ri) return aussen;
  const bogen = ellipse(0, 0, r, r).slice(0, 8).concat({ x: 0, y: r }).map((q) => ({ x: mx + sx * q.x, y: my + sy * q.y }));
  return [eckwand([{ x: mx, y: my }, ...bogen]), ...aussen];
}

export const zufallsbreite = (q) => BREITEN[zufallGanz(q, 0, BREITEN.length - 1)];
