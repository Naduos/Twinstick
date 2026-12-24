// Malt Boden und Wände aller drei Level. Der Kern ruft das für jedes Stück der Karte einmal auf.
import { PIXEL } from '../../kern/pixel/bilder.js';
import { REIHEN } from '../../kern/pixel/farben.js';
import { neueStation, neuesFeld } from '../feld.js';
import { rauschen } from '../rauschen.js';
import { neueAdern } from './adern.js';
import { maleBau } from './bau.js';
import { amDurchgang, plattenfarbe, stationsfarbe, stationslampen } from './station.js';
import { Stueck } from './stueck.js';
import { SCHATTEN, felsfarbe, sandfarbe } from './wueste.js';

// Alles, was für die ganze Karte nur einmal gerechnet wird
const gemerkt = new WeakMap();
export function bildplan(welt) {
  let g = gemerkt.get(welt);
  if (!g) {
    const plan = welt.bauplan, feld = neuesFeld(plan);
    g = { feld };
    if (plan.level === 1) Object.assign(g, { station: neueStation(plan), streifen: amDurchgang(plan.formen), lampen: stationslampen(plan, feld) });
    if (plan.level === 3) g.adern = neueAdern(welt);
    gemerkt.set(welt, g);
  }
  return g;
}

function maleHof(st, { station, streifen, lampen }) {
  const { wand } = st, metall = st.maske((x, y, i) => wand[i] && station(x * PIXEL, y * PIXEL)), stein = wand.map((w, i) => (w && !metall[i] ? 1 : 0));
  const dm = st.abstand(metall, 0), ds = st.abstand(stein, 0), nah = st.abstand(metall, 1);
  st.male((x, y, i) => {
    if (stein[i]) return felsfarbe(st, x, y, i, ds);
    if (metall[i]) return stationsfarbe(st, x, y, i, dm, dm[i] > 5 && dm[i] < 10 && streifen(x, y));
    const schatten = st.schatten(i, SCHATTEN);
    return plattenfarbe(x, y, nah[i], schatten) ?? sandfarbe(x, y, schatten);
  });
  for (const l of lampen) {
    st.schein(l.x, l.y, 18, REIHEN.orange[3], 0.35);
    for (let a = -3; a < 4; a++) for (let b = -1; b < 1; b++) st.setze(l.x + (l.quer ? a : b), l.y + (l.quer ? b : a), REIHEN.gelb[5]);
  }
}

// Fraßspuren im Sand werden zum Eingang des Baus hin mehr.
const SPUREN = 760;
function maleSchlucht(st, welt) {
  const d = st.abstand(st.wand, 0), ziel = { x: welt.ausgang.x / PIXEL, y: welt.ausgang.y / PIXEL };
  st.male((x, y, i) => {
    if (st.wand[i]) return felsfarbe(st, x, y, i, d);
    const weit = Math.sqrt((x - ziel.x) ** 2 + (y - ziel.y) ** 2) / SPUREN;
    const spur = weit < 1 && Math.abs(rauschen(x / 9, y / 9, 95) - 0.5) < 0.04 * (1 - weit) && rauschen(x / 40, y / 40, 96) > 0.35 ? -1.6 : 0;
    return sandfarbe(x, y, st.schatten(i, SCHATTEN), spur);
  });
}

export function boden(welt, x0, y0, g) {
  const plan = bildplan(welt), { level } = welt.bauplan;
  // Stationswände sind gerade, Fels und Bau wackeln am Rand.
  const st = new Stueck(plan.feld, x0, y0, g, level === 1 ? (x, y) => (plan.station(x * PIXEL, y * PIXEL) ? 0 : 1) : () => 1);
  if (level === 1) maleHof(st, plan);
  if (level === 2) maleSchlucht(st, welt);
  if (level === 3) maleBau(st, welt, plan.adern);
  return st.farben;
}
