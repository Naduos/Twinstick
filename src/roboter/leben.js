// Leben, Schutz und Tod. Schaden selbst rechnet der Kern in schaden.js.
import { SCHONZEIT } from '../kern/werte.js';

export const STARTSCHUTZ = 180;       // Schritte Schutz am Anfang jedes Levels: 3 Sekunden

export const geschuetzt = (z, s) => !s.tot && z.schritt < s.schonBis;

export function schuetzeAmStart(z, s) {
  if (z.phase !== 'offen') s.schonBis = z.schritt + STARTSCHUTZ;   // in Tests zählt jeder Treffer sofort
}

// Neues Level: Alle Überlebenden behalten ihr Leben, wer tot war, kommt mit halben Leben wieder.
export function beginneLevel(z) {
  for (const s of z.spieler) {
    if (s.tot) {
      s.tot = false;
      s.totSeit = null;
      s.leben = Math.ceil(s.maxLeben / 2);
    }
    schuetzeAmStart(z, s);
  }
}

// Wer am Levelanfang selbst einen Gegner trifft, verliert den langen Schutz. Das gilt für jeden einzeln.
export function verkuerzeSchutz(z, { ziel, von }) {
  if (ziel.team !== 'gegner') return;
  const s = z.spieler.find((p) => p.id === von);
  if (s) s.schonBis = Math.min(s.schonBis, z.schritt + SCHONZEIT);
}

export function merkeTod(z, { ziel }) {
  if (ziel.team === 'spieler') ziel.totSeit = z.schritt;
}
