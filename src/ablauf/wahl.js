// Die Wahl der Verbesserungskarten. Das Spiel steht solange für beide, und beide wählen gleichzeitig.
//
// z.kartenwahl = null oder {
//   ab       Schritte, seit die Karten da sind
//   seiten   pro Platz { platz, karten: [sorte, ...], stelle, genommen, lauf, zeiger } oder null, wenn dort keiner wählt
//   zu       Schritte, seit alle gewählt haben
// }
// genommen ist true, sobald der Spieler die Karte an seiner stelle gewählt hat.
import { haltAn, weiter } from '../kern/lauf.js';
import { PLAETZE } from '../kern/werte.js';
import { alleVerbesserungen, gibVerbesserung } from '../kern/verbesserungen.js';
import { zufallGanz } from '../kern/zufall.js';
import { karteUnter } from './masse.js';

export const ANZAHL = 3;
export const SPERRE = 30;              // so lange zählt keine Taste, damit niemand aus Versehen wählt
export const NACHKLANG = 45;           // so lange sieht man am Ende noch, was gewählt wurde
const AUSGESCHLAGEN = 0.5, ERSTE_PAUSE = 18, PAUSE = 10;

export const dabei = (z) => z.kartenwahl.seiten.filter(Boolean);

// Drei zufällige Karten, keine doppelt und keine, die der Spieler schon hat
export function zieheKarten(z, s) {
  const stapel = alleVerbesserungen().filter((sorte) => !s.verbesserungen.some((v) => v.sorte === sorte)), hand = [];
  while (hand.length < ANZAHL && stapel.length) hand.push(...stapel.splice(zufallGanz(z.zufall, 0, stapel.length - 1), 1));
  return hand;
}

// nur: Platz, wenn nur einer wählen soll, siehe nachholen.js
export function oeffneWahl(z, nur = null) {
  const seiten = Array(PLAETZE).fill(null);
  for (const s of z.spieler) {
    if (nur !== null && s.platz !== nur) continue;
    const karten = zieheKarten(z, s);
    if (karten.length) seiten[s.platz] = { platz: s.platz, karten, stelle: Math.floor(karten.length / 2), genommen: false, lauf: null, zeiger: null };
  }
  const erster = seiten.find(Boolean);
  if (!erster) return;
  z.kartenwahl = { ab: 0, seiten, zu: 0 };
  haltAn(z, erster.platz);
}

function bewege(seite, { x, y }) {
  const r = Math.abs(x) > AUSGESCHLAGEN && Math.abs(x) >= Math.abs(y) ? Math.sign(x) : 0;
  if (!r) { seite.lauf = null; return; }
  if (seite.lauf?.r !== r) seite.lauf = { r, warte: ERSTE_PAUSE };
  else if (--seite.lauf.warte > 0) return;
  else seite.lauf.warte = PAUSE;
  seite.stelle = Math.max(0, Math.min(seite.karten.length - 1, seite.stelle + r));
}

// Die Maus wählt nur aus, wenn sie sich bewegt. Sonst könnte man daneben nicht mit Tasten wählen.
function folgeZeiger(z, seite, zeiger) {
  const alt = seite.zeiger;
  seite.zeiger = zeiger ? { ...zeiger } : null;
  if (!zeiger || !alt || (alt.x === zeiger.x && alt.y === zeiger.y)) return;
  const da = karteUnter(z, seite, zeiger);
  if (da >= 0) seite.stelle = da;
}

function nimm(z, seite) {
  seite.genommen = true;
  gibVerbesserung(z, z.spieler.find((s) => s.platz === seite.platz), seite.karten[seite.stelle]);
}

export function rechneWahl(z, eingaben) {
  const w = z.kartenwahl;
  if (!w) return;
  w.ab++;
  for (const seite of dabei(z)) {
    const eingabe = eingaben[seite.platz], neu = z.neu[seite.platz];
    if (!eingabe || seite.genommen) continue;
    folgeZeiger(z, seite, eingabe.zeiger);
    bewege(seite, eingabe.bewegen);
    if (w.ab <= SPERRE) continue;
    const geklickt = neu.klick && eingabe.zeiger ? karteUnter(z, seite, eingabe.zeiger) : -1;
    if (geklickt >= 0) seite.stelle = geklickt;
    if (neu.aufheben || geklickt >= 0) nimm(z, seite);
  }
  if (!dabei(z).every((s) => s.genommen) || ++w.zu < NACHKLANG) return;
  z.kartenwahl = null;
  weiter(z);
}
