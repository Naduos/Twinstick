// Einbauen, Ausbauen, Tauschen und Umstecken. Andere Bereiche lösen das über Ereignisse aus, siehe LIESMICH.md.
// Ob etwas passt, prüft der Aufrufer vorher. Passt es trotzdem nicht, gibt es einen Fehler, damit nichts still verloren geht.
import { SLOTS, beschreibung, freiePlaetze, passtHinein, passtInSlot, stecktSchon } from '../kern/gegenstaende.js';
import { melde } from '../kern/systeme.js';

const FEST = 'standardwaffe';         // bleibt immer am Roboter

function pruefeSlot(slot) {
  if (!SLOTS[slot]) throw new Error(`Slot "${slot}" gibt es nicht`);
}

const merkeBlitz = (z, s, slot) => { s.slotBlitz[slot] = z.schritt; };

// Das alte Tool bleibt mit allen Erweiterungen ganz, "funde" legt es auf den Boden.
function lasseFallen(z, s, slot) {
  const alt = s.slots[slot];
  s.slots[slot] = null;
  if (alt) melde(z, 'toolAusgebaut', { spieler: s, slot, gegenstand: alt });
}

function baueToolEin(z, s, slot, g) {
  if (!passtInSlot(g, slot)) throw new Error(`"${g.sorte}" passt nicht in den Slot "${slot}"`);
  if (slot === FEST && s.slots[slot]) throw new Error('Die Standardwaffe lässt sich nicht tauschen');
  lasseFallen(z, s, slot);
  s.slots[slot] = g;
}

function baueErweiterungEin(s, slot, e, platz) {
  const g = s.slots[slot];
  if (!g || !passtHinein(e, g)) throw new Error(`"${e.sorte}" passt nicht zu dem, was im Slot "${slot}" steckt`);
  if (stecktSchon(e, g, platz)) throw new Error(`"${e.sorte}" steckt schon im Slot "${slot}" und passt nur einmal hinein`);
  if (platz !== undefined) {
    if (!g.erweiterungen[platz]) throw new Error(`Im Slot "${slot}" steckt an Platz ${platz} keine Erweiterung`);
    g.erweiterungen[platz] = e;       // die alte ist verloren
  } else {
    if (freiePlaetze(g) <= 0) throw new Error(`Im Slot "${slot}" ist kein Platz frei, bitte platz angeben`);
    g.erweiterungen.push(e);
  }
}

// platz: nur zum Tauschen einer Erweiterung, zählt ab 0
export function baueEin(z, { spieler, slot, gegenstand, platz }) {
  pruefeSlot(slot);
  if (beschreibung(gegenstand).art === 'erweiterung') baueErweiterungEin(spieler, slot, gegenstand, platz);
  else baueToolEin(z, spieler, slot, gegenstand);
  merkeBlitz(z, spieler, slot);
}

// Ohne platz kommt das ganze Tool heraus, mit platz nur diese Erweiterung, und die ist dann verloren.
export function baueAus(z, { spieler, slot, platz }) {
  pruefeSlot(slot);
  const g = spieler.slots[slot];
  if (platz !== undefined) {
    if (!g?.erweiterungen[platz]) throw new Error(`Im Slot "${slot}" steckt an Platz ${platz} keine Erweiterung`);
    g.erweiterungen.splice(platz, 1);
  } else {
    if (slot === FEST) throw new Error('Die Standardwaffe lässt sich nicht ausbauen');
    lasseFallen(z, spieler, slot);
  }
}

// Linke und rechte Schulter tauschen die Plätze, auch wenn eine leer ist.
export function steckeUm(z, { spieler }) {
  const { slots } = spieler;
  [slots.schulterL, slots.schulterR] = [slots.schulterR, slots.schulterL];
  for (const slot of ['schulterL', 'schulterR']) if (slots[slot]) merkeBlitz(z, spieler, slot);
}
