/* Laden, Skelett und Bewegungen: gilt für jede Figur */
const PI = Math.PI,
  KN = [
    'hips',
    'torso',
    'head',
    'aL',
    'fL',
    'hL',
    'gL',
    'jL',
    'aR',
    'fR',
    'hR',
    'gR',
    'jR',
    'lL',
    'sL',
    'tL',
    'lR',
    'sR',
    'tR',
    'wL',
    'vL',
    'wR',
    'vR',
    'bL',
    'bR',
  ];
const bytes = (s) => {
  const a = atob(s),
    n = a.length,
    u = new Uint8Array(n);
  for (let i = 0; i < n; i++) u[i] = a.charCodeAt(i);
  return u;
};
async function lade(id) {
  const a = await fetch('modelle/' + id + '.json');
  if (!a.ok) throw Error(id + ' ' + a.status);
  const j = await a.json(),
    out = { rig: j.rig, teile: {} };
  for (const [k, o] of Object.entries(j.teile)) {
    const g = new T.BufferGeometry(),
      q = new Int16Array(bytes(o.pos).buffer),
      p = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) p[i] = q[i] * o.s;
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(bytes(o.nor).buffer), 4, true));
    g.setAttribute('aM', new T.BufferAttribute(bytes(o.mat), 4));
    g.setAttribute('skinIndex', new T.BufferAttribute(bytes(o.si), 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(bytes(o.sw), 4, true));
    const x = bytes(o.idx);
    g.setIndex(new T.BufferAttribute(o.w === 4 ? new Uint32Array(x.buffer) : new Uint16Array(x.buffer), 1));
    out.teile[k] = g;
  }
  return out;
}

