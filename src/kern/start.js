// Verbindet Eingabe, Spielregeln und Bild. Nur hier läuft echte Zeit.
import './raumbild.js';
import './hinweise.js';
import './bildschirme.js';
import './geschossbild.js';
import './einrichtungsbild.js';
import './wirkungsbild.js';
import './bossbalken.js';
import { schalteTesthilfeEin } from './testhilfe.js';
import { schalteBosstestEin } from './platzhalterboss.js';
import { werteAus } from './rekorde.js';
import { SICHT_B, SICHT_H, TAKT } from './werte.js';
import { mitMenue, neuesSpiel, spielSchritt } from './spiel.js';
import { male, passeAn } from './bild.js';
import { horcheAufTastatur } from './eingabe/tastatur.js';
import { leseEingaben, setzeAufPlatz1 } from './eingabe/plaetze.js';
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

  // Wer gerade was drücken darf, siehe plaetze.js
  const lies = () => {
    const menue = mitMenue(), start = z.phase === 'start';
    return leseEingaben(aufBildschirm, {
      offen: menue ? start && z.beitritt : z.phase !== 'laeuft',
      menue: menue && (z.phase !== 'laeuft' || !!z.pause?.taste),
      alle: menue && start && !z.beitritt,
    });
  };

  let zuletzt = performance.now(), rest = 0;
  function bild(jetzt) {
    rest += Math.min(0.1, Math.max(0, (jetzt - zuletzt) / 1000));  // nach einer Pause nicht nachholen
    zuletzt = jetzt;
    while (rest >= TAKT) {
      const vorher = z.phase, { beitritt } = z;
      spielSchritt(z, lies());
      if (z.beitritt && !beitritt) setzeAufPlatz1();
      if (vorher === 'laeuft' && (z.phase === 'verloren' || z.phase === 'gewonnen')) werteAus(z, !location.hash);     // Testräume zählen nicht
      vibriereBeiTreffer();
      rest -= TAKT;
    }
    passeAn(canvas);
    male(ctx, z, rest / TAKT);
    requestAnimationFrame(bild);
  }
  requestAnimationFrame(bild);
}
