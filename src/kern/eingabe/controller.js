import { LEER, richtungen, stick } from './format.js';
import { knoepfe, rechterStick, schultertasten, selectTaste, startTaste } from './belegung.js';

let gesperrt = false;
export const controllerGesperrt = () => gesperrt;

// Nur für die Testseite: Jede Hälfte bekommt nur ihre eigenen Controller.
let auswahl = (pads) => pads;
export const waehleController = (fn) => { auswahl = fn; };

export function alleController() {
  if (gesperrt) return [];
  try {
    return auswahl([...(navigator.getGamepads?.() ?? [])].filter((p) => p?.connected));
  } catch {                           // z. B. in der Vorschau einer App verboten
    gesperrt = true;
    return [];
  }
}

export function leseController(pad) {
  const achse = rechterStick(pad);
  const schulter = schultertasten(pad), knopf = knoepfe(pad);
  const zielen = stick(pad.axes[achse.x] ?? 0, pad.axes[achse.y] ?? 0);
  const gedrueckt = (nr) => !!pad.buttons[nr]?.pressed;
  const bewegen = stick(pad.axes[0] ?? 0, pad.axes[1] ?? 0), kreuz = (nr) => pad.mapping === 'standard' && gedrueckt(nr);
  const r = richtungen(bewegen);
  return {
    ...LEER,
    bewegen,
    zielen,
    feuern: zielen.x !== 0 || zielen.y !== 0,
    schulterL: !!pad.buttons[schulter.links]?.pressed,
    schulterR: !!pad.buttons[schulter.rechts]?.pressed,
    aufheben: knopf.a.some(gedrueckt),
    fertig: gedrueckt(knopf.b),
    ablegen: gedrueckt(knopf.x),
    geben: gedrueckt(knopf.y),
    a: mitspielenGedrueckt(pad),
    waehlen: knopf.a.some(gedrueckt),
    zurueck: gedrueckt(knopf.b),
    hoch: r.hoch || kreuz(12), runter: r.runter || kreuz(13), links: r.links || kreuz(14), rechts: r.rechts || kreuz(15),
    pause: !!pad.buttons[startTaste(pad)]?.pressed,
    start: !!pad.buttons[startTaste(pad)]?.pressed,
    karte: gedrueckt(selectTaste(pad)),
  };
}

// Ohne Standardbelegung liegt die untere Taste (A oder X) manchmal auf 1 statt 0.
export const mitspielenGedrueckt = (pad) =>
  !!pad.buttons[0]?.pressed || (pad.mapping !== 'standard' && !!pad.buttons[1]?.pressed);
