// Aussehen der Schüsse der Standardwaffe. Jede eingebaute Erweiterung verändert das Bild,
// die Spielerfarbe bleibt. Schnellfeuer und Doppelschuss sieht man an der Zahl der Schüsse.
import { geschossbild } from '../kern/geschossbild.js';

const JA_NEIN = [false, true];
const MAX_DICKE = 3;                  // dicker wird das Bild nicht, egal wie viele Mehr Schaden darin stecken

const nameVon = ({ dicke, weit, spitz, feuer, sucher }) =>
  `standard/${dicke}${weit ? 'w' : ''}${spitz ? 's' : ''}${feuer ? 'f' : ''}${sucher ? 'z' : ''}`;

function teile(a, farbe, r) {
  const d = r * (1 + a.dicke * 0.4), hinten = a.weit ? -13 : -8, schweif = a.feuer ? 'feuer' : farbe;
  const liste = [
    { form: 'linie', x: hinten, y: 0, x2: 0, y2: 0, dick: d * 1.1, farbe: schweif, ton: 3, flach: true },
    { form: 'linie', x: -4, y: 0, x2: 1, y2: 0, dick: d * 2, farbe, ton: 4, flach: true },
    { form: 'linie', x: -2, y: 0, x2: 1, y2: 0, dick: d * 1.1, farbe, ton: 5, flach: true },
  ];
  if (a.feuer) {                      // züngelnde Flammen hinter dem Schuss
    liste.unshift({ form: 'vieleck', punkte: [[-2, -d - 1.6], [-7, -d - 0.6], [-5, 0], [-10, 0.6], [-6, d + 1], [-2, d + 1.6]], farbe: 'feuer', ton: 2, flach: true });
    liste.push({ form: 'linie', x: -8, y: 0, x2: -5, y2: 0, dick: 1.2, farbe: 'feuer', ton: 5, flach: true });
  }
  if (a.spitz) liste.push({ form: 'vieleck', punkte: [[0, -d - 1], [8, 0], [0, d + 1]], farbe, ton: 5, flach: true });
  if (a.sucher) {                     // zwei Steuerflossen
    for (const s of [-1, 1]) liste.push({ form: 'vieleck', punkte: [[-1, s * d], [-4, s * (d + 3.4)], [-6, s * (d + 3.4)], [-5, s * d]], farbe: 'mint', ton: 4, flach: true });
  }
  return liste;
}

for (let dicke = 0; dicke <= MAX_DICKE; dicke++) {
  for (const weit of JA_NEIN) for (const spitz of JA_NEIN) for (const feuer of JA_NEIN) for (const sucher of JA_NEIN) {
    const a = { dicke, weit, spitz, feuer, sucher };
    geschossbild(nameVon(a), { groesse: 30, umriss: false, teile: (farbe, r) => teile(a, farbe, r) });
  }
}

export function aussehenVon(waffe) {
  const zahl = (sorte) => waffe.erweiterungen.filter((e) => e.sorte === sorte).length;
  return nameVon({
    dicke: Math.min(MAX_DICKE, zahl('mehrSchaden')), weit: zahl('weitschuss') > 0, spitz: zahl('durchschlag') > 0,
    feuer: zahl('brennen') > 0, sucher: zahl('zielsucher') > 0,
  });
}
