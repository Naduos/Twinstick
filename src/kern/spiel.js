// Der Spielzustand z ist reines JSON und ändert sich nur in spielSchritt().
// Gleicher Startwert + gleiche Eingaben = genau gleiches Spiel (wichtig für online).
import { alleSysteme, melde } from './systeme.js';
import { neuerZufall, zufall } from './zufall.js';
import { leererRaum, platzFuerNeuen, setzeWelt, startplatz, wechsleWelt } from './welt.js';
import { rechneEinrichtung } from './einrichtung.js';
import { bewegeGeschosse } from './geschosse.js';
import { lebende, neueId } from './schaden.js';
import { PLAETZE, SPIELER_LEBEN } from './werte.js';
import { halteZusammen, richteKamera } from './kamera.js';
import { leereSlots } from './gegenstaende.js';
import { rechneBrennen, rechneSchilde } from './wirkungen.js';
import { ENDE_AB, alleTot, keineTasten, neuGedrueckt, pausiere } from './lauf.js';
import { gewonnen, neuerRunstand } from './run.js';
import './platzhalterboss.js';

// phase: siehe lauf.js
export function neuesSpiel(startwert, phase = 'offen') {
  const z = {
    schritt: 0,
    phase,
    still: 0,
    gehalten: Array.from({ length: PLAETZE }, keineTasten),
    neu: Array.from({ length: PLAETZE }, keineTasten),
    pause: null,
    run: neuerRunstand(),
    boss: null,
    zufall: neuerZufall(startwert),
    naechsteId: 1,
    welt: null,
    naechsteWelt: null,
    kamera: { x: 0, y: 0, altX: 0, altY: 0 },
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
function neuerRun(z, eingaben) {
  const { gehalten } = z, frisch = neuesSpiel(Math.floor(zufall(z.zufall) * 4294967296), 'laeuft');
  for (const k of Object.keys(z)) delete z[k];
  Object.assign(z, frisch, { gehalten });
  nimmAuf(z, eingaben);
}

// eingaben: [Platz 1, Platz 2], ein Eintrag ist null, wenn dort niemand spielt.
export function spielSchritt(z, eingaben) {
  const neu = neuGedrueckt(z, eingaben);
  if (z.phase === 'start') {
    nimmAuf(z, eingaben);
    if (neu.start && z.spieler.length) z.phase = 'laeuft';
    return;
  }
  if (z.phase === 'verloren' || z.phase === 'gewonnen') {
    merkePositionen(z);
    z.still++;
    if (neu.a && z.still >= ENDE_AB) neuerRun(z, eingaben);
    return;
  }
  if (pausiere(z)) return;
  if (z.pause) {
    merkePositionen(z);
    z.pause.still++;
    for (const s of alleSysteme()) s.pause?.(z, eingaben);
    return;
  }
  z.schritt++;
  wechsleWelt(z);
  merkePositionen(z);
  if (z.phase === 'offen') nimmAuf(z, eingaben);
  for (const s of alleSysteme()) s.schritt?.(z, eingaben);
  halteZusammen(z);
  richteKamera(z);
  bewegeGeschosse(z);
  rechneEinrichtung(z);
  rechneBrennen(z);
  rechneSchilde(z);
  z.gegner = lebende(z.gegner);
  if (z.phase !== 'laeuft') return;
  if (gewonnen(z)) z.phase = 'gewonnen';
  else if (alleTot(z) && z.run.siegAm === null) z.phase = 'verloren';
}
