// Verbindet Eingabe, Spielregeln und Bild. Nur hier läuft echte Zeit.
import './raumbild.js';
import './hinweise.js';
import './bildschirme.js';
import './geschossbild.js';
import './einrichtungsbild.js';
import './wirkungsbild.js';
import { schalteTesthilfeEin } from './testhilfe.js';
import { schalteBosstestEin } from './platzhalterboss.js';
import { werteAus } from './rekorde.js';
import { SICHT_B, SICHT_H, TAKT } from './werte.js';
import { neuesSpiel, spielSchritt } from './spiel.js';
import { male, passeAn } from './bild.js';
import { horcheAufTastatur } from './eingabe/tastatur.js';
import { leseEingaben } from './eingabe/plaetze.js';
import { vibriereBeiTreffer } from './eingabe/vibration.js';

export function starteSpiel() {
  if (location.hash === '#test') schalteTesthilfeEin();
  const bosstest = /^#boss(\d)$/.exec(location.hash);
  if (bosstest) schalteBosstestEin(Number(bosstest[1]));
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  horcheAufTastatur(canvas);

  const z = neuesSpiel(crypto.getRandomValues(new Uint32Array(1))[0], 'start');
  globalThis.spiel = { z };           // zum Nachschauen in der Browser-Konsole

  const aufBildschirm = (platz) => {
    const s = z.spieler.find((p) => p.platz === platz);
    if (!s) return null;
    const r = canvas.getBoundingClientRect(), f = r.width / SICHT_B;
    return { x: r.left + (s.x - z.kamera.x + SICHT_B / 2) * f, y: r.top + (s.y - z.kamera.y + SICHT_H / 2) * f };
  };

  let zuletzt = performance.now(), rest = 0;
  function bild(jetzt) {
    rest += Math.min(0.1, Math.max(0, (jetzt - zuletzt) / 1000));  // nach einer Pause nicht nachholen
    zuletzt = jetzt;
    while (rest >= TAKT) {
      const vorher = z.phase;
      spielSchritt(z, leseEingaben(aufBildschirm, z.phase !== 'laeuft'));
      if (vorher === 'laeuft' && z.phase !== 'laeuft') werteAus(z, !location.hash);     // Testräume zählen nicht
      vibriereBeiTreffer();
      rest -= TAKT;
    }
    passeAn(canvas);
    male(ctx, z, rest / TAKT);
    requestAnimationFrame(bild);
  }
  requestAnimationFrame(bild);
}
