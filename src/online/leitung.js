// Der Kanal für das Spiel zwischen den beiden Browsern. Was eine Leitung können muss, steht in src/kern/netz/sitzung.js.
const KANAL = 77;                    // Beide öffnen den Kanal mit derselben Nummer, dann muss ihn keiner ankündigen
const TSCHUESS = 'tschuess';         // So endet die Leitung mit Absicht. Alles andere vom Spiel beginnt mit [

// fertig()        beide können senden
// zuEnde(gegangen) die Leitung ist weg, von welcher Seite auch immer. Kommt genau einmal
export function neueLeitung(verbindung, { fertig, zuEnde }) {
  const kanal = verbindung.createDataChannel('spiel', { negotiated: true, id: KANAL, ordered: true });
  const davor = [];
  let beiText = null, weg = false;

  function ende(gegangen, melden) {
    if (weg) return;
    weg = true;
    if (melden) leitung.beiEnde?.(gegangen);
    kanal.close();
    zuEnde(gegangen);
  }

  const leitung = {
    sende(text) { if (kanal.readyState === 'open') kanal.send(text); },
    get beiText() { return beiText; },
    set beiText(fn) { beiText = fn; while (fn && davor.length) fn(davor.shift()); },
    beiEnde: null,
    schliesse() { leitung.sende(TSCHUESS); ende(true, false); },
    abgerissen() { ende(false, true); },
  };

  kanal.onopen = () => { if (!weg) fertig(); };
  kanal.onclose = () => ende(false, true);
  kanal.onmessage = ({ data }) => {
    if (weg) return;
    if (data === TSCHUESS) ende(true, true);
    else if (beiText) beiText(data);
    else davor.push(data);
  };
  return leitung;
}
