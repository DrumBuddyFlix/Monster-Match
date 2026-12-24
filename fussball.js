/* ========== FUSSBALL ==========
   Alles, was nur das Fußballmonster Jona hat: seine Bewegungen und den Ball, der ihn überallhin begleitet.
   Der Ball ist reine Anzeige und hängt an jeder Figur, deren Modell rig.ball hat. Nur der Schuss selbst ist ein Geschoss
   mit Treffer, der steht in wurf.js. */

/* ---------- Haltungen ---------- */
Object.assign(POSE, {
  // Monsterschuss: rechts spielt der Fuß, links steht das Bein
  aufDemBall: pose({ tx: 0.02, aLx: 0.35, aLz: 0.75, fL: -1.5, aRx: 0.35, aRz: -0.75, fR: -1.5, lR: -1.4, sR: 1.9 }),
  hacke: pose({ tx: 0.2, aLx: -0.5, aLz: 0.8, fL: -0.6, aRx: 0.3, aRz: -0.8, fR: -0.6, lR: 0.3, sR: 1.55, flat: 0 }),
  aufDenZehen: pose({ tx: -0.05, hx: 0.3, aLz: 1.1, fL: -0.4, aRz: -1.1, fR: -0.4, lR: -0.75, sR: 0.3, flat: 0.5 }),
  lupfen: pose({ tx: -0.12, aLz: 1.2, fL: -0.3, aRz: -1.2, fR: -0.3, lR: -1.2, sR: 0.45, flat: 0.5 }),
  hochschauen: pose({ tx: -0.18, hx: -0.5, aLz: 1.0, fL: -0.6, aRz: -1.0, fR: -0.6, lR: -0.35, sR: 0.5 }),
  schussAusholen: pose({
    tx: 0.22,
    ty: -0.45,
    aLx: -1.1,
    aLz: 0.8,
    fL: -0.3,
    aRx: 0.7,
    aRz: -0.7,
    fR: -0.4,
    lL: -0.25,
    sL: 0.35,
    lR: 0.85,
    sR: 1.35,
    flat: 0,
  }),
  durchschiessen: pose({
    tx: -0.4,
    ty: 0.4,
    hx: 0.2,
    aLx: 0.4,
    aLz: 0.9,
    fL: -0.4,
    aRx: -0.9,
    aRz: -0.9,
    fR: -0.3,
    lR: -1.7,
    sR: 0.03,
    lL: 0.1,
    sL: 0.12,
    flat: 0,
  }),
  // Stollenstampfer: hoch und mit beiden Schuhen voraus
  stampfHoch: pose({ tx: 0.35, aLx: -0.9, aLz: 1.1, aRx: -2.2, aRz: -0.7, lL: -1.5, sL: 1.7, lR: -1.5, sR: 1.7 }),
  stampfTief: pose({
    tx: -0.2,
    hx: 0.2,
    aLx: 0.5,
    aLz: 0.9,
    aRx: 0.5,
    aRz: -0.9,
    lL: -0.75,
    sL: 0.2,
    lR: -0.6,
    sR: 0.2,
  }),
});

/* ---------- Der Weg des Balls beim Monsterschuss ----------
   Ein Abschnitt nach dem anderen: bis = Sekunde, zu der der Ball bei nach ankommt,
   bogen = wie hoch er unterwegs fliegt, aussen = wie weit er dabei außen am Körper vorbeigeht */
const KUNSTSTUECK = [
  { bis: 0.3, nach: 'sohle' },
  { bis: 0.5, nach: 'hacke' },
  { bis: 0.92, nach: 'zehen', bogen: 0.75, aussen: 0.5 },
  { bis: 1.04, nach: 'zehen' },
  { bis: 1.36, nach: 'zehen', bogen: 0.5 },
  { bis: 1.46, nach: 'zehen' },
  { bis: 2.08, nach: 'zehen', bogen: 1.75 },
  { bis: 2.2, nach: 'zehen' },
  { bis: 2.42, nach: 'schuss', bogen: 0.3 },
];
const SCHUSS = KUNSTSTUECK.at(-1).bis;
const BALLKONTAKTE = KUNSTSTUECK.flatMap(({ bogen }, i) => (bogen ? KUNSTSTUECK[i - 1].bis : [])); // Fuß trifft Ball

