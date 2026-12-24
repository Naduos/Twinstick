import { TAKT } from '../../kern/werte.js';
import { stationVon } from '../../kern/run.js';

const zwei = (n) => String(n).padStart(2, '0');

// Aus Schritten wird 4:07 oder 1:04:12
export function zeittext(schritte) {
  const s = Math.floor(schritte * TAKT), h = Math.floor(s / 3600), min = Math.floor(s / 60) % 60;
  return h ? `${h}:${zwei(min)}:${zwei(s % 60)}` : `${min}:${zwei(s % 60)}`;
}

export function stationstext(nummer) {
  const s = stationVon(nummer);
  if (s.endboss) return 'Endboss';
  return s.art === 'boss' ? `Boss ${s.abschnitt}` : `Level ${s.levelImRun}`;
}
