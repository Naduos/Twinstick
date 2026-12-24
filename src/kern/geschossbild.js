import { system } from './systeme.js';

system({
  name: 'geschossbild',
  zeichnen: [{
    ebene: 50,
    male(ctx, z, bild) {
      ctx.lineCap = 'round';
      for (const g of z.geschosse) {
        const { x, y } = bild.pos(g);
        const spur = (laenge, breite, farbe, alpha) => {
          ctx.globalAlpha = alpha; ctx.strokeStyle = farbe; ctx.lineWidth = breite;
          ctx.beginPath(); ctx.moveTo(x - g.richtung.x * laenge, y - g.richtung.y * laenge); ctx.lineTo(x, y); ctx.stroke();
        };
        spur(g.radius * 4, g.radius * 3, g.farbe, 0.25);
        spur(g.radius * 2.5, g.radius * 1.6, g.farbe, 1);
        spur(g.radius, g.radius * 0.8, '#ffffff', 1);
      }
      ctx.globalAlpha = 1;
    },
  }],
});