const FUSSBALLMOVES = {
  monsterschuss: {
    spezial: 1,
    echt: 1,
    rate: (t) => (t < SCHUSS - 0.04 ? 14 : 34),
    d: 3.0,
    at: SCHUSS,
    wurf: 'ball',
    keys: [
      [0, POSE.aufDemBall],
      [0.3, POSE.hacke],
      [0.68, POSE.aufDenZehen],
      [1.0, POSE.lupfen],
      [1.12, POSE.aufDenZehen],
      [1.42, POSE.lupfen],
      [1.56, POSE.hochschauen],
      [1.9, POSE.aufDenZehen],
      [2.18, POSE.schussAusholen],
      [SCHUSS - 0.04, POSE.durchschiessen],
      [SCHUSS + 0.3, STAND],
    ],
  },
  stampfer: {
    kombo: 'tritt',
    klang: 'tritt',
    absprung: 5.2,
    auchUnten: 1,
    tief: 1,
    d: 1.05,
    ab: 0.46,
    bis: 0.68,
    reach: 2.2,
    faktor: 1.1,
    um: 1.0,
    stoss: 5,
    sprint: [0.08, 0.5, 3.4],
    rate: () => 18,
    keys: [
      [0, POSE.stampfHoch],
      [0.3, POSE.stampfTief],
      [0.72, STAND],
    ],
  },
};
Object.assign(MOVE, FUSSBALLMOVES);
ALLE_MOVES.push(...Object.values(FUSSBALLMOVES));

/* ---------- Der Ball ---------- */
const BALLRADIUS = 0.2;
const ballForm = () => mitStoff(new T.SphereGeometry(BALLRADIUS, 32, 22), NR.fussball);