const GEL = [
  'tx',
  'ty',
  'tz',
  'hx',
  'hy',
  'aLx',
  'aLz',
  'aRx',
  'aRz',
  'fL',
  'fR',
  'lL',
  'lR',
  'sL',
  'sR',
  'flat',
  'faust',
  'sw',
  'fl',
  'vor',
  'br',
  'st',
];
const pose = (o) => Object.assign(Object.fromEntries(GEL.map((j) => [j, 0])), { flat: 1, faust: 1, sw: 0.95 }, o);
const POSE = {
  guard: pose({
    tx: 0.1,
    ty: -0.3,
    hy: 0.2,
    aLx: -0.95,
    aLz: 0.3,
    fL: -1.45,
    aRx: -0.7,
    aRz: -0.4,
    fR: -1.75,
    lL: -0.5,
    sL: 0.55,
    lR: 0.35,
    sR: 0.45,
  }),
  show: pose({
    aLx: -0.25,
    aLz: 0.62,
    fL: -0.75,
    aRx: -0.25,
    aRz: -0.62,
    fR: -0.75,
    faust: 0.55,
    sw: 0.28,
    fl: 0.12,
    lL: -0.05,
    sL: 0.05,
    lR: 0.05,
    sR: 0.05,
  }),
  crouch: pose({
    tx: 0.4,
    ty: -0.3,
    hx: -0.25,
    aLx: -1.1,
    fL: -1.7,
    aLz: 0.2,
    aRx: -1,
    aRz: -0.2,
    fR: -1.8,
    lL: -1.35,
    sL: 1.9,
    lR: -0.75,
    sR: 1.9,
    sw: 1.15,
  }),
  jump: pose({
    tx: 0.1,
    aLx: -0.5,
    aLz: 1.3,
    fL: -0.6,
    aRx: -0.5,
    aRz: -1.3,
    fR: -0.6,
    lL: -1.1,
    sL: 1.3,
    lR: -0.5,
    sR: 1.2,
    flat: 0.3,
    sw: 0.3,
    fl: 0.5,
  }),
  block: pose({
    tx: 0.18,
    hx: 0.15,
    aLx: -1.75,
    aLz: 0.05,
    fL: -1.1,
    aRx: -1.75,
    aRz: -0.05,
    fR: -1.1,
    lL: -0.5,
    sL: 0.6,
    lR: 0.4,
    sR: 0.5,
    sw: 0.55,
  }),
  lie: pose({
    hx: 0.1,
    aLx: -0.3,
    aLz: 1.2,
    aRx: -0.3,
    aRz: -1.2,
    lL: -0.15,
    lR: -0.5,
    sR: 0.7,
    flat: 0,
    faust: 0.35,
    sw: 0.1,
  }),
  gas: pose({
    tx: 0.3,
    hx: 0.2,
    aLx: -1.9,
    aLz: -0.2,
    fL: -1.5,
    aRx: -1.9,
    aRz: 0.2,
    fR: -1.5,
    lL: -0.3,
    sL: 0.7,
    lR: 0.2,
    sR: 0.6,
    faust: 0.6,
  }),
  // Klatschen: Hände auseinander und zusammen
  klatschAuf: pose({ hx: -0.05, aLx: -1.05, aLz: 0.4, fL: -0.95, aRx: -1.05, aRz: -0.4, fR: -0.95, faust: 0.05 }),
  klatschZu: pose({ hx: -0.05, aLx: -1.05, aLz: -0.12, fL: -0.95, aRx: -1.05, aRz: 0.12, fR: -0.95, faust: 0.05 }),
  // Den Pokal hochhalten, mit links nur, wenn in der rechten Hand schon etwas ist
  pokal: pose({ hx: -0.15, aRx: -2.7, aRz: -0.45, fR: -0.3, aLx: -0.25, aLz: 0.62, fL: -0.75 }),
  pokalLinks: pose({ hx: -0.15, aLx: -2.7, aLz: 0.45, fL: -0.3, aRx: -0.25, aRz: -0.62, fR: -0.75 }),
  win: pose({
    hx: -0.2,
    aLx: -2.6,
    aLz: 0.5,
    fL: -0.35,
    aRx: -2.6,
    aRz: -0.5,
    fR: -0.35,
    lL: -0.12,
    sL: 0.2,
    lR: 0.05,
    sR: 0.15,
    faust: 1,
    sw: 0,
    fl: 0.35,
  }),
  hit: pose({
    tx: -0.45,
    hx: -0.4,
    aLx: -0.6,
    aLz: 0.8,
    fL: -0.5,
    aRx: -0.6,
    aRz: -0.8,
    fR: -0.5,
    lL: -0.6,
    sL: 0.4,
    lR: 0.3,
    sR: 0.2,
    faust: 0.6,
    sw: 0.5,
  }),
  // Steinschlag
  laden: pose({
    tx: 0.62,
    hx: -0.5,
    aLx: 0.5,
    aLz: 0.75,
    fL: -0.5,
    aRx: 0.5,
    aRz: -0.75,
    fR: -0.5,
    lL: -1.25,
    sL: 1.7,
    lR: -0.9,
    sR: 1.75,
    sw: 0.5,
    fl: -0.75,
  }),
  steigen: pose({
    tx: -0.1,
    hx: -0.35,
    aLx: 0.15,
    aLz: 0.35,
    fL: -0.2,
    aRx: 0.15,
    aRz: -0.35,
    fR: -0.2,
    lL: 0.1,
    sL: 0.3,
    lR: 0.1,
    sR: 0.4,
    flat: -0.5,
    sw: 0.35,
    fl: -0.35,
  }),
  himmel: pose({
    tx: -0.35,
    hx: 0.2,
    aLx: -2.9,
    aLz: 0.45,
    fL: -0.35,
    aRx: -2.9,
    aRz: -0.45,
    fR: -0.35,
    lL: -0.35,
    sL: 0.9,
    lR: 0.05,
    sR: 0.7,
    flat: -0.4,
    sw: -0.05,
    fl: 0.45,
  }),
  sturz: pose({
    tx: 0.5,
    hx: -0.7,
    aLx: -2.5,
    aLz: 0.05,
    fL: 0,
    aRx: -2.5,
    aRz: -0.05,
    fR: 0,
    lL: 0.35,
    sL: 0.25,
    lR: 0.45,
    sR: 0.35,
    flat: -0.8,
    sw: 1.25,
    fl: 0.35,
  }),
  // Wurzelkanone und Finish
  spannen: pose({
    tx: -0.22,
    hx: 0.15,
    aLx: 0.35,
    aLz: 0.95,
    fL: -0.9,
    aRx: 0.35,
    aRz: -0.95,
    fR: -0.9,
    lL: -0.45,
    sL: 0.7,
    lR: 0.35,
    sR: 0.5,
    faust: 0.3,
    vor: -0.55,
  }),
  kanone: pose({
    tx: 0.42,
    hx: -0.35,
    aLx: 0.55,
    aLz: 0.75,
    fL: -0.35,
    aRx: 0.55,
    aRz: -0.75,
    fR: -0.35,
    lL: -0.95,
    sL: 1.05,
    lR: 0.65,
    sR: 0.35,
    faust: 0.2,
    vor: 1.12,
  }),
  fessel: pose({
    tx: 0.06,
    hx: -0.35,
    aLx: -0.35,
    aLz: -0.05,
    fL: -1.5,
    aRx: -0.35,
    aRz: 0.05,
    fR: -1.5,
    lL: -0.05,
    sL: 0.15,
    lR: 0.05,
    sR: 0.15,
  }),
  wanken: pose({
    tx: 0.34,
    hx: 0.42,
    aLx: -0.1,
    aLz: 0.16,
    fL: -0.25,
    aRx: -0.1,
    aRz: -0.16,
    fR: -0.25,
    lL: -0.4,
    sL: 0.75,
    lR: 0.1,
    sR: 0.6,
    faust: 0.35,
    sw: 0.3,
  }),
  // Laserblick: Hände in die Hüften, Kopf vor, Augenbrauen zum V
  grimm: pose({
    tx: 0.12,
    hx: 0.1,
    aLx: 0.5,
    aLz: 0.72,
    fL: -1.55,
    aRx: 0.5,
    aRz: -0.72,
    fR: -1.55,
    lL: -0.12,
    sL: 0.15,
    lR: 0.12,
    sR: 0.15,
    br: 1,
  }),
  blick: pose({
    tx: 0.3,
    hx: -0.12,
    aLx: 0.7,
    aLz: 0.8,
    fL: -1.45,
    aRx: 0.7,
    aRz: -0.8,
    fR: -1.45,
    lL: -0.45,
    sL: 0.5,
    lR: 0.4,
    sR: 0.3,
    br: 1,
  }),
  strom: pose({
    tx: -0.18,
    hx: -0.4,
    aLx: -0.35,
    aLz: 1.15,
    fL: -0.9,
    aRx: -0.35,
    aRz: -1.15,
    fR: -0.9,
    lL: -0.2,
    sL: 0.45,
    lR: 0.15,
    sR: 0.5,
    faust: 0.1,
    sw: 0.3,
    fl: 0.4,
  }),
  // Wasserstrahl: Dreizack hoch, sammeln, nach vorn stoßen
  sammeln: pose({
    tx: -0.22,
    hx: -0.12,
    ty: -0.35,
    aRx: -1.75,
    aRz: -0.55,
    fR: -1.0,
    aLx: -1.0,
    aLz: 0.75,
    fL: -1.1,
    faust: 0.25,
    sw: 0.3,
  }),
  strahl: pose({
    tx: 0.34,
    hx: -0.28,
    ty: 0.3,
    aRx: -1.62,
    aRz: -0.02,
    fR: -0.12,
    aLx: -1.45,
    aLz: -0.18,
    fL: -0.35,
    faust: 0.35,
    st: 1,
    sw: 0.3,
  }),
  // Kombinationen für alle
  absprung: pose({
    tx: 0.35,
    ty: -0.6,
    aLx: -0.6,
    aLz: 0.6,
    fL: -1.2,
    aRx: 0.2,
    aRz: -0.6,
    fR: -1.2,
    lL: -0.9,
    sL: 1.3,
    lR: -0.6,
    sR: 1.5,
  }),
  wirbel: pose({
    tx: -0.32,
    hx: 0.2,
    aLx: -0.3,
    aLz: 1.25,
    fL: -0.4,
    aRx: -0.3,
    aRz: -1.1,
    fR: -0.4,
    lR: -1.62,
    sR: 0.02,
    lL: -0.35,
    sL: 1.35,
    flat: 0.3,
    sw: 0.2,
    fl: 0.4,
  }),
  ballen: pose({
    tx: 0.3,
    ty: -0.85,
    hx: -0.2,
    aRx: 0.45,
    aRz: -0.3,
    fR: -1.6,
    aLx: -0.55,
    aLz: -0.35,
    fL: -1.75,
    lL: -0.95,
    sL: 1.2,
    lR: 0.35,
    sR: 0.85,
    sw: 1.2,
  }),
  stoss: pose({
    tx: 0.36,
    ty: 0.8,
    hx: -0.3,
    aRx: -1.62,
    aRz: 0,
    fR: -0.02,
    aLx: 0.45,
    aLz: 0.3,
    fL: -1.5,
    lL: -1.05,
    sL: 0.85,
    lR: 0.8,
    sR: 0.1,
    sw: 0.3,
  }),
  // Eigene Kombinationen
  anlauf: pose({
    tx: 0.4,
    aLx: 0.5,
    aLz: 0.4,
    fL: -1.3,
    aRx: 0.5,
    aRz: -0.4,
    fR: -1.3,
    lL: -0.8,
    sL: 1.1,
    lR: 0.3,
    sR: 0.8,
  }),
  bauch: pose({
    tx: -0.62,
    hx: 0.25,
    aLx: 0.55,
    aLz: 1.05,
    fL: -0.5,
    aRx: 0.55,
    aRz: -1.05,
    fR: -0.5,
    lL: -0.75,
    sL: 0.35,
    lR: 0.55,
    sR: 0.4,
  }),
  haar: pose({
    tx: 0.5,
    hx: 0.1,
    aLx: 0.4,
    aLz: 0.9,
    fL: -1.3,
    aRx: 0.4,
    aRz: -0.9,
    fR: -1.3,
    lL: -0.45,
    sL: 0.7,
    lR: 0.3,
    sR: 0.6,
  }),
  aufspannen: pose({
    tx: -0.3,
    hx: -0.1,
    aLx: -0.4,
    aLz: 1.4,
    fL: -0.5,
    aRx: -0.4,
    aRz: -1.4,
    fR: -0.5,
    lL: -0.4,
    sL: 0.6,
    lR: 0.3,
    sR: 0.5,
    sw: -0.25,
    fl: 0.65,
  }),
  fegen: pose({
    tx: 0.38,
    hx: -0.3,
    aLx: -1.4,
    aLz: 0.35,
    fL: -0.2,
    aRx: -1.4,
    aRz: -0.35,
    fR: -0.2,
    lL: -0.7,
    sL: 0.9,
    lR: 0.5,
    sR: 0.4,
    sw: 1.35,
    fl: -0.35,
  }),
  peitsche: pose({
    tx: 0.5,
    ty: 0.5,
    hx: -0.3,
    aLx: 0.5,
    aLz: 0.6,
    fL: -0.4,
    aRx: 0.5,
    aRz: -0.6,
    fR: -0.4,
    lL: -1,
    sL: 1.1,
    lR: 0.7,
    sR: 0.3,
    vor: 1.45,
  }),
  heben: pose({ tx: -0.25, hx: -0.2, aRx: -2.7, aRz: -0.3, fR: -0.3, aLx: -2.4, aLz: 0.4, fL: -0.4 }),
  rammen: pose({ tx: 0.55, hx: -0.45, aRx: -1.0, aRz: -0.1, fR: -0.4, aLx: -1.2, aLz: 0.7, fL: -0.3, st: 0.45 }),
  insMaul: pose({ tx: -0.12, hx: 0.25, aLx: -1.9, aLz: -0.35, fL: -2.1, aRx: -0.5, aRz: -0.15, fR: -0.5, faust: 0.6 }),
  werfen: pose({
    tx: 0.35,
    ty: -0.55,
    hx: -0.25,
    aLx: -1.65,
    aLz: 0.05,
    fL: -0.05,
    aRx: -0.3,
    aRz: -0.3,
    fR: -0.5,
    lL: -0.7,
    sL: 0.6,
    lR: 0.4,
    sR: 0.3,
    faust: 0.1,
  }),
  buckeln: pose({
    tx: 0.62,
    hx: -0.4,
    aLx: -0.5,
    aLz: 1.2,
    fL: -0.4,
    aRx: -0.5,
    aRz: -1.2,
    fR: -0.4,
    lL: -0.6,
    sL: 0.8,
    lR: 0.35,
    sR: 0.7,
  }),
  // Stockschlag und Geschenkbombe
  ausholen: pose({
    tx: -0.1,
    ty: -1.15,
    hx: 0.1,
    aRx: -1.5,
    aRz: -1.15,
    fR: -0.9,
    aLx: -1.5,
    aLz: -0.5,
    fL: -1.0,
    lL: -0.5,
    sL: 0.7,
    lR: 0.4,
    sR: 0.6,
    st: -0.85,
  }),
  durchziehen: pose({
    tx: 0.15,
    ty: 0.35,
    aRx: -1.45,
    aRz: -0.25,
    fR: -0.05,
    aLx: -1.3,
    aLz: 0.3,
    fL: -0.5,
    lL: -0.6,
    sL: 0.5,
    lR: 0.5,
    sR: 0.3,
    st: 1,
  }),
  kramen: pose({
    tx: -0.12,
    ty: 0.55,
    hy: 0.3,
    aRx: -2.75,
    aRz: 0.25,
    fR: -2.0,
    aLx: -0.9,
    aLz: 0.4,
    fL: -1.1,
    faust: 0.3,
  }),
  schleudern: pose({
    tx: 0.42,
    ty: 0.6,
    hx: -0.3,
    aRx: -1.75,
    aRz: -0.05,
    fR: -0.1,
    aLx: 0.2,
    aLz: 0.6,
    fL: -0.8,
    lL: -0.85,
    sL: 0.8,
    lR: 0.6,
    sR: 0.3,
    faust: 0.1,
  }),
  kreisel: pose({
    tx: -0.12,
    hx: -0.2,
    aLx: -0.3,
    aLz: 1.45,
    fL: -0.2,
    aRx: -0.3,
    aRz: -1.45,
    fR: -0.2,
    lL: -0.05,
    sL: 0.2,
    lR: 0.1,
    sR: 0.4,
    faust: 0.1,
    sw: 0.1,
    fl: 0.4,
  }),
  krater: pose({
    tx: 0.95,
    hx: -0.65,
    aLx: -1.25,
    aLz: 0.12,
    fL: -0.15,
    aRx: -1.25,
    aRz: -0.12,
    fR: -0.15,
    lL: -1.5,
    sL: 1.9,
    lR: -0.7,
    sR: 1.95,
    sw: 0.3,
    fl: 0.7,
  }),
};
/* spezial = braucht die volle Leiste, echt = läuft unabhängig vom Tempo der Figur, rate = wie zackig die Haltung wechselt.
   Kombinationen: ab/bis = Zeitfenster des Treffers, faktor = Schaden mal Schlag oder Tritt, um = wirft um, stoss = Rückstoß,
   sprint = [von, bis, Tempo], dreh = [von, bis, Umdrehungen], wurf = Geschoss aus wurf.js */
