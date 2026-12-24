import { einheit } from './format.js';

const tasten = new Set();
const maus = { x: 0, y: 0, links: false };

export function horcheAufTastatur(canvas) {
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    tasten.add(e.code);
  });
  addEventListener('keyup', (e) => tasten.delete(e.code));
  addEventListener('blur', () => { tasten.clear(); maus.links = false; });
  addEventListener('mousemove', (e) => { maus.x = e.clientX; maus.y = e.clientY; });
  addEventListener('mousedown', (e) => { if (e.button === 0) maus.links = true; });
  addEventListener('mouseup', (e) => { if (e.button === 0) maus.links = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export const leertaste = () => tasten.has('Space');
export const eingabetaste = () => tasten.has('Enter') || tasten.has('NumpadEnter');

// roboter: Position des Roboters auf dem Bildschirm in Pixeln (oder null)
export function leseTastatur(roboter) {
  const an = (...namen) => (namen.some((n) => tasten.has(n)) ? 1 : 0);
  return {
    bewegen: einheit(an('KeyD', 'ArrowRight') - an('KeyA', 'ArrowLeft'), an('KeyS', 'ArrowDown') - an('KeyW', 'ArrowUp')),
    zielen: roboter ? einheit(maus.x - roboter.x, maus.y - roboter.y) : { x: 0, y: 0 },
    feuern: maus.links,
    schulterL: tasten.has('KeyQ'),
    schulterR: tasten.has('KeyE'),
    aufheben: tasten.has('KeyF'),
    a: leertaste(),
    start: eingabetaste(),
  };
}
