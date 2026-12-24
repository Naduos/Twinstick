// Würfelt am Anfang eines Runs aus, was darin vorkommt:
//   biome     Name des Bioms für jeden Abschnitt, der erste ist immer die Basis
//   bosse     Boss am Ende jedes Abschnitts
//   endboss   der Endboss, oder null, solange es noch keinen gibt
// Es steht in z.run, damit online beide dasselbe haben.
import { BASIS, alleBiome } from './biome.js';
import { PLATZHALTER, bosseIn, endbosse } from './bosse.js';
import { ABSCHNITTE } from './run.js';
import { neuerZufall, waehle, zufallGanz } from './zufall.js';

function mische(q, liste) {
  const l = [...liste];
  for (let i = l.length - 1; i > 0; i--) { const j = zufallGanz(q, 0, i); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

// Fehlen noch Biome, rückt die Basis nach. Auch ihr Platz ist Zufall.
function wuerfleBiome(q) {
  const frei = ABSCHNITTE - 1, neue = mische(q, alleBiome()).slice(0, frei);
  return [BASIS, ...mische(q, [...neue, ...Array(frei - neue.length).fill(BASIS)])];
}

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
  const q = neuerZufall(startwert ^ 0x5bd1e995), biome = wuerfleBiome(q);
  return { biome, bosse: wuerfleBosse(q, biome), endboss: waehle(q, endbosse()) ?? null };
}
