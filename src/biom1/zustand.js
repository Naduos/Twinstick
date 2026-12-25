// Was sich dieses Biom im Spielstand merkt, in z.biom1:
//   platzend   Eier, die gleich platzen: { x, y, gross, viertel, ab }
//   geplatzt   Eier, die gerade geplatzt sind, nur fürs Bild: { x, y, ab }
//   imSand     pro Platz: Schritte, die dieser Roboter schon in der Mitte einer Treibsandgrube steckt
//   hautAuf    Schritt, in dem die Haut vor dem Boss aufging, sonst null
//   wuerfe     was gerade durch die Luft fliegt, siehe gegner/wuerfe.js
//   tanks      besiegte Tankbots, die gleich explodieren, siehe gegner/level1/tankbot.js
//   wellen, einschlaege   Magie der Kultisten, siehe gegner/magie.js
//   rituale    was in den Kultkammern geschieht, siehe ritual.js
//   pfuetzen   Säure am Boden, siehe gegner/saeure.js
export const leer = () => ({ rituale: [], wellen: [], einschlaege: [], pfuetzen: [], wuerfe: [], tanks: [], platzend: [], geplatzt: [], imSand: [0, 0], hautAuf: null });
export const hier = (z) => z.welt.biom === 'biom1' && Boolean(z.welt.bauplan);

export const LANGSAMER = 0.35;         // Schleim am Boden und aus Eiern: 35 % langsamer

export const imBild = (bild, o, rand = 150) => o.x > bild.links - rand && o.x < bild.links + 1280 + rand && o.y > bild.oben - rand && o.y < bild.oben + 720 + rand;
