// Der erste Boss im Biom von Robert. Aufbau und Dateien stehen in LIESMICH.md.
import { system } from '../kern/systeme.js';
import './bremse.js';
import './klang.js';
import { beendeKampf, beiTreffer, einerWeg, rechneKampf } from './kampf.js';
import { merkeName } from './name.js';
import { bilder } from './bilder/index.js';

system({
  name: 'boss3',
  reihenfolge: 40,                     // nach "roboter", "waffen" und "gegner"
  start(z) { z.sandwurm = null; },
  bei: {
    neueWelt(z) { z.sandwurm = null; },
    getroffen: beiTreffer,
    bossBesiegt: beendeKampf,
    spielerWeg: einerWeg,
  },
  schritt(z) { rechneKampf(z); merkeName(z); },
  zeichnen: [{ ebene: -1, male: (ctx, z) => merkeName(z) }, ...bilder],
});
