// Alte Dampfmaschine auf dem Rücken: Je weniger Leben, desto schneller fährt der Roboter und desto stärker treffen
// alle seine Angriffe. Dazu laufen Pumpe und Schlauch schneller, und es dampft mehr. Den Dampf malt dampf.js.
//   s.mehrTempo     0.3 = fährt 30 % schneller, liest roboter/fahren.js
//   s.mehrSchaden   0.75 = 75 % mehr Schaden an Gegnern, rechnet kern/schaden.js
//   s.infuser       { druck, takt } oder null. druck: 0 bei vollem Leben bis 1, takt: 0 bis BILDER, so weit ist die Pumpe
import { gegenstand, werteVon } from '../../kern/gegenstaende.js';
import { melde } from '../../kern/systeme.js';

const VOLL_AB = 0.2;                          // ab 20 % Leben wirkt er ganz
const BILDER = 8;                             // so viele Bilder hat eine Runde der Pumpe
const LANGSAM = 0.035, SCHNELL = 0.5;         // Bilder pro Schritt bei vollem Leben, und was bei vollem Druck dazukommt

// Der Schlauch läuft vom Kessel im Bogen nach vorn
const SCHLAUCH = [[-6.5, -4], [-8.6, -6], [-8.2, -8.6], [-5.6, -9.4], [-3, -8.8], [-0.4, -8.6], [2.2, -8.2]];

function schlauch(runde) {
  const teile = [];
  for (let i = 1; i < SCHLAUCH.length; i++) {
    const [[x, y], [x2, y2]] = [SCHLAUCH[i - 1], SCHLAUCH[i]];
    teile.push({ form: 'linie', x, y, x2, y2, dick: 2.6, farbe: 'gegner', ton: 2 });
  }
  SCHLAUCH.forEach(([x, y], i) => {           // zwei dicke Stellen wandern nach vorn
    const dick = Math.cos(((i / SCHLAUCH.length) * 2 - runde) * 2 * Math.PI);
    if (dick > 0.3) teile.push({ form: 'kreis', x, y, r: 1.3 + 1.3 * dick, farbe: 'gegner', ton: dick > 0.8 ? 5 : 4 });
  });
  teile.push(
    { form: 'kasten', x: -6.2, y: -4.4, b: 2.6, h: 1.6, farbe: 'gelb', ton: 4, flach: true },
    { form: 'kasten', x: 2.4, y: -8.2, b: 1.5, h: 3.6, farbe: 'gelb', ton: 4 },
  );
  return teile;
}

// Der Zylinder sitzt vorn, der Kolben stößt nach hinten
function pumpe(runde) {
  const hub = Math.cos(runde * 2 * Math.PI) * 2.1, y = 7.6;
  return [
    { form: 'linie', x: -3, y, x2: -6.6 + hub, y2: y, dick: 1.5, farbe: 'metall', ton: 5 },
    { form: 'kasten', x: -6.9 + hub, y, b: 1.8, h: 4, farbe: 'gelb', ton: 4 },
    { form: 'kasten', x: -0.6, y, b: 5, h: 4, ecke: 1, farbe: 'kiste', ton: 2 },
    { form: 'kasten', x: -2, y, b: 1.2, h: 4, farbe: 'gelb', ton: 4, flach: true },
  ];
}

// Am Boden und im Menü ist weniger Platz als auf dem Rücken, dort ist er im Ganzen kleiner.
const KLEIN = 0.76, MITTE = { x: 3, y: 0.7 };
function kleiner(t) {
  const neu = { ...t, x: (t.x + MITTE.x) * KLEIN, y: (t.y + MITTE.y) * KLEIN };
  if (t.form === 'linie') { neu.x2 = (t.x2 + MITTE.x) * KLEIN; neu.y2 = (t.y2 + MITTE.y) * KLEIN; }
  for (const mass of ['b', 'h', 'r', 'dick', 'ecke']) if (t[mass]) neu[mass] = t[mass] * KLEIN;
  return neu;
}

function maschine(runde) {
  return [
    { form: 'kasten', x: -3.2, y: 0, b: 8.4, h: 10, ecke: 2.6, farbe: 'kiste', ton: 3 },          // Kessel
    { form: 'kasten', x: -3.4, y: -1.2, b: 6, h: 1.5, farbe: 'gelb', ton: 4, flach: true },
    ...[-6.2, -0.2].map((x) => ({ form: 'kasten', x, y: 0, b: 1.2, h: 10.6, farbe: 'kiste', ton: 1, flach: true })),
    ...schlauch(runde),
    ...pumpe(runde),
    { form: 'kreis', x: -7, y: 3, r: 2.3, farbe: 'kiste', ton: 2 },                                // Schornstein
    { form: 'kreis', x: -7, y: 3, r: 1.2, farbe: 'kette', ton: 0, flach: true },
  ];
}

gegenstand('infuser', {
  name: 'Infuser', kurz: 'Wenig Leben: schneller, stärker',
  art: 'ruecken', einzigartig: true,
  keywords: [], plaetze: 0,
  werte: { drucktempo: 0.3, druckschaden: 0.75 },
  animation: (z, s) => Math.floor(s.infuser?.takt ?? 0),
  // Am Roboter kommt immer eine Nummer, sonst liegt er am Boden oder steht im Menü.
  teile: (nr) => (nr === undefined ? maschine(0).map(kleiner) : maschine(nr / BILDER)),
});

export const druckVon = (s) => Math.max(0, Math.min(1, (1 - s.leben / s.maxLeben) / (1 - VOLL_AB)));

export function beendeInfuser(s) {
  s.infuser = null;
  s.mehrTempo = s.mehrSchaden = 0;
  s.mehrSchadenDurch = null;
}

// Einmal pro Schritt
export function rechneInfuser(z, s) {
  const g = s.slots.ruecken;
  if (g?.sorte !== 'infuser') {
    if (s.infuser) beendeInfuser(s);
    return;
  }
  const { drucktempo, druckschaden } = werteVon(g), druck = druckVon(s), takt = (s.infuser?.takt ?? 0) + LANGSAM + SCHNELL * druck;
  s.mehrTempo = drucktempo * druck;
  s.mehrSchaden = druckschaden * druck;
  s.mehrSchadenDurch = 'infuser';
  s.infuser = { druck, takt: takt % BILDER };
  if (takt >= BILDER) melde(z, 'geraeusch', { name: 'pumpe', x: s.x, y: s.y, hoehe: 0.8 + 0.5 * druck, wer: s.id });
}
