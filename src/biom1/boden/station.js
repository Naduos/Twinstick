// Außenwände und Hofplatten der Station. Nach außen verschluckt der Sand die Platten.
import { PIXEL } from '../../kern/pixel/bilder.js';
import { REIHEN, streu, stufe } from '../../kern/pixel/farben.js';
import { abstandZurForm, kastenUm, wertBei } from '../feld.js';
import { REIHE } from '../farben.js';
import { rauschen } from '../rauschen.js';
import { zittern } from './stueck.js';

export function stationsfarbe(st, x, y, i, d, warnstreifen) {
  const h = d[i], u = ((x % 32) + 32) % 32, v = ((y % 24) + 24) % 24, art = streu(Math.floor(x / 32), Math.floor(y / 24), 3);
  if (h > 5 && h < 10 && warnstreifen) return (x + y) % 12 < 6 ? REIHEN.gelb[3] : REIHEN.kette[1];
  const weh = rauschen(x / 19, y / 13, 61) - h * 0.012;
  if (h > 4 && weh > 0.7) return REIHE.sand[stufe(2.6 + (weh - 0.7) * 6 + zittern(x, y))];
  let t = h <= 1 ? (st.licht(d, i) > 0 ? 5 : 1.2) : h <= 3 ? 4 : h <= 4 ? 0.6 : u === 0 || v === 0 ? 1 : u === 1 || v === 1 ? 3.6 : 2.6 + (art - 0.5) * 0.7;
  if (h > 4 && art < 0.2 && u > 8 && u < 25 && v > 6 && v < 18) t = v % 3 ? 2 : 0.6;               // Lüftung
  if (h > 4 && art > 0.86 && u > 10 && u < 22 && v > 6 && v < 18) t = u === 11 || v === 7 ? 4.6 : 3.4;   // Klappe
  return REIHE.huelle[stufe(t + zittern(x, y) * 0.6 + (rauschen(x / 9, y / 9, 62) - 0.5))];
}

// nah: Abstand zur Station. Gibt null zurück, wo schon Sand liegt.
export function plattenfarbe(x, y, nah, schatten) {
  const k = 1 - nah / 40 + (rauschen(x / 17, y / 17, 63) - 0.5) * 0.9;
  if (k <= 0.42) return null;
  const u = ((x % 24) + 24) % 24, v = ((y % 24) + 24) % 24;
  let t = 3 + (streu(Math.floor(x / 24), Math.floor(y / 24), 64) - 0.5) * 0.8 - (u === 0 || v === 0 ? 1.5 : 0) + (u === 1 || v === 1 ? 0.6 : 0);
  if (rauschen(x / 6, y / 6, 65) > 0.72) t -= 0.8;
  if (k < 0.5) t += 0.7;
  return REIHE.huelle[stufe(t - (schatten ? 2 : 0) + zittern(x, y) * 0.9)];
}

// Lampen an geraden Stationswänden, in Bildpunkten: { x, y, quer }
export function stationslampen(plan, feld) {
  const lampen = [], ALLE = 420, wert = (x, y) => wertBei(feld, x, y);
  for (const f of plan.formen) {
    if (!f.raum || f.art !== 'kasten') continue;
    const { x0, y0, x1, y1 } = kastenUm(f);
    plan.seiten[f.gebiet].forEach((station, s) => {
      if (!station) return;
      const quer = s % 2, von = quer ? x0 : y0, lang = quer ? x1 - x0 : y1 - y0, fest = [x1, y1, x0, y0][s], raus = s < 2 ? 1 : -1, anzahl = Math.floor(lang / ALLE);
      for (let k = 0; k < anzahl; k++) {
        const a = von + (lang * (k + 0.5)) / anzahl, ort = (weg) => (quer ? [a, fest + raus * weg] : [fest + raus * weg, a]);
        if (wert(...ort(30)) <= 0 || wert(...ort(-30)) > 0 || streu(a, fest, 66) < 0.25) continue;
        const [x, y] = ort(3);
        lampen.push({ x: Math.round(x / PIXEL), y: Math.round(y / PIXEL), quer });
      }
    });
  }
  return lampen;
}

// Durchgänge zwischen zwei Höfen haben gelbe Streifen am Rand.
export const amDurchgang = (formen) => {
  const wege = formen.filter((f) => f.art === 'kasten' && !f.raum && f.gebiet !== undefined && !f.hart);
  return (x, y) => wege.some((f) => abstandZurForm(f, x * PIXEL, y * PIXEL) < 50);
};
