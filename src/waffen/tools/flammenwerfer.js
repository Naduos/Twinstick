// Einmal drücken, dann kommt eine Weile Feuer aus der Schulter. Es folgt dem Zielen, trifft alle im Kegel und zündet sie an.
// Wände halten es auf, Gegner und Einrichtung nicht. Zerstörbare Einrichtung geht darin kaputt.
import { TAKT } from '../../kern/werte.js';
import { gegenstand } from '../../kern/gegenstaende.js';
import { wandDazwischen } from '../../kern/einrichtung.js';
import { durch, verstaerkt } from '../../kern/herkunft.js';
import { naechsterPunkt } from '../../kern/kollision.js';
import { melde } from '../../kern/systeme.js';
import { FLAECHE, SCHADEN, trefferWerte } from '../treffer.js';
import { blitze, triff, zerstoere } from './imzeitstopp.js';
import { SCHULTERN, bis, schultertool, seit, verbrauche } from './schulter.js';

const TREFFERTAKT = 10;               // alle so viele Schritte ein Treffer, das sind 12 in 2 Sekunden
const ANLAUF = 10;                    // Schritte, bis die Flamme ihre ganze Länge hat
const KLANGTAKT = 24;
const RAND = { c: 0.9063077870366499, s: 0.42261826174069944 };     // Kosinus und Sinus von 25 Grad, der halben Breite
const DAUER = 2;                      // Sekunden ohne Erweiterung, darauf verteilt sich der Schaden
const BRENNEN = 0.6;                  // schon eingebaut
const HOECHSTENS = 2;                 // Nachladen macht sie höchstens doppelt so lang

gegenstand('flammenwerfer', {
  name: 'Flammenwerfer', art: 'schulter',
  keywords: ['schaden', 'cooldown', 'flaeche', 'dauer'],
  // schaden: an jemandem, der die 2 Sekunden lang darin steht. Brennen ist schon eingebaut.
  werte: { schaden: 70, schussrate: 1 / 6, flammenweite: 300, dauer: DAUER, ladungen: 0, nachladen: 0, ...SCHADEN, ...FLAECHE, brennen: BRENNEN },
  besser: { schaden: 'mehr' },
  // 1 und 2: es brennt, 3: Tank leer, 4: Tank halb voll
  animation(z, s, g) {
    if (SCHULTERN.some((slot) => s.flammen?.[slot]?.tool === g.id)) return 1 + (Math.floor(seit(z, g) / 3) % 2);
    const rest = bis(z, g);
    return rest <= 0 ? 0 : rest > 120 ? 3 : 4;
  },
  teile(nr = 0) {
    const voll = [6, 4.6, 4.6, 0, 3][nr], teile = [
      { form: 'kasten', x: -4, y: 0.6, b: 8, h: 7, ecke: 2, farbe: 'rot', ton: 2 },
      { form: 'kasten', x: -4, y: 0.6, b: 6.4, h: 1.8, farbe: 'kette', ton: 0, flach: true },
      { form: 'kasten', x: 3.4, y: 0.6, b: 7.4, h: 2.8, farbe: 'metall', ton: 3 },
      { form: 'kasten', x: 7, y: 0.6, b: 2.2, h: 5, ecke: 0.6, farbe: 'metall', ton: nr === 1 || nr === 2 ? 5 : 2 },
    ];
    if (voll) teile.push({ form: 'kasten', x: -7 + voll / 2, y: 0.6, b: voll, h: 1.6, farbe: 'feuer', ton: 4, flach: true });
    if (nr === 0) teile.push({ form: 'kreis', x: 8.8, y: 0.6, r: 1.1, farbe: 'feuer', ton: 4, flach: true });
    if (nr === 1 || nr === 2) teile.push({ form: 'vieleck', punkte: [[8, -1.6], [nr === 1 ? 13 : 11.4, 0.6], [8, 2.8]], farbe: 'feuer', ton: 5, flach: true });
    return teile;
  },
});