const STAND = POSE.guard,
  MOVE = {
    punchR: {
      d: 0.42,
      at: 0.13,
      reach: 1.95,
      keys: [
        [0, { ...STAND, ty: -0.7, aRx: -0.4, fR: -2 }],
        [0.08, { ...STAND, ty: 0.75, tx: 0.2, aRx: -1.6, aRz: 0, fR: -0.05, lR: 0.6 }],
        [0.24, STAND],
      ],
    },
    punchL: {
      d: 0.38,
      at: 0.1,
      reach: 1.9,
      keys: [
        [0, { ...STAND, ty: 0.2 }],
        [0.05, { ...STAND, ty: -0.85, tx: 0.18, aLx: -1.6, aLz: 0, fL: -0.05 }],
        [0.2, STAND],
      ],
    },
    kick: {
      d: 0.62,
      at: 0.23,
      reach: 2.05,
      keys: [
        [0, { ...STAND, lR: -1.3, sR: 1.7, tx: -0.1 }],
        [
          0.15,
          {
            ...STAND,
            tx: -0.45,
            ty: 0.35,
            hx: 0.25,
            lR: -1.72,
            sR: 0.03,
            flat: 0.35,
            lL: 0.1,
            sL: 0.1,
            aRz: -1,
            sw: 0.4,
          },
        ],
        [0.38, STAND],
      ],
    },
    socke: {
      spezial: 1,
      d: 1.75,
      at: 0.85,
      shoe: [0.42, 1.6],
      keys: [
        [
          0,
          { ...STAND, tx: 0.6, ty: 0.1, lR: -1.5, sR: 1.5, flat: 0.3, lL: 0.1, sL: 0.15, aRx: -0.95, aRz: 0, fR: -0.5 },
        ],
        [
          0.42,
          { ...STAND, tx: -0.1, aRx: -2.8, aRz: -0.75, fR: -0.1, lR: -1.3, sR: 0.9, flat: 0.3, lL: 0.05, sL: 0.1 },
        ],
        [
          0.75,
          {
            ...STAND,
            tx: -0.42,
            ty: 0.2,
            hx: 0.3,
            lR: -1.62,
            sR: 0.05,
            flat: 0.2,
            lL: 0.1,
            sL: 0.1,
            aRx: -2.8,
            aRz: -0.8,
            fR: -0.1,
            aLx: -0.4,
            aLz: 1.1,
            fL: -0.4,
          },
        ],
        [1.55, STAND],
      ],
    },
    steinschlag: {
      spezial: 1,
      echt: 1,
      rate: () => 11,
      d: 4.25,
      at: 3.3,
      keys: [
        [0, POSE.laden],
        [0.62, POSE.steigen],
        [1.5, POSE.himmel],
        [2.5, POSE.sturz],
        [3.25, POSE.krater],
        [3.8, STAND],
      ],
    },
    laserblick: {
      spezial: 1,
      echt: 1,
      rate: (t) => (t < 0.7 ? 11 : 22),
      d: 1.85,
      at: 0.82,
      keys: [
        [0, POSE.grimm],
        [0.74, POSE.blick],
        [1.45, STAND],
      ],
    },
    wasserstrahl: {
      spezial: 1,
      echt: 1,
      rate: (t) => (t < 0.6 ? 9 : 24),
      d: 2.05,
      at: 0.8,
      keys: [
        [0, POSE.sammeln],
        [0.66, POSE.strahl],
        [1.6, STAND],
      ],
    },
    wurzelkanone: {
      spezial: 1,
      echt: 1,
      rate: (t) => (t < 0.6 ? 9 : 24),
      d: 1.9,
      at: 0.78,
      keys: [
        [0, POSE.spannen],
        [0.55, POSE.kanone],
        [1.45, STAND],
      ],
    },
    stockschlag: {
      spezial: 1,
      echt: 1,
      rate: (t) => (t < 0.5 ? 9 : 26),
      d: 1.75,
      at: 0.8,
      dreh: [0.62, 1.15, 1],
      keys: [
        [0, POSE.ausholen],
        [0.6, POSE.durchziehen],
        [1.25, STAND],
      ],
    },
    geschenkbombe: {
      spezial: 1,
      echt: 1,
      rate: (t) => (t < 0.6 ? 10 : 26),
      d: 1.75,
      at: 0.88,
      wurf: 'geschenk',
      keys: [
        [0, POSE.kramen],
        [0.78, POSE.schleudern],
        [1.35, STAND],
      ],
    },
    wirbel: {
      kombo: 'tritt',
      absprung: 4.9,
      auchUnten: 1,
      d: 1.02,
      ab: 0.3,
      bis: 0.52,
      reach: 2.25,
      faktor: 1.15,
      um: 1.0,
      stoss: 6,
      sprint: [0.1, 0.45, 3.4],
      dreh: [0.14, 0.62, 1],
      keys: [
        [0, POSE.absprung],
        [0.12, POSE.wirbel],
        [0.62, STAND],
      ],
    },
    faust: {
      kombo: 'schlag',
      rate: (t) => (t < 0.5 ? 12 : 34),
      d: 1.18,
      ab: 0.56,
      bis: 0.76,
      reach: 2.0,
      faktor: 2.0,
      stoss: 9,
      taumel: 0.55,
      sprint: [0.52, 0.74, 9.5],
      keys: [
        [0, POSE.ballen],
        [0.52, POSE.stoss],
        [0.92, STAND],
      ],
    },
    bauch: {
      kombo: 'schlag',
      rate: () => 16,
      d: 1.05,
      ab: 0.32,
      bis: 0.6,
      reach: 1.75,
      faktor: 1.5,
      stoss: 12,
      taumel: 0.5,
      sprint: [0.22, 0.58, 8],
      keys: [
        [0, POSE.anlauf],
        [0.28, POSE.bauch],
        [0.72, STAND],
      ],
    },
    haar: {
      kombo: 'schlag',
      rate: () => 18,
      d: 1.08,
      ab: 0.28,
      bis: 0.62,
      reach: 2.35,
      faktor: 1.6,
      stoss: 6,
      taumel: 0.5,
      dreh: [0.1, 0.7, 2],
      keys: [
        [0, POSE.haar],
        [0.76, STAND],
      ],
    },
    sturm: {
      kombo: 'tritt',
      auchUnten: 1,
      rate: (t) => (t < 0.45 ? 10 : 26),
      d: 1.25,
      ab: 0.55,
      bis: 0.75,
      reach: 3.9,
      faktor: 0.65,
      stoss: 14,
      taumel: 0.5,
      keys: [
        [0, POSE.aufspannen],
        [0.5, POSE.fegen],
        [0.95, STAND],
      ],
    },
    ranken: {
      kombo: 'schlag',
      rate: (t) => (t < 0.35 ? 12 : 30),
      d: 1.1,
      ab: 0.42,
      bis: 0.6,
      reach: 3.0,
      faktor: 1.4,
      stoss: 6,
      taumel: 0.45,
      keys: [
        [0, POSE.spannen],
        [0.38, POSE.peitsche],
        [0.8, STAND],
      ],
    },
    flut: {
      kombo: 'schlag',
      rate: (t) => (t < 0.4 ? 12 : 26),
      d: 1.15,
      at: 0.46,
      wurf: 'flut',
      faktor: 1.5,
      um: 1.0,
      stoss: 5,
      keys: [
        [0, POSE.heben],
        [0.4, POSE.rammen],
        [0.85, STAND],
      ],
    },
    gebiss: {
      kombo: 'schlag',
      rate: () => 18,
      d: 1.05,
      at: 0.42,
      wurf: 'gebiss',
      faktor: 0.9,
      stoss: 3,
      taumel: 0.4,
      keys: [
        [0, POSE.insMaul],
        [0.36, POSE.werfen],
        [0.75, STAND],
      ],
    },
    sack: {
      kombo: 'schlag',
      rate: () => 16,
      d: 1.2,
      ab: 0.38,
      bis: 0.66,
      reach: 2.4,
      faktor: 1.5,
      um: 1.0,
      stoss: 7,
      dreh: [0.18, 0.74, 1],
      keys: [
        [0, POSE.buckeln],
        [0.8, STAND],
      ],
    },
  };
