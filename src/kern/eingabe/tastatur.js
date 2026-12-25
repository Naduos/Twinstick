import { SICHT_B, SICHT_H } from '../werte.js';
import { einheit, richtungen } from './format.js';
import { fuegeEin, tippe } from './tippen.js';

const tasten = new Set();
const maus = { x: 0, y: 0, links: false, rechts: false };
let flaeche = null;                   // das Bild des Spiels, darauf bezieht sich der Mauszeiger

export function horcheAufTastatur(canvas) {
  flaeche = canvas;
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault();
    if (tippe(e)) { e.preventDefault(); return; }
    tasten.add(e.code);
  });
  addEventListener('keyup', (e) => tasten.delete(e.code));
  addEventListener('paste', (e) => fuegeEin(e.clipboardData?.getData('text')));
  addEventListener('blur', () => { tasten.clear(); maus.links = maus.rechts = false; });
  addEventListener('mousemove', (e) => { maus.x = e.clientX; maus.y = e.clientY; });
  const merke = (an) => (e) => {
    if (e.button === 0) maus.links = an;
    if (e.button === 2) maus.rechts = an;
  };
  addEventListener('mousedown', merke(true));
  addEventListener('mouseup', merke(false));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export const leertaste = () => tasten.has('Space');
export const eingabetaste = () => tasten.has('Enter') || tasten.has('NumpadEnter');
export const pausentaste = () => tasten.has('Escape');
export const kartentaste = () => tasten.has('Tab');

function zeiger() {
  const r = flaeche.getBoundingClientRect();
  return { x: Math.round(((maus.x - r.left) / r.width) * SICHT_B), y: Math.round(((maus.y - r.top) / r.height) * SICHT_H) };
}

// roboter: Position des Roboters auf dem Bildschirm in Pixeln (oder null)
export function leseTastatur(roboter) {
  const an = (...namen) => (namen.some((n) => tasten.has(n)) ? 1 : 0);
  const bewegen = einheit(an('KeyD', 'ArrowRight') - an('KeyA', 'ArrowLeft'), an('KeyS', 'ArrowDown') - an('KeyW', 'ArrowUp'));
  return {
    bewegen,
    ...richtungen(bewegen),
    waehlen: leertaste() || eingabetaste(),
    zurueck: pausentaste() || maus.rechts,
    zielen: roboter ? einheit(maus.x - roboter.x, maus.y - roboter.y) : { x: 0, y: 0 },
    feuern: maus.links,
    schulterL: tasten.has('KeyQ'),
    schulterR: tasten.has('KeyE'),
    aufheben: tasten.has('KeyF'),
    a: leertaste(),
    start: eingabetaste(),
    pause: pausentaste(),
    karte: kartentaste(),
    fertig: eingabetaste(),
    ablegen: tasten.has('KeyR'),
    geben: tasten.has('KeyG'),
    klick: maus.links,
    rechtsklick: maus.rechts,
    zeiger: zeiger(),
  };
}
