// Leuchtende Adern im Boden des Baus. Sie sind nur ein Bild: weich geschwungen, verzweigt, zum Ende hin dünner.
import { PIXEL } from '../../kern/pixel/bilder.js';
import { streu } from '../../kern/pixel/farben.js';
import { rauschen } from '../rauschen.js';

export function neueAdern(welt) {
  const adern = [], saat = welt.bauplan.saat;
  const wachse = (x, y, w, lang, s, dick, tief) => {
    const punkte = [];
    adern.push(punkte);
    for (let i = 0; i < lang; i++) {
      w += (rauschen(i / 7, s * 0.37, 211) - 0.5) * 0.34;
      x += Math.cos(w) * 2.2; y += Math.sin(w) * 2.2;
      punkte.push([x, y, dick * (1 - (i / lang) * 0.75)]);
      if (tief < 1 && i > 5 && i % 36 === (s * 5) % 36) wachse(x, y, w + (streu(i, s, 212) < 0.5 ? 0.75 : -0.75), Math.floor(lang * 0.36), s * 7 + i, dick * 0.62, tief + 1);
    }
  };
  for (const r of welt.raeume) {
    const kult = r.art === 'kult', anzahl = kult ? 4 : r.art === 'schleim' ? 0 : r.art === 'beute' ? 2 : 1, s = saat + r.id * 31, dreh = streu(s, 1, 213) * 6.3;
    const gross = Math.sqrt(r.flaeche) / PIXEL;
    for (let n = 0; n < anzahl; n++) {
      const w = dreh + (n / anzahl) * 6.283, ab = kult ? 24 : -gross * 0.42;
      wachse(r.mitte.x / PIXEL + Math.cos(w) * ab, r.mitte.y / PIXEL + Math.sin(w) * ab, w, Math.round(gross * (kult ? 0.42 : 0.36)), s + n, kult ? 2.7 : 2.3, 0);
    }
  }
  return adern;
}
