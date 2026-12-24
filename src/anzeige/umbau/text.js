// Was unten im Feld steht: worum es geht und was sich ändert.
import { SLOTS, freiePlaetze } from '../../kern/gegenstaende.js';
import { nameVon } from '../gegenstandsbild.js';
import { fundVon, istErweiterung, passtDorthin, spielerVon } from './aktionen.js';
import { mitErweiterung, ohneErweiterung, vergleiche } from './werte.js';

const LANG = { standardwaffe: 'Standardwaffe', schulterL: 'Linke Schulter', schulterR: 'Rechte Schulter', ruecken: 'Rücken' };

function faellt(g) {
  const n = g.erweiterungen.length;
  return n ? [`Fällt mit ${n} ${n === 1 ? 'Erweiterung' : 'Erweiterungen'}`, 'auf den Boden'] : ['Fällt auf den Boden'];
}

// { titel, warnung, werte, text }
export function beschreibe(z, seite) {
  const s = spielerVon(z, seite), { slot, stelle } = seite, g = s.slots[slot], fund = fundVon(z, seite), e = g?.erweiterungen[stelle];
  if (fund && passtDorthin(s, fund, slot)) {
    if (!istErweiterung(fund)) {
      if (!g) return { titel: `${LANG[slot]} ist frei`, werte: vergleiche(null, fund) };
      if (stelle < 0) return { titel: `${nameVon(g)} fällt zu Boden`, werte: vergleiche(g, fund), text: ['Gleiche Werte'] };
    } else if (e) return { titel: `${nameVon(e)} geht verloren`, warnung: true, werte: vergleiche(g, mitErweiterung(g, fund, stelle)), text: ['Gleiche Werte'] };
    else if (freiePlaetze(g) > 0) return { titel: nameVon(g), werte: vergleiche(g, mitErweiterung(g, fund)) };
    else return { titel: nameVon(g), text: ['Alle Plätze sind voll', 'Wähle eine zum Ersetzen'] };
  }
  if (e) return { titel: `${nameVon(e)} geht verloren`, warnung: true, werte: vergleiche(g, ohneErweiterung(g, stelle)) };
  if (fund && (!g || SLOTS[slot].art === 'standardwaffe')) return { titel: LANG[slot], text: ['Dein Fund passt hier nicht'] };
  if (!g) return { titel: LANG[slot], text: ['Hier steckt nichts'] };
  if (SLOTS[slot].art === 'standardwaffe') return { titel: nameVon(g), text: ['Bleibt immer am Roboter'] };
  return { titel: nameVon(g), text: faellt(g) };
}
