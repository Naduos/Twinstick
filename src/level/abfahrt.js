// In der Boss-Arena bleibt der Aufzug zu, bis der Boss besiegt ist.
// Der Ausgang: Stehen alle Lebenden im Aufzug und ist der letzte Raum leer, geht die Tür zu,
// das Bild wird dunkel und eine neue Map beginnt. Gegner und Geschosse laufen solange weiter.
import { imGebiet } from '../kern/gebiete.js';
import { lebende } from '../kern/schaden.js';
import { station } from '../kern/run.js';
import { setzeWelt } from '../kern/welt.js';
import { nochZu, stelleTuerenAuf } from './tueren.js';
import { inArena, oeffneAufzug, schliesseAufzug } from './arena.js';
import { naechsteMap } from './naechste.js';

// Schritte seit der Abfahrt, 60 pro Sekunde. Zusammen mit HELL etwa 2 Sekunden.
export const TUER_ZU = 24, DUNKEL_AB = 24, DUNKEL = 66;
export const HELL = 54;               // so lange wird es im neuen Level wieder hell

export const ausgangsaufzug = (z) => z.welt.aufzuege?.find((a) => a.zweck === 'ausgang');

const innerhalb = (r, o, rand = 0) => o.x >= r.x + rand && o.x <= r.x + r.b - rand && o.y >= r.y + rand && o.y <= r.y + r.h - rand;

// Ganz in der Kabine, sonst würde die Tür den Roboter einklemmen.
export const imAufzug = (a, s) => innerhalb(a, s, s.radius);

// Vor dem Kampf im letzten Raum ist er auch nicht leer. Wer schon
// in der Tür oder im Aufzug steht, zählt dazu.
export function raumLeer(z, a) {
  if (inArena(a)) return z.level.aufzugAuf !== null;
  if (nochZu(z, a.raum)) return false;
  const raum = z.welt.raeume.find((r) => r.id === a.raum);
  return !lebende(z.gegner).some((g) => [raum, a.tuer, a].some((r) => imGebiet(r, g)));
}

export const seitAbfahrt = (z) => (z.level.abfahrt === null ? null : z.schritt - z.level.abfahrt);

export function pruefeAbfahrt(z) {
  const a = ausgangsaufzug(z);
  if (!a) return;
  oeffneAufzug(z, a);
  const spieler = lebende(z.spieler);
  if (z.level.abfahrt === null) {
    if (!spieler.length || !spieler.every((s) => imAufzug(a, s)) || !raumLeer(z, a)) return;
    z.level.abfahrt = z.schritt;
    z.welt.waende.push({ ...a.tuer });               // die Tür ist zu: niemand kommt mehr hinein oder hinaus
  }
  for (const s of spieler) s.schonBis = Math.max(s.schonBis, z.schritt + 2);     // jeden Schritt neu, auch wenn er selbst trifft
  if (seitAbfahrt(z) === DUNKEL) setzeWelt(z, naechsteMap(z));
}

export function beginneNaechstes(z) {
  stelleTuerenAuf(z);
  z.level.nummer = station(z).levelImRun;          // in der Arena das Level davor
  z.level.seit = z.schritt;
  z.level.abfahrt = null;
  schliesseAufzug(z, ausgangsaufzug(z));
}
