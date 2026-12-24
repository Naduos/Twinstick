// So sehen die Slots am Roboter aus, in Bildpunkten, nach rechts zeigend.
import { SELTENHEITEN, beschreibung } from '../kern/gegenstaende.js';

const ABSTAND = 3;                    // zwischen zwei Punkten für Erweiterungen
const reihe = (anzahl, i) => i * ABSTAND - Math.floor(((anzahl - 1) * ABSTAND) / 2);   // ganze Zahlen, sonst werden die Punkte ungleich groß

// x, y: Mitte des Slots. licht: Lampe für die Seltenheit. punkt: Ort der i-ten von n Erweiterungen
export const SLOTORTE = {
  standardwaffe: { x: 10, y: 0, punkt: (n, i) => [8 + Math.floor(i / 2) * ABSTAND, i % 2 ? 2 : -2] },
  schulterL: { x: 0, y: -8, licht: [-6, -8], punkt: (n, i) => [reihe(n, i), -12] },
  schulterR: { x: 0, y: 8, licht: [-6, 8], punkt: (n, i) => [reihe(n, i), 12], gespiegelt: true },
  ruecken: { x: -9, y: 0, licht: [-9, -5], punkt: (n, i) => [-13, reihe(n, i)] },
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

const lampe = ([x, y], farbe, r) => ({ form: 'kreis', x, y, r, farbe, ton: 4, flach: true });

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

function punkte(g, ort) {
  return g.erweiterungen.map((e, i) => lampe(ort.punkt(g.erweiterungen.length, i), SELTENHEITEN[e.seltenheit].farbe, 0.75));
}

export function toolteile(slots) {
  const teile = [];
  for (const [slot, ort] of Object.entries(SLOTORTE)) {
    const g = slots?.[slot];
    if (!g || slot === 'standardwaffe') continue;
    teile.push(...(beschreibung(g).teile?.() ?? []).map((t) => verschiebe(t, ort)));
    teile.push(lampe(ort.licht, SELTENHEITEN[g.seltenheit].farbe, 1.4));
    teile.push(...punkte(g, ort));
  }
  return teile;
}

export const waffenpunkte = (slots) => (slots?.standardwaffe ? punkte(slots.standardwaffe, SLOTORTE.standardwaffe) : []);

// Für jedes Aussehen ein eigener Name, damit das fertige Bild gemerkt werden kann.
export const slotname = (slots) => Object.keys(SLOTORTE).map((slot) => {
  const g = slots[slot];
  return g ? [slot === 'standardwaffe' ? '' : `${g.sorte}:${g.seltenheit}`, ...g.erweiterungen.map((e) => e.seltenheit)].join('+') : '-';
}).join('|');
