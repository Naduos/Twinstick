import { FARBEN } from '../kern/werte.js';

const kasten = (ctx, x, y, b, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, b, h, r); ctx.fill(); };

export function maleRoboter(ctx, z, bild) {
  for (const s of z.spieler) {
    const { x, y } = bild.pos(s);
    const farbe = FARBEN[s.platz];
    ctx.save();
    ctx.translate(x, y);

    ctx.save();                       // Ketten und Rumpf zeigen in Fahrtrichtung
    ctx.rotate(Math.atan2(s.fahrt.y, s.fahrt.x));
    ctx.fillStyle = '#05080d';
    kasten(ctx, -25, -26, 50, 14, 4);
    kasten(ctx, -25, 12, 50, 14, 4);
    ctx.fillStyle = '#4a5a70';
    for (let i = -20; i <= 16; i += 9) { ctx.fillRect(i, -24, 4, 10); ctx.fillRect(i, 14, 4, 10); }
    ctx.fillStyle = '#5d6f88';
    kasten(ctx, -21, -15, 42, 30, 6);
    ctx.fillStyle = farbe;
    ctx.fillRect(15, -9, 3, 18);
    ctx.restore();

    ctx.rotate(Math.atan2(s.ziel.y, s.ziel.x));   // Oberkörper zeigt in Zielrichtung
    ctx.fillStyle = '#b9c8da';
    kasten(ctx, 6, -5, 32, 10, 3);
    ctx.fillStyle = '#8fa3bd';
    kasten(ctx, -10, -21, 18, 9, 3);              // Schultern
    kasten(ctx, -10, 12, 18, 9, 3);
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = farbe;
    ctx.beginPath(); ctx.arc(3, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
