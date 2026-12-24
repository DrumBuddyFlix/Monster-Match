/* ========== ZUSTAND ==========
   Kleine Helfer und alles, was sich während des Spiels ändert und von mehreren Dateien gebraucht wird. */

/* Helfer */
const $ = (id) => document.getElementById(id);
const KREIS = 6.283; // eine ganze Runde für Zufallsrichtungen
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const mod = (a, n) => ((a % n) + n) % n;
const weich = (von, bis, x) => {
  x = clamp((x - von) / (bis - von), 0, 1);
  return x * x * (3 - 2 * x);
};
/* Anteil, um den man sich in einem Zeitschritt dem Ziel nähert, unabhängig von der Bildrate */
const annaeherung = (tempo, dt) => 1 - Math.exp(-tempo * dt);
/* Winkel a um den Anteil k auf b zu drehen, immer auf dem kürzeren Weg */
const angle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/* Ablauf */
let state = 'laden'; // laden | menu | feier (im Turnier) | intro | fight | finish | over
const imKampf = () => ['intro', 'fight', 'finish', 'over'].includes(state);
let modus = 'solo'; // solo | lokal | netz
let ort = 'arena'; // arena | kaefig | garten (siehe orte.js) | dojo
let arenaWahl = 'arena'; // dort wird gekämpft
let time = 0; // Spielzeit in Sekunden
let clock = 0; // Sekunden seit Beginn von feier, intro, finish oder over
let pause = false; // Bildschleife steht, nur für Prüfungen
let bot = null; // Stufe, mit der auch Spieler 1 vom Computer gesteuert wird, nur für Prüfungen

/* Wucht im Bild */
let snap = true; // Kamera springt, statt weich zu folgen
let stop = 0; // Sekunden Standbild nach einem Treffer
let lupe = 0; // Sekunden Zeitlupe
let shake = 0; // Kamerawackeln
let blitz = 0; // heller Bildschirm
const ruettle = (staerke) => {
  if (!calm) shake = Math.max(shake, staerke);
};

/* Figuren: heroes stehen links, foes sind die Computergegner, gaeste die Figuren von Spieler 2 */
let heroes = [];
const foes = [null, null, null];
const gaeste = [];
const mods = []; // geladene Modelle
let hero = 0; // gewählte Figur von Spieler 1
let hero2 = 1; // gewählte Figur von Spieler 2
let level = 0; // gewählte Stufe des Computergegners
let ich = 0; // welcher Spieler sitzt an diesem Gerät
let p1;
let p2;
let sieger = null; // darf nach dem letzten Treffer noch den Finish-Move zeigen
let ids = 0; // laufende Nummer für Angriffe und Geschosse
const achse = V3(1); // Richtung von p1 zu p2

const SPIELER = () => [p1, p2];
const nrVon = (f) => (f === p1 ? 0 : 1);
const gegnerVon = (f) => (f === p1 ? p2 : p1);
const richtungVon = (f) => (f === p1 ? 1 : -1); // entlang der achse
const gast = (i) => gaeste[i] || (gaeste[i] = fighter(mods[i], KAEMPFER[i], -1));
const zweiter = () => (modus === 'solo' ? foes[level] : gast(hero2));
const alleDa = () => KAEMPFER.every((_, i) => mods[i]);

/* Stinkewolken und Wurzelschüsse, je Spieler eine. by = wem sie gehören, wert = Werte dessen, der geschossen hat */
const wolken = [0, 1].map(() => ({ on: false, p: V3(), v: V3(), l: 0, by: null, wert: null, stick: null }));
const salven = [0, 1].map(() => ({ on: false, p: V3(), v: V3(), s: V3(), l: 0, by: null, wert: null, id: 0 }));
const keinWurf = () => {
  for (const q of [...wolken, ...salven]) q.on = false;
  wurf.weg();
};

/* Anzeige: put schreibt nur, wenn sich der Wert geändert hat */
const body = document.body;
const shown = {};
const put = (schluessel, wert, schreibe) => {
  if (shown[schluessel] === wert) return;
  shown[schluessel] = wert;
  schreibe(wert);
};
const say = (text) => put('say', text, (v) => ($('say').textContent = v));
