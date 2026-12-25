// Mit der Erweiterung Strahl schießt er sofort beim Drücken geradeaus. Sonst gilt:
// Taste halten schiebt den Zielkreis nach vorn, beim Loslassen fliegt die Granate dorthin, über Einrichtung hinweg.
import { FARBEN, SICHT_B, SICHT_H } from '../../kern/werte.js';
import { gegenstand, werteVon } from '../../kern/gegenstaende.js';
import { inWand } from '../../kern/kollision.js';
import { PIXEL, maleSchein } from '../../kern/pixel/bilder.js';
import { REIHEN, SPIELERREIHE } from '../../kern/pixel/farben.js';
import { schiesseFaecher } from '../faecher.js';
import { PROJEKTIL, SCHADEN } from '../treffer.js';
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

schultertool('granatwerfer', {
  druecke(z, s, g, w, slot) {
    if (w.strahl) feuere(z, s, g, w, slot);
    else s.zielt[slot] = { id: g.id, weite: ANFANG };
  },
  schuss(z, s, w, slot, weite) {
    const granate = { ...knallWerte(w), radius: RADIUS, team: 'spieler', farbe: FARBEN[s.platz], von: s.id, aussehen: 'granate' };
    if (w.strahl) { schiesseFaecher(z, w, { ...granate, ...geradeaus(s, slot) }); return; }
    const ab = schultermuendung(s, slot), d = zielweite(z, s, weite);
    const dx = s.x + s.ziel.x * d - ab.x, dy = s.y + s.ziel.y * d - ab.y, l = Math.sqrt(dx * dx + dy * dy);
    const nah = d <= 40;              // steht man direkt vor einer Wand, fliegt sie einfach geradeaus
    schiesseFaecher(z, w, {
      ...granate, ...ab, richtung: nah ? s.ziel : { x: dx / l, y: dy / l }, reichweite: nah ? 8 : l, bogen: true,
    }, { aussen: (richtung) => (nah ? {} : { reichweite: Math.max(8, zielweite(z, { ...ab, ziel: richtung }, l)) }) });
  },
});

// Einmal pro Schritt: Kreis weiterschieben oder werfen.
export function rechneZielen(z, s, eingabe) {
  for (const slot of SCHULTERN) {
    const ziel = s.zielt[slot], g = s.slots[slot];
    if (!ziel) continue;
    if (g?.id !== ziel.id) { s.zielt[slot] = null; continue; }     // inzwischen ausgebaut oder umgesteckt
    const w = werteVon(g);
    if (eingabe?.[slot]) { ziel.weite = Math.min(SICHT_B, ziel.weite + TEMPO); continue; }
    s.zielt[slot] = null;
    feuere(z, s, g, w, slot, ziel.weite);
  }
}

export function maleZielkreise(ctx, z, bild) {
  for (const s of z.spieler) {
    for (const slot of SCHULTERN) {
      const ziel = s.zielt[slot], g = s.slots[slot];
      if (s.tot || !ziel || g?.id !== ziel.id) continue;
      const { x, y } = bild.pos(s), d = zielweite(z, s, ziel.weite), mx = x + s.ziel.x * d, my = y + s.ziel.y * d;
      const farbe = SPIELERREIHE[s.platz], r = werteVon(g).explosionsradius, striche = 48;
      ctx.fillStyle = REIHEN[farbe][4];
      for (let i = 0; i < striche; i++) {
        if (i % 4 === 3) continue;
        const w = (i / striche) * 2 * Math.PI + z.schritt * 0.012;
        ctx.fillRect(Math.round((mx + Math.cos(w) * r) / PIXEL) * PIXEL, Math.round((my + Math.sin(w) * r) / PIXEL) * PIXEL, 2 * PIXEL, 2 * PIXEL);
      }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ctx.fillRect(mx + (a * 4 - 1) * PIXEL, my + (b * 4 - 1) * PIXEL, 2 * PIXEL, 2 * PIXEL);
      maleSchein(ctx, mx, my, 16, farbe, 0.3);
    }
  }
}
