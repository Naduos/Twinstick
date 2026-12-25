// Verbindet Eingabe, Spielregeln und Bild. Nur hier läuft echte Zeit.
import './raumbild.js';
import './hinweise.js';
import './bildschirme.js';
import './geschossbild.js';
import './einrichtungsbild.js';
import './wirkungsbild.js';
import './flaechenbild.js';
import './zeitstoppbild.js';
import './bossbalken.js';
import { schalteTesthilfeEin } from './testhilfe.js';
import { schalteBosstestEin } from './platzhalterboss.js';
import { werteAus } from './rekorde.js';
import { SICHT_B, SICHT_H, TAKT } from './werte.js';
import { mitMenue, neuesSpiel, spielSchritt } from './spiel.js';
import { male, passeAn } from './bild.js';
import { horcheAufTastatur } from './eingabe/tastatur.js';
import { leseEigene, leseEingaben, setzeAufPlatz1 } from './eingabe/plaetze.js';
import { LEER } from './eingabe/format.js';
import { vibriereBeiTreffer } from './eingabe/vibration.js';
import { onlineStand, rechneOnline, setzeSpiel } from './netz/sitzung.js';
import { rechneStehend } from './netz/abbruch.js';
import { starteTesthaelfte, starteTestseite } from './netz/testverbindung.js';

export function starteSpiel() {
  const onlinetest = /^#(onlinetest|raumtest)([12]?)$/.exec(location.hash);
  if (onlinetest && !onlinetest[2]) { starteTestseite(onlinetest[1]); return; }
  if (location.hash === '#test') schalteTesthilfeEin();
  const bosstest = /^#(end)?boss(\d)$/.exec(location.hash);
  if (bosstest) schalteBosstestEin(Number(bosstest[2]), !!bosstest[1]);
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  horcheAufTastatur(canvas);

  const z = neuesSpiel(crypto.getRandomValues(new Uint32Array(1))[0], 'start');
  globalThis.spiel = { z };           // zum Nachschauen in der Browser-Konsole
  setzeSpiel(z);
  if (onlinetest) starteTesthaelfte(z, Number(onlinetest[2]) - 1, onlinetest[1] === 'onlinetest');

  const aufBildschirm = (platz) => {
    const s = z.spieler.find((p) => p.platz === platz);
    if (!s) return null;
    const r = canvas.getBoundingClientRect(), f = r.width / SICHT_B;
    return { x: r.left + (s.x - z.kamera.x + SICHT_B / 2) * f, y: r.top + (s.y - z.kamera.y + SICHT_H / 2) * f };
  };

  // Wer gerade was drücken darf, siehe plaetze.js
  const lies = () => {
    const menue = mitMenue(), start = z.phase === 'start';
    const eingaben = leseEingaben(aufBildschirm, {
      offen: menue ? start && z.beitritt : z.phase !== 'laeuft',
      menue: menue && (z.phase !== 'laeuft' || !!z.pause?.taste),
      alle: menue && start && !z.beitritt,
    });
    // Nach einem Online-Spiel steht hier vielleicht noch der Roboter des anderen. Er bekommt keine Eingaben.
    for (const s of z.spieler) eingaben[s.platz] ??= LEER;
    return eingaben;
  };

  let zuletzt = performance.now(), rest = 0;
  // Rechnet alles, was seit dem letzten Bild fällig ist. Zurück kommt, wie weit es bis zum nächsten Schritt ist (0 bis 1).
  function rechneHier(sekunden) {
    rest += Math.min(0.1, sekunden);                      // nach einer Pause nicht nachholen
    while (rest >= TAKT) {
      const { beitritt } = z;
      spielSchritt(z, lies());
      if (z.beitritt && !beitritt) setzeAufPlatz1();
      rest -= TAKT;
    }
    return rest / TAKT;
  }

  function bild(jetzt) {
    requestAnimationFrame(bild);                          // zuerst: Ein Fehler in diesem Bild hält das Spiel nicht für immer an
    const sekunden = Math.max(0, (jetzt - zuletzt) / 1000), vorher = z.phase, online = onlineStand();
    zuletzt = jetzt;
    const eigene = () => leseEigene(online.platz, aufBildschirm);
    const t = online ? rechneOnline(sekunden, eigene) : rechneHier(sekunden);
    if (online) rechneStehend(sekunden, () => eigene().eingabe);
    if (vorher === 'laeuft' && (z.phase === 'verloren' || z.phase === 'gewonnen')) werteAus(z, !location.hash);     // Testräume zählen nicht
    vibriereBeiTreffer();
    passeAn(canvas);
    male(ctx, z, t);
  }
  requestAnimationFrame(bild);
}
