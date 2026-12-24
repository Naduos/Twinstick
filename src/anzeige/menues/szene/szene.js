// Das Bild im Startmenü: zwei Zellen, aus denen die Roboter ausbrechen, sobald jemand mitspielt.
import { REIHEN, UMRISS, raster, streu } from '../../../kern/pixel/farben.js';
import { ROBOTER, maleAusbrecher } from './ausbrecher.js';
import { maleBlitz, maleFliegendeStaebe, maleFunken, maleQualm } from './effekte.js';
import { enden, maleGitter, maleKaputtesGitter, maleSplitter } from './gitter.js';
import { glatt, punkt, schein, teile, vorrat } from './hilfen.js';
import { ZELLE, ZELLE_X, maleGang, maleZelle } from './wand.js';

// Sekunden nach dem Beitritt
export const STOSS = 0.45, DURCHBRUCH = 0.85;
export const DRAUSSEN = 1.7;
const DRIN_Y = ZELLE.unten - 54, DRAUSSEN_Y = 190;
const RUCK = 0.3;                      // so lange wackelt das Bild nach einem Stoß

const ganz = (c, name, male) => c.drawImage(vorrat(name, 480, 270, male), 0, 0);

function hoehe(t) {
  if (t < 0) return DRIN_Y;
  if (t < 0.3) return glatt(DRIN_Y, DRIN_Y - 6, t / 0.3);                                  // Anlauf
  if (t < STOSS) return glatt(DRIN_Y - 6, DRIN_Y + 5, (t - 0.3) / (STOSS - 0.3));
  if (t < STOSS + 0.25) return glatt(DRIN_Y + 5, DRIN_Y - 8, (t - STOSS) / 0.25);           // noch einmal zurück
  if (t < DURCHBRUCH) return glatt(DRIN_Y - 8, DRIN_Y + 8, (t - STOSS - 0.25) / (DURCHBRUCH - STOSS - 0.25));
  return glatt(DRIN_Y + 8, DRAUSSEN_Y, (t - DURCHBRUCH) / (DRAUSSEN - DURCHBRUCH - 0.1));
}

function biegung(t) {
  const seit = t - STOSS;
  return seit < 0 ? 0 : seit < 0.08 ? (9 * seit) / 0.08 : 9 - 3 * (seit - 0.08) + (t > DURCHBRUCH - 0.08 ? 4 : 0);
}

function maleLampe(c, x, t) {          // geht erst beim ersten Stoß an und blinkt dann
  const y = ZELLE.oben - 8, hell = t < STOSS ? 0 : 0.55 + 0.45 * Math.cos((t - STOSS) * Math.PI * 2.4), an = hell > 0.35;
  teile(c, `lampe/${an}`, 20, 14, x, y, [
    { form: 'kasten', y: 3, b: 14, h: 4, farbe: 'metall', ton: 2 },
    { form: 'kasten', y: -2, b: 10, h: 7, ecke: 3, farbe: 'rot', ton: an ? 4 : 1, flach: true },
    { form: 'kasten', x: -1, y: -3, b: 4, h: 2, farbe: 'rot', ton: an ? 5 : 2, flach: true },
  ]);
  schein(c, x, y, 62, 'rot', 0.8 * hell);
  schein(c, x, y, 20, 'rot', 0.9 * hell);
}

function maleSchatten(c, x, y) {
  c.drawImage(vorrat('schatten', 104, 13, (s) => {
    s.globalAlpha = 0.6;
    for (let j = 0; j < 13; j++) for (let i = 0; i < 104; i++) if (((i - 52) / 52) ** 2 + ((j - 6) / 6) ** 2 < 1 - 0.25 * raster(i, j)) punkt(s, i, j, UMRISS);
  }), x - 52, y - 6);
}

