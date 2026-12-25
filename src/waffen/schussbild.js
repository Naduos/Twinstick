// Aussehen der Schüsse der Standardwaffe. Jede eingebaute Erweiterung verändert das Bild,
// die Spielerfarbe bleibt. Schnellfeuer, Doppelschuss und Streuschuss sieht man an der Zahl der Schüsse.
import { geschossbild } from '../kern/geschossbild.js';

const JA_NEIN = [false, true];
const MAX_DICKE = 3;                  // dicker wird das Bild nicht, egal wie viele Mehr Schaden darin stecken

const nameVon = ({ dicke, spitz, feuer, sucher, eis, blitz, splitter, sniper, knall }) =>
  `standard/${dicke}${spitz ? 's' : ''}${feuer ? 'f' : ''}${sucher ? 'z' : ''}${eis ? 'e' : ''}${blitz ? 'b' : ''}${splitter ? 'k' : ''}${sniper ? 'l' : ''}${knall ? 'x' : ''}`;

function teile(a, farbe, r) {
  const d = r * (1 + a.dicke * 0.4), schweif = a.feuer ? 'feuer' : farbe;
  const liste = [
    { form: 'linie', x: -8, y: 0, x2: 0, y2: 0, dick: d * 1.1, farbe: schweif, ton: 3, flach: true },
    { form: 'linie', x: -4, y: 0, x2: 1, y2: 0, dick: d * 2, farbe, ton: 4, flach: true },
    { form: 'linie', x: -2, y: 0, x2: 1, y2: 0, dick: d * 1.1, farbe, ton: 5, flach: true },
  ];
  if (a.sniper) {                     // eine lange, helle Nadel
    liste.unshift({ form: 'linie', x: -14, y: 0, x2: 0, y2: 0, dick: d * 1.1, farbe: schweif, ton: 2, flach: true });
    liste.push({ form: 'linie', x: -12, y: 0, x2: 12, y2: 0, dick: 1.2, farbe: 'metall', ton: 5, flach: true });
    liste.push({ form: 'vieleck', punkte: [[1, -d - 0.4], [12, 0], [1, d + 0.4]], farbe, ton: 5, flach: true });
  }
  if (a.feuer) {                      // züngelnde Flammen hinter dem Schuss
    liste.unshift({ form: 'vieleck', punkte: [[-2, -d - 1.6], [-7, -d - 0.6], [-5, 0], [-10, 0.6], [-6, d + 1], [-2, d + 1.6]], farbe: 'feuer', ton: 2, flach: true });
    liste.push({ form: 'linie', x: -8, y: 0, x2: -5, y2: 0, dick: 1.2, farbe: 'feuer', ton: 5, flach: true });
  }
  if (a.spitz) liste.push({ form: 'vieleck', punkte: [[0, -d - 1], [8, 0], [0, d + 1]], farbe, ton: 5, flach: true });
  if (a.sucher) {                     // zwei Steuerflossen
    for (const s of [-1, 1]) liste.push({ form: 'vieleck', punkte: [[-1, s * d], [-4, s * (d + 3.4)], [-6, s * (d + 3.4)], [-5, s * d]], farbe: 'mint', ton: 4, flach: true });
  }
  if (a.eis) {                        // Eiskristalle rund um die Spitze
    for (const s of [-1, 1]) liste.push({ form: 'vieleck', punkte: [[-1, s * d], [1, s * (d + 2.6)], [3, s * d * 0.6]], farbe: 'blau', ton: 5, flach: true });
    liste.push({ form: 'vieleck', punkte: [[1, -1.2], [4.6, 0], [1, 1.2]], farbe: 'blau', ton: 5, flach: true });
  }
  if (a.blitz) {                      // ein Funke zuckt am Schweif entlang
    const y = d + 1;
    for (const [x1, y1, x2, y2] of [[-11, -y, -8, y], [-8, y, -5, -y], [-5, -y, -2, y]]) liste.push({ form: 'linie', x: x1, y: y1, x2, y2, dick: 0.9, farbe: 'violett', ton: 5, flach: true });
  }
  if (a.splitter) {                   // Kerben: Der Schuss ist zum Zerbrechen gemacht
    for (const x of [-4, -1]) liste.push({ form: 'linie', x, y: -d - 0.6, x2: x + 1.4, y2: d + 0.6, dick: 0.9, farbe: 'metall', ton: 1, flach: true });
    liste.push({ form: 'kasten', x: 1.6, y: 0, b: 1.6, h: d * 1.6, farbe: 'metall', ton: 5, flach: true });
  }
  if (a.knall) {                      // ein glühender Sprengkopf
    liste.push({ form: 'kreis', x: 1.5, r: d + 0.9, farbe: 'rot', ton: 3, flach: true });
    liste.push({ form: 'kreis', x: 1.8, r: d * 0.6, farbe: 'feuer', ton: 5, flach: true });
  }
  return liste;
}

for (let dicke = 0; dicke <= MAX_DICKE; dicke++) {
  for (const spitz of JA_NEIN) for (const feuer of JA_NEIN) for (const sucher of JA_NEIN) for (const eis of JA_NEIN) for (const blitz of JA_NEIN) for (const splitter of JA_NEIN) for (const sniper of JA_NEIN) for (const knall of JA_NEIN) {
    const a = { dicke, spitz, feuer, sucher, eis, blitz, splitter, sniper, knall };
    geschossbild(nameVon(a), { groesse: 30, umriss: false, teile: (farbe, r) => teile(a, farbe, r) });
  }
}

export function aussehenVon(waffe) {
  const zahl = (sorte) => waffe.erweiterungen.filter((e) => e.sorte === sorte).length;
  return nameVon({
    dicke: Math.min(MAX_DICKE, zahl('mehrSchaden')), spitz: zahl('durchschlag') > 0,
    feuer: zahl('brennen') > 0, sucher: zahl('zielsucher') > 0,
    eis: zahl('frost') > 0, blitz: zahl('kettenblitz') > 0, splitter: zahl('splitter') > 0, sniper: zahl('sniper') > 0,
    knall: zahl('explosiv') > 0,
  });
}
