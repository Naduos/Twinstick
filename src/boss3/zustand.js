// z.sandwurm ist null oder der Stand des Kampfes:
//   id           der Boss in z.gegner. Erst ist das die Insektenmutter, dann der Kopf des Wurms
//   zustand      'wartet', 'mutter', 'bebt', 'frisst', 'bricht', 'liegt', dann die Angriffe 'sprung', 'zieht', 'haelfte',
//                'schlaege', 'schwanz', 'zunge', dazwischen 'taucht', am Ende 'stirbt' und 'tot'
//   seit, ab     Schritt, in dem der Zustand begann, und in dem der Kampf begann
//   zweit        zu zweit begonnen: mehr Leben
//   wurm         true, sobald sie gefressen ist. Dann heißt der Boss "Sandwurm"
//   phase        1 bis 3
//   blick        Richtung von Mutter oder Kopf
//   kopf         { x, y, hoch }: Stelle des Kopfes, hoch: so weit ist er über dem Boden. null, wenn er im Boden steckt
//   koerper      [{ x, y, hoch }]: vom Loch bis zum Nacken, siehe koerper.js, leer, wenn er im Boden steckt
//   loch         { x, y }: hier steckt er im Boden
//   loecher      [{ id, x, y, radius, ab, bis }]: bis ist null, solange er darin steckt
//   plan         die nächsten Angriffe vor dem nächsten Sprung, zuletzt: der letzte davon
//   ziel, nach   auf wen er zielt (id) und wohin er springt oder schlägt
//   mutter       { tut, seit, bereitAb }: was sie gerade tut: 'geht', 'schlaegt', 'spuckt'
//   saeure       [{ id, x, y, r }], fliegende Säure
//   klebt        [Schritt, Schritt]: bis dahin ist Spieler 1 oder 2 langsam
//   haelfte      { oben, rechts, nr }: welche Hälfte, von rechts?, die wievielte. schon: wen er dort getroffen hat
//   schlag       { nr, von }: der wievielte Kopfschlag, von so vielen
//   schwaenze    [{ x, y, r, trifft }]: trifft ist der Schritt, in dem er hervorbricht. nochSchwaenze, naechsterSchwanz
//   zunge        null oder { tut, seit, lang, r, wen, leben, voll, ids, weit }: tut 'fliegt', 'haelt' oder 'zurueck'
//   wunde        Schritt, in dem eine Stelle am Körper anschwillt, sonst null. parasitenAb: ab dann kommt die nächste
//   getroffenAm, moerder, stoesse
// Steckt der Kopf im Boden, liegt der Boss weit weg bei FORT. So trifft ihn nichts und nichts zielt auf ihn.
export const ART = 'sandwurm', ZUNGENTEIL = 'wurmzunge', PARASIT = 'wurmparasit';
export const FORT = -5000;

export const kampf = (z) => z.sandwurm;
export const bossVonHier = (z) => z.gegner.find((g) => g.id === z.sandwurm?.id && !g.tot);

export function wechsle(z, b, zustand) { b.zustand = zustand; b.seit = z.schritt; }

// Ohne Übergang an eine andere Stelle, sonst flöge er im Bild quer durch den Raum.
export function setzeHin(o, { x, y }) { o.x = o.altX = x; o.y = o.altY = y; }

export const abstand = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
export function richtung(von, nach, sonst = { x: 0, y: 1 }) {
  const d = abstand(von, nach);
  return d < 1 ? sonst : { x: (nach.x - von.x) / d, y: (nach.y - von.y) / d };
}
export const weiter = (p, r, weit) => ({ x: p.x + r.x * weit, y: p.y + r.y * weit });
export const mische = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
// Dreht a ein Stück zu b
export function drehe(a, b, teil) {
  const x = a.x + (b.x - a.x) * teil, y = a.y + (b.y - a.y) * teil, l = Math.sqrt(x * x + y * y);
  return l < 0.05 ? { x: -b.y, y: b.x } : { x: x / l, y: y / l };        // genau entgegengesetzt: erst zur Seite
}
// Von 0 bis 1, erst langsam, dann schnell, dann langsam
export const sanft = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
