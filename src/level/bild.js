// Einfache Platten für die Aufzüge, damit man Start und Ausgang erkennt.
const FARBEN = { start: '#41566f', ausgang: '#5dffa0' };

export function maleAufzuege(ctx, z) {
  for (const a of z.welt.aufzuege ?? []) {
    ctx.fillStyle = '#182231';
    ctx.fillRect(a.x + 8, a.y + 8, a.b - 16, a.h - 16);
    ctx.strokeStyle = FARBEN[a.zweck];
    ctx.lineWidth = 6;
    ctx.strokeRect(a.x + 16, a.y + 16, a.b - 32, a.h - 32);
  }
}
