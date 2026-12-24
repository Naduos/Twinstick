// Was bei einem Online-Abbruch gerade los ist, zum Anzeigen und Bedienen. Gehört nicht zum Spielstand z.
import { alleSysteme } from '../systeme.js';
import { keineTasten, merkeTasten } from '../lauf.js';
import { TAKT } from '../werte.js';
import { alleinImRun, raumstand, spieleAlleinWeiter, verlasseRaumUndRun } from './raum.js';
import { laufendesSpiel, onlineStand } from './sitzung.js';

export const ALLEIN_AB = 5;            // Sekunden, erst dann darf man ohne den anderen weiterspielen
const KURZ = 0.25;                     // Sekunden, kürzere Hänger zählen nicht

// null, wenn alles normal läuft, sonst:
//   zustand      'steht'       vom anderen kommt nichts mehr, das Spiel wartet
//                'countdown'   beide sind wieder da, gleich geht es weiter
//                'allein'      ich spiele allein weiter, der Raum ist offen
//                'zuschauer'   ich bin zurück und schaue zu
//   seit         Sekunden, die das Spiel schon steht
//   getrennt     true, wenn die Leitung weg ist, sonst hakt sie nur
//   gegangen     true, wenn der andere sein Fenster geschlossen oder selbst aufgehört hat
//   darfAllein   spieleAllein() geht: nach 5 Sekunden, und nicht, wenn der eigene Roboter tot ist
//   countdown    Sekunden bis zum Weiterspielen, sonst 0
//   code         Raumcode, mit dem der andere zurückkommt
//   andererDa    nur bei 'allein': Er ist wieder da und schaut zu
//   steigtEin    bei 'allein' und 'zuschauer': Er ist im nächsten Level dabei. false: erst im nächsten Run
export function abbruchStand() {
  const z = laufendesSpiel(), online = onlineStand();
  if (!z || z.phase === 'start' || (!online && !alleinImRun())) return null;
  const { abwesend } = z, ich = online?.platz, seit = online?.wartet ?? 0, getrennt = !!online?.getrennt;
  const zuschauer = !!abwesend && abwesend.platz === ich, steht = getrennt || seit > KURZ;
  const zustand = steht ? 'steht' : zuschauer ? 'zuschauer' : abwesend || !online ? 'allein' : z.countdown ? 'countdown' : null;
  if (!zustand) return null;
  const tot = z.phase === 'laeuft' && !!z.spieler.find((s) => s.platz === ich)?.tot;
  return {
    zustand, seit, getrennt, gegangen: !!online?.gegangen,
    darfAllein: steht && seit >= ALLEIN_AB && !zuschauer && !tot,
    countdown: zustand === 'countdown' ? z.countdown * TAKT : 0,
    code: raumstand().code, andererDa: !!abwesend?.da && !zuschauer, steigtEin: !!abwesend?.spieler,
  };
}

// Gibt false zurück, wenn es gerade nicht geht.
export function spieleAllein() {
  if (!abbruchStand()?.darfAllein) return false;
  spieleAlleinWeiter();
  return true;
}

// Zurück ins Startmenü, der Raum ist danach zu.
export const verlasseRun = verlasseRaumUndRun;

// Nur für start.js: Solange das Spiel steht, läuft kein Schritt. Darum bekommen die Bereiche die Eingabe hier.
let tasten = null, rest = 0;
export function rechneStehend(sekunden, lies) {
  if (abbruchStand()?.zustand !== 'steht') { tasten = null; rest = 0; return; }
  const z = laufendesSpiel(), { platz } = onlineStand();
  tasten ??= { neu: keineTasten(), gehalten: { ...z.gehalten[platz] } };       // was noch gedrückt ist, zählt nicht
  rest += Math.min(0.1, sekunden);
  while (rest >= TAKT) {
    rest -= TAKT;
    const eingabe = lies();
    merkeTasten(tasten.neu, tasten.gehalten, eingabe);
    for (const s of alleSysteme()) s.steht?.(z, eingabe, tasten.neu);
    if (abbruchStand()?.zustand !== 'steht') return;                            // jemand hat sich entschieden
  }
}
