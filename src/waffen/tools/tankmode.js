// Der Roboter baut sich zum Panzer um. Er fährt nur noch halb so schnell, schießt aber schneller und stärker.
// Das andere Schulter-Tool macht dann auch mehr Schaden und lädt schneller. Noch einmal drücken baut ihn zurück.
// Solange steht in s.tank, sonst null. Auch roboter und die Karte Speed-Boost lesen es:
//   tool      id des Gegenstands
//   weit      0 bis GANZ, so weit ist er umgebaut. Ab GANZ ist er ein Panzer, dazwischen steht er nur und schießt nicht
//   tempo     so schnell fährt er gerade, 0.5 = halb so schnell, beim Umbau 0
//   raus      true: Er baut sich zurück
//   an        so viele Schritte läuft die Standardwaffe schon an
//   voraus    Bruchteil eines Schritts, den das andere Tool schneller geladen hat
//   rate, schaden   Anteile, die dazukommen
import { gegenstand, werteVon } from '../../kern/gegenstaende.js';
import { ladeImStopp } from '../../kern/ladungen.js';
import { melde } from '../../kern/systeme.js';
import { zeitSteht } from '../../kern/zeitstopp.js';
import { SCHULTERN, bis, schultertool, verbrauche } from './schulter.js';

const GANZ = 24;                              // Schritte hin und genauso viele zurück (0,4 s)
const LANGSAM = 0.5;                          // Tempo im Vergleich zu sonst
export const ANLAUF = 36;                     // Schritte, bis die Standardwaffe beim Zielen losfeuert (0,6 s)

gegenstand('tankmode', {
  name: 'Tankmode', kurz: 'Langsam, aber mit mehr Feuerkraft',
  art: 'schulter', einzigartig: true,
  keywords: ['cooldown'],
  werte: { schussrate: 1 / 5, ladungen: 0, tankrate: 0.5, tankschaden: 0.25 },
  // 1: Panzer, 2: lädt noch
  animation: (z, s, g) => (s.tank?.tool === g.id ? 1 : bis(z, g) > 0 ? 2 : 0),
  teile(nr = 0) {
    const farbe = 'tuerkis', hell = [4, 5, 2][nr], teile = [];
    for (const m of [-1, 1]) {
      teile.push({ form: 'kasten', x: -1, y: 0.6 + m * 2.7, b: 11.4, h: 2.4, ecke: 0.8, farbe, ton: 1 });
      for (let x = -5; x < 4; x += 2.4) teile.push({ form: 'kasten', x, y: 0.6 + m * 2.7, b: 1, h: 1.6, farbe, ton: 3, flach: true });
    }
    teile.push(
      { form: 'kasten', x: -1, y: 0.6, b: 9.4, h: 3.8, ecke: 0.8, farbe, ton: 2 },
      { form: 'kasten', x: nr === 1 ? 5.4 : 4.4, y: 0.6, b: 7, h: 1.8, farbe, ton: Math.min(4, hell) },
      { form: 'kreis', x: -1, y: 0.6, r: 2.5, farbe, ton: 3 },
      { form: 'kreis', x: -1, y: 0.6, r: 1.2, farbe, ton: hell, flach: true },
    );
    return teile;
  },
});

export const imTank = (s) => !!s.tank && s.tank.weit === GANZ && !s.tank.raus;
export const imUmbau = (s) => !!s.tank && !imTank(s);

schultertool('tankmode', {
  druecke(z, s, g, w) {
    if (s.sprint || s.tank?.raus) return;
    const auf = !s.tank;
    if (auf) s.tank = { tool: g.id, weit: 0, tempo: 0, raus: false, an: 0, voraus: 0, rate: w.tankrate, schaden: w.tankschaden };
    else s.tank.raus = true;
    melde(z, 'geraeusch', { name: auf ? 'tankAuf' : 'tankZu', x: s.x, y: s.y, wer: s.id });
  },
});

// Einmal pro Schritt. Der Cooldown beginnt, wenn er wieder ganz normal ist.
export function rechneTank(z, s) {
  const t = s.tank;
  if (!t) return;
  const an = SCHULTERN.map((slot) => s.slots[slot]).filter(Boolean), g = an.find((o) => o.id === t.tool);
  if (!g) t.raus = true;                      // ausgebaut
  t.weit = t.raus ? Math.max(0, t.weit - 1) : Math.min(GANZ, t.weit + 1);
  if (t.weit === 0) {
    s.tank = null;
    if (g) verbrauche(z, g, werteVon(g));
    return;
  }
  t.tempo = imTank(s) ? LANGSAM : 0;
  if (!imTank(s)) { t.an = 0; return; }
  t.voraus += t.rate;
  if (t.voraus < 1) return;
  t.voraus -= 1;
  for (const o of an) if (o !== g && !(o.sorte === 'zeitstopp' && zeitSteht(z))) ladeImStopp(o);
}

// Für die Standardwaffe: Darf sie in diesem Schritt feuern? Im Tankmode läuft sie bei jedem Zielen erst an.
export function laeuftAn(z, s, feuern) {
  const t = s.tank;
  if (!t) return feuern;
  if (!feuern || !imTank(s)) { t.an = 0; return false; }
  if (t.an === 0) melde(z, 'geraeusch', { name: 'tankAnlauf', x: s.x, y: s.y, wer: s.id });
  t.an = Math.min(ANLAUF, t.an + 1);
  return t.an === ANLAUF;
}

// Fertige Werte, wie sie der Panzer gerade benutzt. Schulter-Tools laden schneller, das macht rechneTank.
export function mitTank(s, w, { rate = false } = {}) {
  if (!imTank(s)) return w;
  const neu = { ...w, tank: { rate: s.tank.rate, schaden: s.tank.schaden } };       // tank: für die Statistik
  if (w.schaden) neu.schaden = w.schaden * (1 + s.tank.schaden);
  if (rate) neu.schussrate = w.schussrate * (1 + s.tank.rate);
  return neu;
}
