// Ein Ring läuft einmal vom Roboter aus nach außen und löscht jeden gegnerischen Schuss, über den er läuft. Schaden macht er nicht.
// Er bleibt dort, wo er gestartet ist, und Wände halten ihn auf. Was Gegner im Bogen werfen, sind keine Geschosse und bleibt.
import { gegenstand } from '../../kern/gegenstaende.js';
import { stimmeAb } from '../../kern/ladungen.js';
import { wandDazwischen } from '../../kern/einrichtung.js';
import { melde } from '../../kern/systeme.js';
import { FLAECHE } from '../treffer.js';
import { SCHULTERN, bis, schultertool, seit, verbrauche } from './schulter.js';

export const IMPULSDAUER = 24;         // Schritte, bis der Ring ganz außen ist (0,4 s)
export const VERPUFFT = 16;            // so lange sieht man, wo ein Schuss gelöscht wurde
const PRO_SCHUSS = 0.2;                // Gedränge mit 15 % spart pro gelöschtem Schuss 3 % der Ladezeit
const HOECHSTENS = 0.5;                // mehr als die halbe Ladezeit spart ein Impuls nie

gegenstand('stoerimpuls', {
  name: 'Störimpuls', art: 'schulter',
  keywords: ['cooldown', 'flaeche'],
  werte: { wellenradius: 240, schussrate: 1 / 10, ladungen: 0, ...FLAECHE },
  besser: { wellenradius: 'mehr' },
  // 1 und 2: sendet, 3: leer, 4: lädt wieder auf
  animation(z, s, g) {
    const a = seit(z, g), rest = bis(z, g);
    if (a < IMPULSDAUER) return 1 + (Math.floor(a / 3) % 2);
    return rest <= 0 ? 0 : rest > 120 ? 3 : 4;
  },
  teile(nr = 0) {
    const licht = [4, 5, 4, 0, 2][nr], teile = [
      { form: 'kasten', x: -3.4, y: 0.6, b: 6, h: 7, ecke: 1.2, farbe: 'metall', ton: 2 },
      { form: 'kasten', x: -3.4, y: 0.6, b: 3, h: 4, farbe: 'violett', ton: Math.max(1, licht - 1), flach: true },
      { form: 'linie', x: 0, y: -1.6, x2: 6.4, y2: -3.4, dick: 1.5, farbe: 'metall', ton: 4 },
      { form: 'linie', x: 0, y: 2.8, x2: 6.4, y2: 4.6, dick: 1.5, farbe: 'metall', ton: 4 },
      { form: 'kreis', x: 6.6, y: -3.2, r: 1.5, farbe: 'violett', ton: licht, flach: true },
      { form: 'kreis', x: 6.6, y: 4.4, r: 1.5, farbe: 'violett', ton: licht, flach: true },
    ];
    // Zwischen den beiden Spitzen zuckt ein Funke
    if (nr === 1) teile.push({ form: 'linie', x: 6.6, y: -2, x2: 8.6, y2: 0.8, dick: 1.1, farbe: 'violett', ton: 5, flach: true }, { form: 'linie', x: 8.6, y: 0.8, x2: 6.6, y2: 3.4, dick: 1.1, farbe: 'violett', ton: 5, flach: true });
    if (nr === 2) teile.push({ form: 'linie', x: 6.6, y: -2, x2: 4.6, y2: 0.8, dick: 1.1, farbe: 'violett', ton: 5, flach: true }, { form: 'linie', x: 4.6, y: 0.8, x2: 6.6, y2: 3.4, dick: 1.1, farbe: 'violett', ton: 5, flach: true });
    return teile;
  },
});

schultertool('stoerimpuls', {
  druecke(z, s, g, w) {
    verbrauche(z, g, w);
    s.impulse.push({ ab: z.schritt, x: s.x, y: s.y, radius: w.wellenradius, tool: g.id, spart: w.gedraenge * PRO_SCHUSS, gespart: 0 });
    melde(z, 'geraeusch', { name: 'stoerimpuls', x: s.x, y: s.y, wer: s.id });
  },
});

export const impulsweite = (z, i) => i.radius * Math.min(1, (z.schritt - i.ab + 1) / IMPULSDAUER);

// Gedränge: Jeder gelöschte Schuss verkürzt die Ladezeit. Steckt das Tool nicht mehr im Slot, passiert nichts.
function spare(z, s, i, anzahl) {
  const g = SCHULTERN.map((slot) => s.slots[slot]).find((o) => o?.id === i.tool), dazu = Math.min(HOECHSTENS - i.gespart, i.spart * anzahl);
  if (!g || dazu <= 0) return;
  i.gespart += dazu;
  g.vollAb -= Math.round(g.ladezeit * dazu);
  stimmeAb(z, g);
}

export function rechneImpulse(z, s) {
  for (const i of s.impulse) {
    const weit = impulsweite(z, i);
    const weg = z.geschosse.filter((g) => g.team === 'gegner' && (g.x - i.x) ** 2 + (g.y - i.y) ** 2 <= (weit + g.radius) ** 2 && !wandDazwischen(z, i, g));
    if (!weg.length) continue;
    z.geschosse = z.geschosse.filter((g) => !weg.includes(g));
    for (const g of weg) s.verpufft.push({ x: g.x, y: g.y, ab: z.schritt });
    spare(z, s, i, weg.length);
  }
  s.impulse = s.impulse.filter((i) => z.schritt - i.ab + 1 < IMPULSDAUER);
  s.verpufft = s.verpufft.filter((v) => z.schritt < v.ab + VERPUFFT);
}