MOVE.rammen = {
  spezial: 1,
  echt: 1,
  rate: (t) => (t < 0.75 ? 9 : 26),
  d: 1.75,
  at: 0.78,
  keys: [
    [
      0,
      {
        ...STAND,
        tx: 0.75,
        hx: 0.35,
        aLx: 0.7,
        aRx: 0.7,
        aLz: 0.5,
        aRz: -0.5,
        fL: -1.2,
        fR: -1.2,
        lL: -1.0,
        sL: 1.5,
        lR: 0.35,
        sR: 0.7,
      },
    ],
    [
      0.74,
      {
        ...STAND,
        tx: 1.15,
        hx: 0.55,
        aLx: 1.0,
        aRx: 1.0,
        aLz: 0.4,
        aRz: -0.4,
        fL: -0.3,
        fR: -0.3,
        lL: -1.1,
        sL: 0.7,
        lR: 0.7,
        sR: 0.5,
      },
    ],
    [1.28, STAND],
  ],
};
const ALLE_MOVES = [null, ...Object.values(MOVE)]; // feste Reihenfolge für die Übertragung
const TREFFERART = new Map([
  [MOVE.punchL, 'schlag'],
  [MOVE.punchR, 'schlag'],
  [MOVE.kick, 'tritt'],
]);

