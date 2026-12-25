// Blattkränze für Blumen, Schnapper und den Pflanzenwall
import { FLACH, imKreis, linie } from './formteile.js';

const blatt = (c, s, von, bis, dick, farbe, ton) => {
  const nx = -s * dick, ny = c * dick, m = (von + bis) / 2;
  return [{ form: 'vieleck', punkte: [[c * von, s * von], [c * m + nx, s * m + ny], [c * bis, s * bis], [c * m - nx, s * m - ny]], farbe, ton },
    linie(c * von, s * von, c * (bis - 2), s * (bis - 2), 0.9, farbe, Math.max(0, ton - 1), FLACH)];
};
export const blaetter = (n, von, bis, dick, farbe, ton, ab = 0) => imKreis(n, (c, s, i) => blatt(c, s, von, bis - (i % 2) * 2, dick, farbe, ton), ab);
