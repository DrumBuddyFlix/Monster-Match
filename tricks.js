/* ========== TRICKS FÜR ALLE FIGUREN ==========
   Haltungen, Bewegungen und Funken der zusätzlichen Tricks. Die Tastenfolgen stehen in werte.js (KOMBOS).
   Zusätzliche Angaben zu denen in figuren.js:
   hoch = wirft so kräftig in die Luft      jonglage = Sekunden, die der Gegner danach in der Luft noch getroffen werden kann
   geduckt = Angreifer ist dabei geduckt    auchUnten = trifft auch Geduckte
   tief = drüberspringen hilft              durchBlock = Blocken hilft nicht
   schub = [von, bis, Tempo] ohne Treffer   ueberschlag = ganze Drehungen rückwärts     pause = Sekunden bis zum nächsten Trick */
Object.assign(POSE, {
  hakenTief: pose({
    tx: 0.55,
    ty: -0.6,
    hx: -0.3,
    aRx: 0.3,
    aRz: -0.3,
    fR: -1.3,
    aLx: -1,
    aLz: 0.2,
    fL: -1.7,
    lL: -1.2,
    sL: 1.7,
    lR: -0.5,
    sR: 1.6,
  }),
  hakenHoch: pose({
    tx: -0.25,
    ty: 0.5,
    hx: -0.35,
    aRx: -2.75,
    aRz: -0.05,
    fR: -0.35,
    aLx: 0.1,
    aLz: 0.4,
    fL: -1.3,
    lL: -0.1,
    sL: 0.15,
    lR: 0.25,
    sR: 0.3,
  }),
  feger: pose({
    tx: 0.5,
    ty: 0.2,
    hx: -0.3,
    aLx: -0.3,
    aLz: 0.9,
    fL: -0.4,
    aRx: 0.3,
    aRz: -0.9,
    fR: -0.4,
    lL: -1.5,
    sL: 2.1,
    lR: -1.45,
    sR: 0.1,
    flat: 0.2,
  }),
  greifen: pose({
    tx: 0.35,
    hx: -0.2,
    aLx: -1.5,
    aLz: 0.25,
    fL: -0.3,
    aRx: -1.5,
    aRz: -0.25,
    fR: -0.3,
    lL: -0.8,
    sL: 0.9,
    lR: 0.4,
    sR: 0.4,
    faust: 0.3,
  }),
  wuchten: pose({
    tx: -0.35,
    ty: 0.3,
    hx: -0.2,
    aLx: -2.7,
    aLz: 0.2,
    fL: -0.3,
    aRx: -2.7,
    aRz: -0.2,
    fR: -0.3,
    lL: -0.4,
    sL: 0.4,
    lR: 0.3,
    sR: 0.2,
    faust: 0.3,
  }),
  kugel: pose({
    tx: 0.6,
    hx: 0.4,
    aLx: -1.2,
    aLz: 0.1,
    fL: -1.6,
    aRx: -1.2,
    aRz: -0.1,
    fR: -1.6,
    lL: -1.7,
    sL: 2,
    lR: -1.7,
    sR: 2,
    flat: 0.3,
  }),
  spurt: pose({
    tx: 0.55,
    hx: -0.4,
    aLx: 0.6,
    aLz: 0.3,
    fL: -1,
    aRx: -1,
    aRz: -0.3,
    fR: -1.4,
    lL: -1.1,
    sL: 1,
    lR: 0.7,
    sR: 0.4,
  }),
});

const TRICKS = {
  haken: {
    kombo: 'schlag',
    klang: 'wirbel',
    d: 0.95,
    ab: 0.18,
    bis: 0.36,
    reach: 1.95,
    faktor: 1.4,
    hoch: 6.4,
    jonglage: 0.8,
    stoss: 1.2,
    rate: () => 26,
    keys: [
      [0, POSE.hakenTief],
      [0.16, POSE.hakenHoch],
      [0.58, STAND],
    ],
  },
  feger: {
    kombo: 'tritt',
    klang: 'tritt',
    d: 0.95,
    ab: 0.2,
    bis: 0.42,
    reach: 2.15,
    faktor: 0.75,
    um: 0.9,
    hoch: 2.2,
    stoss: 2.5,
    geduckt: 1,
    auchUnten: 1,
    tief: 1,
    dreh: [0.12, 0.52, 1],
    rate: () => 22,
    keys: [
      [0, POSE.crouch],
      [0.12, POSE.feger],
      [0.56, STAND],
    ],
  },
  schleuder: {
    kombo: 'schlag',
    klang: 'bauch',
    d: 1.05,
    ab: 0.16,
    bis: 0.34,
    reach: 1.7,
    faktor: 2.4,
    um: 1.2,
    hoch: 5.2,
    stoss: 8,
    tief: 1,
    durchBlock: 1,
    sprint: [0.02, 0.26, 6],
    rate: () => 20,
    keys: [
      [0, POSE.greifen],
      [0.3, POSE.wuchten],
      [0.66, STAND],
    ],
  },
  salto: {
    klang: 'sprung',
    d: 0.72,
    schub: [0, 0.55, -4.6],
    absprung: 4.6,
    schutz: 0.32,
    ueberschlag: 1,
    pause: 1.4,
    rate: () => 18,
    keys: [
      [0, POSE.kugel],
      [0.52, STAND],
    ],
  },
  spurt: { klang: 'schritt', d: 0.28, schub: [0, 0.26, 7.5], pause: 0, rate: () => 24, keys: [[0, POSE.spurt]] },
};
Object.assign(MOVE, TRICKS);
ALLE_MOVES.push(...Object.values(TRICKS));

/* Funken und Staub, reine Anzeige */
const trickFunken = (() => {
  const HELL = [2.6, 1.7, 0.5],
    p = new T.Vector3();
  const spur = (gelenk, farbe) => {
    gelenk.localToWorld(p.set(0, -0.05, 0));
    puff({ p, l: 0.22, s: 0.22, c: farbe, add: 1, a: 0.8 });
  };
  const staubFahne = (f) =>
    puff({
      p: p.set(f.pos.x + streu() * 0.7, 0.1, f.pos.z + streu() * 0.7),
      vy: 0.7,
      l: 0.45,
      s: 0.22,
      w: 0.7,
      c: STAUB,
      a: 0.6,
    });
  return (f) => {
    const m = f.move;
    if (!m || bot) return;
    if (m === MOVE.haken && f.mt > 0.12 && f.mt < 0.4) spur(f.J.gR, HELL);
    else if (m === MOVE.feger && f.wirbelW && f.mt < 0.5) {
      spur(f.J.tR, HELL);
      staubFahne(f);
    } else if (m === MOVE.spurt || (m === MOVE.schleuder && f.mt < 0.26)) staubFahne(f);
  };
})();
