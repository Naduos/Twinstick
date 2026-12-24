// Gemeinsame Teile der Nahkämpfer, nach rechts zeigend. r = Radius in Bildpunkten.
import { panzerfarbe } from './panzer.js';

const achteck = (r) => Array.from({ length: 8 }, (_, i) => [Math.cos((i + 0.5) * Math.PI / 4) * r, Math.sin((i + 0.5) * Math.PI / 4) * r]);

// Je stärker, desto dunkler und dicker gepanzert. panzer ist die Farbreihe.
export function gehaeuse(r, staerke, panzer) {
  const ton = staerke === 'zaeh' ? 2 : 3;
  const teile = [
    { form: 'vieleck', punkte: achteck(r), ...panzerfarbe(panzer, ton), rost: 0.5 },
    { form: 'vieleck', punkte: achteck(r * 0.66), ...panzerfarbe(panzer, ton - 1), rost: 0.3 },
  ];
  if (staerke !== 'schwach') teile.push({ form: 'kasten', x: -r * 0.55, y: 0, b: r * 0.4, h: r * 1.1, ecke: 0.8, farbe: 'kette', ton: 3 });
  if (staerke === 'zaeh') {
    for (const s of [-1, 1]) teile.push({ form: 'kasten', x: r * 0.1, y: s * r * 0.68, b: r * 1.25, h: r * 0.42, ecke: 1, farbe: 'metall', ton: 2, rost: 0.5 });
  }
  return teile;
}

export const auge = (x, r, wach) => [
  { form: 'kreis', x, r: r + 1, farbe: 'kette', ton: 0, flach: true },
  { form: 'kreis', x, r, farbe: 'rot', ton: wach ? 4 : 1, flach: true },
  ...(wach ? [{ form: 'kreis', x: x + 0.3, r: r * 0.5, farbe: 'rot', ton: 5, flach: true }] : []),
];
