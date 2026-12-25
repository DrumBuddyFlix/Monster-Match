/* ========== AGENT ==========
   Alles, was nur Agent XY hat: seine Bewegungen, die Sonnenbrille aus der Hosentasche, das Blitzdings und sein rotes Licht.
   Brille und Blitzdings hängen an jeder Figur, deren Modell rig.agent hat. Der Treffer selbst steht in spezial.js. */

/* ---------- Haltungen ---------- */
Object.assign(POSE, {
  // Blitzdings: rechte Hand in die Hosentasche, Brille aufsetzen, ins Jackett greifen, Stab hochhalten
  inDieTasche: pose({ tx: 0.02, hx: 0.12, aLz: 0.12, fL: -0.15, aRx: 0.3, aRz: -0.3, fR: -0.75, faust: 0.5 }),
  brilleAuf: pose({ tx: -0.03, hx: 0.05, aLz: 0.12, fL: -0.15, aRx: -1.35, aRz: 0.5, fR: -1.8, faust: 0.7 }),
  insJackett: pose({ tx: 0.02, aLz: 0.12, fL: -0.15, aRx: -0.55, aRz: 0.25, fR: -1.95, faust: 0.6 }),
  blitzHoch: pose({
    tx: 0.04,
    ty: 0.25,
    aLz: 0.14,
    fL: -0.2,
    aRx: -1.72,
    aRz: 0.08,
    fR: -0.12,
    lL: -0.18,
    sL: 0.18,
    lR: 0.16,
    sR: 0.12,
  }),
  // So steht und fällt, wer geblitzt wurde: steif wie ein Brett
  brett: pose({ hx: -0.12, aLz: 0.1, aRz: -0.1, faust: 0.15 }),
  // Handkantenschlag
  kanteHoch: pose({
    tx: -0.12,
    ty: -0.75,
    aLx: -1.1,
    aLz: 0.2,
    fL: -1.2,
    aRx: -2.6,
    aRz: -0.5,
    fR: -1.1,
    lL: -0.4,
    sL: 0.5,
    lR: 0.3,
    sR: 0.4,
    faust: 0,
  }),
  kanteTief: pose({
    tx: 0.42,
    ty: 0.65,
    hx: -0.25,
    aLx: 0.4,
    aLz: 0.3,
    fL: -1.5,
    aRx: -1.25,
    aRz: 0.15,
    fR: -0.1,
    lL: -0.95,
    sL: 0.9,
    lR: 0.6,
    sR: 0.3,
    faust: 0,
  }),
});

/* Sekunden im Spezialmove: Brille in der Hand, Brille auf der Nase, Stab in der Hand, Blitz */
const BLITZDINGS = { brille: 0.3, aufgesetzt: 0.68, stab: 1.02, blitz: 1.42 };

const AGENTENMOVES = {
  blitzdings: {
    spezial: 1,
    echt: 1,
    klang: 'zuecken',
    klingtAus: 1, // läuft auch nach dem K.o. zu Ende, sonst wären Brille und rotes Licht sofort weg
    rate: (t) => (t < BLITZDINGS.stab ? 13 : 20),
    d: BLITZDINGS.blitz + 0.95,
    at: BLITZDINGS.blitz,
    keys: [
      [0, POSE.inDieTasche],
      [0.38, POSE.brilleAuf],
      [0.82, POSE.insJackett],
      [1.08, POSE.blitzHoch],
      [BLITZDINGS.blitz + 0.6, STAND],
    ],
  },
  handkante: {
    kombo: 'schlag',
    klang: 'wusch',
    rate: (t) => (t < 0.3 ? 16 : 36),
    d: 0.95,
    ab: 0.34,
    bis: 0.52,
    reach: 2.1,
    faktor: 1.7,
    stoss: 5,
    taumel: 0.55,
    sprint: [0.24, 0.48, 6],
    keys: [
      [0, POSE.kanteHoch],
      [0.32, POSE.kanteTief],
      [0.66, STAND],
    ],
  },
};
Object.assign(MOVE, AGENTENMOVES);
ALLE_MOVES.push(...Object.values(AGENTENMOVES));

