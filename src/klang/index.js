import { system } from '../kern/systeme.js';
import { SICHT_B } from '../kern/werte.js';
import { maleText } from '../kern/pixel/schrift.js';
import { neuerBeobachter } from './beobachten.js';
import { mische } from './mischen.js';
import { horcheAufErlaubnis, spiele, tonLaeuft } from './abspielen.js';

const imBrowser = typeof AudioContext !== 'undefined';   // in den Tests gibt es keinen Ton
let gemeldet = [];
const beobachter = neuerBeobachter((name, wie) => { if (imBrowser) gemeldet.push({ name, x: wie?.x, y: wie?.y, hoehe: wie?.hoehe, wer: wie?.wer }); });

if (imBrowser) horcheAufErlaubnis();

system({
  name: 'klang',
  imZeitstopp: true,                  // die Spieler machen weiter Geräusche
  reihenfolge: 1000,                  // zuletzt, damit alles schon passiert ist
  bei: beobachter.bei,
  schritt: beobachter.schritt,
  zeichnen: [{
    ebene: 101, fest: true,
    male(ctx, z) {
      beobachter.bild(z);
      for (const g of mische(z.kamera, gemeldet)) spiele(g);
      gemeldet = [];
      // Wer nur mit dem Controller spielt, muss den Ton je nach Browser einmal freischalten.
      if (imBrowser && !tonLaeuft() && z.phase === 'start' && z.spieler.length) {
        maleText(ctx, 'Für Ton einmal', SICHT_B / 2, 512, 'metall');
        maleText(ctx, 'mit der Maus klicken', SICHT_B / 2, 542, 'metall');
      }
    },
  }],
});
