// Das Biom von Robert: Abschnitt 2 eines Runs, Level 4 bis 6. Aufbau und Dateien stehen in LIESMICH.md.
import { biom } from '../kern/biome.js';
import { system } from '../kern/systeme.js';
import './bilder/index.js';
import './bremse.js';
import './gegner/index.js';
import './klang.js';
import { maleTuer } from './bilder/membran.js';
import { ausblick, uebergang } from './bilder/uebergang.js';
import { boden } from './boden/index.js';
import { maleEierOben, maleEierUnten, maleVerschleimte } from './gefahren/eierbild.js';
import { rechneEier, rechneVerschleimte, zerschossen } from './gefahren/eier.js';
import { bremseGegner } from './gefahren/schleim.js';
import { maleTreibsand, rechneTreibsand } from './gefahren/treibsand.js';
import { pruefeHaut, spanneHaut } from './haut.js';
import { neueMap } from './karten/index.js';
import { auftritte, maleRuhende, meldeAufreissen } from './kokons.js';
import { maleAdern, maleOpfer } from './leben.js';
import { beginneRituale, maleRituale, rechneRituale } from './ritual.js';
import { hier, leer } from './zustand.js';

biom('biom1', { name: 'Der Wüstenplanet', map: neueMap, boden, uebergang, tuer: maleTuer, auftritte, ausblick });

const nurHier = (male, level) => (ctx, z, bild) => { if (hier(z) && (!level || z.welt.bauplan.level === level)) male(ctx, z, bild); };

system({
  name: 'biom1',
  reihenfolge: 110,                    // nach "roboter", "gegner" und "level": Alle sind gefahren, die Türen sind geprüft
  start(z) { z.biom1 = leer(); },
  bei: {
    neueWelt(z) {
      z.biom1 = leer();
      for (const s of z.spieler) s.verschleimt = null;
      if (hier(z)) { spanneHaut(z); beginneRituale(z); }
    },
    einrichtungZerstoert: zerschossen,
  },
  schritt(z) {
    if (!hier(z)) return;
    rechneTreibsand(z);
    bremseGegner(z);
    rechneEier(z);
    rechneVerschleimte(z);
    rechneRituale(z);
    pruefeHaut(z);
    meldeAufreissen(z);
  },
  zeichnen: [
    { ebene: 1, male: nurHier(maleTreibsand, 2) },
    { ebene: 2, male: nurHier(maleAdern, 3) },
    { ebene: 9, male: nurHier(maleEierUnten, 3) },
    { ebene: 10, male: nurHier(maleRuhende, 3) },
    { ebene: 15, male: nurHier(maleRituale, 3) },
    { ebene: 16, male: nurHier(maleOpfer, 3) },
    { ebene: 41, male: nurHier(maleVerschleimte) },
    { ebene: 43, male: nurHier(maleEierOben, 3) },
  ],
});
