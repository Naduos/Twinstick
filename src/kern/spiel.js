// Der Spielzustand z ist reines JSON und ändert sich nur in spielSchritt().
// Gleicher Startwert + gleiche Eingaben = genau gleiches Spiel (wichtig für online).
import { alleSysteme, melde } from './systeme.js';
import { neuerZufall, zufall } from './zufall.js';
import { leererRaum, platzFuerNeuen, setzeWelt, startplatz, wechsleWelt } from './welt.js';
import { rechneEinrichtung } from './einrichtung.js';
import { rechneFlaechen } from './flaechen.js';
import { lasseZeitLaufen } from './zeitstopp.js';
import { beginneFlaeche, rechneFolgeknalle, rechneZug } from './folgeknall.js';
import { bewegeGeschosse } from './geschosse.js';
import { rechneStrahlen } from './strahl.js';
import { lebende, neueId } from './schaden.js';
import { PLAETZE, SPIELER_LEBEN } from './werte.js';
import { halteZusammen, richteKamera } from './kamera.js';
import { leereSlots } from './gegenstaende.js';
import { rechneBlitze, rechneBrennen, rechneFrost, rechneSchilde } from './wirkungen.js';
import { ENDE_AB, alleTot, beginneRun, einZeiger, keineKarte, keineTasten, neuGedrueckt, pausiere, schalteKarte } from './lauf.js';
import { holeZurueck } from './abwesend.js';
import { LEER } from './eingabe/format.js';
import { wuerfleRun } from './auswahl.js';
import { gewonnen, leereBilanz, neuerRunstand } from './run.js';
import { beginneAlsEntwickler } from './entwickler.js';
import './platzhalterboss.js';

// phase: siehe lauf.js
export function neuesSpiel(startwert, phase = 'offen') {
  const z = {
    schritt: 0,
    phase,
    still: 0,
    gehalten: Array.from({ length: PLAETZE }, keineTasten),
    neu: Array.from({ length: PLAETZE }, keineTasten),
    maus: { platz: 0, orte: Array(PLAETZE).fill(null) },
    pause: null,
    karte: keineKarte(),
    beitritt: false,
    online: null,
    abwesend: null,
    countdown: 0,
    wunsch: null,
    entwickler: null,
    run: { ...neuerRunstand(), ...wuerfleRun(startwert) },
    boss: null,
    zufall: neuerZufall(startwert),
    naechsteId: 1,
    welt: null,
    naechsteWelt: null,
    kamera: { x: 0, y: 0, altX: 0, altY: 0 },
    beben: null,
    zeitstopp: null,
    spieler: [],
    gegner: [],
    geschosse: [],
    einrichtung: [],
    truemmer: [],
    knalle: [],
  };
  setzeWelt(z, leererRaum());
  for (const s of alleSysteme()) s.start?.(z);   // "level" kann hier eine eigene Map setzen
  wechsleWelt(z);
  z.kamera.altX = z.kamera.x; z.kamera.altY = z.kamera.y;
  return z;
}

function fuegeSpielerHinzu(z, platz) {
  const { x, y } = z.schritt ? platzFuerNeuen(z, platz) : startplatz(z, platz);
  const s = {
    platz, x, y, altX: x, altY: y, radius: 26,
    id: neueId(z), team: 'spieler', leben: SPIELER_LEBEN, maxLeben: SPIELER_LEBEN, tot: false, schonBis: 0,
    slots: leereSlots(), verbesserungen: [],
    bilanz: leereBilanz(), statistik: {}, dabeiSeit: z.still,
  };
  z.spieler.push(s);
  z.spieler.sort((a, b) => a.platz - b.platz);
  for (const sys of alleSysteme()) sys.neuerSpieler?.(z, s);
  melde(z, 'spielerDabei', { spieler: s });
}

// Merkt sich alte Positionen, damit das Bild zwischen zwei Schritten weich bleibt.
function merkePositionen(z) {
  z.kamera.altX = z.kamera.x; z.kamera.altY = z.kamera.y;
  for (const liste of Object.values(z)) {
    if (!Array.isArray(liste)) continue;
    for (const o of liste) if (typeof o?.x === 'number') { o.altX = o.x; o.altY = o.y; }
  }
}

function nimmAuf(z, eingaben) {
  eingaben.forEach((e, platz) => {
    if (e && !z.spieler.some((s) => s.platz === platz)) fuegeSpielerHinzu(z, platz);
  });
}

