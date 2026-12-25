// Vom Startbildschirm bis zu Sieg oder Niederlage. z.phase ist:
//   'start'      Startmenü, noch spielt niemand mit. Ab oeffneBeitritt(z) ist z.beitritt true: Wer A oder die
//                Leertaste drückt, ist dabei, und beginneRun(z) startet. z.still zählt die Schritte,
//                spieler.dabeiSeit ist der Stand davon, als er dazukam
//   'laeuft'     mitten im Run, niemand kann mehr einsteigen
//   'verloren'   alle sind tot, alles steht still. z.still zählt die Schritte seitdem
//   'gewonnen'   der letzte Boss ist besiegt, sonst wie 'verloren'
//   'offen'      nur für Tests: kein Startbildschirm, jeder kann jederzeit dazukommen, keine Niederlage
//
// Nach einem Online-Abbruch steht in z.abwesend, wer fehlt, und z.countdown zählt vor dem Weiterspielen, siehe abwesend.js.
//
// z.online ist null, wenn nicht online gespielt wird, sonst ein Objekt. Es bleibt bei "Neuer Run" und "Ins Menü" erhalten,
// Bereiche dürfen sich darin etwas für das ganze Online-Spiel merken.
//
// Bedient wird das alles von dem Bereich, der menue(z, eingaben) anmeldet. Gibt es keinen, zum Beispiel in Tests,
// gilt die einfache Fassung: gleich Beitritt, Start beginnt, und A startet nach dem Ende neu.
//
// Mitten im Run kann das Spiel für beide anhalten, zum Beispiel für ein Menü: haltAn(z, platz) und weiter(z).
// Solange steht z.pause = { platz, still, taste }, still zählt die Schritte. Dann läuft statt schritt nur pause(z, eingaben).
// Start oder Esc halten das Spiel ebenfalls an, dann ist taste true. Beenden kann diese Pause jeder mit derselben Taste,
// außer z.pause.tiefer ist true: Dann ist eine Unterseite des Pausemenüs offen, und die Taste gehört ihr.
//
// z.neu[platz] sagt, welche Tasten ein Spieler gerade neu gedrückt hat, zum Beispiel z.neu[0].aufheben.
import { PLAETZE } from './werte.js';
import { lebende } from './schaden.js';

export const ENDE_AB = 60;            // Schritte bis zur Schrift nach Sieg oder Niederlage, damit man das Ende noch sieht
const PAUSE_AB = 30;                  // so lange nach dem Start zählt die Taste nicht, weil oft beide auf Start drücken

const TASTEN = ['a', 'start', 'aufheben', 'schulterL', 'schulterR', 'fertig', 'ablegen', 'geben', 'klick', 'rechtsklick', 'pause',
  'hoch', 'runter', 'links', 'rechts', 'waehlen', 'zurueck', 'karte'];
export const keineTasten = () => Object.fromEntries(TASTEN.map((t) => [t, false]));

export function merkeTasten(neu, gehalten, eingabe) {
  for (const taste of TASTEN) {
    const jetzt = !!eingabe?.[taste];
    neu[taste] = jetzt && !gehalten[taste];
    gehalten[taste] = jetzt;
  }
}

// Welche Tasten sind gerade neu gedrückt worden? Eine gehaltene Taste zählt nur einmal.
export function neuGedrueckt(z, eingaben) {
  for (let i = 0; i < PLAETZE; i++) merkeTasten(z.neu[i], z.gehalten[i], eingaben[i]);
  return { a: z.neu.some((n) => n.a), start: z.neu.some((n) => n.start) };
}

// Online kann jeder eine Maus haben. In gemeinsamen Menüs zählt nur die, die zuletzt bewegt oder geklickt wurde,
// sonst springt die Auswahl ständig zwischen beiden hin und her.
export function einZeiger(z, eingaben) {
  const { maus } = z;
  eingaben.forEach((e, platz) => {
    const ort = e?.zeiger ?? null, alt = maus.orte[platz];
    if (ort && (z.neu[platz].klick || (alt && (alt.x !== ort.x || alt.y !== ort.y)) || !eingaben[maus.platz]?.zeiger)) maus.platz = platz;
    maus.orte[platz] = ort && { ...ort };
  });
  return eingaben.map((e, platz) => (e?.zeiger && platz !== maus.platz ? { ...e, zeiger: null } : e));
}

// platz: wer die Pause ausgelöst hat. Gilt ab dem nächsten Schritt.
export const haltAn = (z, platz) => { z.pause = { platz, still: 0, taste: false }; };
export const weiter = (z) => { z.pause = null; };

// Start oder Esc: anhalten oder weiterspielen. Ist schon ein Menü offen, passiert nichts.
// Gibt true zurück, wenn sich in diesem Schritt etwas geändert hat.
export function pausiere(z) {
  const platz = z.neu.findIndex((n) => n.pause);
  if (platz < 0 || z.phase !== 'laeuft' || z.schritt < PAUSE_AB || (z.pause && (!z.pause.taste || z.pause.tiefer))) return false;
  if (z.pause) weiter(z);
  else z.pause = { platz, still: 0, taste: true };
  return true;
}

// Große Karte: z.karte sagt für jeden Platz, ob sie offen ist. Select oder Tab öffnet und schließt sie, das Spiel läuft weiter.
// An einem gemeinsamen Bildschirm gilt sie für beide, online nur für den, der drückt. Was zu sehen ist, sagt karteOffen(z)
// aus grossekarte.js. Testräume und Boss-Arenen haben keine Karte.
export const keineKarte = () => Array(PLAETZE).fill(false);
export const hatKarte = (z) => (z.phase === 'laeuft' || z.phase === 'offen') && !!z.welt.raeume;
export function schalteKarte(z) {
  const gedrueckt = z.neu.map((n) => n.karte);
  if (!hatKarte(z) || !gedrueckt.some(Boolean)) return;
  z.karte = z.online ? z.karte.map((offen, i) => offen !== gedrueckt[i]) : z.karte.map(() => !z.karte.some(Boolean));
}

// Für die Menüs. Ein neuer Run und das Startmenü bauen alles neu auf, das passiert am Ende des Schritts.
// Zählen tut ein abgebrochener Run nicht.
export const oeffneBeitritt = (z) => { z.beitritt = true; };
export const beginneRun = (z) => { z.phase = 'laeuft'; z.still = 0; };
export const neuerRunBitte = (z) => { z.wunsch = 'neuerRun'; };       // mit denselben Spielern
export const insMenueBitte = (z) => { z.wunsch = 'menue'; };

export const alleTot = (z) => z.spieler.length > 0 && !lebende(z.spieler).length;
