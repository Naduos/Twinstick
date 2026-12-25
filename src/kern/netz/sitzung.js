// Verbindet das laufende Spiel mit einem anderen Computer.
//
// Eine Leitung ist die fertige Verbindung. "online" baut die echte, testverbindung.js eine ohne Internet:
//   sende(text)     schickt einen Text. Alles muss vollständig und in derselben Reihenfolge ankommen
//   beiText         setzt der Kern: beiText(text) aufrufen, wenn etwas ankommt. Was vorher kommt, aufheben
//   beiEnde         setzt der Kern: beiEnde(gegangen) aufrufen, wenn die Verbindung weg ist. gegangen ist true, wenn der
//                   andere sie selbst beendet hat, und false, wenn sie abgerissen ist
//   schliesse()     beendet die Verbindung, danach kommt kein beiEnde. Ist sie schon weg, passiert nichts
import { neuesSpiel } from '../spiel.js';
import { erlaubeEinstellungen } from '../einstellungen.js';
import { setzeAufPlatz, setzeFremdesGeraet } from '../eingabe/plaetze.js';
import { keineKarte } from '../lauf.js';
import { neuerGleichlauf } from './gleichlauf.js';
import { alsText, uebernimm } from './spielstand.js';

const EINSTELLTASTEN = ['links', 'rechts', 'waehlen', 'start', 'klick'];

let spiel = null, sitzung = null;
export const setzeSpiel = (z) => { spiel = z; };          // ruft start.js einmal auf

// platz        0 oder 1. Der Stand von Platz 0 gilt, wenn die Spiele auseinanderlaufen
// geber        wessen Spielstand am Anfang für beide gilt, genau einer. Ohne Angabe Platz 0
// behalten     true: Der geber macht mit seinem laufenden Spiel weiter, zum Beispiel nach einem Abbruch.
//              Sonst beginnen beide zusammen in einem neuen Startmenü
// vorbereiten  vorbereiten(z) darf den Spielstand beim geber noch ändern, bevor er verschickt wird
// beiEnde      beiEnde(gegangen) kommt, wenn die Leitung weg ist
export function beginneOnline({ leitung, platz, geber = platz === 0, behalten = false, vorbereiten, beiEnde }) {
  if (sitzung) sitzung.leitung.schliesse();
  if (geber && behalten) vorbereiten?.(spiel);
  if (geber && !behalten) {
    const neu = neuesSpiel(crypto.getRandomValues(new Uint32Array(1))[0], 'start');
    neu.online = {};
    vorbereiten?.(neu);
    uebernimm(spiel, alsText(neu));
  }
  const lauf = neuerGleichlauf({ z: spiel, platz, leitung, geber });
  const diese = { leitung, platz, lauf, getrennt: false, gegangen: false };
  sitzung = diese;
  leitung.beiEnde = (gegangen) => { diese.getrennt = true; diese.gegangen = !!gegangen; if (sitzung === diese) beiEnde?.(diese.gegangen); };
  setzeAufPlatz(platz);
  erlaubeEinstellungen(() => lauf.selbstGedrueckt(EINSTELLTASTEN));
}

// Danach läuft das Spiel mit demselben Stand nur an diesem Computer weiter.
export function beendeOnline() {
  if (!sitzung) return;
  sitzung.leitung.schliesse();
  setzeAufPlatz(sitzung.platz);
  erlaubeEinstellungen(null);
  sitzung = null;
  spiel.online = null;
  spiel.karte = keineKarte();         // sonst ginge hier die Karte des anderen auf
  // Im Startmenü sitzt danach wieder niemand auf einem Platz.
  if (spiel.phase === 'start') Object.assign(spiel, { beitritt: false, spieler: [] });
}

// Mitten im Run endet ein Online-Spiel nicht von selbst, im Startmenü schon, siehe raum.js
export const imStartmenue = () => spiel.phase === 'start';
export const laufendesSpiel = () => spiel;

// null, wenn nicht online gespielt wird, sonst zum Anzeigen:
//   platz         welcher Spieler an diesem Computer sitzt
//   bereit        false, bis der gemeinsame Spielstand da ist
//   wartet        so viele Sekunden steht das Spiel schon, weil vom anderen nichts kommt, sonst 0
//   getrennt      true, wenn die Verbindung weg ist
//   gegangen      true, wenn der andere dabei selbst gegangen ist, sonst ist die Leitung abgerissen
//   verzoegerung  in Schritten, 60 sind eine Sekunde
//   angeglichen   so oft wurde der Spielstand schon angeglichen
export function onlineStand() {
  if (!sitzung) return null;
  const { bereit, wartet, verzoegerung, angeglichen } = sitzung.lauf.stand();
  return { platz: sitzung.platz, bereit, wartet, getrennt: sitzung.getrennt, gegangen: sitzung.gegangen, verzoegerung, angeglichen };
}

// Nur für start.js: rechnet online weiter, siehe bild() in gleichlauf.js
export function rechneOnline(sekunden, lies) {
  const t = sitzung.lauf.bild(sekunden, lies);
  setzeFremdesGeraet(sitzung.lauf.stand().fremdeTastatur ? 'tastatur' : 'controller');
  return t;
}
