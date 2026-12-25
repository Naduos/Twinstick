// Was unten im Feld steht: worum es geht und was sich ändert.
import { SLOTS, beschreibung, stecktSchon } from '../../kern/gegenstaende.js';
import { nameVon } from '../gegenstandsbild.js';
import { fundVon, istErweiterung, passtDazu, passtDorthin, spielerVon } from './aktionen.js';
import { MEHR_GEHT_NICHT, mitErweiterung, ohneErweiterung, vergleiche } from './werte.js';

const LANG = { standardwaffe: 'Standardwaffe', schulterL: 'Linke Schulter', schulterR: 'Rechte Schulter', ruecken: 'Rücken' };

function faellt(g) {
  const n = g.erweiterungen.length;
  return n ? [`Fällt mit ${n} ${n === 1 ? 'Erweiterung' : 'Erweiterungen'}`, 'auf den Boden'] : ['Fällt auf den Boden'];
}

// { titel, warnung, werte, text, kurz }. kurz: Was ein einzigartiger Fund tut, in einer Zeile. Sie steht als kurz in seiner Beschreibung.
export function beschreibe(z, seite) {
  const fund = fundVon(z, seite), inhalt = beschreibeSlot(z, seite), kurz = fund && inhalt.werte ? beschreibung(fund).kurz : undefined;
  return kurz ? { ...inhalt, kurz, werte: inhalt.werte.slice(0, MEHR_GEHT_NICHT - 1) } : inhalt;
}

function beschreibeSlot(z, seite) {
  const s = spielerVon(z, seite), { slot, stelle } = seite, g = s.slots[slot], fund = fundVon(z, seite), e = g?.erweiterungen[stelle];
  if (fund && passtDorthin(s, fund, slot)) {
    if (!istErweiterung(fund)) {
      if (!g) return { titel: `${LANG[slot]} ist frei`, werte: vergleiche(null, fund) };
      if (stelle < 0) return { titel: `${nameVon(g)} fällt zu Boden`, werte: vergleiche(g, fund), text: ['Gleiche Werte'] };
    } else if (stecktSchon(fund, g, stelle)) return { titel: nameVon(e ?? g), text: [`${nameVon(fund)} steckt schon`, 'Nur gegen ihn tauschbar'] };
    else if (e) return { titel: `${nameVon(e)} geht verloren`, warnung: true, werte: vergleiche(g, mitErweiterung(g, fund, stelle)), text: ['Gleiche Werte'] };
    else if (passtDazu(fund, g)) return { titel: nameVon(g), werte: vergleiche(g, mitErweiterung(g, fund)) };
    else return { titel: nameVon(g), text: ['Alle Plätze sind voll', 'Wähle eine zum Ersetzen'] };
  }
  if (e) return { titel: `${nameVon(e)} geht verloren`, warnung: true, werte: vergleiche(g, ohneErweiterung(g, stelle)) };
  if (fund && (!g || SLOTS[slot].art === 'standardwaffe')) return { titel: LANG[slot], text: ['Dein Fund passt hier nicht'] };
  if (!g) return { titel: LANG[slot], text: ['Hier steckt nichts'] };
  if (SLOTS[slot].art === 'standardwaffe') return { titel: nameVon(g), text: ['Bleibt immer am Roboter'] };
  return { titel: nameVon(g), text: faellt(g) };
}