const GRUND_STOCK = {
  ...POSE.guard,
  tx: 0,
  ty: -0.12,
  aRx: -0.62,
  aRz: -0.12,
  fR: -0.45,
  aLx: -0.6,
  aLz: 0.25,
  fL: -1.35,
  lL: -0.28,
  sL: 0.36,
  lR: 0.2,
  sR: 0.3,
}; // stützt sich auf den Stock
function fighter(mod, wert, side, stoff = STOFF) {
  const r = mod.rig,
    J = {},
    b = [],
    root = new T.Group();
  for (const n of KN) {
    const o = (J[n] = new T.Bone());
    o.rotation.order = 'YXZ';
    b.push(o);
  }
  const an = (p, c, x, y, q) => {
    J[c].position.set(x, y, q);
    (p ? J[p] : root).add(J[c]);
  };
  an(0, 'hips', 0, r.hip, 0);
  an('hips', 'torso', 0, r.torso - r.hip, 0);
  an('torso', 'head', 0, r.head - r.torso, 0);
  for (const [s, q] of [
    ['L', 1],
    ['R', -1],
  ]) {
    an('torso', 'a' + s, q * r.sh[0], r.sh[1] - r.torso, r.sh[2]);
    an('a' + s, 'f' + s, 0, -r.ua, 0);
    an('f' + s, 'h' + s, 0, -r.fa, 0);
    an('h' + s, 'g' + s, 0, -r.ha, 0);
    an('g' + s, 'j' + s, 0, -r.fi, 0);
    an('hips', 'l' + s, q * r.leg[0], r.leg[1] - r.hip, 0);
    an('l' + s, 's' + s, 0, -r.th, 0);
    an('s' + s, 't' + s, 0, -r.sn, 0);
    const w = r.wing || [0, 1, 0],
      v = r.we || [0, 1, 0],
      u = r.br || [0, 1, 0];
    an('head', 'b' + s, q * u[0], u[1] - r.head, u[2]);
    an('torso', 'w' + s, q * w[0], w[1] - r.torso, w[2]);
    an('w' + s, 'v' + s, q * (v[0] - w[0]), v[1] - w[1], v[2] - w[2]);
  }
  J.aL.rotation.z = PI / 2;
  J.aR.rotation.z = -PI / 2;
  root.updateMatrixWorld(true);
  const sk = new T.Skeleton(b),
    m = {};
  for (const [k, geo] of Object.entries(mod.teile)) {
    const o = (m[k] = new T.SkinnedMesh(geo, k === 'wasser' ? WASSER : stoff));
    o.mat0 = o.material;
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
    root.add(o);
    o.updateMatrixWorld(true);
    o.bind(sk, o.matrixWorld);
    if (k === 'wasser') {
      o.renderOrder = 2;
      const v = new T.SkinnedMesh(geo, TIEFE);
      v.frustumCulled = false;
      v.renderOrder = 1;
      root.add(v);
      v.updateMatrixWorld(true);
      v.bind(sk, v.matrixWorld);
    }
  }
  const f = {
    J,
    root,
    rig: r,
    wert,
    side,
    m,
    pos: new T.Vector3(),
    cur: { ...POSE.guard },
    phase: Math.random() * 6,
    fluegel: !!r.we && !r.ranken && !r.haar,
    grund: r.griff ? GRUND_STOCK : POSE.guard,
  };
  if (m.schuh) {
    const geo = mod.teile.schuh.clone();
    geo.translate(r.leg[0], -r.fuss, 0);
    f.held = new T.Mesh(geo, STOFF);
    f.held.castShadow = true;
    f.held.rotation.x = PI;
    f.held.position.set(0, -0.2, 0.12);
    J.hR.add(f.held);
    f.held.visible = false;
  }
  if (r.ball) fussball.gib(f);
  if (r.agent) agent.gib(f);
  reset(f);
  root.visible = false;
  scene.add(root);
  return f;
}
/* Eine Figur in den Anfangszustand versetzen. Zeiten sind Restsekunden, sie zählen in kampf.js herunter.
   Leben und Leiste:  hp, meter
   Lage:              pos am Boden, y Höhe, vy Steigtempo, yaw Drehung, push Rückstoß, walk läuft (1 vor, -1 zurück)
   Angriff:           move laufender Angriff, mt Sekunden darin, done hat schon getroffen, queue nächster Schlag, merk gemerkte Taste,
                      alt abwechselnd links und rechts, mid laufende Nummer, kNr letzte Kombination, kCd Pause bis zur nächsten
   Getroffen:         hit zuckt, down liegt, gas betäubt (dazu fessel, starr, kreisel oder geblitzt), prall vom Block abgeprallt,
                      wankt vor dem Finish, nass tropft, dead k.o., fall wie weit umgefallen (0 bis 1)
   Nachsetzen:        offen Treffer, die gefangen oder im Liegen noch gehen, gehauen schon einer davon abbekommen,
                      gestoert Treffer beim Aufladen, buecken beugt sich zum Liegenden hinunter (0 bis 1)
   Schutz:            block, duck, stepT weicht gerade aus, stepCd Pause danach, schutz unverwundbar, freiCd Pause der Befreiung
   Puste und Serie:   hiebe, hiebT, matt sowie serie, serieT (schnelle Treffer hintereinander)
   Computergegner:    inp, think, guard, konter, lag und saw... (was er schon gesehen hat), siehe computer.js
   Steinschlag:       flug, siehe spezial.js          Tag-Team: rausT, erholt, siehe tagteam.js */
