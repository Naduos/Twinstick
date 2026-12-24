// Was die Online-Seiten nur an diesem Computer tun und wissen. Gehört nicht zum Spielstand z.
import { kopiere } from '../../kern/eingabe/tippen.js';
import { erstelleRaum, raumstand, trittRaumBei, verlasseRaum } from '../../kern/netz/raum.js';
import { onlineStand } from '../../kern/netz/sitzung.js';

export const CODELAENGE = 4;
export const BUCHSTABEN = [...'ABCDEFGHJKLMNPQRSTUVWXYZ'];         // ohne I und O, die sehen aus wie 1 und 0

let gast = null;                      // der Code, wenn man beitreten wollte, null, wenn man selbst einen Raum erstellt hat
export const alsGast = () => gast;

export function oeffneRaum() { gast = null; erstelleRaum(); }
export function sucheRaum(code) { gast = code; trittRaumBei(code); }
export function nochmal() { verlasseRaum(); if (gast) sucheRaum(gast); else oeffneRaum(); }

// Geht erst nach dem laufenden Schritt, denn das beendet auch das Online-Spiel, das ihn gerade rechnet.
export const geheRaus = () => queueMicrotask(verlasseRaum);

// Welcher Platz ist an diesem Computer? Nur online, sonst null
export const meinPlatz = () => onlineStand()?.platz ?? null;

// Aus eingefügtem Text wird der Code, auch wenn noch anderes davor oder dahinter steht.
export function codeAus(text) {
  const gross = text.toUpperCase(), passt = (wort) => wort.length === CODELAENGE && [...wort].every((b) => BUCHSTABEN.includes(b));
  return gross.split(/[^A-ZÄÖÜ]+/).filter(passt).at(-1) ?? [...gross].filter((b) => BUCHSTABEN.includes(b)).slice(0, CODELAENGE).join('');
}

const HINWEIS = 2500;                 // Millisekunden
let kopiert = { am: -Infinity, ok: false };
export async function kopiereCode() {
  const { code } = raumstand();
  if (code) kopiert = { ok: await kopiere(code), am: performance.now() };
}
// 'ja', 'nein' oder null, wenn es schon länger her ist
const kopierstand = () => (performance.now() - kopiert.am > HINWEIS ? null : kopiert.ok ? 'ja' : 'nein');

const KOPIERT = { ja: ['Kopiert', 'mint'], nein: ['Bitte mit Enter oder Maus', 'gelb'] };
export const kopiertext = () => KOPIERT[kopierstand()];             // [Text, Farbe] oder undefined

const DATEI = 'Holt euch beide dieselbe Datei.';
const FEHLER = {
  keinRaum: (code) => ['Raum nicht gefunden', `Zum Code ${code} gibt es keinen Raum.`, 'Stimmt der Code? Ist der Raum noch offen?'],
  voll: () => ['Raum ist voll', 'In diesem Raum sind schon zwei Spieler.'],
  ichAlt: () => ['Verschiedene Spiele', 'Deine Datei ist älter als die', 'deines Mitspielers.', DATEI],
  andererAlt: () => ['Verschiedene Spiele', 'Die Datei deines Mitspielers', 'ist älter als deine.', DATEI],
  verschieden: () => ['Verschiedene Spiele', 'Ihr habt verschiedene Dateien.', DATEI],
  keinNetz: () => ['Kein Internet', 'Das Spiel kommt nicht ins Internet.', 'Prüfe deine Verbindung.'],
  keineVerbindung: () => ['Keine Verbindung', 'Der Raum ist da, aber eure Netze', 'lassen keine direkte Verbindung zu.'],
  raumZu: () => ['Raum geschlossen', 'Dein Mitspieler hat den Raum verlassen.'],
  abgebrochen: () => ['Verbindung verloren', 'Die Verbindung ist abgebrochen.'],
};
const UNBEKANNT = ['Fehler', 'Das hat nicht geklappt.', 'Versuch es noch einmal.'];
export const FEHLERGRUENDE = Object.keys(FEHLER);

// [Überschrift, Zeile, Zeile, ...]
export const fehlertext = (grund, code) => (Object.hasOwn(FEHLER, grund) ? FEHLER[grund](code) : UNBEKANNT);
