// Würfelt am Anfang eines Runs aus, was darin vorkommt:
//   biome     Name des Bioms für jeden Abschnitt, immer in derselben Reihenfolge
//   bosse     Boss am Ende jedes Abschnitts
//   endboss   der Endboss, oder null, solange es noch keinen gibt
// Es steht in z.run, damit online beide dasselbe haben.
import { BASIS, alleBiome } from './biome.js';
import { PLATZHALTER, bosseIn, endbosse } from './bosse.js';
import { neuerZufall, waehle } from './zufall.js';

// Abschnitt 1 ist immer die Basis, danach kommen diese Biome, immer in dieser Reihenfolge.
// Fehlt eins noch, steht an seiner Stelle die Basis.
const DANACH = ['biom1', 'biom2'];
const biomeImRun = () => [BASIS, ...DANACH.map((name) => (alleBiome().includes(name) ? name : BASIS))];

// Hat ein Biom noch keinen eigenen Boss, kommt einer aus der Basis. Derselbe kommt erst wieder, wenn alle anderen
// möglichen schon da waren.
function wuerfleBosse(q, biome) {
  const bosse = [];
  for (const biom of biome) {
    const eigene = bosseIn(biom), moeglich = eigene.length ? eigene : bosseIn(BASIS);
    const neue = moeglich.filter((b) => !bosse.includes(b));
    bosse.push(waehle(q, neue.length ? neue : moeglich) ?? PLATZHALTER);
  }
  return bosse;
}

// Eigener Zufall, damit die Maps nicht davon abhängen, wie viele Bosse und Biome es gibt
export function wuerfleRun(startwert) {
  const q = neuerZufall(startwert ^ 0x5bd1e995), biome = biomeImRun();
  return { biome, bosse: wuerfleBosse(q, biome), endboss: waehle(q, endbosse()) ?? null };
}
