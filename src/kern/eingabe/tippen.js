// Text an diesem Computer eintippen, einfügen und kopieren, zum Beispiel für den Raumcode.
//
// Solange lausche(true) gilt, bewegen Buchstaben nichts mehr. Sie sammeln sich in holeGetippt():
//   { zeichen: 'A' }     ein Buchstabe, immer groß
//   { loeschen: true }   Rücktaste oder Entf
//   { text: '...' }      eingefügt mit Strg+V
// Das gibt es nur an diesem Computer und es wird nicht verschickt. In einem Online-Spiel darum nicht benutzen.
let aktiv = false, getippt = [];

export function lausche(an) {
  if (an !== aktiv) getippt = [];
  aktiv = an;
}

export function holeGetippt() {
  const alles = getippt;
  getippt = [];
  return alles;
}

// Für tastatur.js: true, wenn die Taste zum Tippen gehört und sonst nichts tun soll.
export function tippe(e) {
  if (!aktiv) return false;
  if (e.key === 'Backspace' || e.key === 'Delete') getippt.push({ loeschen: true });
  else if (/^[a-z]$/i.test(e.key)) getippt.push({ zeichen: e.key.toUpperCase() });
  else return false;
  return true;
}

export const fuegeEin = (text) => { if (aktiv && text) getippt.push({ text }); };

// Gibt zurück, ob es geklappt hat. Manche Browser erlauben das nur nach einer Taste oder einem Klick,
// ein Controller zählt dabei nicht.
export async function kopiere(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch { return kopiereAlt(text); }
}

function kopiereAlt(text) {
  const feld = document.createElement('textarea');
  feld.value = text;
  feld.style.cssText = 'position:fixed;opacity:0';
  document.body.append(feld);
  feld.select();
  try { return document.execCommand('copy'); } catch { return false; } finally { feld.remove(); }
}