schultertool('flammenwerfer', {
  druecke(z, s, g, w, slot) {
    if (s.flammen[slot]) return;      // die alte brennt noch
    verbrauche(z, g, w);
    const dauer = Math.round(w.dauer / TAKT), wirkung = trefferWerte(w);
    wirkung.brennen.eingebaut = BRENNEN;
    s.flammen[slot] = {
      ab: z.schritt, bis: z.schritt + dauer, laengstens: z.schritt + dauer * HOECHSTENS, tool: g.id, weite: w.flammenweite,
      schaden: (w.schaden * TREFFERTAKT * TAKT) / DAUER, blitzschaden: w.schaden, gedraenge: w.gedraenge,
      nachladen: Math.round(w.nachladen / TAKT), wirkung, geblitzt: [],
      woher: w.woher, grundweite: w.ohne?.flammenweite ?? w.flammenweite, dauer, grunddauer: Math.round((w.ohne?.dauer ?? w.dauer) / TAKT),
    };
  },
});

export const flammenweite = (z, f) => f.weite * Math.min(1, (z.schritt - f.ab + 1) / ANLAUF);

// Berührt ein Kreis den Kegel vor dem Roboter?
function imKegel(s, weit, { x, y, radius = 0 }) {
  const dx = x - s.x, dy = y - s.y, vorn = dx * s.ziel.x + dy * s.ziel.y, quer = Math.abs(dx * s.ziel.y - dy * s.ziel.x);
  return dx * dx + dy * dy <= (weit + radius) ** 2 && quer * RAND.c - vorn * RAND.s <= radius;
}

// Der längere Teil gehört Nachladen und Langzeit, für die Statistik
function herkunft(z, f, mehr) {
  const alter = z.schritt - f.ab, woher = verstaerkt(f.woher, 'gedraenge', mehr);
  return alter >= f.dauer ? durch(woher, 'nachladen') : alter >= f.grunddauer ? durch(woher, 'langzeit') : woher;
}

function treffeAlle(z, s, f) {
  const weit = flammenweite(z, f), { blitz, ...wirkung } = f.wirkung;
  const darin = z.gegner.filter((g) => !g.tot && imKegel(s, weit, g) && !wandDazwischen(z, s, g)), ids = darin.map((g) => g.id);
  const mehr = 1 + f.gedraenge * Math.max(0, darin.length - 1), innen = herkunft(z, f, mehr), aussen = durch(innen, 'groesse');
  for (const g of darin) {
    if (g.tot) continue;
    const { x, y } = g;
    const woher = (x - s.x) ** 2 + (y - s.y) ** 2 > (f.grundweite + g.radius) ** 2 ? aussen : innen;
    triff(z, s, g, f.schaden * mehr, { ...wirkung, blitz: null }, woher);
    // Kettenblitz: nur einmal pro Gegner und Flamme, auf andere, die nicht selbst im Feuer stehen
    if (!blitz || f.geblitzt.includes(g.id)) continue;
    f.geblitzt.push(g.id);
    blitze(z, s, { x, y }, { anzahl: blitz.anzahl, schaden: f.blitzschaden * mehr * blitz.anteil, ohne: ids, brennen: wirkung.brennen, frost: wirkung.frost, woher });
  }
  for (const d of [...z.einrichtung]) {
    if (!(d.rest > 0)) continue;
    const p = naechsterPunkt(d, s.x, s.y);
    if ((imKegel(s, weit, p) || imKegel(s, weit, { x: d.x, y: d.y })) && !wandDazwischen(z, s, p)) zerstoere(z, s, d, 1);
  }
}

export function rechneFlammen(z, s) {
  for (const slot of SCHULTERN) {
    const f = s.flammen[slot];
    if (!f) continue;
    if (z.schritt >= f.bis || s.slots[slot]?.id !== f.tool) { delete s.flammen[slot]; continue; }
    const alter = z.schritt - f.ab;
    if (alter % KLANGTAKT === 0) melde(z, 'geraeusch', { name: 'flammenwerfer', x: s.x, y: s.y, wer: s.id });
    if (alter % TREFFERTAKT === TREFFERTAKT - 1) treffeAlle(z, s, f);
  }
}

// Nachladen: Jeder besiegte Gegner lässt die Flammen länger brennen, egal wer ihn besiegt hat. Wer zählt, steht in reparatur.js.
export function verlaengereFlammen(z, anteil) {
  for (const s of z.spieler) {
    for (const f of Object.values(s.flammen)) f.bis = Math.min(f.laengstens, f.bis + Math.round(f.nachladen * anteil));
  }
}
