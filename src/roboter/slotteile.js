// So sehen die Slots am Roboter aus, in Bildpunkten, nach rechts zeigend.
import { beschreibung } from '../kern/gegenstaende.js';
import { LEISTEN } from './lichter.js';

// x, y: Mitte des Slots
export const SLOTORTE = {
  standardwaffe: { x: 10, y: 0 },
  schulterL: { x: 0, y: -8 },
  schulterR: { x: 0, y: 8, gespiegelt: true },
  ruecken: { x: -9, y: 0 },
};

function verschiebe(t, { x, y, gespiegelt }) {
  const m = gespiegelt ? -1 : 1, neu = { ...t };
  if (t.form === 'vieleck') return { ...neu, punkte: t.punkte.map(([a, b]) => [a + x, b * m + y]) };
  neu.x = (t.x ?? 0) + x;
  neu.y = (t.y ?? 0) * m + y;
  if (t.form === 'linie') { neu.x2 = t.x2 + x; neu.y2 = t.y2 * m + y; }
  if (t.dreh) neu.dreh = t.dreh * m;
  return neu;
}

// Flache leere Halterungen. Sie liegen immer unter dem Tool.
export function halterungen(farbe) {
  const teile = [];
  for (const y of [-8, 8]) {
    teile.push(
      { form: 'kasten', x: 0, y, b: 11, h: 6, ecke: 1, farbe: 'metall', ton: 1 },
      { form: 'kasten', x: 0, y, b: 7, h: 2.6, farbe: 'kette', ton: 1, flach: true },
      { form: 'kasten', x: 4.6, y, b: 1.4, h: 3, farbe, ton: 2, flach: true },
    );
  }
  teile.push(
    { form: 'kasten', x: -7.5, y: 0, b: 5, h: 8, ecke: 1, farbe: 'metall', ton: 1 },
    { form: 'kasten', x: -8, y: 0, b: 2.2, h: 4.6, farbe: 'kette', ton: 1, flach: true },
  );
  return teile;
}

// Welches Bild seiner Animation jedes Tool gerade zeigt, als { slot: nr }
export const animationen = (z, s) => Object.fromEntries(Object.entries(s.slots)
  .map(([slot, g]) => [slot, (g && beschreibung(g).animation?.(z, s, g)) || 0]));

export function toolteile(slots, bilder = {}) {
  const teile = [];
  for (const [slot, ort] of Object.entries(SLOTORTE)) {
    const g = slots?.[slot];
    if (!g || slot === 'standardwaffe') continue;
    teile.push(...(beschreibung(g).teile?.(bilder[slot] ?? 0) ?? []).map((t) => verschiebe(t, ort)));
    teile.push(LEISTEN[slot]);
  }
  return teile;
}

// Für jedes Aussehen ein eigener Name, damit das fertige Bild gemerkt werden kann.
export const slotname = (slots, bilder = {}) => Object.keys(SLOTORTE).map((slot) => {
  const g = slots[slot];
  return g ? [slot === 'standardwaffe' ? '' : `${g.sorte}:${g.seltenheit}`, ...g.erweiterungen.map((e) => e.seltenheit)].join('+') + (bilder[slot] ? `#${bilder[slot]}` : '') : '-';
}).join('|');
