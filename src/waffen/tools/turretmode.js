// Der Roboter baut sich zum Geschützturm um. Er kann nicht mehr fahren, schießt aber schneller und stärker.
// Das andere Schulter-Tool macht dann auch mehr Schaden und lädt schneller. Noch einmal drücken baut ihn zurück.
// Solange steht in s.turm, sonst null. Auch roboter und die Karte Speed-Boost lesen es:
//   tool      id des Gegenstands
//   weit      0 bis GANZ, so weit ist er umgebaut. Ab GANZ ist er ein Turm, dazwischen steht er nur und schießt nicht
//   raus      true: Er baut sich zurück
//   an        so viele Schritte läuft die Standardwaffe schon an
//   voraus    Bruchteil eines Schritts, den das andere Tool schneller geladen hat
//   rate, schaden   Anteile, die dazukommen
import { gegenstand, werteVon } from '../../kern/gegenstaende.js';
import { ladeImStopp } from '../../kern/ladungen.js';
import { melde } from '../../kern/systeme.js';
import { zeitSteht } from '../../kern/zeitstopp.js';
import { SCHULTERN, bis, schultertool, verbrauche } from './schulter.js';

const GANZ = 630, HIN = 7, ZURUECK = 15;      // 90 Schritte hin (1,5 s), 42 zurück (0,7 s)
export const ANLAUF = 36;                     // Schritte, bis die Standardwaffe beim Zielen losfeuert (0,6 s)

gegenstand('turretmode', {
  name: 'Turretmode', kurz: 'Macht dich zum festen Geschütz',
  art: 'schulter', einzigartig: true,
  keywords: ['cooldown'],
  werte: { schussrate: 1 / 5, ladungen: 0, turmrate: 0.5, turmschaden: 0.25 },
  // 1: Turm, 2: lädt noch
  animation: (z, s, g) => (s.turm?.tool === g.id ? 1 : bis(z, g) > 0 ? 2 : 0),
  teile(nr = 0) {
    const farbe = 'tuerkis', teile = [], hell = [4, 5, 2][nr];
    for (const m of [-1, 1]) {
      teile.push(
        { form: 'linie', x: 0, y: 0.6, x2: -5, y2: 0.6 + m * 2.8, dick: 2, farbe, ton: 2 },
        { form: 'linie', x: 0, y: 0.6, x2: 3, y2: 0.6 + m * 3, dick: 2, farbe, ton: 2 },
      );
    }
    teile.push(
      { form: 'kasten', x: nr === 1 ? 6 : 4.6, y: 0.6, b: 7, h: 2.6, farbe, ton: Math.min(4, hell) },
      { form: 'kreis', y: 0.6, r: 3.2, farbe, ton: 3 },
      { form: 'kreis', y: 0.6, r: 1.5, farbe, ton: hell, flach: true },
    );
    return teile;
  },
});

export const imTurm = (s) => !!s.turm && s.turm.weit === GANZ && !s.turm.raus;
export const imUmbau = (s) => !!s.turm && !imTurm(s);

schultertool('turretmode', {
  druecke(z, s, g, w) {
    if (s.sprint || s.turm?.raus) return;
    const auf = !s.turm;
    if (auf) s.turm = { tool: g.id, weit: 0, raus: false, an: 0, voraus: 0, rate: w.turmrate, schaden: w.turmschaden };
    else s.turm.raus = true;
    melde(z, 'geraeusch', { name: auf ? 'turmAuf' : 'turmZu', x: s.x, y: s.y, wer: s.id });
  },
});

// Einmal pro Schritt. Der Cooldown beginnt, wenn er wieder fahren kann.
export function rechneTurm(z, s) {
  const t = s.turm;
  if (!t) return;
  const an = SCHULTERN.map((slot) => s.slots[slot]).filter(Boolean), g = an.find((o) => o.id === t.tool);
  if (!g) t.raus = true;                      // ausgebaut
  t.weit = t.raus ? Math.max(0, t.weit - ZURUECK) : Math.min(GANZ, t.weit + HIN);
  if (t.weit === 0) {
    s.turm = null;
    if (g) verbrauche(z, g, werteVon(g));
    return;
  }
  if (!imTurm(s)) { t.an = 0; return; }
  t.voraus += t.rate;
  if (t.voraus < 1) return;
  t.voraus -= 1;
  for (const o of an) if (o !== g && !(o.sorte === 'zeitstopp' && zeitSteht(z))) ladeImStopp(o);
}

// Für die Standardwaffe: Darf sie in diesem Schritt feuern? Als Turm läuft sie bei jedem Zielen erst an.
export function laeuftAn(z, s, feuern) {
  const t = s.turm;
  if (!t) return feuern;
  if (!feuern || !imTurm(s)) { t.an = 0; return false; }
  if (t.an === 0) melde(z, 'geraeusch', { name: 'turmAnlauf', x: s.x, y: s.y, wer: s.id });
  t.an = Math.min(ANLAUF, t.an + 1);
  return t.an === ANLAUF;
}

// Fertige Werte, wie sie der Turm gerade benutzt. Schulter-Tools laden schneller, das macht rechneTurm.
export function mitTurm(s, w, { rate = false } = {}) {
  if (!imTurm(s)) return w;
  const neu = { ...w };
  if (w.schaden) neu.schaden = w.schaden * (1 + s.turm.schaden);
  if (rate) neu.schussrate = w.schussrate * (1 + s.turm.rate);
  return neu;
}
