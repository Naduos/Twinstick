// Zeigt, wie man mitspielt. Ersetzt später der Bereich "anzeige".
import { system } from './systeme.js';
import { FARBEN, SICHT_B, SICHT_H } from './werte.js';
import { controllerGesperrt } from './eingabe/controller.js';
import { platzStatus } from './eingabe/plaetze.js';

system({
  name: 'hinweise',
  zeichnen: [{
    ebene: 100, fest: true,
    male(ctx) {
      if (controllerGesperrt()) {
        ctx.font = '600 24px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd166';
        ctx.fillText('Diese Vorschau sperrt Controller. Öffne die Datei in Chrome, Edge oder Firefox.', SICHT_B / 2, 60);
        ctx.textAlign = 'left';
      }
      platzStatus().forEach((status, i) => {
        if (status === 'dabei') return;
        const text = status === 'frei'
          ? `Spieler ${i + 1}: A oder Leertaste zum Mitspielen`
          : `Spieler ${i + 1}: Controller getrennt, neu verbinden oder A drücken`;
        ctx.font = '600 20px system-ui, sans-serif';
        const b = ctx.measureText(text).width + 40;
        const x = i ? SICHT_B - b - 24 : 24, y = SICHT_H - 68;
        ctx.fillStyle = '#0a0f17e0';
        ctx.fillRect(x, y, b, 44);
        ctx.fillStyle = FARBEN[i];
        ctx.fillRect(x, y, 4, 44);
        ctx.fillText(text, x + 22, y + 29);
      });
    },
  }],
});