function reset(f) {
  f.pos.set(f.side * -1.7, 0, 0);
  Object.assign(f, {
    hp: LEBEN,
    meter: 0,
    vy: 0,
    y: 0,
    yaw: (f.side * PI) / 2,
    move: null,
    queue: null,
    mt: 0,
    hit: 0,
    gas: 0,
    down: 0,
    dead: false,
    win: false,
    fall: 0,
    push: 0,
    walk: 0,
    alt: 0,
    stepT: 0,
    stepCd: 0,
    stepDir: 1,
    guard: 0,
    block: false,
    duck: false,
    think: 0.6,
    inp: {},
    saw: 0,
    flug: null,
    neig: 0,
    fessel: false,
    starr: false,
    starrT: 0,
    wankt: false,
    nass: 0,
    kreisel: false,
    geblitzt: false,
    offen: 0,
    gehauen: false,
    gestoert: 0,
    buecken: 0,
    prall: 0,
    schutz: 0,
    konter: false,
    lag: false,
    serie: 0,
    serieT: -9,
    merk: null,
    kreisT: 0,
    wirbelW: 0,
    kCd: 0,
    hiebe: 0,
    hiebT: -9,
    matt: false,
    freiCd: 0,
    sawH: 0,
    rausT: 0,
    erholt: 0,
  });
}

/* Dreizack aufrecht halten, egal wie der Arm steht: w = Neigung nach vorn (0 senkrecht, 1.57 waagerecht), s = nach außen */
const hE4 = new T.Quaternion(),
  hB = new T.Matrix4(),
  hQ = new T.Quaternion(),
  hP = new T.Quaternion(),
  hZ = new T.Quaternion(),
  hX = new T.Vector3(),
  hY = new T.Vector3(),
  hE = new T.Vector3(1, 0, 0),
  hV = new T.Vector3(0, 0, 1);