const fussball = (() => {
  const JONGLIEREN = { dauer: 0.72, hoehe: 0.8 }; // Sekunden von Kontakt zu Kontakt
  const ziel = V3();
  const von = V3();

  function gib(f) {
    const netz = new T.Mesh(ballForm(), STOFF);
    netz.castShadow = true;
    f.root.add(netz);
    /* rest = Abstand zum gewünschten Platz, klingt schnell ab. So springt der Ball bei einem Wechsel nie
       takt = Sekunden seit dem letzten Kontakt, kontakt = wo der war, heben = wie weit der Fuß gerade nach oben geht
       imArm = wie weit der linke Arm schon um den Ball liegt (0 bis 1), geschossen = der Monsterschuss ist schon raus */
    f.ball = {
      netz,
      rest: V3(),
      letzter: V3(),
      art: '',
      takt: 0,
      kontakt: V3(),
      heben: 0,
      imArm: 0,
      geschossen: false,
    };
  }

  /* Eine Stelle an einem Gelenk, umgerechnet auf die ganze Figur */
  function stelle(f, gelenk, x, y, z, v) {
    v.set(x, y, z);
    for (let b = f.J[gelenk]; b !== f.root; b = b.parent) {
      b.updateMatrix();
      v.applyMatrix4(b.matrix);
    }
    return v;
  }
  const aufZehen = (f, fuss, v) => stelle(f, fuss, 0, BALLRADIUS + 0.02, 0.44, v);

  /* Plätze beim Monsterschuss */
  const PLATZ = {
    sohle: (f, v) => stelle(f, 'tR', 0, -f.rig.fuss - BALLRADIUS, 0.2, v),
    hacke: (f, v) => stelle(f, 'tR', 0, -0.02, -0.19 - BALLRADIUS, v),
    zehen: (f, v) => aufZehen(f, 'tR', v),
    schuss: (f, v) => v.set(-0.15, 0.45, 0.95),
  };

  /* Höhe des Bodens, gesehen von der Figur aus: Springt sie, liegt er tiefer. Außerhalb des Kampfs steht sie auf Scheibe oder Treppchen */
  const boden = (f) => (imKampf() ? -f.y : 0);

  /* Was der Ball tut. Jeder Eintrag setzt seinen Platz in v */
  const ART = {
    boden: (f, v) => v.set(0.52, boden(f), 0.35),
    dribbeln: (f, v) => v.set(0.05, 0, 0.95 + 0.2 * Math.sin(f.phase * 2)),
    prellen: (f, v) => v.set(0.8, Math.abs(Math.sin(time * 5)) * 1.2, 0.35),
    // Unterm linken Arm, solange beide Beine gebraucht werden
    arm: (f, v) => stelle(f, 'torso', 0.56, 0.2, 0.06, v),

    jonglieren(f, v, dt) {
      const { ball } = f;
      if ((ball.takt += dt) >= JONGLIEREN.dauer) {
        ball.takt %= JONGLIEREN.dauer;
        aufZehen(f, 'tL', ball.kontakt);
      }
      const u = ball.takt / JONGLIEREN.dauer;
      ball.heben = Math.max(0, Math.cos(2 * PI * u)) ** 2;
      v.lerpVectors(ball.kontakt, aufZehen(f, 'tL', von), u);
      v.y += 4 * JONGLIEREN.hoehe * u * (1 - u);
    },

    kunststueck(f, v) {
      const i = KUNSTSTUECK.findIndex(({ bis }) => f.mt < bis);
      if (i < 0) return PLATZ.schuss(f, v); // wartet auf den Abschuss
      const { bis, nach, bogen = 0, aussen = 0 } = KUNSTSTUECK[i];
      const start = KUNSTSTUECK[i - 1] || { bis: 0, nach };
      const u = clamp((f.mt - start.bis) / (bis - start.bis), 0, 1);
      PLATZ[start.nach](f, von);
      v.lerpVectors(von, PLATZ[nach](f, v), u);
      v.y += 4 * bogen * u * (1 - u);
      v.x -= aussen * Math.sin(PI * u);
    },
  };

  function artVon(f, allein) {
    const m = f.move;
    if (f.down > 0 || f.gas > 0 || f.dead) return 'boden';
    if (f.win) return 'prellen';
    if (m === MOVE.monsterschuss) return f.ball.geschossen ? 'boden' : 'kunststueck';
    if (allein || (f.y > 0 && imKampf()) || m?.kombo || m?.schub) return 'arm';
    if (m || f.hit > 0 || f.block || f.duck || f.wankt || f.stepT > 0) return 'boden';
    return f.walk ? 'dribbeln' : 'jonglieren';
  }

  /* Bei jedem Bild am Ende von animate(): allein = Einzelbild ohne Bewegung */
  function folge(f, dt, allein) {
    const { ball } = f;
    const geschoss = imKampf() ? wurf.von(f) : null;
    // Für Figuren auf der Bank liefert wurf.von() das Geschoss der anderen Seite, deshalb zählt by
    ball.netz.visible = !(geschoss?.art === 'ball' && geschoss.by === f);
    if (!ball.netz.visible) {
      f.root.worldToLocal(ball.letzter.copy(geschoss.p)); // von dort kommt er gleich zurück
      ball.art = 'geschoss';
      ball.geschossen = true;
      return;
    }
    if (f.move !== MOVE.monsterschuss) ball.geschossen = false;
    const art = artVon(f, allein);
    ball.heben = 0;
    halteImArm(f, art === 'arm', allein ? 1 : annaeherung(16, dt));
    if (art === 'jonglieren' && art !== ball.art) {
      ball.takt = 0;
      aufZehen(f, 'tL', ball.kontakt);
    }
    ART[art](f, ziel, dt);
    const tiefster = boden(f) + BALLRADIUS;
    ziel.y = Math.max(ziel.y, tiefster);

    if (art !== ball.art) {
      ball.rest.subVectors(ball.letzter, ziel);
      if (allein || !ball.art) ball.rest.set(0, 0, 0);
      ball.art = art;
    }
    ball.rest.multiplyScalar(Math.exp(-(ball.rest.lengthSq() > 1 ? 5 : 11) * dt));
    ziel.add(ball.rest);
    ziel.y = Math.max(ziel.y, tiefster);
    rolle(f, dt, art);
    ball.netz.position.copy(ziel);
    ball.letzter.copy(ziel);
  }

  /* Den linken Arm weich um den Ball legen oder wieder lösen */
  function halteImArm({ ball, J }, fest, schnell) {
    ball.imArm += ((fest ? 1 : 0) - ball.imArm) * schnell;
    const oberarm = J.aL.rotation;
    const unterarm = J.fL.rotation;
    oberarm.x += (0.1 - oberarm.x) * ball.imArm;
    oberarm.y -= oberarm.y * ball.imArm;
    oberarm.z += (0.62 - oberarm.z) * ball.imArm;
    unterarm.x += (-0.75 - unterarm.x) * ball.imArm;
  }

  function rolle(f, dt, art) {
    const { ball } = f;
    if (art === 'arm') return;
    const gelaufen = art === 'dribbeln' ? f.walk * 3 * f.wert.tempo * dt : 0;
    ball.netz.rotation.x += art === 'jonglieren' ? -3 * dt : (gelaufen + ziel.z - ball.letzter.z) / BALLRADIUS;
  }

  return { gib, folge };
})();
