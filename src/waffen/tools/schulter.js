// Gemeinsames für alle Schulter-Tools: Auslösen, Cooldown und Doppelschuss.
// Ein Tool meldet sich mit schultertool('name', {...}) an:
//   druecke(z, s, g, w, slot)      Taste neu gedrückt und Tool bereit. w = fertige Werte
//   schuss(z, s, w, slot, weite)   ein einzelner Schuss, nur für Tools mit Projektil
// Der Cooldown steht im Gegenstand, so wandert er beim Umstecken mit. Mit Ladung gibt es mehrere, siehe kern/ladungen.js.
import { TAKT } from '../../kern/werte.js';
import { SLOTS, keywordsVon, werteVon } from '../../kern/gegenstaende.js';
import { PIXEL } from '../../kern/pixel/bilder.js';
import { stimmeAb, verbraucheLadung } from '../../kern/ladungen.js';
import { loestSelbstAus } from '../erweiterungen/standardisierung.js';
import { herkunftVon } from '../herkunft.js';
import { explosionVon, trefferWerte } from '../treffer.js';
import { imUmbau, mitTank } from './tankmode.js';

export const SCHULTERN = Object.keys(SLOTS).filter((slot) => SLOTS[slot].art === 'schulter');
const SALVENABSTAND = 8;              // Schritte zwischen den Schüssen eines Doppelschusses
const VORN = 24, SEITLICH = 8 * PIXEL;
const TREFFPUNKT = 420;               // so weit vor dem Roboter kreuzt ein gerader Schuss die Ziellinie

const tools = new Map();
export const schultertool = (sorte, t) => tools.set(sorte, t);

export const bereit = (z, g) => z.schritt >= (g.bereitAb ?? 0);

// schussrate: so oft pro Sekunde, wie bei der Standardwaffe. Darauf wirkt Schnellfeuer.
// Bei allem mit Schaden stehen danach woher und ohne in w, für die Statistik, siehe ../herkunft.js.
export function verbrauche(z, g, w) {
  if (w.schaden) Object.assign(w, herkunftVon(z, g, w, g));
  verbraucheLadung(z, g, Math.round(1 / (w.schussrate * TAKT)));
}

// Schritte seit dem letzten Benutzen und bis zum nächsten, für die Animationen
export const seit = (z, g) => (g.benutztAm === undefined ? Infinity : z.schritt - g.benutztAm);
export const bis = (z, g) => (g.bereitAb ?? 0) - z.schritt;

// Hier kommen Schüsse aus der Schulter heraus.
export function schultermuendung(s, slot) {
  const seite = slot === 'schulterL' ? SEITLICH : -SEITLICH;
  return { x: s.x + s.ziel.x * VORN + s.ziel.y * seite, y: s.y + s.ziel.y * VORN - s.ziel.x * seite };
}

// Ort und Richtung für alles, was geradeaus fliegt.
export function geradeaus(s, slot) {
  const ab = schultermuendung(s, slot);
  const dx = s.x + s.ziel.x * TREFFPUNKT - ab.x, dy = s.y + s.ziel.y * TREFFPUNKT - ab.y, l = Math.sqrt(dx * dx + dy * dy);
  return { ...ab, richtung: { x: dx / l, y: dy / l } };
}

// Alle Schüsse einer Salve, der erste sofort. weite: nur beim Granatwerfer
export function feuere(z, s, g, w, slot, weite = null) {
  verbrauche(z, g, w);
  for (let i = 0; i < w.schuesse; i++) s.nachschub.push({ ab: z.schritt + i * SALVENABSTAND, sorte: g.sorte, w, slot, weite });
}

// Fertige Werte in dem Format, das schiesse() im Kern braucht. Der ganze Schaden steckt in der Explosion.
export const knallWerte = (w) => ({
  tempo: w.tempo, schaden: 0, durchschlag: w.durchschlag, verfolgen: w.verfolgen,
  explosion: explosionVon(w, (w.schaden * w.salvenschaden) / w.schuesse, w.explosionsradius),
  ...trefferWerte(w), woher: w.woher,
});

const IMMER = ['schockwelle'];         // wirkt rundum, darum löst Standardisierung sie auch ohne Zielen aus

// Mit Standardisierung macht die Taste nichts mehr, dafür löst es beim Zielen aus, sobald es bereit ist.
function ausgeloest(z, s, g, slot, eingabe) {
  if (!loestSelbstAus(g)) return z.neu[s.platz][slot];
  return (eingabe?.feuern || IMMER.includes(g.sorte)) && seit(z, g) >= SALVENABSTAND;     // mehrere Ladungen kommen nacheinander
}

// Pro Drücken nur einmal. Wer zu früh drückt, löst nichts aus. Beim Umbau zum Panzer schießt auch die Schulter nicht.
export function rechneSchultern(z, s, eingabe) {
  for (const slot of SCHULTERN) {
    const g = s.slots[slot], tool = g && tools.get(g.sorte);
    if (tool) stimmeAb(z, g);
    if (!tool || !bereit(z, g) || !ausgeloest(z, s, g, slot, eingabe) || (imUmbau(s) && keywordsVon(g).includes('schaden'))) continue;
    tool.druecke(z, s, g, mitTank(s, werteVon(g)), slot);
  }
}

export function rechneNachschub(z, s) {
  for (const n of s.nachschub) if (z.schritt >= n.ab) tools.get(n.sorte).schuss(z, s, n.w, n.slot, n.weite);
  s.nachschub = s.nachschub.filter((n) => z.schritt < n.ab);
}
