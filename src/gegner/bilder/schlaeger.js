import { auge, gehaeuse } from './gehaeuse.js';

// Schläger: zwei Hämmer an dicken Armen. arm: -1 ausgeholt, 0 normal, 1 zugeschlagen
export function schlaeger(r, { staerke, wach, panzer }, arm) {
  const teile = [];
  for (const s of [-1, 1]) {
    teile.push({ form: 'kasten', x: -r * 0.35, y: s * r * 0.85, b: r * 1.1, h: r * 0.5, ecke: 1, farbe: 'kette', ton: 2 });   // Ketten
  }
  teile.push(...gehaeuse(r * 0.92, staerke, panzer));
  for (const s of [-1, 1]) {
    const y = s * r * (arm > 0 ? 0.6 : 0.95), x = r * (0.95 + arm * 0.5);
    teile.push(
      { form: 'linie', x: -r * 0.1, y: s * r * 0.8, x2: x, y2: y, dick: r * 0.3, farbe: 'kette', ton: 3 },
      { form: 'kasten', x, y, b: r * 0.55, h: r * 0.8, ecke: 0.8, farbe: 'metall', ton: 3, rost: 0.5 },
      { form: 'kasten', x: x + r * 0.28, y, b: 1.4, h: r * 0.8, farbe: 'gelb', ton: arm < 0 ? 4 : 3, flach: true },
    );
  }
  return [...teile, ...auge(r * 0.25, Math.max(1.5, r * 0.24), wach)];
}
