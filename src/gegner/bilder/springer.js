import { auge, gehaeuse } from './gehaeuse.js';
import { panzerfarbe } from './panzer.js';

// Springer: vier Beine und ein Stachel vorn. streck: unter 1 geduckt, über 1 im Sprung
export function springer(r, { staerke, wach, panzer }, streck) {
  const teile = [];
  for (const a of [-1, 1]) {
    for (const s of [-1, 1]) {
      const kx = a * r * 0.85 * streck, fx = a * r * 1.25 * streck;
      teile.push(
        { form: 'linie', x: a * r * 0.3, y: s * r * 0.3, x2: kx, y2: s * r * 0.95, dick: r * 0.26, farbe: 'kette', ton: 3 },
        { form: 'linie', x: kx, y: s * r * 0.95, x2: fx, y2: s * r * 0.85, dick: r * 0.22, farbe: 'metall', ton: 2 },
        { form: 'kreis', x: kx, y: s * r * 0.95, r: r * 0.2, ...panzerfarbe(panzer, 4) },
      );
    }
  }
  teile.push({ form: 'vieleck', punkte: [[r * 1.3, 0], [r * 0.35, -r * 0.42], [r * 0.35, r * 0.42]], farbe: 'metall', ton: 4 });
  return [...teile, ...gehaeuse(r * 0.7, staerke, panzer), ...auge(r * 0.12, Math.max(1.4, r * 0.2), wach)];
}
