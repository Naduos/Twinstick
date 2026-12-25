// Was die Erweiterungen einer Waffe zu ihrem Schaden beitragen, für die Statistik. Wie eine Herkunft aussieht, steht in
// kern/herkunft.js. Sie entsteht bei jeder Benutzung neu und reist mit allem mit, was dabei losfliegt.
import { beitraege, beschreibung } from '../kern/gegenstaende.js';
import { ln, neueHerkunft, verstaerkt } from '../kern/herkunft.js';
import { TAKT } from '../kern/werte.js';

const schritteFuer = (rate) => 1 / (rate * TAKT);

// Schnellfeuer, Standardisierung, Ladung und Tankmode zählen nur, wenn wirklich früher geschossen wurde, als es ohne sie
// ginge: Nach der halben Ladezeit gehört ihnen die Hälfte dieser Benutzung. Der Sniper schießt seltener, das zieht ab.
function rechneTempo(h, g, w, pause, normal) {
  const { anteile, faktor, mal } = beitraege(g, 'schussrate'), tank = 1 + (w.tank?.rate ?? 0);
  let bremse = 1;
  for (const [sorte, m] of Object.entries(mal)) { h = verstaerkt(h, sorte, m); bremse *= m; }
  const voll = faktor * tank, dauer = normal / (voll * bremse);
  let schneller = Math.max(1, normal / Math.min(Math.max(1, pause), Math.max(dauer, normal)) / bremse);
  if (schneller > voll && (w.ladungen || w.vorrat)) h = verstaerkt(h, 'ladung', schneller / voll);
  schneller = Math.min(schneller, voll);
  if (voll === 1 || schneller === 1) return h;
  const alle = Object.values(anteile).reduce((a, b) => a + b, 0), wer = tank > 1 ? { tankmode: ln(tank) } : {};
  for (const [sorte, a] of Object.entries(anteile)) wer[sorte] = (a / alle) * ln(faktor);
  return verstaerkt(h, wer, schneller);
}

// So groß und so lang wäre alles ohne Größe und Langzeit. Fehlt beides, null.
const MASSE = { groesse: ['explosionsradius', 'knallradius', 'strahlbreite', 'wellenradius', 'flammenweite'], langzeit: ['dauer', 'schmelzdauer'] };
function ohneMehr(g, w) {
  const ohne = {};
  for (const [sorte, namen] of Object.entries(MASSE)) {
    if (!g.erweiterungen.some((e) => e.sorte === sorte)) continue;
    for (const name of namen) {
      if (w[name] === undefined) continue;
      const { anteile, faktor } = beitraege(g, name);
      ohne[name] = w[name] * (1 - (anteile[sorte] ?? 0) / faktor);
    }
  }
  return Object.keys(ohne).length ? ohne : null;
}

// Gibt { woher, ohne } für eine Benutzung zurück. w: fertige Werte, takt: hier steht in uhr, wann es zuletzt war,
// als: Name in der Statistik, rate: Anteil der Schussrate, zum Beispiel 0.5 bei der Drohne
export function herkunftVon(z, g, w, takt, { als = g.sorte, rate = 1 } = {}) {
  const pause = takt.uhr === undefined ? Infinity : z.waffenuhr - takt.uhr;
  takt.uhr = z.waffenuhr;
  let h = neueHerkunft(als);
  for (const name of ['schaden', 'salvenschaden']) {
    const { anteile, faktor } = beitraege(g, name);
    if (w[name] !== undefined) h = verstaerkt(h, anteile, faktor);
  }
  if (w.tank) h = verstaerkt(h, 'tankmode', 1 + w.tank.schaden);
  return { woher: rechneTempo(h, g, w, pause, schritteFuer(beschreibung(g).werte.schussrate * rate)), ohne: ohneMehr(g, w) };
}
