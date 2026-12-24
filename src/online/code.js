// Der Raumcode: 4 Buchstaben. I und O fehlen, weil man sie leicht mit 1 und 0 verwechselt.
export const BUCHSTABEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const LAENGE = 4;

export const neuerCode = () => [...crypto.getRandomValues(new Uint32Array(LAENGE))].map((n) => BUCHSTABEN[n % BUCHSTABEN.length]).join('');