function maleDrinnen(c, platz, x0, x, y, t, jetzt) {
  maleAusbrecher(c, platz, x, y, 0, 0.38);
  schein(c, x, y - 14, 26, ROBOTER[platz].farbe, t < 0 ? 0.68 + 0.18 * Math.sin(jetzt * 2.4 + platz * 2) : 1.1 + t);
  if (t < STOSS) ganz(c, `gitter/${platz}/${t >= 0 && Math.floor(t * 12) % 2}`, (k) => maleGitter(k, x0, 0, t >= 0 && Math.floor(t * 12) % 2));
  else maleGitter(c, x0, biegung(t), Math.floor(t * 12) % 2);
  maleBlitz(c, x, 150, (t - STOSS) * 1.8);
  maleFunken(c, x, 140, t - STOSS, platz + 1, { anzahl: 26, kraft: 120, dauer: 0.5 });
}

function maleDraussen(c, platz, x0, x, y, t, jetzt) {
  const { farbe, seite } = ROBOTER[platz], seit = t - DURCHBRUCH, lauf = t < DRAUSSEN - 0.1 ? Math.floor(y / 1.3) % 5 : 0;
  schein(c, x, 150, 60, farbe, Math.min(0.5, seit));
  ganz(c, `kaputt/${platz}`, (k) => { maleKaputtesGitter(k, x0); for (const [a, b] of enden(x0)) schein(k, a, b, 9, 'orange', 0.8); });
  if (seit > 0.45) ganz(c, `splitter/${platz}`, (k) => maleSplitter(k, x0));
  if (y > 165) maleSchatten(c, x, Math.round(y + 48));
  maleQualm(c, x, seit, platz + 5);
  maleAusbrecher(c, platz, x, y, lauf, Math.max(0, 0.38 - seit * 1.4));
  schein(c, x, y - 14, 26, farbe, t < DRAUSSEN ? 0.9 : 0.55 + 0.12 * Math.sin(jetzt * 2.4 + platz * 2));
  if (t > 1.2) schein(c, x + seite * 25, y + 18, 14, 'orange', 0.8);
  maleBlitz(c, x, 150, seit);
  maleFliegendeStaebe(c, x, seit, platz + 3);
  maleFunken(c, x, 140, seit, platz + 9, { anzahl: 70, kraft: 190, dauer: 0.9 });
  if (seit > 0.3) enden(x0).forEach(([a, b], i) => {                                        // ab und zu fallen noch Funken
    const abstand = 1.1 + streu(i, platz, 4) * 1.4, mal = seit / abstand + streu(i, platz, 5);
    maleFunken(c, a, b, (mal % 1) * abstand, Math.floor(mal) * 17 + i * 3 + platz, { anzahl: 4, kraft: 34, dauer: 0.55 });
  });
}

function maleEineZelle(c, platz, t, jetzt) {
  const x0 = ZELLE_X[platz], mitte = x0 + ZELLE.b / 2, offen = t >= DURCHBRUCH, y = hoehe(t);
  ganz(c, `zelle/${platz}/${offen}`, (k) => maleZelle(k, platz, offen ? 1 : 0));
  maleLampe(c, platz ? x0 + 14 : x0 + ZELLE.b - 14, t);
  const x = mitte + (t >= 0 && !offen ? Math.round(Math.sin(t * 70)) : 0);
  (offen ? maleDraussen : maleDrinnen)(c, platz, x0, x, y, t, jetzt);
}

const rucke = (t) => Math.max(...[[STOSS, 2], [DURCHBRUCH, 4]].map(([ab, kraft]) => (t >= ab && t < ab + RUCK ? kraft * (1 - (t - ab) / RUCK) : 0)));

// zeiten: pro Platz die Sekunden seit dem Beitritt, unter 0 sitzt er noch in der Zelle. jetzt: laufende Zeit in Sekunden
export function maleSzene(c, zeiten, jetzt) {
  const ruck = Math.max(...zeiten.map(rucke)), n = Math.floor(jetzt * 20);
  c.fillStyle = REIHEN.wand[0];
  c.fillRect(0, 0, 480, 270);
  c.save();
  c.translate(Math.round((streu(n, 1, 1) - 0.5) * 2 * ruck), Math.round((streu(n, 2, 1) - 0.5) * 2 * ruck));
  ganz(c, 'gang', maleGang);
  zeiten.forEach((t, platz) => maleEineZelle(c, platz, t, jetzt));
  c.restore();
}
