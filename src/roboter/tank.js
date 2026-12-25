// Der Roboter im Tankmode: Die Ketten werden breiter und länger, die Wanne bekommt Schürzen, vorn klappen Panzerplatten auf.
// Was in s.tank steht, erklärt waffen/tools/tankmode.js. Beim Anlaufen glüht das Rohr immer heller.
import { PIXEL, gedreht, maleFigur, maleSchein } from '../kern/pixel/bilder.js';
import { REIHEN, streu } from '../kern/pixel/farben.js';

const GANZ = 24, ANLAUF = 36, STUFEN = 12;    // wie in tankmode.js. In so vielen Bildern baut er sich um
const PUNKTE = 7, MUENDUNG = 50, BOGEN = 72, DAMPF = 34;

// p: 0 = noch normaler Roboter, 1 = fertiger Panzer. lauf: 0 bis 2, bewegt die Glieder der Ketten
function wanne(farbe, p, lauf) {
  const teile = [], lang = 21 + 9 * p, breit = 6 + 3 * p, y = 8 + 3 * p;
  for (const s of [-1, 1]) {
    teile.push({ form: 'kasten', x: 0, y: s * y, b: lang, h: breit, ecke: 2, farbe: 'kette', ton: 3 });
    for (let x = -lang / 2 + 1.5 + lauf; x < lang / 2 - 0.5; x += 3) teile.push({ form: 'kasten', x, y: s * y, b: 1.1, h: breit - 1, farbe: 'kette', ton: 5, flach: true });
  }
  teile.push({ form: 'kasten', b: 18 + 7 * p, h: 12 + 3 * p, ecke: 2.5, farbe: 'metall', ton: 2, rost: 0.35 });
  if (p > 0.3) {
    for (const s of [-1, 1]) {               // Schürzen über den Ketten, an den Enden schauen sie heraus
      teile.push(
        { form: 'kasten', x: -1, y: s * (y + 0.6), b: 19 * p, h: 4.4, ecke: 1, farbe: 'metall', ton: 3 },
        { form: 'kasten', x: -1, y: s * (y + 1.4), b: 13 * p, h: 1.4, farbe, ton: 3, flach: true },
      );
    }
  }
  const vorn = 8 + 3.4 * p;
  teile.push(
    { form: 'kasten', x: vorn, y: 0, b: 2, h: 7 + 4 * p, farbe, ton: 4, flach: true },
    { form: 'kasten', x: -vorn, y: 0, b: 2, h: 7 + 2 * p, farbe: 'metall', ton: 0, flach: true },
  );
  return teile;
}

function kopf(farbe, p, heiss) {
  const v = 4 + 5 * p, teile = [];
  for (const s of [-1, 1]) {
    teile.push(
      { form: 'vieleck', punkte: [[v - 2, s * 3.4], [v + 1.6, s * 3.4], [v - 0.5, s * (4 + 4.6 * p)], [v - 3.5, s * (4 + 4.6 * p)]], farbe: 'metall', ton: 4 },
      { form: 'kasten', x: v - 0.6, y: s * 4.8, b: 1.2, h: 1.6, farbe, ton: 4, flach: true },
    );
  }
  if (p > 0.3) {
    teile.push(
      { form: 'kasten', x: 14 + 4 * p, y: 0.5, b: 5, h: 6.4, ecke: 0.8, farbe: 'metall', ton: 3 },
      { form: 'kasten', x: 14 + 4 * p, y: 0.5, b: 1.6, h: 6.4, farbe: 'feuer', ton: heiss, flach: true },
    );
  }
  return teile;
}

const anteil = (s) => Math.round((s.tank.weit / GANZ) * STUFEN) / STUFEN;

// Beim Umbau zischt an beiden Ketten Dampf heraus, und dazwischen sprühen Funken.
export function maleDampf(ctx, s, x, y) {
  const p = s.tank.weit / GANZ, weg = s.tank.raus ? 1 - p : p, { fahrt } = s;
  if (p <= 0 || p >= 1) return;
  for (let i = 0; i < DAMPF; i++) {
    const seite = i % 2 ? 1 : -1, ab = streu(i, 1, 5) * 0.35, alter = (weg - ab) / 0.65;
    if (alter <= 0 || alter >= 1) continue;
    const laengs = ((streu(i, 2, 5) - 0.5) * 24 + (streu(i, 3, 5) - 0.5) * 10 * alter) * PIXEL, quer = seite * (11 + 13 * alter * (0.5 + streu(i, 4, 5))) * PIXEL;
    const funke = i % 5 === 0, dick = funke ? 1 : 1 + Math.round(2.4 * Math.sin(alter * Math.PI));
    ctx.globalAlpha = funke ? 1 : 0.75 * (1 - alter);
    ctx.fillStyle = funke ? REIHEN.feuer[5] : REIHEN.metall[5];
    ctx.fillRect(Math.round((x + fahrt.x * laengs - fahrt.y * quer) / PIXEL) * PIXEL, Math.round((y + fahrt.y * laengs + fahrt.x * quer) / PIXEL) * PIXEL, dick * PIXEL, dick * PIXEL);
  }
  ctx.globalAlpha = 1;
}

export function wannenbild(s, farbe, lauf) {
  const p = anteil(s);
  return gedreht(`tankwanne/${farbe}/${p}/${lauf}`, 46, s.fahrt, () => wanne(farbe, p, lauf));
}

export function kopfbild(s, farbe) {
  const p = anteil(s), heiss = Math.min(4, Math.floor((s.tank.an / ANLAUF) * 4.9));
  return gedreht(`tankkopf/${farbe}/${p}/${heiss}`, 46, s.ziel, () => kopf(farbe, p, heiss));
}

// takt: läuft auch im Zeitstopp weiter
export function maleTankkopf(ctx, takt, s, x, y, farbe) {
  const a = s.tank.an / ANLAUF, { ziel } = s;
  const zittern = a > 0 && a < 1 ? ((takt >> 1) % 2 ? 0.6 : -0.6) * a * PIXEL : 0;
  maleFigur(ctx, kopfbild(s, farbe), x + ziel.y * zittern, y - ziel.x * zittern, 0);
  if (a > 0) maleSchein(ctx, x + ziel.x * MUENDUNG, y + ziel.y * MUENDUNG, 12, 'feuer', 0.6 * a);
  if (a === 0 || a === 1) return;
  for (let i = 0; i < PUNKTE; i++) {           // wie weit sie angelaufen ist: ein Bogen aus Punkten vor dem Rohr
    const w = Math.atan2(ziel.y, ziel.x) + (i - (PUNKTE - 1) / 2) * 0.16, an = i / PUNKTE < a;
    ctx.fillStyle = REIHEN[an ? 'feuer' : 'metall'][an ? 4 : 2];
    ctx.fillRect(Math.round((x + Math.cos(w) * BOGEN) / PIXEL) * PIXEL, Math.round((y + Math.sin(w) * BOGEN) / PIXEL) * PIXEL, PIXEL * 2, PIXEL * 2);
  }
}
