// Das Bild eines Spieler-Roboters gehört "roboter". Damit auch Menüs es malen können, meldet "roboter" es hier an.
let male = () => {};

// fn(ctx, z, spieler, x, y, gross) malt ihn nach oben zeigend, mit der Mitte bei (x, y)
export const roboterbild = (fn) => { male = fn; };

// gross: ganze Zahl, so viel größer als im Spiel
export const maleRoboterbild = (ctx, z, spieler, x, y, gross) => male(ctx, z, spieler, x, y, gross);