// Neue Map, volles Leben, alles auf Anfang. z bleibt dasselbe Objekt.
function neuAnfangen(z, phase) {
  const { gehalten, online } = z, frisch = neuesSpiel(Math.floor(zufall(z.zufall) * 4294967296), phase);
  for (const k of Object.keys(z)) delete z[k];
  Object.assign(z, frisch, { gehalten, online });
}

function neuerRun(z, eingaben) {
  const { abwesend, entwickler } = z;
  if (abwesend) { eingaben = [...eingaben]; eingaben[abwesend.platz] = abwesend.da ? LEER : null; }      // wer zuschaut, ist jetzt dabei
  neuAnfangen(z, 'laeuft');
  nimmAuf(z, eingaben);
  if (entwickler?.vonVorn) beginneAlsEntwickler(z);
}

// Bricht den Run ab und geht ins Startmenü, zum Beispiel wenn das Spiel wegen eines Abbruchs steht
export const zumStart = (z) => neuAnfangen(z, 'start');

export const mitMenue = () => alleSysteme().some((s) => s.menue);

// was: 'menue' oder 'pause', je nachdem, welche Funktion der Bereiche gerade dran ist
function menues(z, eingaben, was) {
  const gemeinsam = was === 'menue' || z.pause?.taste;      // im Umbau-Menü hat jeder seine eigene Hälfte
  const lesbar = gemeinsam ? einZeiger(z, eingaben) : eingaben;
  for (const s of alleSysteme()) s[was]?.(z, lesbar);
  const { wunsch } = z;
  z.wunsch = null;
  if (wunsch === 'neuerRun') neuerRun(z, eingaben);
  if (wunsch === 'menue') neuAnfangen(z, 'start');
}

// Die Zeit steht, siehe zeitstopp.js: z.schritt zählt nicht weiter, und es rechnet nur, was dafür angemeldet ist.
function stehendeZeit(z, eingaben) {
  z.zeitstopp.seit++;
  merkePositionen(z);
  for (const s of alleSysteme()) if (s.imZeitstopp) s.schritt?.(z, eingaben);
  halteZusammen(z);
  richteKamera(z, eingaben);
  if (z.zeitstopp?.seit >= z.zeitstopp?.dauer) lasseZeitLaufen(z);
}

// eingaben: [Platz 1, Platz 2], ein Eintrag ist null, wenn dort niemand spielt.
export function spielSchritt(z, eingaben) {
  const neu = neuGedrueckt(z, eingaben);
  if (z.phase === 'start') {
    z.still++;
    if (z.beitritt || !mitMenue()) nimmAuf(z, eingaben);
    if (mitMenue()) menues(z, eingaben, 'menue');
    else if (neu.start && z.spieler.length) beginneRun(z);
    return;
  }
  if (z.phase === 'verloren' || z.phase === 'gewonnen') {
    merkePositionen(z);
    z.still++;
    if (z.still < ENDE_AB) return;
    if (mitMenue()) menues(z, eingaben, 'menue');
    else if (neu.a) neuerRun(z, eingaben);
    return;
  }
  if (z.countdown > 0) {
    merkePositionen(z);
    z.countdown--;
    return;
  }
  if (pausiere(z)) return;
  if (z.pause) {
    merkePositionen(z);
    z.pause.still++;
    menues(z, eingaben, 'pause');
    return;
  }
  if (z.naechsteWelt) lasseZeitLaufen(z);
  if (z.zeitstopp) { stehendeZeit(z, eingaben); return; }
  z.schritt++;
  schalteKarte(z);
  if (z.naechsteWelt && holeZurueck(z)) eingaben = eingaben.map((e) => e ?? LEER);
  wechsleWelt(z);
  merkePositionen(z);
  if (z.phase === 'offen') nimmAuf(z, eingaben);
  for (const s of alleSysteme()) s.schritt?.(z, eingaben);
  halteZusammen(z);
  richteKamera(z, eingaben);
  bewegeGeschosse(z);
  rechneEinrichtung(z);
  rechneFolgeknalle(z);
  rechneFlaechen(z, (f) => beginneFlaeche(z, f));
  rechneZug(z);
  rechneBrennen(z);
  rechneFrost(z);
  rechneBlitze(z);
  rechneStrahlen(z);
  rechneSchilde(z);
  z.gegner = lebende(z.gegner);
  if (z.phase !== 'laeuft') return;
  if (gewonnen(z)) z.phase = 'gewonnen';
  else if (alleTot(z) && z.run.siegAm === null) z.phase = 'verloren';
}