const agent = (() => {
  const ROT = [6, 0.25, 0.12];
  const spitze = V3();
  let formen = null; // Brille und Stab werden erst gebaut, wenn ein Agent geladen ist
  let rotlicht = 0; // wie rot das ganze Bild gerade ist, 0 bis 1

  const stange = (radius, laenge) => new T.CylinderGeometry(radius, radius, laenge, 14);

  /* Ein Glas: oben breiter als unten, mit runden Ecken */
  function glas(seite) {
    const umriss = [
      [-0.075, 0.045],
      [0.085, 0.045],
      [0.07, -0.04],
      [0.03, -0.056],
      [-0.035, -0.054],
      [-0.066, -0.03],
    ];
    const kurve = new T.CatmullRomCurve3(
      umriss.map(([x, y]) => V3(seite * x, y)),
      true,
      'catmullrom',
      0.35,
    );
    const form = new T.Shape(kurve.getPoints(28).map(({ x, y }) => new T.Vector2(x, y)));
    const schliff = { depth: 0.012, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2 };
    return new T.ExtrudeGeometry(form, schliff);
  }

  /* Mitte der Brille = Nasensteg, sie schaut nach +z */
  function baueBrille() {
    const teile = [[new T.BoxGeometry(0.06, 0.014, 0.014), NR.lackleder]];
    for (const q of [1, -1])
      teile.push(
        [
          glas(q)
            .rotateY(q * 0.22)
            .translate(q * 0.107, -0.008, -0.008),
          NR.obsidian,
        ],
        [new T.BoxGeometry(0.17, 0.018, 0.02).rotateY(q * 0.22).translate(q * 0.105, 0.036, -0.008), NR.lackleder],
        [new T.BoxGeometry(0.012, 0.016, 0.26).translate(q * 0.238, 0.03, -0.155), NR.lackleder],
        [new T.BoxGeometry(0.07, 0.016, 0.014).rotateY(q * 0.5).translate(q * 0.208, 0.032, -0.035), NR.lackleder],
      );
    return buendel(teile);
  }
  /* Der Stab steht in der Faust, nach oben schaut die Seite des Daumens (-x) */
  function baueStab() {
    const entlang = (form, x) => form.rotateZ(PI / 2).translate(x, 0, 0);
    return buendel([
      [entlang(stange(0.026, 0.38), -0.1), NR.chrom],
      [entlang(stange(0.031, 0.03), -0.14), NR.lackleder],
      [entlang(stange(0.031, 0.02), -0.28), NR.lackleder],
      [entlang(stange(0.021, 0.035), -0.305), NR.glut],
    ]);
  }

  function gib(f) {
    formen ??= { brille: baueBrille(), stab: baueStab() };
    const teil = (form) => {
      const netz = new T.Mesh(form, STOFF);
      netz.visible = false;
      return netz;
    };
    f.zubehoer = { brille: teil(formen.brille), stab: teil(formen.stab), aufDerNase: false, vorher: -1 };
    f.zubehoer.stab.position.set(0, -f.rig.ha * 0.75, 0);
    f.J.hR.add(f.zubehoer.brille, f.zubehoer.stab);
  }

  function setzeBrille(f, aufDieNase) {
    const { brille } = f.zubehoer;
    if (aufDieNase) {
      f.J.head.add(brille);
      brille.position.set(0, 0.3, 0.265);
      brille.rotation.set(0, 0, 0);
    } else {
      f.J.hR.add(brille);
      brille.position.set(0, -0.2, 0);
      brille.rotation.set(-PI / 2, 0, 0);
    }
    f.zubehoer.aufDerNase = aufDieNase;
  }

  const sekunde = (f) => (f.move === MOVE.blitzdings ? f.mt : -1);

  /* Bei jedem Bild am Ende von animate(). Nach einem Sieg behält er die Brille auf */
  function folge(f) {
    const { brille, stab, aufDerNase } = f.zubehoer;
    const t = sekunde(f);
    const siegt = f.win || (aufDerNase && state === 'over' && !f.dead);
    const auf = t >= BLITZDINGS.aufgesetzt || siegt;
    if (auf !== aufDerNase) setzeBrille(f, auf);
    brille.visible = auf || t >= BLITZDINGS.brille;
    stab.visible = t >= BLITZDINGS.stab && !f.win;
  }

  function blitze(f) {
    f.root.updateMatrixWorld(true);
    f.zubehoer.stab.localToWorld(spitze.set(-0.33, 0, 0));
    puff({ p: spitze, l: 0.3, s: 0.5, w: 3.5, c: ROT, add: 1 });
    puff({ p: spitze, l: 0.14, s: 0.25, w: 1, c: [5, 4, 4], add: 1 });
    leuchte(0xff2010, spitze.x, spitze.y, spitze.z, 90);
    rotlicht = calm ? 0.45 : 1;
  }

  return {
    gib,
    folge,
    lauf(dt) {
      for (const f of SPIELER()) {
        if (!f?.zubehoer) continue;
        const t = sekunde(f);
        // Beide Geräte erkennen den Blitz selbst daran, dass die Bewegung die Stelle überschreitet
        if (f.zubehoer.vorher >= 0 && f.zubehoer.vorher < BLITZDINGS.blitz && t >= BLITZDINGS.blitz) blitze(f);
        f.zubehoer.vorher = t;
      }
      rotlicht = Math.max(0, rotlicht - dt * 0.9);
      mEnde.uniforms.rotlicht.value = rotlicht;
    },
  };
})();
