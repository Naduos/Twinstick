// Die Zentrale: ein riesiges Computerhirn in einem Glastank mit Kabeln, kleinen Monitoren und vier Geschützen.
import { einrichtungsbild } from '../../kern/einrichtungsbild.js';
import { lebende } from '../../kern/schaden.js';
import { EXPLOSIONSDAUER } from '../../kern/werte.js';
import { figurAus, gedreht, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { maleExplosion } from '../../kern/pixel/explosion.js';
import { REIHEN, raster, streu, stufe } from '../../kern/pixel/farben.js';
import { MITTE } from '../halle.js';
import { GESCHUETZE, bossVonHier } from '../kampf.js';
import { stoert } from './stoerbotbild.js';

const rund = (n, r, versatz = 0) => Array.from({ length: n }, (_, i) => {
  const w = ((i + versatz) / n) * 2 * Math.PI;
  return { w, x: Math.cos(w) * r, y: Math.sin(w) * r };
});

// Sockel mit Kabeln, liegt als Einrichtung am Boden und bleibt auch stehen, wenn das Hirn zerstört ist.
einrichtungsbild('zentrale', {
  b: 124, h: 124,
  teile: () => [
    ...rund(12, 1, 0.5).flatMap(({ w }, i) => {              // dicke Kabel, die leicht krumm nach außen laufen
      const knick = w + (streu(i, 4) - 0.5) * 0.5, a = 46 + streu(i, 5) * 4, e = 53 + streu(i, 6) * 6;
      return [
        { form: 'linie', x: Math.cos(w) * 34, y: Math.sin(w) * 34, x2: Math.cos(knick) * a, y2: Math.sin(knick) * a, dick: 4, farbe: 'kette', ton: 3 },
        { form: 'linie', x: Math.cos(knick) * a, y: Math.sin(knick) * a, x2: Math.cos(knick + 0.1) * e, y2: Math.sin(knick + 0.1) * e, dick: 4, farbe: 'kette', ton: 3 },
        { form: 'kreis', x: Math.cos(knick + 0.1) * e, y: Math.sin(knick + 0.1) * e, r: 3, farbe: 'metall', ton: 2 },
      ];
    }),
    { form: 'kreis', r: 41, farbe: 'metall', ton: 1, rost: 0.3 },
    { form: 'ring', r: 38, dick: 4, farbe: 'metall', ton: 2, rost: 0.4 },
    ...rund(24, 38).map(({ x, y }) => ({ form: 'kreis', x, y, r: 1.1, farbe: 'metall', ton: 4, flach: true })),
    { form: 'kreis', r: 33, farbe: 'kette', ton: 1 },
  ],
});

const T = 72, GLAS = 32;                               // Größe des Tankbilds und Radius des Glases in Bildpunkten

// Zwei Hirnhälften von oben, vorn (oben) etwas schmaler. Gibt den Abstand zum Rand zurück, innen positiv.
function hirnform(x, y) {
  const halb = (s) => { const u = (x - s * 9.5) / (12.5 - (y < 0 ? -y * 0.09 : 0)), v = y / 23; return 1 - Math.hypot(u, v); };
  return Math.max(halb(-1), halb(1));
}

// Windungen: verbogene Streifen, links und rechts gespiegelt
function windung(x, y) {
  const u = Math.abs(x), k = Math.sin(u * 0.55 + Math.sin(y * 0.42) * 2.1) + Math.sin(y * 0.62 + Math.cos(u * 0.38) * 2.3);
  return Math.abs(k);
}

// hirn: Farbreihe, takt 0 bis 7: Lichtpunkte laufen durch die Windungen. schaden 0 bis 2: Risse im Glas
function tankbild(hirn, glas, takt, schaden, blitz, tot) {
  const farben = new Array(T * T).fill(null);
  for (let n = 0; n < T * T; n++) {
    const px = n % T, py = Math.floor(n / T), x = px + 0.5 - T / 2, y = py + 0.5 - T / 2, d = Math.hypot(x, y), zitter = raster(px, py) - 0.5;
    if (d >= GLAS + 2) continue;
    if (d >= GLAS) { farben[n] = REIHEN.metall[stufe(3 - (x * 0.6 + y * 0.8) / 22 + zitter * 0.4)]; continue; }   // Fassung
    if (blitz) { farben[n] = REIHEN[glas][hirnform(x, y) > 0 ? 5 : 4]; continue; }
    let farbe;
    const innen = hirnform(x, y);
    if (innen > 0) {
      const w = windung(x, y), tief = w < 0.34 || Math.abs(x) < 1;
      let ton = 1.9 + Math.min(1.7, innen * 4.2) - (x * 0.6 + y * 0.8) / 26;
      if (tief) ton -= 1.7;
      else if (w > 1.5) ton += 0.7;
      const lauf = Math.floor(Math.abs(x) * 0.5 + y * 0.5 + 100) % 8;
      if (!tot && tief && lauf === takt) ton = 5;                    // Gedanken blitzen in den Furchen
      farbe = REIHEN[tot ? 'rauch' : hirn][stufe(ton - (tot ? 0.8 : 0) + zitter * 0.7)];
    } else {
      let ton = 0.9 + (d / GLAS) ** 3 * 1.3 - (x + y) / 60;
      if (hirnform(x * 0.93, y * 0.93) > 0) ton += tot ? 0 : 1;      // Schein um das Hirn
      if (!tot && streu(px, (py + takt * 4) % 64, 8) > 0.988) ton += 2;    // Blasen
      farbe = REIHEN[tot ? 'rauch' : glas][stufe(ton + zitter * 0.8)];
    }
    // Spiegelung oben links auf dem Glas
    const w = Math.atan2(y, x);
    if (d > GLAS - 5 && d < GLAS - 2.5 && w > -2.9 && w < -1.75) farbe = REIHEN[glas][5];
    if (d > GLAS - 4.5 && d < GLAS - 3 && w > 0.4 && w < 0.9) farbe = REIHEN[glas][3];
    farben[n] = farbe;
  }
  // Risse laufen vom Rand nach innen
  for (let r = 0; r < schaden * 3; r++) {
    let w = r * 2.4 + 0.7, x = Math.cos(w) * GLAS, y = Math.sin(w) * GLAS;
    for (let i = 0; i < 14 + schaden * 3; i++) {
      w += (streu(r, i, 9) - 0.5) * 1.1;
      x -= Math.cos(w); y -= Math.sin(w);
      const k = Math.floor(y + T / 2) * T + Math.floor(x + T / 2);
      if (Math.hypot(x, y) < GLAS - 1) farben[k] = REIHEN[glas][5];
    }
  }
  return { b: T, h: T, farben };
}

const geschuetz = (reihe) => [
  { form: 'kasten', x: 7, y: -2.6, b: 13, h: 2.6, farbe: 'metall', ton: 3 },
  { form: 'kasten', x: 7, y: 2.6, b: 13, h: 2.6, farbe: 'metall', ton: 3 },
  { form: 'kreis', r: 7, farbe: 'metall', ton: 2, rost: 0.3 },
  { form: 'kreis', r: 4, farbe: 'metall', ton: 1 },
  { form: 'kreis', r: 2.4, farbe: reihe, ton: 4, flach: true },
];

const BILDSCHIRME = rund(4, 100);                      // kleine Monitore zwischen den Geschützen, Abstand in der Welt

export function maleZentrale(ctx, z) {
  const b = z.zentrale;
  if (!b) return;
  const g = bossVonHier(z), { x, y } = MITTE, lila = stoert(z), glas = lila ? 'violett' : 'blau';
  const wach = b.ab !== null && !!g, anteil = g ? g.leben / g.maxLeben : 0;
  const hirn = anteil <= 0.2 ? 'rot' : b.phase === 2 ? 'orange' : 'mint', reihe = wach ? 'rot' : 'metall';
  if (wach) maleSchein(ctx, x, y, 62, glas, 0.45 + 0.15 * Math.sin(z.schritt / 14));
  for (const [i, p] of BILDSCHIRME.entries()) {
    const an = wach && streu(i, Math.floor(z.schritt / 9)) > 0.25;
    maleFigur(ctx, gedreht(`zentralenschirm/${glas}/${an}`, 26, p, () => [
      { form: 'kasten', b: 8, h: 20, ecke: 1, farbe: 'metall', ton: 2 },
      { form: 'kasten', x: 0.5, b: 4, h: 16, farbe: glas, ton: an ? 4 : 1, flach: true },
      ...[-5, -1, 3].map((v) => ({ form: 'kasten', x: 0.5, y: v, b: 2, h: 2, farbe: glas, ton: an ? 5 : 1, flach: true })),
    ]), x + p.x, y + p.y, 2);
  }
  const blitz = g && b.getroffenAm !== null && z.schritt - b.getroffenAm < 3 && z.schritt % 6 < 3;
  const takt = wach ? Math.floor(z.schritt / 5) % 8 : 0, risse = !g || anteil <= 0.2 ? 2 : b.phase === 2 ? 1 : 0;
  const name = `zentrale/${hirn}/${glas}/${takt}/${risse}/${!!blitz}/${!g}`;
  maleFigur(ctx, figurAus(name, () => tankbild(hirn, glas, takt, risse, blitz, !g)), x, y, 5);
  const da = lebende(z.spieler);
  GESCHUETZE.forEach((p) => {                          // zielen auf den nächsten Spieler, sonst nach außen
    const nah = g && b.ab !== null && da.length ? da.reduce((a, s) => ((s.x - p.x) ** 2 + (s.y - p.y) ** 2 < (a.x - p.x) ** 2 + (a.y - p.y) ** 2 ? s : a)) : null;
    const v = nah ? { x: nah.x - p.x, y: nah.y - p.y } : { x: p.x - x, y: p.y - y };
    maleFigur(ctx, gedreht(`zentralengeschuetz/${reihe}`, 34, v, () => geschuetz(reihe)), p.x, p.y, 4);
  });
}

// Nach dem letzten Treffer knallt es überall am Tank.
export function maleEnde(ctx, z) {
  const b = z.zentrale;
  if (!b || b.totAm === null) return;
  const seit = z.schritt - b.totAm;
  for (let i = 0; i < 16; i++) {
    const ab = i * 9, w = streu(i, 1, 7) * 2 * Math.PI, weit = streu(i, 2, 7) * 105;
    if (seit >= ab && seit < ab + EXPLOSIONSDAUER) maleExplosion(ctx, MITTE.x + Math.cos(w) * weit, MITTE.y + Math.sin(w) * weit, 60 + Math.floor(streu(i, 3, 7) * 3) * 25, seit - ab);
  }
}