function halte(f, w, s) {
  const J = f.J,
    c = Math.cos(w),
    n = Math.sin(w);
  hP.copy(f.wirbelW ? hE4 : J.hips.quaternion)
    .multiply(J.torso.quaternion)
    .multiply(J.aR.quaternion)
    .multiply(J.fR.quaternion)
    .invert();
  hQ.setFromRotationMatrix(hB.makeBasis(hX.set(0, -c, -n), hY.set(0, n, -c), hE));
  J.hR.quaternion.copy(hP).multiply(hZ.setFromAxisAngle(hV, s)).multiply(hQ);
}
function animate(f, dt, t, opts) {
  const starr = f.starr && f.gas > 0;
  f.starrT = starr ? f.starrT + dt : 0;
  if (!f.geblitzt && (!starr || f.starrT > 0.75)) f.tHalt = t;
  else t = f.tHalt; // eingefroren steht die Zeit
  let P = opts.pose || STAND,
    rate = 13;
  const lie = (f.dead && !(f.gas > 0)) || f.down > 0,
    r = f.rig,
    J = f.J,
    schw = f.wert.schwebt || 0;
  // Wer geblitzt wurde, kippt langsam an und fällt dann immer schneller
  if (lie && f.geblitzt) f.fall = Math.min(1, f.fall + dt * (0.35 + f.fall * 6));
  else f.fall += ((lie ? 1 : 0) - f.fall) * (1 - Math.exp(-(lie ? 9 : 6) * dt));
  if (f.geblitzt) P = POSE.brett;
  else if (lie) P = POSE.lie;
  else if (f.gas > 0) P = starr ? POSE.strom : f.kreisel ? POSE.kreisel : f.fessel ? POSE.fessel : POSE.gas;
  else if (f.win) P = POSE.win;
  else if (f.move) {
    f.mt += dt * (f.move.echt ? 1 : 0.15 + 0.85 * f.wert.tempo) * (f.matt && !f.move.spezial ? PUSTE.tempo : 1);
    for (const [k, p] of f.move.keys) if (f.mt >= k) P = p;
    rate = f.move.rate ? f.move.rate(f.mt) : 30;
    if (f.mt >= f.move.d) f.move = null;
  } else if (f.hit > 0) {
    P = POSE.hit;
    rate = 26;
  } else if (f.y > 0 && !opts.sockel) P = POSE.jump;
  else if (f.wankt) {
    P = POSE.wanken;
    rate = 5;
  }
  if (P === STAND) P = f.grund;
  const D = f.move && f.move.dreh;
  f.kreisT = f.kreisel && f.gas > 0 ? f.kreisT + dt : 0; // Drehungen um die eigene Achse enden immer auf ganzen Runden
  if (D) {
    const q = Math.min(1, Math.max(0, (f.mt - D[0]) / (D[1] - D[0])));
    f.wirbelW = 2 * PI * D[2] * q * q * (3 - 2 * q);
  } else if (f.kreisT) {
    const q = Math.min(1, f.kreisT / 1.15);
    f.wirbelW = 6 * PI * (1 - (1 - q) * (1 - q));
  } else f.wirbelW = 0;
  const c = f.cur,
    k = starr && f.starrT < 0.75 ? 0 : 1 - Math.exp(-rate * dt);
  for (const j of GEL) c[j] += (P[j] - c[j]) * k;
  const luft = schw && !lie && !f.move && !f.duck ? 1 : 0;
  f.schw = (f.schw || 0) + (luft - (f.schw || 0)) * (1 - Math.exp(-6 * dt));
  f.phase += dt * (f.walk ? 11 * f.wert.tempo : 0);
  const w = f.walk && !f.move && !f.y ? Math.sin(f.phase) * 0.55 * f.walk * (schw ? 0.35 : 1) : 0,
    br = opts.still || lie ? 0 : Math.sin(t * (schw ? 2.2 : 3.4) + f.side) * 0.035;
  f.neig += (f.walk * (schw ? 0.22 : 0.06) - f.neig) * (1 - Math.exp(-6 * dt));
  const tipp = f.ball ? f.ball.heben : 0; // beim Jonglieren hebt sich der linke Fuß
  const lL = c.lL + w + f.schw * 0.15 - tipp * 0.5 - f.buecken * 0.55,
    lR = c.lR - w + f.schw * 0.1,
    sL = f.buecken * 0.8 + c.sL + Math.max(0, -w) * 0.8 + f.schw * 0.2 + tipp * 0.3,
    sR = f.buecken * 0.7 + c.sR + Math.max(0, w) * 0.8 + f.schw * 0.3;
  const breit = f.fluegel ? 0.16 : 0;
  const wa = f.wankt && !lie ? Math.sin(t * 2.7) * 0.16 : 0;
  const bu = (r.buckel || 0) * (1 - f.fall * 0.7) + f.buecken * 0.55;
  J.torso.rotation.set(c.tx + br + f.neig + bu, c.ty, wa);
  J.hips.rotation.y = f.wirbelW;
  J.hips.rotation.z = wa * 0.5;
  J.head.rotation.set(c.hx - br * 1.5 - c.tx * 0.5 - f.neig - bu * 1.02, c.hy - c.ty * 0.6, 0);
  J.aL.rotation.set(c.aLx + br * 2 - bu, -c.ty, c.aLz + breit);
  J.aR.rotation.set(c.aRx - br * 2 - bu, -c.ty, c.aRz - breit);
  J.fL.rotation.x = c.fL;
  J.fR.rotation.x = c.fR;
  J.hL.rotation.y = -1.2 * c.faust;
  J.hR.rotation.y = 1.2 * c.faust;
  for (const s of 'LR') {
    J['g' + s].rotation.x = -0.18 - 1.35 * c.faust;
    J['j' + s].rotation.x = -0.2 - 1.5 * c.faust;
  }
  J.lL.rotation.x = lL;
  J.lR.rotation.x = lR;
  J.sL.rotation.x = sL;
  J.sR.rotation.x = sR;
  const ne = f.schw * 0.35;
  J.tL.rotation.x = -(lL + sL) * c.flat + ne;
  J.tR.rotation.x = -(lR + sR) * c.flat + ne;
  const fu = opts.offen || f.win ? r.fuesse * 1.8 : r.fuesse;
  J.tL.rotation.y += (fu - J.tL.rotation.y) * k;
  J.tR.rotation.y = -J.tL.rotation.y;
  if (f.fluegel) {
    const u = f.flug ? f.flug.schlag : 1,
      s = Math.sin(t * (3.1 + (u - 1) * 4)),
      a = lie ? 0 : 0.13 * u;
    J.wL.rotation.set(0, c.sw + s * 0.06, c.fl + s * a);
    J.wR.rotation.set(0, -c.sw - s * 0.06, -c.fl - s * a);
    const s2 = Math.sin(t * (3.1 + (u - 1) * 4) - 0.9);
    J.vL.rotation.set(0, c.sw * 0.35, s2 * a * 1.3 + c.fl * 0.5);
    J.vR.rotation.set(0, -c.sw * 0.35, -s2 * a * 1.3 - c.fl * 0.5);
  }
  if (r.ranken) {
    const s = lie ? 0 : 1;
    J.wL.rotation.set(c.vor + Math.sin(t * 2.1) * 0.07 * s, 0, -0.05 + Math.sin(t * 1.6) * 0.06 * s);
    J.wR.rotation.set(c.vor + Math.sin(t * 2.1 + 1) * 0.07 * s, 0, 0.05 - Math.sin(t * 1.6 + 1) * 0.06 * s);
    J.vL.rotation.set(c.vor * 0.42 + Math.sin(t * 2.1 - 1) * 0.12 * s, 0, Math.sin(t * 1.6 - 1) * 0.09 * s);
    J.vR.rotation.set(c.vor * 0.42 + Math.sin(t * 2.1) * 0.12 * s, 0, -Math.sin(t * 1.6) * 0.09 * s);
  }
  if (r.haar) {
    const s = lie ? 0.3 : 1,
      lag = Math.sin(t * 2) * 0.04;
    f.weh =
      (f.weh || 0) +
      (f.walk * 0.28 - (f.y > 0 ? 0.35 : 0) + (f.move ? -0.12 : 0) - (f.weh || 0)) * (1 - Math.exp(-5 * dt));
    for (const q of [1, -1]) {
      const n = q > 0 ? 'L' : 'R';
      J['w' + n].rotation.set((-c.tx * 0.5 + f.weh + lag) * s, -c.ty * 0.3, q * Math.sin(t * 1.7 + q) * 0.03);
      J['v' + n].rotation.set(
        (-c.tx * 0.3 + f.weh * 0.9 + Math.sin(t * 2 - 1) * 0.06) * s,
        0,
        q * Math.sin(t * 1.7 + q - 1) * 0.05,
      );
    }
  }
  if (r.haar && f.move === MOVE.haar && f.wirbelW)
    for (const q of [1, -1]) {
      const n = q > 0 ? 'L' : 'R';
      J['w' + n].rotation.set(-1.15, 0, q * 0.5);
      J['v' + n].rotation.set(-0.35, 0, q * 0.2);
    } // Haare fliegen waagerecht
  if (r.br)
    for (const q of [1, -1]) {
      const b = J[q > 0 ? 'bL' : 'bR'];
      b.rotation.z = q * c.br * 0.7;
      b.position.set(q * (r.br[0] - 0.03 * c.br), r.br[1] - r.head - 0.034 * c.br, r.br[2] + 0.03 * c.br);
    }
  if (r.dreizack) {
    const z = lie ? 0 : f.move === MOVE.punchR && f.mt > 0.05 && f.mt < 0.3 ? 1 : c.st;
    f.stab = (f.stab || 0) + (z - (f.stab || 0)) * k;
    halte(f, lie ? 1.2 : 0.1 + 1.47 * f.stab, lie ? 0 : 0.13 * (1 - f.stab));
    J.gR.rotation.x = -1.45;
    J.jR.rotation.x = -1.6;
  }
  if (r.griff) {
    const z = lie ? 0.6 : f.move === MOVE.punchR && f.mt > 0.05 && f.mt < 0.3 ? 1 : c.st;
    f.stab = (f.stab || 0) + (z - (f.stab || 0)) * k;
    halte(f, f.stab >= 0 ? -0.04 - 1.48 * f.stab : 3.0 * f.stab, lie ? 0 : -0.05 * (1 - Math.abs(f.stab)));
    J.gR.rotation.x = -1.45;
    J.jR.rotation.x = -1.6;
  }
  if (starr && f.starrT > 0.75)
    for (const n of ['torso', 'head', 'aL', 'aR', 'fL', 'fR', 'lL', 'lR', 'hips']) {
      const w = n === 'torso' || n === 'hips' ? 0.1 : 0.34;
      J[n].rotation.x += (Math.random() - 0.5) * w;
      J[n].rotation.z += (Math.random() - 0.5) * w;
    }
  const leg = (a, b) => r.th * Math.cos(a) + r.sn * Math.cos(a + b),
    liegt = f.fluegel ? 0.52 : 0.42;
  J.hips.position.y =
    (r.hip - r.th - r.sn + Math.max(leg(lL, sL), leg(lR, sR)) + br * 0.14) * (1 - f.fall) +
    liegt * f.fall +
    (f.win ? Math.abs(Math.sin(t * (schw ? 3.5 : 7))) * (schw ? 0.3 : 0.2) : 0) +
    f.schw * (schw + Math.sin(t * 2.2) * 0.045);
  J.hips.rotation.x =
    -1.52 * f.fall +
    (f.flug ? f.flug.kipp : 0) -
    (f.move && f.move.ueberschlag ? 2 * PI * f.move.ueberschlag * Math.min(1, f.mt / 0.5) : 0);
  if (r.welle) {
    const du = Math.max(0, (c.sL - 0.6) / 1.3) * (1 - f.fall),
      h = (1 - 0.4 * du) * (1 - 0.45 * f.fall),
      a = -c.tx * 0.35 - f.neig * 1.5 + Math.sin(t * 1.9) * 0.05,
      z = Math.sin(t * 1.4) * 0.05,
      p = Math.min(1, Math.max(0, (-c.lR - 0.9) / 0.5)); // reitet auf der Welle statt auf Beinen
    J.lL.scale.set(1, h, 1);
    J.lL.rotation.set(a, 0, z);
    J.sL.rotation.set(-a * 1.3 + Math.sin(t * 1.9 - 1) * 0.05, 0, -z * 1.6);
    J.tL.rotation.set(a * 0.3, Math.sin(t * 0.9) * 0.35 + f.phase * 0.05, z * 0.6);
    const s = 1 - 0.82 * f.fall,
      q = 1 + Math.sin(t * 3.1) * 0.04;
    J.tL.scale.set(s * q, (s / h) * (2 - q), s * q);
    J.lR.rotation.set(a + (c.lR - a) * p, 0, z * (1 - p));
    J.sR.rotation.set((c.sR - 0.0) * p, 0, 0);
    J.lR.scale.setScalar(1 + 0.45 * p);
    J.lR.scale.y = (1 + 0.35 * p) * (p > 0.02 ? 1 : h);
    J.hips.position.y =
      (r.hip * h + 0.05 + Math.sin(t * 2.2) * 0.04 + (f.win ? Math.abs(Math.sin(t * 4)) * 0.2 : 0)) * (1 - f.fall) +
      0.34 * f.fall;
  }
  if (f.held) {
    const o = !!(f.move && f.move.shoe && f.mt >= f.move.shoe[0] && f.mt < f.move.shoe[1]);
    f.held.visible = o;
    f.m.schuh.visible = !o;
  }
  if (f.flug) f.root.position.copy(f.flug.p);
  else f.root.position.set(f.pos.x, f.y, f.pos.z);
  if (f.ball) fussball.folge(f, dt, opts.still);
  if (f.zubehoer) agent.folge(f);
}
