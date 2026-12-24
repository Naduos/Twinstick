// Merkt sich etwas im Browser, auch wenn das Spiel geschlossen wird. Gehört nie zu den Spielregeln.
// Manche Browser verbieten das Speichern. Dann läuft das Spiel normal weiter und vergisst es nur beim Schließen.
const VORNE = 'twinstick.';
const gemerkt = new Map();

export function lies(name) {
  if (!gemerkt.has(name)) {
    let wert = null;
    try { wert = JSON.parse(localStorage.getItem(VORNE + name)); } catch { /* verboten oder unlesbar */ }
    gemerkt.set(name, wert);
  }
  return gemerkt.get(name);
}

export function schreibe(name, wert) {
  gemerkt.set(name, wert);
  try { localStorage.setItem(VORNE + name, JSON.stringify(wert)); } catch { /* verboten oder voll */ }
}

// Nur für Tests: tut so, als wäre das Spiel frisch geöffnet
export const vergiss = () => gemerkt.clear();
