// Damit Menü (anzeige) und Verbindung (online) sich nicht kennen müssen: Das Menü ruft hier auf und liest den Stand,
// die Verbindung meldet sich hier an. Gehört nicht zum Spielstand z.
import { empfange, nimmHeraus } from '../abwesend.js';
import { zumStart } from '../spiel.js';
import { beendeOnline, beginneOnline, imStartmenue, laufendesSpiel, onlineStand } from './sitzung.js';

let meinPlatz = 0, allein = false;     // allein: Nach einem Abbruch geht der Run nur an diesem Computer weiter
let verbinder = null, stand = { zustand: 'aus', code: null, grund: null }, versuch = 0;

// verbinder = {
//   erstelle(melde)       öffnet einen Raum
//   trittBei(code, melde) sucht den Raum mit diesem Code
//   bleibe(lage)          mitten im Run ist die Leitung weg: Der Raum bleibt mit demselben Code offen, beide suchen sich
//                         wieder. lage() siehe lage.js. Steht die Leitung noch, geht sie zu
//   brichAb()             hört mit allem auf, danach ist der Raum zu
// }
// melde.code(text)          der Raum ist offen, das ist sein Code. Noch einmal, wenn der andere weg und wieder Platz ist
// melde.verbunden(leitung, { gast, platz })   der andere ist da, leitung siehe sitzung.js. gast: Ich bin zu ihm gekommen, es
//                           gilt sein Spielstand, und ich bekomme diesen platz
// melde.fehler(grund)       es hat nicht geklappt, grund ist ein kurzes Wort, zum Beispiel 'keinRaum'.
//                           Beim Beitretenden auch nach dem Ende der Verbindung: 'raumZu' oder 'abgebrochen'
export const meldeVerbinderAn = (v) => { verbinder = v; };
export const mitVerbinder = () => !!verbinder;

// zustand: 'aus', 'sucht' (bis der Raum offen oder der andere gefunden ist), 'wartet' (Raum offen, code steht fest),
// 'verbunden' oder 'fehler' (grund steht fest)
// Ist im Startmenü der andere weg, geht es von 'verbunden' zurück auf 'wartet' oder 'fehler'. Mitten im Run bleibt es bei
// 'verbunden', dann steht alles in abbruchStand() aus abbruch.js. Wer allein weiterspielt, steht wieder auf 'wartet'.
export const raumstand = () => ({ ...stand });

const lage = () => ({ platz: meinPlatz, allein, start: imStartmenue() });

// Ab jetzt läuft der Run nur an diesem Computer, der Raum bleibt offen.
export function geheAllein() {
  allein = true;
  verbinder.bleibe?.(lage);            // zuerst, sonst denkt der Verbinder, der Raum soll zugehen
  beendeOnline();
  stand = { ...stand, zustand: 'wartet' };
}
export const alleinImRun = () => allein && !onlineStand() && !imStartmenue();

function meldungen(platz, vorbereiten) {
  const nr = ++versuch, gilt = () => nr === versuch;       // Späte Meldungen von einem alten Versuch zählen nicht
  stand = { zustand: 'sucht', code: null, grund: null };
  allein = false;
  const wechsle = (neu) => {
    if (!gilt()) return;
    if (stand.zustand === 'verbunden') {
      if (!imStartmenue()) return;
      beendeOnline();
    }
    stand = { ...stand, ...neu };
  };

  function beiEnde() {
    if (!gilt() || imStartmenue()) return;
    const z = laufendesSpiel();
    if (z.abwesend && z.abwesend.platz !== meinPlatz) { z.abwesend.da = false; geheAllein(); }     // der Zuschauer ist weg
    else verbinder.bleibe?.(lage);
  }

  return {
    code(code) { wechsle({ zustand: 'wartet', code }); },
    verbunden(leitung, { gast = platz === 1, platz: neuerPlatz = platz } = {}) {
      const online = onlineStand();
      if (!gilt() || (online && !online.getrennt)) { leitung.schliesse(); return; }
      const imRun = !gast && !imStartmenue() && (online || allein);
      stand = { ...stand, zustand: 'verbunden' };
      allein = false;
      if (gast) meinPlatz = neuerPlatz;
      else if (!imRun) meinPlatz = 0;
      const zurueck = (z) => { z.online = { ...z.online, beideDraussen: true }; empfange(z, 1 - meinPlatz); };
      beginneOnline({ leitung, platz: meinPlatz, geber: !gast, behalten: imRun, vorbereiten: imRun ? zurueck : vorbereiten, beiEnde });
    },
    fehler(grund) { wechsle({ zustand: 'fehler', grund }); },
  };
}

// Wer den Raum erstellt, ist Spieler 1. vorbereiten(z) siehe sitzung.js
export function erstelleRaum(vorbereiten) { verbinder.erstelle(meldungen(0, vorbereiten)); }
export function trittRaumBei(code) { const melde = meldungen(1); stand.code = code; verbinder.trittBei(code, melde); }

// Hört mit allem auf, auch mit einer fertigen Verbindung.
export function verlasseRaum() {
  versuch++;
  if (stand.zustand === 'verbunden') beendeOnline();
  verbinder?.brichAb();
  allein = false;
  stand = { zustand: 'aus', code: null, grund: null };
}

export function spieleAlleinWeiter() {
  geheAllein();
  nimmHeraus(laufendesSpiel(), 1 - meinPlatz);
}

export function verlasseRaumUndRun() {
  verlasseRaum();
  zumStart(laufendesSpiel());
}
