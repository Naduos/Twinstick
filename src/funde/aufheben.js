// Aufheben, bis es das Umbau-Menü gibt (Paket 3.5): Bei Schulter-Tools hält das Spiel an, und der Spieler
// wählt mit L1 oder R1 die Seite. Alles andere wird sofort eingebaut oder getauscht.
// z.fundwahl = { platz, fund } ist die offene Wahl, fund ist die id aus z.funde.
import { SLOTS, beschreibung, freiePlaetze, passtHinein, passtInSlot } from '../kern/gegenstaende.js';
import { haltAn, weiter } from '../kern/lauf.js';
import { melde } from '../kern/systeme.js';
import { abstand } from './boden.js';

export const REICHWEITE = 75;          // von Mitte zu Mitte, ein Roboter hat den Radius 26
const FEST = 'standardwaffe';          // bleibt immer am Roboter

// Der nächste Fund, den dieser Spieler aufheben kann, oder null
export function inReichweite(z, s) {
  let best = null;
  if (s.tot) return null;
  for (const f of z.funde) {
    const d = abstand(f, s);
    if (d <= REICHWEITE && (!best || d < best.d)) best = { d, f };
  }
  return best?.f ?? null;
}

// Wohin es von selbst kommt: erst freie Plätze, sonst wird der erste passende getauscht. null = passt nirgends
export function ziel(s, g) {
  if (beschreibung(g).art === 'erweiterung') {
    const passend = Object.keys(SLOTS).filter((slot) => s.slots[slot] && passtHinein(g, s.slots[slot]));
    const frei = passend.find((slot) => freiePlaetze(s.slots[slot]) > 0);
    if (frei) return { slot: frei };
    const voll = passend.find((slot) => s.slots[slot].erweiterungen.length);
    return voll ? { slot: voll, platz: 0 } : null;
  }
  const passend = Object.keys(SLOTS).filter((slot) => slot !== FEST && passtInSlot(g, slot));
  const slot = passend.find((p) => !s.slots[p]) ?? passend[0];
  return slot ? { slot } : null;
}

function baueEin(z, s, f, wohin) {
  z.funde = z.funde.filter((a) => a !== f);        // zuerst weg, damit ein getauschtes Tool hier Platz hat
  melde(z, 'einbauen', { spieler: s, gegenstand: f.gegenstand, ...wohin });
}

export function hebeAuf(z) {
  z.fundwahl = null;
  for (const s of z.spieler) {
    if (!z.neu[s.platz].aufheben) continue;
    const f = inReichweite(z, s), wohin = f && ziel(s, f.gegenstand);
    if (!wohin) continue;
    if (beschreibung(f.gegenstand).art === 'schulter') {
      z.fundwahl = { platz: s.platz, fund: f.id };
      haltAn(z, s.platz);
      return;
    }
    baueEin(z, s, f, wohin);
  }
}

// Läuft nur, solange das Spiel für die Wahl angehalten ist.
export function waehleSchulter(z) {
  if (!z.fundwahl) return;
  const { platz, fund } = z.fundwahl, neu = z.neu[platz];
  const slot = ['schulterL', 'schulterR'].find((t) => neu[t]);
  if (!slot) return;
  baueEin(z, z.spieler.find((s) => s.platz === platz), z.funde.find((f) => f.id === fund), { slot });
  z.fundwahl = null;
  weiter(z);
}
