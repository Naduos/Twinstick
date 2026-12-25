// Alle gemeinsamen Geräusche. Was nur in einem Biom vorkommt, meldet es selbst an, siehe kern/klaenge.js. laut: 0.08 ist leise im Hintergrund, 0.4 ist eine große Explosion.
// Was eine Schicht kann, steht in rechnen.js.
import { eck, eigeneNamen, eigenesGeraeusch, melodie, rausch } from '../kern/klaenge.js';

export const TOENE = {
  // Schüsse der Spieler
  schuss: { laut: 0.08, schichten: [eck(880, 160, 0.11, 3, 0.5), rausch(9000, 3000, 0.04, 3, 0.4)] },
  strahl: { laut: 0.09, schichten: [eck(1700, 620, 0.13, 1.6, 0.4), eck(860, 300, 0.15, 1.6, 0.35), rausch(10500, 5000, 0.09, 2, 0.35)] },
  strahlSchwer: { laut: 0.28, schichten: [eck(760, 95, 0.42, 1.3, 0.6), eck(384, 60, 0.46, 1.3, 0.45), rausch(9000, 1400, 0.36, 1.5, 0.5)] },
  rakete: { laut: 0.24, schichten: [rausch(2500, 9000, 0.5, 1.6, 0.6, { a: 0.03 }), eck(110, 330, 0.4, 1.5, 0.35)] },
  splitter: { laut: 0.05, schichten: [rausch(9500, 5200, 0.06, 2.4, 0.5), eck(1900, 1300, 0.05, 2.4, 0.25)] },
  blitz: { laut: 0.13, schichten: [rausch(9000, 3500, 0.13, 1.8, 0.6), eck(1400, 260, 0.1, 1.6, 0.35), eck(1900, 420, 0.07, 2, 0.25, { t: 0.05 })] },
  granate: { laut: 0.24, schichten: [eck(300, 75, 0.17, 2, 0.6), rausch(2600, 800, 0.1, 3, 0.6), eck(220, 520, 0.24, 1.2, 0.18, { t: 0.08 })] },

  // Schüsse der Gegner
  einzelschuetze: { laut: 0.14, schichten: [eck(420, 95, 0.17, 2.5, 0.55)] },
  salvenschuetze: { laut: 0.12, schichten: [eck(620, 210, 0.08, 2.5, 0.5), rausch(6000, 2500, 0.04, 3, 0.25)] },
  faecherschuetze: { laut: 0.16, schichten: [eck(330, 80, 0.22, 2, 0.5), rausch(5000, 1400, 0.16, 2.4, 0.5)] },
  scharfschuetze: { laut: 0.24, schichten: [eck(1500, 90, 0.32, 2.4, 0.5), rausch(11000, 2200, 0.2, 2.6, 0.6)] },

  // Die Zentrale: Geschosse, Bodenplatten, Störbot
  zentrale: { laut: 0.12, schichten: [eck(300, 120, 0.13, 2.2, 0.5), eck(620, 240, 0.08, 2.6, 0.25)] },
  platten: { laut: 0.24, schichten: [rausch(7500, 1200, 0.28, 2, 0.7), eck(98, 49, 0.32, 1.4, 0.6), eck(1480, 190, 0.16, 2, 0.25)] },
  stoerbot: { laut: 0.22, schichten: [rausch(1400, 6000, 0.24, 1.4, 0.5, { a: 0.02 }), eck(180, 720, 0.3, 1.2, 0.4)] },
  stoerungAn: { laut: 0.26, schichten: [eck(880, 110, 0.5, 0.9, 0.45), eck(932, 104, 0.5, 0.9, 0.35), rausch(9000, 2500, 0.45, 1.2, 0.4)] },
  stoerungAus: { laut: 0.2, schichten: melodie([[220, 0.07], [440, 0.07], [880, 0.28]]) },

  // Der Kerkermeister: alles tief und lang ausklingend, damit er schwer wirkt
  kerkerDucken: { laut: 0.3, schichten: [rausch(900, 2600, 0.3, 0.9, 0.5, { a: 0.05 }), eck(75, 42, 0.32, 0.8, 0.6), eck(310, 180, 0.14, 1.6, 0.14, { t: 0.02 })] },
  kerkerAbsprung: { laut: 0.42, schichten: [eck(95, 30, 0.4, 1.8, 0.9), rausch(3200, 260, 0.5, 2, 0.8), rausch(600, 2400, 0.45, 1.6, 0.35, { t: 0.08, a: 0.06 })] },
  kerkerLandung: { laut: 0.6, schichten: [
    eck(82, 20, 0.75, 1.7, 1), eck(48, 24, 0.95, 1.4, 0.7), rausch(2600, 130, 0.7, 2.2, 0.9),
    eck(410, 380, 0.26, 2.4, 0.14, { t: 0.03 }), eck(655, 610, 0.2, 2.4, 0.09, { t: 0.05 }), rausch(1500, 300, 0.6, 1.6, 0.35, { t: 0.18 }),      // Blech und Schutt
  ] },
  kerkerLaden: { laut: 0.3, schichten: [eck(42, 168, 1.5, 0.35, 0.5, { a: 0.5 }), eck(63, 338, 1.5, 0.35, 0.28, { a: 0.8 }), rausch(300, 3800, 1.5, 0.35, 0.16, { a: 1 })] },
  kerkerLaser: { laut: 0.55, schichten: [eck(120, 34, 0.62, 0.9, 0.9), eck(61, 40, 0.75, 0.9, 0.7), rausch(6500, 700, 0.62, 1, 0.8), eck(900, 240, 0.3, 1.8, 0.2)] },
  kerkerDecke: { laut: 0.5, schichten: [eck(105, 46, 1.4, 0.7, 0.8), eck(53, 38, 1.5, 0.7, 0.7), rausch(4500, 900, 1.35, 0.7, 0.7), rausch(500, 180, 1.8, 0.9, 0.6, { t: 0.2, a: 0.4 })] },
  truemmerFall: { laut: 0.5, schichten: [eck(100, 26, 0.45, 1.9, 0.9), rausch(2300, 190, 0.6, 2.1, 1), rausch(1700, 500, 0.35, 1.9, 0.4, { t: 0.2 })] },
  drohnenladen: { laut: 0.1, schichten: [eck(190, 760, 1.25, 0.4, 0.3, { a: 0.4 }), rausch(900, 5200, 1.25, 0.4, 0.1, { a: 0.8 })] },
  drohnenlaser: { laut: 0.24, schichten: [eck(520, 130, 0.36, 1.2, 0.7), eck(262, 88, 0.4, 1.3, 0.4), rausch(7000, 1500, 0.34, 1.3, 0.5)] },
  drohnenheilung: { laut: 0.12, schichten: [eck(294, 440, 0.5, 1, 0.3, { a: 0.1 }), eck(441, 660, 0.5, 1.2, 0.2, { a: 0.15 })] },

  // Nahkampf
  schlag: { laut: 0.18, schichten: [rausch(1600, 5200, 0.09, 0.8, 0.4, { a: 0.03 }), eck(170, 60, 0.12, 2, 0.6, { t: 0.05 })] },
  sprung: { laut: 0.16, schichten: [eck(130, 560, 0.2, 1.3, 0.45), rausch(2200, 6500, 0.18, 1.6, 0.3)] },

  // Explosionen, piepen warnt vorher
  piepen: { laut: 0.14, schichten: [eck(1180, 1180, 0.045, 0.6, 0.4)] },
  knallKlein: { laut: 0.28, schichten: [rausch(8500, 800, 0.38, 2.4, 1), eck(190, 50, 0.22, 2, 0.5)] },
  knallMittel: { laut: 0.34, schichten: [rausch(7000, 500, 0.55, 2.2, 1), eck(150, 35, 0.3, 2, 0.5)] },
  knallGross: { laut: 0.42, schichten: [rausch(5000, 220, 1.15, 1.8, 1), eck(110, 25, 0.8, 1.6, 0.6), rausch(9000, 900, 0.4, 2, 0.5, { t: 0.13 })] },

  // Treffer und Tod
  gegnerGetroffen: { laut: 0.07, schichten: [rausch(5200, 2400, 0.05, 2, 0.5), eck(520, 330, 0.05, 2, 0.35)] },
  gegnerZerstoert: { laut: 0.2, schichten: [rausch(6500, 900, 0.28, 2.2, 0.8), eck(360, 55, 0.24, 1.6, 0.45)] },
  spielerGetroffen: { laut: 0.24, schichten: [eck(230, 70, 0.2, 1.8, 0.6), rausch(3500, 1200, 0.13, 2, 0.6)] },
  spielerZerstoert: { laut: 0.4, schichten: [rausch(6000, 300, 0.9, 1.9, 1), eck(440, 40, 0.95, 1.2, 0.5)] },
  wand: { laut: 0.045, schichten: [rausch(7500, 3000, 0.035, 2.5, 0.5)] },
  bruch: { laut: 0.18, schichten: [rausch(4200, 1300, 0.12, 2.2, 0.8), rausch(2600, 700, 0.16, 2.4, 0.6, { t: 0.07 }), eck(140, 60, 0.12, 2, 0.35)] },

  // Tools
  schildAn: { laut: 0.18, schichten: [eck(220, 660, 0.26, 0.9, 0.4, { a: 0.02 }), eck(330, 990, 0.32, 1.4, 0.25, { t: 0.05 })] },
  schildGetroffen: { laut: 0.14, schichten: [eck(980, 720, 0.09, 2, 0.4), eck(1470, 1080, 0.07, 2.4, 0.2)] },
  schildWeg: { laut: 0.16, schichten: [eck(660, 150, 0.3, 1.4, 0.4), rausch(8000, 3000, 0.12, 2.5, 0.3)] },
  sprint: { laut: 0.2, schichten: [rausch(1800, 8500, 0.26, 1.5, 0.6, { a: 0.015 }), eck(150, 420, 0.2, 1.5, 0.35)] },
  schockwelle: { laut: 0.32, schichten: [eck(210, 38, 0.5, 1.5, 0.7), rausch(900, 5200, 0.4, 1.3, 0.55, { a: 0.03 }), eck(620, 180, 0.22, 1.8, 0.25)] },
  stoerimpuls: { laut: 0.26, schichten: [eck(1500, 190, 0.42, 1.2, 0.45), eck(1590, 170, 0.42, 1.2, 0.3), rausch(11000, 3500, 0.4, 1.4, 0.4), eck(90, 260, 0.2, 1.4, 0.4)] },
  flammenwerfer: { laut: 0.2, schichten: [rausch(1500, 3000, 0.62, 0.7, 0.8, { a: 0.1 }), rausch(420, 260, 0.62, 0.8, 0.6, { a: 0.08 }), eck(70, 48, 0.5, 1, 0.2, { a: 0.05 })] },
  zeitSteht: { laut: 0.34, schichten: [eck(880, 55, 0.7, 1.1, 0.5), eck(440, 40, 0.8, 1.1, 0.45), rausch(9000, 300, 0.7, 1.3, 0.45), ...[0.75, 1, 1.25].map((t) => eck(1760, 1700, 0.03, 2, 0.22, { t }))] },   // danach tickt eine Uhr
  zeitLaeuft: { laut: 0.3, schichten: [eck(60, 880, 0.38, 0.9, 0.5, { a: 0.05 }), rausch(400, 9000, 0.36, 0.9, 0.45, { a: 0.1 })] },
  kernschmelze: { laut: 0.26, schichten: [rausch(1800, 500, 0.9, 1, 0.7, { a: 0.04 }), eck(130, 62, 0.8, 1, 0.5), eck(520, 260, 0.35, 1.6, 0.2)] },
  tankAuf: { laut: 0.24, schichten: [eck(70, 190, 0.36, 0.5, 0.4, { a: 0.03 }), rausch(700, 2200, 0.36, 0.5, 0.25, { a: 0.05 }), rausch(3500, 500, 0.12, 2.4, 0.8, { t: 0.36 }), eck(120, 45, 0.22, 1.8, 0.8, { t: 0.36 })] },
  tankZu: { laut: 0.2, schichten: [rausch(3500, 700, 0.1, 2.4, 0.6), eck(190, 70, 0.36, 0.7, 0.45), rausch(2200, 700, 0.34, 0.7, 0.25)] },
  tankAnlauf: { laut: 0.16, schichten: [eck(90, 620, 0.6, 0.4, 0.4, { a: 0.1 }), rausch(1200, 6000, 0.6, 0.4, 0.2, { a: 0.3 })] },
  pumpe: { laut: 0.05, schichten: [eck(120, 60, 0.09, 1.8, 0.5), rausch(1800, 5200, 0.16, 1.6, 0.5, { t: 0.05, a: 0.02 })] },
  reparatur: { laut: 0.15, schichten: melodie([[392, 0.06], [494, 0.06], [587, 0.06], [784, 0.2]]) },

  // Funde
  fundFaellt: { laut: 0.16, schichten: [eck(700, 420, 0.07, 1.6, 0.4), eck(560, 340, 0.06, 1.8, 0.3, { t: 0.09 }), eck(880, 880, 0.16, 2, 0.22, { t: 0.15 })] },
  einbau: { laut: 0.17, schichten: melodie([[330, 0.08], [494, 0.08], [659, 0.28]]) },
  ablegen: { laut: 0.15, schichten: [eck(494, 494, 0.07, 1, 0.4), eck(330, 220, 0.16, 1.8, 0.4, { t: 0.07 })] },
  truhe: { laut: 0.2, schichten: [rausch(1500, 3200, 0.14, 1, 0.4), ...melodie([[262, 0.09], [392, 0.09], [523, 0.09], [784, 0.34]]).map((s) => ({ ...s, t: s.t + 0.12 }))] },
  heilung: { laut: 0.16, schichten: melodie([[523, 0.07], [784, 0.2]]) },

  // Weiter nach einem Online-Abbruch: 3, 2, 1, los
  countdown: { laut: 0.16, schichten: [eck(523, 523, 0.12, 1.2, 0.4)] },
  countdownEnde: { laut: 0.18, schichten: [eck(1047, 1047, 0.32, 1.4, 0.4)] },

  // Umbau-Menü, dazu kommen einbau und ablegen von oben
  menueAuf: { laut: 0.13, schichten: melodie([[330, 0.05], [440, 0.14]]) },
  menueZu: { laut: 0.13, schichten: melodie([[440, 0.05], [330, 0.14]]) },
  menueWahl: { laut: 0.07, schichten: [eck(660, 660, 0.035, 1, 0.4)] },
  menueFertig: { laut: 0.13, schichten: melodie([[587, 0.05], [784, 0.14]]) },
  geben: { laut: 0.14, schichten: melodie([[440, 0.06], [587, 0.06], [440, 0.06], [587, 0.14]]) },
  ausbau: { laut: 0.18, schichten: [rausch(6500, 1500, 0.14, 2, 0.6), eck(494, 165, 0.2, 1.6, 0.4)] },
  umstecken: { laut: 0.14, schichten: [eck(392, 520, 0.07, 1.2, 0.4), eck(520, 392, 0.12, 1.6, 0.4, { t: 0.09 })] },

  // Startmenü, Pausemenü und Endscreen, dazu kommen menueWahl, menueFertig und menueZu von oben
  testton: { laut: 0.2, schichten: melodie([[523, 0.05], [784, 0.12]]) },
  gitterStoss: { laut: 0.3, schichten: [eck(150, 45, 0.22, 2, 0.6), rausch(3000, 700, 0.18, 2.4, 0.7), eck(740, 700, 0.3, 2, 0.16), eck(1130, 1080, 0.24, 2.2, 0.12)] },
  gitterBruch: { laut: 0.42, schichten: [
    rausch(7500, 400, 0.75, 2, 1), eck(130, 30, 0.45, 1.8, 0.6),
    ...[[0.16, 980], [0.31, 1320], [0.42, 820], [0.6, 1180]].map(([t, hz]) => eck(hz, hz * 0.94, 0.16, 2.2, 0.16, { t })),      // die Stäbe fallen auf den Boden
  ] },

  // Verbesserungskarten
  kartenDa: { laut: 0.18, schichten: melodie([[392, 0.08], [587, 0.08], [784, 0.08], [1175, 0.32]]) },
  karteGenommen: { laut: 0.18, schichten: [...melodie([[523, 0.07], [659, 0.07], [1047, 0.3]]), eck(131, 262, 0.35, 1.4, 0.3)] },
  notfallkern: { laut: 0.3, schichten: [rausch(1200, 7000, 0.3, 1.4, 0.6, { a: 0.02 }), eck(110, 880, 0.35, 1, 0.5), eck(880, 880, 0.3, 1.6, 0.3, { t: 0.3 })] },

  // Level
  tuerZu: { laut: 0.24, schichten: [eck(70, 120, 0.24, 0.6, 0.3), rausch(1800, 500, 0.2, 2.5, 0.9, { t: 0.24 }), eck(90, 40, 0.18, 2, 0.6, { t: 0.24 })] },
  tuerAuf: { laut: 0.18, schichten: [rausch(2600, 1200, 0.07, 2, 0.6), eck(120, 75, 0.28, 0.8, 0.35, { t: 0.05 })] },
  teleport: { laut: 0.15, schichten: [eck(1400, 260, 0.13, 1, 0.35), eck(260, 1100, 0.2, 1.6, 0.3, { t: 0.12 })] },
  luke: { laut: 0.16, schichten: [rausch(1600, 700, 0.12, 1.6, 0.6), eck(95, 190, 0.2, 1.2, 0.4, { t: 0.04 })] },
  landung: { laut: 0.24, schichten: [eck(120, 35, 0.24, 2, 0.7), rausch(2400, 500, 0.2, 2.6, 0.7)] },
  raumGeschafft: { laut: 0.18, schichten: melodie([[392, 0.1], [523, 0.1], [659, 0.1], [1047, 0.4]]) },
  aufzug: { laut: 0.2, schichten: [rausch(1800, 500, 0.16, 2.5, 0.8, { t: 0.3 }), eck(55, 105, 1.5, 0.7, 0.3, { t: 0.4, a: 0.3 }), eck(880, 880, 0.12, 1.6, 0.25)] },

  // Ablauf
  dabei: { laut: 0.17, schichten: melodie([[440, 0.08], [880, 0.22]]) },
  runBeginnt: { laut: 0.22, schichten: melodie([[196, 0.12], [294, 0.12], [392, 0.12], [587, 0.45]]) },
  runGewonnen: { laut: 0.24, schichten: melodie([[392, 0.12], [523, 0.12], [659, 0.12], [784, 0.2], [659, 0.1], [1047, 0.7]]) },
  runVerloren: { laut: 0.22, schichten: melodie([[330, 0.2], [262, 0.2], [196, 0.2], [98, 0.7]]) },
};

// Gemeinsame Geräusche gehen vor, alles andere kommt aus den Bereichen.
export const tonVon = (name) => TOENE[name] ?? eigenesGeraeusch(name);
export const alleToene = () => [...Object.keys(TOENE), ...eigeneNamen()];
