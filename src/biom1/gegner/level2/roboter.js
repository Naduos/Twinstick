// Die stärkeren Varianten aus Level 1, mit Stacheln und zusätzlichen Platten: doppelte Salve, öfter springen, längeres Kabel.
import { FLACH, kreis, linie, vieleck } from '../../bilder/teile.js';
import { kabelpaar } from '../level1/kabelpaar.js';
import { kampfbot } from '../level1/kampfbot.js';
import { koloss } from '../level1/koloss.js';

const beide = (mache) => [-1, 1].flatMap(mache);

kampfbot({
  name: 'biom1-kampfbot2', level: 2, leben: 80, schaden: 6, tempo: 275,
  laeufe: () => [-7, 7], salve: { schuesse: 6, takt: (nr) => (nr === 3 ? 26 : 7), pause: 80 },
  dazu: {
    unten: [linie(1, -5, 10, -4, 1.7, 'metall', 3), linie(1, 5, 10, 4, 1.7, 'metall', 3)],
    oben: [vieleck([[-6, -6], [-1, -7], [0, -3], [-5, -2]], 'metall', 3), vieleck([[-6, 6], [-1, 7], [0, 3], [-5, 2]], 'metall', 3), linie(-6, 0, -10, 0, 1.6, 'gelb', 4)],
  },
});

koloss({
  name: 'biom1-koloss2', level: 2, leben: 1500, schaden: 40, tempo: 135, sprungpause: 130, pause: 50,
  dazu: {
    unten: beide((s) => [linie(-6, s * 15, -11, s * 22, 3, 'metall', 4), linie(1, s * 17, 0, s * 24, 3, 'metall', 4), linie(-16, s * 6, -23, s * 8, 3, 'metall', 4)]),
    oben: beide((s) => [vieleck([[-5, s * 9], [3, s * 9], [6, s * 15], [0, s * 20], [-7, s * 17]], 'metall', 3, { rost: 0.4 }), kreis(-1, s * 14, 2, 'gelb', 4, FLACH)]),
  },
});

kabelpaar({
  name: 'biom1-kabelpaar2', level: 2, leben: 145, schaden: 18, tempo: 235, lang: 460, lose: 205, adern: 3,
  dazu: {
    unten: beide((s) => [linie(-4, s * 7, -8, s * 12, 2, 'metall', 4), linie(3, s * 7, 5, s * 12, 2, 'metall', 4)]),
    oben: beide((s) => [vieleck([[1, s * 6], [6, s * 4], [6, s * 2], [2, s * 2]], 'metall', 4)]),
  },
});
