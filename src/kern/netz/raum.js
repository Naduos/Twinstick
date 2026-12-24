// Damit Menü (anzeige) und Verbindung (online) sich nicht kennen müssen: Das Menü ruft hier auf und liest den Stand,
// die Verbindung meldet sich hier an. Gehört nicht zum Spielstand z.
import { beendeOnline, beginneOnline } from './sitzung.js';

let verbinder = null, stand = { zustand: 'aus', code: null, grund: null }, versuch = 0;

// verbinder = {
//   erstelle(melde)       öffnet einen Raum
//   trittBei(code, melde) sucht den Raum mit diesem Code
//   brichAb()             hört auf zu suchen oder zu warten
// }
// melde.code(text)          der Raum ist offen, das ist sein Code
// melde.verbunden(leitung)  der andere ist da, leitung siehe sitzung.js
// melde.fehler(grund)       es hat nicht geklappt, grund ist ein kurzes Wort, zum Beispiel 'keinRaum'
export const meldeVerbinderAn = (v) => { verbinder = v; };
export const mitVerbinder = () => !!verbinder;

// zustand: 'aus', 'sucht' (bis der Raum offen oder der andere gefunden ist), 'wartet' (Raum offen, code steht fest),
// 'verbunden' oder 'fehler' (grund steht fest)
export const raumstand = () => ({ ...stand });

function meldungen(platz, vorbereiten) {
  const nr = ++versuch, gilt = () => nr === versuch;       // Späte Meldungen von einem alten Versuch zählen nicht
  stand = { zustand: 'sucht', code: null, grund: null };
  return {
    code(code) { if (gilt()) stand = { ...stand, zustand: 'wartet', code }; },
    verbunden(leitung) {
      if (!gilt()) { leitung.schliesse(); return; }
      stand = { ...stand, zustand: 'verbunden' };
      beginneOnline({ leitung, platz, vorbereiten });
    },
    fehler(grund) { if (gilt()) stand = { ...stand, zustand: 'fehler', grund }; },
  };
}

// Wer den Raum erstellt, ist Spieler 1. vorbereiten(z) siehe sitzung.js
export function erstelleRaum(vorbereiten) { verbinder.erstelle(meldungen(0, vorbereiten)); }
export function trittRaumBei(code) { const melde = meldungen(1); stand.code = code; verbinder.trittBei(code, melde); }

// Hört mit allem auf, auch mit einer fertigen Verbindung.
export function verlasseRaum() {
  versuch++;
  if (stand.zustand === 'verbunden') beendeOnline(); else verbinder?.brichAb();
  stand = { zustand: 'aus', code: null, grund: null };
}
