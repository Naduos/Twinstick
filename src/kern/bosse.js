// So meldet sich ein Boss mit seiner festen Arena an, einmal beim Laden:
//
// boss('walze', {
//   name       steht über seinem Lebensbalken und oben rechts
//   abschnitt  am Ende dieses Abschnitts kommt er, 1 oder 2
//   phasen     [0.5]: bei diesen Anteilen der Leben beginnt eine neue Phase. Freiwillig, gibt Marken am Lebensbalken
//   arena      (z) => Welt im Format aus welt.js, jedes Mal neu gebaut
//   aufstellen (z) => Gegner von neuerGegner(...), oder eine Liste, wenn der Boss aus mehreren Teilen besteht
// })
//
// Der Kern stellt ihn auf, sobald die Arena da ist, und merkt, wann alle Teile besiegt sind.
// Bewegen und malen muss ihn sein eigener Bereich, den Lebensbalken malt bossbalken.js für alle.
const bosse = new Map();

// Für schonBis: Bis der Kampf beginnt, trifft ihn nichts, und der Lebensbalken bleibt weg.
export const UNVERWUNDBAR = Number.MAX_SAFE_INTEGER;

export const PLATZHALTER = 'platzhalter';

export function boss(sorte, b) {
  if (bosse.has(sorte)) throw new Error(`Boss "${sorte}" gibt es schon`);
  const anderer = sorte !== PLATZHALTER && [...bosse].find(([, a]) => a.abschnitt === b.abschnitt);
  if (anderer) throw new Error(`Abschnitt ${b.abschnitt} hat schon den Boss "${anderer[0]}"`);
  bosse.set(sorte, b);
}

export function bossVon(sorte) {
  const b = bosse.get(sorte);
  if (!b) throw new Error(`Boss "${sorte}" ist nicht angemeldet`);
  return b;
}

// Solange der echte Boss eines Abschnitts fehlt, steht dort der Platzhalter.
export const bossFuer = (abschnitt) => [...bosse.keys()].find((s) => bosse.get(s).abschnitt === abschnitt) ?? PLATZHALTER;

// Die Arena für einen Abschnitt, fertig für setzeWelt(z, ...)
export function neueArena(z, abschnitt) {
  const sorte = bossFuer(abschnitt);
  return { ...bossVon(sorte).arena(z), boss: sorte };
}

// Ruft der Kern auf, wenn die neue Map steht.
export function stelleBossAuf(z) {
  if (!z.welt.boss) return;
  const teile = [bossVon(z.welt.boss).aufstellen(z)].flat();
  z.boss = { sorte: z.welt.boss, ids: teile.map((g) => g.id), weg: 0 };
}
