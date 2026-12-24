// Farbreihen, die es nur in diesem Biom gibt, im selben Format wie in kern/pixel/farben.js: von dunkel nach hell.
import { REIHEN } from '../kern/pixel/farben.js';

const EIGENE = {
  sand: ['#57465a', '#85717a', '#b39d97', '#d3c0a9', '#e8dbc0', '#f9f2de'],
  fels: ['#1f1433', '#35224f', '#513874', '#715399', '#977bbd', '#c6afdd'],
  huelle: ['#1b2126', '#343e44', '#566468', '#7f8f8e', '#afbab0', '#e4e6d2'],
  chitin: ['#08060d', '#110c18', '#1c1525', '#2a2035', '#3c2f49', '#55445f'],
  bau: ['#040308', '#0a0711', '#130e1c', '#201829', '#342740', '#54405c'],
  tuerkis: ['#04171c', '#08323a', '#0e5a62', '#1b9298', '#52dbd2', '#d2fff6'],
  knochen: ['#4a3f4c', '#7d6f72', '#a99a90', '#cfc2ad', '#e9e0ca', '#fffbea'],
  fleisch: ['#10060e', '#230c1b', '#40172b', '#672a40', '#96505c', '#e0aaa0'],
  schleim: ['#140f1b', '#1e1728', '#2f253b', '#3c3148', '#54465f', '#86758f'],
};

// Mit Vorsilbe, damit ein anderer Bereich dieselben Namen benutzen kann. FARBE.sand ist der Name für Bildteile.
export const FARBE = Object.fromEntries(Object.keys(EIGENE).map((name) => [name, `biom1-${name}`]));
for (const [name, reihe] of Object.entries(EIGENE)) REIHEN[FARBE[name]] = reihe;
export const REIHE = EIGENE;
