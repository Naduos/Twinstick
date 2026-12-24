// Merkt sich im Browser den Raumcode des laufenden Online-Runs. Wer sein Fenster geschlossen hat, kommt damit über
// "Zurück zum Run" im Online-Menü wieder hinein.
import { raumstand } from '../../kern/netz/raum.js';
import { lies, schreibe } from '../../kern/speicher.js';

const NAME = 'letzterRun', WEG = ['keinRaum', 'raumZu'];

export const letzterRun = () => lies(NAME);

const merke = (code) => { if (lies(NAME) !== code) schreibe(NAME, code); };

// Einmal pro Bild. Ist der Run zu Ende, ein neuer Raum offen oder der alte nicht mehr da, wird der Code vergessen.
export function merkeRun(z) {
  const { zustand, code, grund } = raumstand(), offen = zustand === 'verbunden' || zustand === 'wartet';
  if (offen && code && z.phase === 'laeuft') merke(code);
  else if (offen || (zustand === 'fehler' && WEG.includes(grund))) merke(null);
}
