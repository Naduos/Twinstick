// Hinweise zu den Controllern. Ersetzt später der Bereich "anzeige".
import { system } from './systeme.js';
import { SICHT_B, SICHT_H } from './werte.js';
import { controllerGesperrt } from './eingabe/controller.js';
import { platzStatus } from './eingabe/plaetze.js';
import { SPIELERREIHE } from './pixel/farben.js';
import { maleText } from './pixel/schrift.js';

system({
  name: 'hinweise',
  zeichnen: [{
    ebene: 100, fest: true,
    male(ctx) {
      if (controllerGesperrt()) {
        maleText(ctx, 'Diese Vorschau sperrt Controller. Öffne die Datei in Chrome, Edge oder Firefox.', SICHT_B / 2, 40, 'gelb');
      }
      platzStatus().forEach((status, i) => {
        if (status !== 'getrennt') return;
        const x = i ? SICHT_B - 220 : 220;
        maleText(ctx, 'Controller getrennt', x, SICHT_H - 150, SPIELERREIHE[i]);
        maleText(ctx, 'Neu verbinden oder A drücken', x, SICHT_H - 122, SPIELERREIHE[i]);
      });
    },
  }],
});
