// Die Kammer im Insektenbau: genau ein Bildschirm, rundherum lebende Wand. Unten hängt der Tunnel daran, durch den man kommt.
// In der Ecke oben links bricht der Wurm am Ende ein Loch in die Wand, das ist der Ausgang.
import { eckwand, ellipse } from '../kern/formen.js';
import { SICHT_B, SICHT_H } from '../kern/werte.js';

export const MITTE = { x: 640, y: 365 };
export const HALB = { x: 592, y: 312 };       // so weit reicht der Boden von der Mitte bis zur Wand
export const TUNNEL = { x: 520, y: 672, b: 240, h: 208 };
export const HAUT = { x: 520, y: 676, b: 240, h: 40 };
export const GRENZE = 368;                    // Linie zwischen oberer und unterer Hälfte
const HOEHE = TUNNEL.y + TUNNEL.h + 40;

// Ausgang: Alle Lebenden müssen in diesem Rechteck stehen.
export const AUSGANG = { x: 70, y: 55, b: 190, h: 190 };
export const ECKE = { x: AUSGANG.x + AUSGANG.b / 2, y: AUSGANG.y + AUSGANG.h / 2 };

export const BILD = {
  ankunft: { x: 0, y: 0, b: SICHT_B, h: HOEHE },
  kampf: { x: 0, y: 0, b: SICHT_B, h: SICHT_H },
};

const hoch5 = (n) => n * n * n * n * n;
// 0 in der Mitte, 1 an der Wand: ein Oval mit fast geraden Seiten. rand: so viel kleiner
const wieWeit = (p, rand = 0) => hoch5(Math.abs(p.x - MITTE.x) / (HALB.x - rand)) + hoch5(Math.abs(p.y - MITTE.y) / (HALB.y - rand));
export const innen = (p, rand = 0) => wieWeit(p, rand) <= 1;

// So weit kommt man von p in Richtung r, höchstens hoechstens
export function platzBis(p, r, rand, hoechstens) {
  let weit = 0;
  while (weit < hoechstens && innen({ x: p.x + r.x * (weit + 10), y: p.y + r.y * (weit + 10) }, rand)) weit += 10;
  return Math.min(weit, hoechstens);
}
// Holt eine Stelle so weit herein, dass bis zur Wand rand frei bleibt.
export function hinein(p, rand) {
  let q = p;
  for (let i = 0; i < 60 && !innen(q, rand); i++) q = { x: q.x + (MITTE.x - q.x) * 0.05, y: q.y + (MITTE.y - q.y) * 0.05 };
  return { x: q.x, y: q.y };
}

function ring() {
  const punkte = ellipse(0, 0, 1, 1, 14).map((r) => {
    let von = 0, bis = 1000;
    for (let i = 0; i < 40; i++) { const m = (von + bis) / 2; if (innen({ x: MITTE.x + r.x * m, y: MITTE.y + r.y * m })) von = m; else bis = m; }
    return { x: MITTE.x + r.x * von, y: MITTE.y + r.y * von };
  });
  const aussen = (p) => ({ x: MITTE.x + (p.x - MITTE.x) * 1.7, y: MITTE.y + (p.y - MITTE.y) * 1.7 });
  const imTunnel = (p) => p.y > MITTE.y && p.x > TUNNEL.x && p.x < TUNNEL.x + TUNNEL.b;
  return punkte.flatMap((p, i) => {
    const q = punkte[(i + 1) % punkte.length];
    if (imTunnel(p) || imTunnel(q)) return [];
    const w = eckwand([p, q, aussen(q), aussen(p)]);
    return [(p.x + q.x) / 2 < 330 && (p.y + q.y) / 2 < 300 ? { ...w, ecke: true } : w];
  });
}

export function arena() {
  const rechts = TUNNEL.x + TUNNEL.b, unten = TUNNEL.y + TUNNEL.h;
  return {
    breite: SICHT_B, hoehe: HOEHE,
    start: { x: MITTE.x, y: unten - 60 },
    waende: [
      ...ring(),
      { x: 0, y: TUNNEL.y, b: TUNNEL.x, h: HOEHE - TUNNEL.y }, { x: rechts, y: TUNNEL.y, b: SICHT_B - rechts, h: HOEHE - TUNNEL.y },
      { x: TUNNEL.x, y: unten, b: TUNNEL.b, h: HOEHE - unten },
    ],
    // Die Öffnung selbst macht oeffneEcke. tuer liegt deshalb unsichtbar in der Wand.
    aufzuege: [{ zweck: 'ausgang', loch: true, seite: 3, ...AUSGANG, tuer: { x: 0, y: 0, b: 40, h: 20 } }],
    ausgang: { ...ECKE, radius: 90 },
    bildrand: BILD.ankunft,
  };
}

// Die Welt wird dabei neu angelegt statt verändert: Die Prüfsumme für online merkt sich jede Welt nur einmal.
export const schliesseHaut = (z) => { z.welt = { ...z.welt, bildrand: BILD.kampf, waende: [...z.welt.waende, { ...HAUT, haut: true }] }; };

export function oeffneEcke(z) {
  const waende = [
    ...z.welt.waende.filter((w) => !w.ecke),
    { x: 0, y: 0, b: AUSGANG.x, h: 330 }, { x: AUSGANG.x, y: 0, b: 330 - AUSGANG.x, h: AUSGANG.y },
  ];
  z.welt = { ...z.welt, waende };
}
