// Mit der Erweiterung Strahl schießt er sofort beim Drücken geradeaus. Sonst gilt:
// Taste halten schiebt den Zielkreis nach vorn, beim Loslassen fliegt die Granate dorthin, über Einrichtung hinweg.
import { FARBEN, SICHT_B, SICHT_H } from '../../kern/werte.js';
import { gegenstand, werteVon } from '../../kern/gegenstaende.js';
import { wandDazwischen } from '../../kern/einrichtung.js';
import { imBild } from '../../kern/kamera.js';
import { inWand } from '../../kern/kollision.js';
import { PIXEL, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN, SPIELERREIHE } from '../../kern/pixel/farben.js';
import { schiesseFaecher, spiegle } from '../faecher.js';
import { loestSelbstAus } from '../erweiterungen/standardisierung.js';
import { PROJEKTIL, SCHADEN } from '../treffer.js';
import { imUmbau, mitTurm } from './turretmode.js';
import { SCHULTERN, bis, feuere, geradeaus, knallWerte, schultermuendung, schultertool, seit } from './schulter.js';

const ANFANG = 120;                   // so weit vorn erscheint der Zielkreis
const TEMPO = 10;                     // so weit wandert er pro Schritt
const RAND = 40;                      // so weit bleibt er vom Bildschirmrand weg, damit man immer sieht, wohin man wirft
const RADIUS = 8;

gegenstand('granatwerfer', {
  name: 'Granatwerfer', art: 'schulter',
  keywords: ['projektil', 'schaden', 'cooldown', 'explosion', 'flaeche'],
  werte: {
    schaden: 45, schussrate: 1 / 5, tempo: 620, explosionsradius: 156,
    ...SCHADEN, ...PROJEKTIL, ladungen: 0, strahlbreite: 21,
  },
  besser: { schaden: 'mehr' },
  // 1 und 2: Rückstoß, 3 und 4: die Trommel dreht sich weiter
  animation(z, s, g) {
    const a = seit(z, g);
    return a < 3 ? 1 : a < 7 ? 2 : bis(z, g) > 0 ? 3 + (Math.floor(a / 8) % 2) : 0;
  },
  teile(nr = 0) {
    const zurueck = [0, -2.4, -1.2, 0, 0][nr], leer = nr >= 3, teile = [
      { form: 'kasten', x: -3, y: 0.8, b: 7, h: 4, ecke: 1, farbe: 'metall', ton: 2 },
      { form: 'kasten', x: 8 + zurueck, y: 0.8, b: 6, h: 4, farbe: 'metall', ton: 4 },
      { form: 'kasten', x: 10.8 + zurueck, y: 0.8, b: 1.8, h: 5.4, farbe: 'metall', ton: 3 },
      { form: 'kreis', x: 3.4, y: 0.8, r: 3.8, farbe: 'oliv', ton: 3 },
    ];
    for (let i = 0; i < 6; i++) {
      const w = ((i + (nr === 4 ? 0.5 : 0)) / 6) * 2 * Math.PI;
      teile.push({ form: 'kreis', x: 3.5 + Math.cos(w) * 2.4, y: 0.7 + Math.sin(w) * 2.4, r: 0.95, farbe: leer ? 'kette' : 'gruen', ton: leer ? 1 : 4, flach: true });
    }
    if (nr === 1) teile.push({ form: 'vieleck', punkte: [[9, -1.8], [14, 0.8], [9, 3.4]], farbe: 'feuer', ton: 5, flach: true });
    return teile;
  },
});

// Der Zielkreis bleibt vor Wänden und im Bild stehen. s braucht nur x, y und ziel.
export function zielweite(z, s, weite) {
  const frei = (d) => {
    const x = s.x + s.ziel.x * d, y = s.y + s.ziel.y * d;
    return Math.abs(x - z.kamera.x) <= SICHT_B / 2 - RAND && Math.abs(y - z.kamera.y) <= SICHT_H / 2 - RAND && !inWand(z, x, y, RADIUS);
  };
  let d = 0;
  while (d + 8 <= weite && frei(d + 8)) d += 8;
  return d;
}

const NAH = 8;
export const nachHinten = (s) => ({ x: -s.ziel.x, y: -s.ziel.y });

// Von ab zu der Stelle, die weite vor s liegt, in Richtung ziel. Steht dort direkt eine Wand, fliegt sie einfach geradeaus.
function wurf(z, s, ab, ziel, weite) {
  const d = zielweite(z, { x: s.x, y: s.y, ziel }, weite);
  if (d <= 40) return { ...ab, richtung: ziel, reichweite: NAH };
  const dx = s.x + ziel.x * d - ab.x, dy = s.y + ziel.y * d - ab.y, l = Math.sqrt(dx * dx + dy * dy);
  return { ...ab, richtung: { x: dx / l, y: dy / l }, reichweite: l };
}

