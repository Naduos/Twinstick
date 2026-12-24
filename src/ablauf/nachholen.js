// Online-Abbruch: Wer fehlt, während ein Boss besiegt wird, wählt seine Verbesserungskarten nach, sobald er zurück ist.
// s.nachholen: so viele Wahlen fehlen ihm noch. s.nachholenAb: ab diesem Schritt geht es los.
import { oeffneWahl } from './wahl.js';

export const NACHHOLEN_AB = 60;        // Schritte nach dem Levelanfang, dann ist das Bild wieder hell

const verpasst = (s) => { s.nachholen++; };

// Er geht, bevor er gewählt hat. Der andere wählt trotzdem zu Ende.
export function merkeWeg(z, { spieler }) {
  if (z.nachBoss !== null) verpasst(spieler);
  const seite = z.kartenwahl?.seiten[spieler.platz];
  if (!seite) return;
  if (!seite.genommen) verpasst(spieler);
  z.kartenwahl.seiten[spieler.platz] = null;
}

export function merkeVerpasst(z, { letzter }) {
  if (!letzter && z.abwesend?.spieler) verpasst(z.abwesend.spieler);
}

export function merkeZurueck(z, { spieler }) { spieler.nachholenAb = z.schritt + NACHHOLEN_AB; }

export function rechneNachholen(z) {
  const s = z.spieler.find((p) => p.nachholen && !p.tot);
  if (!s || z.schritt < s.nachholenAb || z.pause || z.nachBoss !== null || z.phase !== 'laeuft') return;
  s.nachholen--;
  oeffneWahl(z, s.platz);
}
