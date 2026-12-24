// Spielt fertige Geräusche im Browser ab.
// Browser erlauben Ton erst nach einer Taste oder einem Klick. Ein Controller zählt dabei nicht überall.
import { LAUTSTAERKE_MAX, lautstaerke } from '../kern/einstellungen.js';
import { alleToene, tonVon } from './toene.js';
import { RATE, rechneKlang } from './rechnen.js';

const GESAMT = 0.6;                   // Lautstärke von allem zusammen, wenn der Regler im Menü ganz oben steht
const STIMMEN = 32;                   // so viele Geräusche klingen höchstens gleichzeitig
const ABWEICHUNG = 0.05;              // jedes Mal bis zu 5 % höher oder tiefer, damit nichts eintönig wird

let ctx = null, ausgang = null, laufend = 0, nr = 0;
const puffer = new Map();

function starte() {
  ctx = new AudioContext();
  ausgang = ctx.createGain();
  const bremse = ctx.createDynamicsCompressor();       // viele Explosionen auf einmal übersteuern so nicht
  ausgang.connect(bremse).connect(ctx.destination);
  // Alle Geräusche nach und nach im Voraus rechnen, damit das Spiel später nicht stockt.
  // Erst im nächsten Moment, dann haben sich alle Bereiche angemeldet.
  let offen = null;
  const weiter = () => { offen ??= alleToene(); if (offen.length) { hole(offen.shift()); setTimeout(weiter, 30); } };
  setTimeout(weiter, 0);
}

function hole(name) {
  if (!puffer.has(name)) {
    const kurve = rechneKlang(tonVon(name)), b = ctx.createBuffer(1, kurve.length, RATE);
    b.copyToChannel(kurve, 0);
    puffer.set(name, b);
  }
  return puffer.get(name);
}

export function horcheAufErlaubnis() {
  const wecke = () => { if (!ctx) starte(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); };
  for (const e of ['keydown', 'pointerdown']) addEventListener(e, wecke);
  starte();                           // manche Browser erlauben es sofort
}

export const tonLaeuft = () => ctx?.state === 'running';

export function spiele({ name, laut, seite, hoehe }) {
  if (!tonLaeuft() || laufend >= STIMMEN) return;
  ausgang.gain.value = (GESAMT * lautstaerke()) / LAUTSTAERKE_MAX;
  const quelle = ctx.createBufferSource(), staerke = ctx.createGain(), ort = ctx.createStereoPanner();
  quelle.buffer = hole(name);
  quelle.playbackRate.value = hoehe * (1 + ABWEICHUNG * Math.sin(++nr * 2.4));
  staerke.gain.value = laut;
  ort.pan.value = seite;
  quelle.connect(staerke).connect(ort).connect(ausgang);
  quelle.onended = () => { laufend--; ort.disconnect(); };
  laufend++;
  quelle.start();
}
