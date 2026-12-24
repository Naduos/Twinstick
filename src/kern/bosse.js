// So meldet sich ein Boss mit seiner festen Arena an, einmal beim Laden:
//
// boss('walze', {
//   name       steht über seinem Lebensbalken und oben rechts
//   biom       in diesem Biom kann er kommen, 'basis' für die Basis. Gibt es dort mehrere, wählt der Zufall
//   endboss    true statt biom: Er kann ganz am Schluss kommen
//   nummer     3: "#boss3" hinter der Adresse führt direkt zu ihm, beim Endboss "#endboss3". Freiwillig
//   phasen     [0.5]: bei diesen Anteilen der Leben beginnt eine neue Phase. Freiwillig, gibt Marken am Lebensbalken
//   arena      (z) => Welt im Format aus welt.js, jedes Mal neu gebaut
//   aufstellen (z) => Gegner von neuerGegner(...), oder eine Liste, wenn der Boss aus mehreren Teilen besteht
// })
//
// Der Kern stellt ihn auf, sobald die Arena da ist, und merkt, wann alle Teile besiegt sind.
// Bewegen und malen muss ihn sein eigener Bereich, den Lebensbalken malt bossbalken.js für alle.
import { BASIS } from './biome.js';
import { naechsteStation } from './run.js';

const bosse = new Map();

// Für schonBis: Bis der Kampf beginnt, trifft ihn nichts, und der Lebensbalken bleibt weg.
export const UNVERWUNDBAR = Number.MAX_SAFE_INTEGER;

export const PLATZHALTER = 'platzhalter';         // steht dort, wo es noch gar keinen passenden Boss gibt

export function boss(sorte, b) {
  if (bosse.has(sorte)) throw new Error(`Boss "${sorte}" gibt es schon`);
  // Bis Paket 6.1 melden sich die zwei Bosse der Basis noch mit abschnitt: 1 und 2 an.
  const { biom = b.abschnitt ? BASIS : null, nummer = b.abschnitt, endboss = false } = b;
  if (sorte !== PLATZHALTER && !biom === !endboss) throw new Error(`Boss "${sorte}" braucht entweder biom oder endboss`);
  bosse.set(sorte, { ...b, biom, nummer, endboss });
}

export function bossVon(sorte) {
  const b = bosse.get(sorte);
  if (!b) throw new Error(`Boss "${sorte}" ist nicht angemeldet`);
  return b;
}

const sorten = (passt) => [...bosse].filter(([, b]) => passt(b)).map(([sorte]) => sorte);
export const bosseIn = (biom) => sorten((b) => b.biom === biom);
export const endbosse = () => sorten((b) => b.endboss);
export const bossMitNummer = (nummer, endboss = false) => sorten((b) => b.nummer === nummer && b.endboss === endboss)[0] ?? PLATZHALTER;

// Die Arena für den Boss, der als Nächstes dran ist, fertig für setzeWelt(z, ...)
export function neueArena(z) {
  const { endboss, abschnitt } = naechsteStation(z), sorte = endboss ? z.run.endboss : z.run.bosse[abschnitt - 1];
  return { ...bossVon(sorte).arena(z), boss: sorte };
}

// Ruft der Kern auf, wenn die neue Map steht.
export function stelleBossAuf(z) {
  if (!z.welt.boss) return;
  const teile = [bossVon(z.welt.boss).aufstellen(z)].flat();
  z.boss = { sorte: z.welt.boss, ids: teile.map((g) => g.id), weg: 0 };
}
