// Ein Stück Karte zum Malen, mit Rand drumherum, damit benachbarte Stücke nahtlos zusammenpassen. Alles in Bildpunkten.
import { PIXEL } from '../../kern/pixel/bilder.js';
import { raster } from '../../kern/pixel/farben.js';
import { wertBei } from '../feld.js';
import { rauschen } from '../rauschen.js';

export const SAUM = 40;                              // weiter als so weit rechnet niemand über den Rand
export const zittern = (x, y) => raster(x, y) - 0.5;

export class Stueck {
  // wackel: so viele Bildpunkte wackelt der gemalte Rand um den echten herum
  constructor(feld, x0, y0, g, wackel) {
    Object.assign(this, { feld, x0, y0, g, seite: g + 2 * SAUM });
    this.farben = new Array(g * g);
    this.wand = this.maske((x, y) => {
      const w = wertBei(feld, x * PIXEL, y * PIXEL);
      if (!wackel || Math.abs(w) > 24) return w > 0;
      const k = wackel(x, y);
      return w + k * ((rauschen(x / 9, y / 9, 5) - 0.5) * 9 + (rauschen(x / 3.5, y / 3.5, 6) - 0.5) * 5) > 0;
    });
  }

  nr(x, y) { return (y - this.y0 + SAUM) * this.seite + x - this.x0 + SAUM; }

  maske(f) {
    const { seite, x0, y0 } = this, m = new Uint8Array(seite * seite);
    for (let j = 0, i = 0; j < seite; j++) for (let k = 0; k < seite; k++, i++) m[i] = f(x0 - SAUM + k + 0.5, y0 - SAUM + j + 0.5, i) ? 1 : 0;
    return m;
  }

  // Abstand jedes Punkts zum nächsten Punkt mit Wert zu, höchstens SAUM
  abstand(m, zu) {
    const s = this.seite, d = new Float32Array(s * s);
    for (let i = 0; i < d.length; i++) d[i] = m[i] === zu ? 0 : SAUM;
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const i = y * s + x;
        if (!d[i]) continue;
        let v = d[i];
        if (x) v = Math.min(v, d[i - 1] + 1);
        if (y) { v = Math.min(v, d[i - s] + 1); if (x) v = Math.min(v, d[i - s - 1] + 1.41); if (x < s - 1) v = Math.min(v, d[i - s + 1] + 1.41); }
        d[i] = v;
      }
    }
    for (let y = s - 1; y >= 0; y--) {
      for (let x = s - 1; x >= 0; x--) {
        const i = y * s + x;
        if (!d[i]) continue;
        let v = d[i];
        if (x < s - 1) v = Math.min(v, d[i + 1] + 1);
        if (y < s - 1) { v = Math.min(v, d[i + s] + 1); if (x < s - 1) v = Math.min(v, d[i + s + 1] + 1.41); if (x) v = Math.min(v, d[i + s - 1] + 1.41); }
        d[i] = v;
      }
    }
    return d;
  }

  // Liegt der Punkt im Schatten einer Wand? Die Sonne steht links oben.
  schatten(i, lang) {
    for (let n = 1; n <= lang; n++) if (this.wand[i - n * this.seite - Math.round(n * 0.75)]) return true;
    return false;
  }

  // Wie hell eine Kante im Licht liegt, -1 bis 1. d wächst in das Ding hinein.
  licht(d, i) {
    const s = this.seite, gx = d[i + 2] - d[i - 2], gy = d[i + 2 * s] - d[i - 2 * s], l = Math.sqrt(gx * gx + gy * gy) || 1;
    return (gx * 0.6 + gy * 0.8) / l;
  }

  male(f) {
    const { g, x0, y0 } = this;
    for (let y = 0, n = 0; y < g; y++) for (let x = 0; x < g; x++, n++) this.farben[n] = f(x0 + x, y0 + y, (y + SAUM) * this.seite + x + SAUM);
  }

  innen(x, y) { return x >= this.x0 && y >= this.y0 && x < this.x0 + this.g && y < this.y0 + this.g; }
  setze(x, y, f) { if (this.innen(x, y)) this.farben[(y - this.y0) * this.g + x - this.x0] = f; }

  // Fertiges Bild { b, h, farben } mit der Mitte bei (x, y)
  lege({ b, h, farben }, x, y) {
    const a = Math.round(x - b / 2), c = Math.round(y - h / 2);
    if (a >= this.x0 + this.g || c >= this.y0 + this.g || a + b <= this.x0 || c + h <= this.y0) return;
    farben.forEach((f, i) => { if (f) this.setze(a + (i % b), c + Math.floor(i / b), f); });
  }

  // Heller Schein, wird auf das Gemalte addiert
  schein(x, y, r, farbe, staerke) {
    const c = [1, 3, 5].map((i) => parseInt(farbe.slice(i, i + 2), 16));
    for (let v = Math.max(this.y0, Math.floor(y - r)); v < Math.min(this.y0 + this.g, y + r); v++) {
      for (let u = Math.max(this.x0, Math.floor(x - r)); u < Math.min(this.x0 + this.g, x + r); u++) {
        const a = 1 - Math.sqrt((u - x) ** 2 + (v - y) ** 2) / r;
        if (a <= 0) continue;
        const s = (Math.floor(a * a * 5 + raster(u, v)) / 5) * staerke, n = (v - this.y0) * this.g + u - this.x0, f = this.farben[n];
        this.farben[n] = `#${[1, 3, 5].map((i, k) => Math.min(255, Math.round(parseInt(f.slice(i, i + 2), 16) + c[k] * s)).toString(16).padStart(2, '0')).join('')}`;
      }
    }
  }
}
