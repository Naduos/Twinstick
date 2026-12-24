// Bauplan einer Map auf einem Raster. Alle Maße hier sind Felder, erst am Ende werden Pixel daraus.
export const FELD = 40;            // Kantenlänge eines Feldes in Pixeln
export const GROESSE = 420;        // Arbeitsfläche, die fertige Map wird zugeschnitten
export const ABSTAND = 2;          // so dick ist die Wand zwischen zwei Räumen oder Gängen mindestens

// Was auf einem Feld liegt. RAND_... hält Abstand zu dem, was daneben liegt.
export const LEER = 0, RAND_RAUM = 1, RAUM = 2, GANG_X = 3, GANG_Y = 4, RAND_X = 5, RAND_Y = 6, GESPERRT = 7;

export function neuerPlan() {
  return {
    was: new Uint8Array(GROESSE * GROESSE),
    offen: new Uint8Array(GROESSE * GROESSE),   // 1 = begehbar
    raeume: [], gaenge: [], strecken: [], aufzuege: [],
    kreuzungen: [],                             // Abzweigungen, denen gegenüber noch eine zweite Platz hat
  };
}

const drin = (x, y, b, h) => x >= 8 && y >= 8 && x + b <= GROESSE - 8 && y + h <= GROESSE - 8;

export function alle(x, y, b, h, pruefe) {
  if (!drin(x, y, b, h)) return false;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + b; i++) if (!pruefe(j * GROESSE + i, i, j)) return false;
  return true;
}
export const alleSind = (plan, x, y, b, h, was) => alle(x, y, b, h, (n) => plan.was[n] === was);

export function fuelle(liste, x, y, b, h, wert, nurWenn) {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + b; i++) {
      const n = j * GROESSE + i;
      if (!nurWenn || nurWenn(liste[n])) liste[n] = wert;
    }
  }
}

// Rechteck, durch das kein weiterer Gang darf, samt Abstand rundherum.
export function sperre(plan, x, y, b, h) {
  fuelle(plan.was, x - ABSTAND, y - ABSTAND, b + 2 * ABSTAND, h + 2 * ABSTAND, GESPERRT, (w) => w !== RAUM);
}

export const RICHTUNGEN = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }];   // rechts, unten, links, oben