const SEITLICH = 60, VON_SELBST = 300;       // so weit neben der Ziellinie darf ein Gegner stehen, und so weit fliegt sie ohne einen
// Standardisierung: auf den nächsten Gegner, auf den man zielt, sonst mittelweit nach vorn
export function weiteVonSelbst(z, s) {
  let best = null;
  for (const o of z.gegner) {
    const dx = o.x - s.x, dy = o.y - s.y, vorn = dx * s.ziel.x + dy * s.ziel.y, quer = Math.abs(dx * s.ziel.y - dy * s.ziel.x);
    if (o.tot || vorn <= 0 || quer > SEITLICH + o.radius || !imBild(z, o) || (best !== null && vorn >= best) || wandDazwischen(z, s, o)) continue;
    best = vorn;
  }
  return best ?? VON_SELBST;
}

schultertool('granatwerfer', {
  druecke(z, s, g, w, slot) {
    if (w.strahl) feuere(z, s, g, w, slot);
    else if (loestSelbstAus(g)) feuere(z, s, g, w, slot, weiteVonSelbst(z, s));
    else s.zielt[slot] = { id: g.id, weite: ANFANG };
  },
  schuss(z, s, w, slot, weite) {
    const granate = { ...knallWerte(w), radius: RADIUS, team: 'spieler', farbe: FARBEN[s.platz], von: s.id, aussehen: 'granate' };
    if (w.strahl) { schiesseFaecher(z, w, { ...granate, ...geradeaus(s, slot) }, { um: s }); return; }
    const { x, y } = spiegle({ ...schultermuendung(s, slot), richtung: s.ziel }, s);
    schiesseFaecher(z, w, { ...granate, ...wurf(z, s, schultermuendung(s, slot), s.ziel, weite), bogen: true }, {
      um: s, hinten: w.spiegeln > 0 ? wurf(z, s, { x, y }, nachHinten(s), weite) : {},
      aussen: (richtung, a) => (a.reichweite <= NAH ? {} : { reichweite: Math.max(NAH, zielweite(z, { x: a.x, y: a.y, ziel: richtung }, a.reichweite)) }),
    });
  },
});

// Einmal pro Schritt: Kreis weiterschieben oder werfen.
export function rechneZielen(z, s, eingabe) {
  for (const slot of SCHULTERN) {
    const ziel = s.zielt[slot], g = s.slots[slot];
    if (!ziel) continue;
    if (g?.id !== ziel.id || imUmbau(s)) { s.zielt[slot] = null; continue; }     // inzwischen ausgebaut oder umgesteckt
    const w = mitTurm(s, werteVon(g));
    if (eingabe?.[slot]) { ziel.weite = Math.min(SICHT_B, ziel.weite + TEMPO); continue; }
    s.zielt[slot] = null;
    feuere(z, s, g, w, slot, ziel.weite);
  }
}

function maleKreis(ctx, z, s, { x, y }, richtung, weite, r) {
  const d = zielweite(z, { x: s.x, y: s.y, ziel: richtung }, weite), mx = x + richtung.x * d, my = y + richtung.y * d;
  const farbe = SPIELERREIHE[s.platz], striche = 48;
  ctx.fillStyle = REIHEN[farbe][4];
  for (let i = 0; i < striche; i++) {
    if (i % 4 === 3) continue;
    const w = (i / striche) * 2 * Math.PI + z.schritt * 0.012;
    ctx.fillRect(Math.round((mx + Math.cos(w) * r) / PIXEL) * PIXEL, Math.round((my + Math.sin(w) * r) / PIXEL) * PIXEL, 2 * PIXEL, 2 * PIXEL);
  }
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ctx.fillRect(mx + (a * 4 - 1) * PIXEL, my + (b * 4 - 1) * PIXEL, 2 * PIXEL, 2 * PIXEL);
  maleSchein(ctx, mx, my, 16, farbe, 0.3);
}

export function maleZielkreise(ctx, z, bild) {
  for (const s of z.spieler) {
    for (const slot of SCHULTERN) {
      const ziel = s.zielt[slot], g = s.slots[slot];
      if (s.tot || !ziel || g?.id !== ziel.id) continue;
      const w = werteVon(g);
      for (const richtung of w.spiegeln > 0 ? [s.ziel, nachHinten(s)] : [s.ziel]) maleKreis(ctx, z, s, bild.pos(s), richtung, ziel.weite, w.explosionsradius);
    }
  }
}
